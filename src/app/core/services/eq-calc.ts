import { computed, Injectable, signal, WritableSignal } from '@angular/core';
import { ExportConfig, FilterConfig } from '../../models/interfaces';
import { correctFilterGains } from '../calculations/filter-curve';
import { calculateNalRGain, MAX_LOSS_DB, NO_8K_BOOST_LOSS_DB } from '../calculations/nal-r';
import { calculatePreAmp } from '../calculations/pre-amp';

/** Q for filters one octave wide, matching the octave grid of `frequencies`. */
const OCTAVE_Q = 1.41;

/**
 * From this gain on, the config carries a volume warning.
 * Our own choice; there is no standard value.
 */
export const VOLUME_WARNING_GAIN_DB = 15;

/**
 * Selectable acclimatization levels: the share of the full NAL-R gain that is used.
 * Like hearing aid fittings, new users can start lower and step up while they get used to the sound.
 */
export const ACCLIMATIZATION_LEVELS: readonly number[] = [0.2, 0.4, 0.6, 0.8, 1];

/** Holds the audiogram both ears are edited in and which ear is currently active. */
@Injectable({
  providedIn: 'root',
})
export class EqCalc {
  /** The 7 standard audiometric frequencies in Hz (x-axis of the audiogram). */
  readonly frequencies = [125, 250, 500, 1000, 2000, 4000, 8000];

  /** Hearing threshold of the right ear in dB HL, one value per entry in `frequencies`. */
  readonly rightEarDb = signal([0, 0, 0, 0, 0, 0, 0]);
  /** Hearing threshold of the left ear in dB HL, one value per entry in `frequencies`. */
  readonly leftEarDb = signal([0, 0, 0, 0, 0, 0, 0]);

  /** The ear that inputs and drag handles currently edit. */
  readonly activeChannel = signal<'right' | 'left'>('right');

  /** Share of the full NAL-R gain in use, one of `ACCLIMATIZATION_LEVELS`. */
  readonly acclimatization = signal(1);

  /** True as soon as one ear has a threshold above 0 dB HL; until then there is nothing to export. */
  readonly hasHearingLoss = computed(() =>
    [...this.leftEarDb(), ...this.rightEarDb()].some((value) => value > 0),
  );

  /** True as soon as one ear reaches the largest loss the formula counts. */
  readonly reachesLossLimit = computed(() =>
    [...this.leftEarDb(), ...this.rightEarDb()].some((value) => value >= MAX_LOSS_DB),
  );

  /** True if the loss at 8 kHz is so large in one ear that it isn't boosted there. */
  readonly skips8k = computed(() => {
    const index = this.frequencies.indexOf(8000);
    return Math.max(this.leftEarDb()[index], this.rightEarDb()[index]) >= NO_8K_BOOST_LOSS_DB;
  });

  /** Whether both ears share the same thresholds; every edit then goes to both. */
  readonly earsLinked = signal(false);

  /** False only if linking would overwrite the other ear's values with an empty active ear. */
  readonly canLinkEars = computed(() => {
    const activeEmpty = this.activeEar()().every((value) => value === 0);
    const otherEmpty = this.otherEar()().every((value) => value === 0);
    return this.earsLinked() || !activeEmpty || otherEmpty;
  });

  /** The NAL-R targets of both ears, one filter per frequency. Shared by the warning and the export. */
  private readonly targets = computed(() => ({
    left: this.toTargets(this.leftEarDb()),
    right: this.toTargets(this.rightEarDb()),
  }));

  /** The NAL-R targets of the active ear, one per frequency; their gains are what the export writes. */
  readonly activeEarTargets = computed(() => {
    const { left, right } = this.targets();
    return this.activeChannel() === 'right' ? right : left;
  });

  /**
   * Peaking filters (Q 1.41) of both ears, corrected so that together they hit the NAL-R targets.
   * The A/B player runs its sound through them.
   */
  readonly filters = computed(() => {
    const { left, right } = this.targets();
    return { left: correctFilterGains(left), right: correctFilterGains(right) };
  });

  /** The peaking filters of the active ear; they give the EQ curve its smooth shape. */
  readonly activeEarFilters = computed(() => {
    const { left, right } = this.filters();
    return this.activeChannel() === 'right' ? right : left;
  });

  /**
   * True as soon as one gain reaches `VOLUME_WARNING_GAIN_DB`. The pre-amp only prevents
   * digital clipping; it doesn't stop people from turning the volume up too far.
   */
  readonly needsVolumeWarning = computed(() => {
    const { left, right } = this.targets();
    return [...left, ...right].some((target) => target.gain >= VOLUME_WARNING_GAIN_DB);
  });

  /**
   * The Equalizer APO settings for the current audiogram. Recalculates by itself whenever an ear changes.
   * The export is a `GraphicEQ`, which draws the curve straight through its points: the NAL-R targets
   * go in unchanged, and since the curve never rises above its highest point, the pre-amp from them is enough.
   */
  readonly exportConfig = computed((): ExportConfig => {
    const { left, right } = this.targets();
    return {
      preAmp: calculatePreAmp([...left, ...right].map((target) => target.gain)),
      volumeWarning: this.needsVolumeWarning(),
      leftEar: left,
      rightEar: right,
    };
  });

  /**
   * Switches which ear is edited.
   *
   * @param channel - The ear to edit from now on.
   */
  setChannel(channel: 'right' | 'left'): void {
    this.activeChannel.set(channel);
  }

  /**
   * Sets how much of the full NAL-R gain is used; gains, pre-amp, warning and export follow.
   *
   * @param level - One of `ACCLIMATIZATION_LEVELS`, e.g. 0.6 for 60 %.
   */
  setAcclimatization(level: number): void {
    this.acclimatization.set(level);
  }

  /**
   * Sets one threshold of the active ear.
   *
   * @param index - Position in `frequencies`.
   * @param newDbValue - New threshold in dB HL.
   */
  updateValue(index: number, newDbValue: number): void {
    this.activeEar().update((values) => values.map((value, i) => (i === index ? newDbValue : value)));
    if (this.earsLinked()) this.copyToOtherEar();
  }

  /**
   * Links or unlinks both ears. Linking copies the active ear to the other one,
   * e.g. for a hearing loss that is the same on both sides.
   *
   * @param linked - Whether both ears should share the same thresholds from now on.
   */
  setEarsLinked(linked: boolean): void {
    this.earsLinked.set(linked);
    if (linked) this.copyToOtherEar();
  }

  /**
   * Replaces the thresholds of both ears and links them, e.g. to load an example.
   *
   * @param thresholds - Thresholds in dB HL, one per entry in `frequencies`.
   */
  setBothEars(thresholds: number[]): void {
    this.activeEar().set([...thresholds]);
    this.setEarsLinked(true);
  }

  /** Copies all thresholds of the active ear to the other ear. */
  private copyToOtherEar(): void {
    this.otherEar().set([...this.activeEar()()]);
  }

  /**
   * The ear that inputs and drag handles currently edit.
   *
   * @returns The signal holding that ear's thresholds.
   */
  private activeEar(): WritableSignal<number[]> {
    return this.activeChannel() === 'right' ? this.rightEarDb : this.leftEarDb;
  }

  /**
   * The ear that is currently not edited.
   *
   * @returns The signal holding that ear's thresholds.
   */
  private otherEar(): WritableSignal<number[]> {
    return this.activeChannel() === 'right' ? this.leftEarDb : this.rightEarDb;
  }

  /**
   * Turns the thresholds of one ear into one filter per frequency, with the NAL-R gain,
   * scaled by the acclimatization level, as its target.
   *
   * @param hearingLossDb - Thresholds in dB HL, one per entry in `frequencies`.
   * @returns One octave-wide filter per frequency.
   */
  private toTargets(hearingLossDb: number[]): FilterConfig[] {
    const lossAt = (frequency: number) =>
      Math.min(MAX_LOSS_DB, hearingLossDb[this.frequencies.indexOf(frequency)]);
    const averageLossDb = (lossAt(500) + lossAt(1000) + lossAt(2000)) / 3;

    return this.frequencies.map((frequency, i) => ({
      frequency,
      gain: calculateNalRGain(frequency, hearingLossDb[i], averageLossDb) * this.acclimatization(),
      qFactor: OCTAVE_Q,
    }));
  }
}

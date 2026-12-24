import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { environment } from '../../../../../environments/environment';
import { AbPlayback } from '../../../../core/services/ab-playback';
import { EqCalc } from '../../../../core/services/eq-calc';
import { EXAMPLE_AUDIOGRAMS } from './example-audiograms';
import { TRACKS } from './tracks';

/**
 * Returns the entry before or after the current one and starts over at the ends.
 * Without a current entry, a step forward leads to the first one and a step back to the last one.
 *
 * @param entries - The entries to step through.
 * @param current - The selected entry, if there is one.
 * @param step - 1 for the next entry, -1 for the previous one.
 * @returns The newly selected entry.
 */
function stepThrough<T>(entries: readonly T[], current: T | undefined, step: 1 | -1): T {
  const index = entries.findIndex((entry) => entry === current);
  if (step === 1) return entries[(index + 1) % entries.length];
  return entries[(index > 0 ? index : entries.length) - 1];
}

/** Display strip of the device panel: plays a recording and switches between the original and the corrected sound. */
@Component({
  selector: 'app-ab-player',
  imports: [],
  templateUrl: './ab-player.html',
  styleUrl: './ab-player.scss',
})
export class AbPlayer {
  /** Holds the audiogram the examples are loaded into. */
  protected readonly eqService = inject(EqCalc);

  /** Plays the sound and holds which version is heard. */
  protected readonly playback = inject(AbPlayback);

  /** False in the public demo; the player then only works with the example hearing losses. */
  protected readonly playsOwnValues = environment.exportEnabled;

  /** The selected recording. */
  protected readonly track = signal(TRACKS[0]);

  /** The example both ears currently match; none as soon as a value is changed by hand. */
  protected readonly activeExample = computed(() => {
    const ears = [this.eqService.leftEarDb(), this.eqService.rightEarDb()];
    return EXAMPLE_AUDIOGRAMS.find(({ thresholds }) =>
      ears.every((ear) => ear.every((value, i) => value === thresholds[i])),
    );
  });

  /** Whether there is something to compare that this version of the page may play. */
  protected readonly canPlay = computed(() =>
    this.playsOwnValues ? this.eqService.hasHearingLoss() : this.activeExample() !== undefined,
  );

  constructor() {
    effect(() => {
      if (this.playback.playing() && !this.canPlay()) this.playback.pause();
    });
    inject(DestroyRef).onDestroy(() => this.playback.pause());
  }

  /** Starts or pauses the selected recording. */
  togglePlay(): void {
    if (this.playback.playing()) this.playback.pause();
    else this.playback.play(this.track().file);
  }

  /**
   * Selects another recording. If one is already playing, the new one takes over right away.
   *
   * @param step - 1 for the next recording, -1 for the previous one.
   */
  stepTrack(step: 1 | -1): void {
    this.track.set(stepThrough(TRACKS, this.track(), step));
    if (this.playback.playing()) this.playback.play(this.track().file);
  }

  /**
   * Loads another example hearing loss into both ears.
   *
   * @param step - 1 for the next example, -1 for the previous one.
   */
  stepExample(step: 1 | -1): void {
    this.eqService.setBothEars(
      stepThrough(EXAMPLE_AUDIOGRAMS, this.activeExample(), step).thresholds,
    );
  }
}

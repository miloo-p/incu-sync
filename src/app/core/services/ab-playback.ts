import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { FilterConfig } from '../../models/interfaces';
import { EqCalc } from './eq-calc';

/** How quickly a gain glides to its new value, in seconds: feels instant, but doesn't click. */
const GLIDE_S = 0.03;

/** The parts of the signal path that are changed while it plays. */
interface AudioChain {
  context: AudioContext;
  player: HTMLAudioElement;
  preAmp: GainNode;
  left: BiquadFilterNode[];
  right: BiquadFilterNode[];
}

/**
 * Plays a recording through the EQ of the current audiogram, to compare it with the original.
 * Signal path: recording, pre-amp, then 7 peaking filters in a row for each ear.
 * Every change of the audiogram is heard right away.
 */
@Injectable({
  providedIn: 'root',
})
export class AbPlayback {
  private readonly eqService = inject(EqCalc);

  /** Whether a recording is playing right now. */
  readonly playing = signal(false);

  /**
   * True for the corrected sound, false for the original.
   * Starts corrected, the louder one: whoever sets the volume there only gets less when switching.
   */
  readonly corrected = signal(true);

  /** Gains in dB of all filters of both ears. At 0 dB a peaking filter changes nothing, which gives the original. */
  readonly gains = computed(() => {
    const { left, right } = this.eqService.filters();
    const toGain = (filter: FilterConfig) => (this.corrected() ? filter.gain : 0);
    return { left: left.map(toGain), right: right.map(toGain) };
  });

  /**
   * The pre-amp as a factor. It applies to the original too: that way switching
   * adds or removes nothing but the boost, and the bass stays equally loud.
   */
  private readonly preAmpFactor = computed(() => 10 ** (this.eqService.exportConfig().preAmp / 20));

  /** The signal path; built on the first play, because browsers only allow sound after a click. */
  private readonly chain = signal<AudioChain | null>(null);

  constructor() {
    effect(() => {
      const chain = this.chain();
      if (!chain) return;

      const { left, right } = this.gains();
      const now = chain.context.currentTime;
      chain.preAmp.gain.setTargetAtTime(this.preAmpFactor(), now, GLIDE_S);
      chain.left.forEach((filter, i) => filter.gain.setTargetAtTime(left[i], now, GLIDE_S));
      chain.right.forEach((filter, i) => filter.gain.setTargetAtTime(right[i], now, GLIDE_S));
    });
  }

  /**
   * Plays a recording in a loop. The same file continues where it was paused, another one starts over.
   *
   * @param file - Path of the audio file, relative to the page.
   */
  play(file: string): void {
    const { context, player } = this.chain() ?? this.createChain();
    if (player.getAttribute('src') !== file || player.error) player.src = file;
    void context.resume();
    player.play().catch(() => this.playing.set(!player.paused && !player.error));
  }

  /** Pauses the recording. */
  pause(): void {
    this.chain()?.player.pause();
  }

  /**
   * Builds the signal path with the current gains already in place, so nothing starts too loud.
   * The pre-amp always works in stereo; a mono recording would otherwise only reach the left ear.
   *
   * @returns The new signal path.
   */
  private createChain(): AudioChain {
    const context = new AudioContext();
    const player = new Audio();
    player.loop = true;
    player.onplay = () => this.playing.set(true);
    player.onpause = () => this.playing.set(false);

    const preAmp = new GainNode(context, {
      gain: this.preAmpFactor(),
      channelCount: 2,
      channelCountMode: 'explicit',
    });
    const splitter = new ChannelSplitterNode(context, { numberOfOutputs: 2 });
    const merger = new ChannelMergerNode(context, { numberOfInputs: 2 });
    const { left, right } = this.eqService.filters();
    const gains = this.gains();
    const chain: AudioChain = {
      context,
      player,
      preAmp,
      left: this.createFilters(context, left, gains.left),
      right: this.createFilters(context, right, gains.right),
    };

    context.createMediaElementSource(player).connect(preAmp).connect(splitter);
    [chain.left, chain.right].forEach((filters, ear) => {
      splitter.connect(filters[0], ear);
      filters.slice(1).forEach((filter, i) => filters[i].connect(filter));
      filters[filters.length - 1].connect(merger, 0, ear);
    });
    merger.connect(context.destination);

    this.chain.set(chain);
    return chain;
  }

  /**
   * Creates one peaking filter per frequency; they still have to be connected.
   *
   * @param context - The audio context the filters belong to.
   * @param configs - Frequency and width of each filter.
   * @param gainsDb - Gain of each filter in dB.
   * @returns The filters in the same order.
   */
  private createFilters(
    context: AudioContext,
    configs: FilterConfig[],
    gainsDb: number[],
  ): BiquadFilterNode[] {
    return configs.map(
      ({ frequency, qFactor }, i) =>
        new BiquadFilterNode(context, { type: 'peaking', frequency, Q: qFactor, gain: gainsDb[i] }),
    );
  }
}

import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { environment } from '../../../../../environments/environment';
import { AbPlayback } from '../../../../core/services/ab-playback';
import { EqCalc } from '../../../../core/services/eq-calc';
import { Track } from '../../../../models/interfaces';
import { EXAMPLE_AUDIOGRAMS } from './example-audiograms';
import { TRACKS } from './tracks';

/** Key row of the device panel: plays a recording and switches between the original and the corrected sound. */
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

  /** The recordings to choose from. */
  protected readonly tracks = TRACKS;

  /** The hearing losses to choose from in the public demo. */
  protected readonly examples = EXAMPLE_AUDIOGRAMS;

  /** The selected recording. */
  protected readonly track = signal(TRACKS[0]);

  /** The example both ears currently match; none as soon as a value is changed by hand. */
  protected readonly activeExample = computed(() => {
    const ears = [this.eqService.leftEarDb(), this.eqService.rightEarDb()];
    return this.examples.find(({ thresholds }) =>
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
   * Selects a recording. If one is already playing, the new one takes over right away.
   *
   * @param track - One of `TRACKS`.
   */
  selectTrack(track: Track): void {
    this.track.set(track);
    if (this.playback.playing()) this.playback.play(track.file);
  }
}

import { Component, computed, inject } from '@angular/core';
import { EqCalc } from '../../../../core/services/eq-calc';

/** Worst threshold an audiogram shows, in dB HL; a band shines at full strength there. */
const WORST_THRESHOLD_DB = 120;

/**
 * Light behind the device panel where the particle wave has no room: one beam per band and ear
 * that reaches further out and shines brighter the larger the hearing loss in that band.
 */
@Component({
  selector: 'app-ambient-light',
  imports: [],
  templateUrl: './ambient-light.html',
  styleUrl: './ambient-light.scss',
  host: { 'aria-hidden': 'true' },
})
export class AmbientLight {
  private readonly eqService = inject(EqCalc);

  /**
   * Both ears with the strength of each band, from 0 at normal hearing to 1 at the worst threshold.
   * Only the ear being edited is lit, or both while they are linked.
   */
  protected readonly ears = computed(() => {
    const linked = this.eqService.earsLinked();
    const active = this.eqService.activeChannel();
    const strengths = (thresholds: number[]) =>
      thresholds.map((db) => Math.min(1, Math.max(0, db / WORST_THRESHOLD_DB)));

    return [
      { ear: 'right', lit: linked || active === 'right', bands: strengths(this.eqService.rightEarDb()) },
      { ear: 'left', lit: linked || active === 'left', bands: strengths(this.eqService.leftEarDb()) },
    ];
  });
}

import { Component, computed, inject } from '@angular/core';
import { MAX_GAIN_DB } from '../../../../core/calculations/nal-r';
import { calculatePreAmp } from '../../../../core/calculations/pre-amp';
import { EqCalc, VOLUME_WARNING_GAIN_DB } from '../../../../core/services/eq-calc';

/** The lowest pre-amp the export can contain: the gain cap plus the headroom, i.e. full scale. */
const LOWEST_PRE_AMP_DB = calculatePreAmp([MAX_GAIN_DB]);

/** The pre-amp from which on people should start quiet: where the marked zone of the scale begins. */
const START_QUIET_PRE_AMP_DB = calculatePreAmp([VOLUME_WARNING_GAIN_DB]);

/** How far the needle swings to each side of 12 o'clock, in degrees. */
const SWEEP_EDGE_DEG = 45;

/** The values printed on the scale, in dB. */
const SCALE_DB = [0, -5, -10, -15, -20];

/**
 * Turns a pre-amp into a needle angle: 0 dB at the left end of the scale, full scale at the right end.
 *
 * @param db - The pre-amp in dB.
 * @returns The angle in degrees from 12 o'clock.
 */
function toNeedleAngle(db: number): number {
  return -SWEEP_EDGE_DEG + (db / LOWEST_PRE_AMP_DB) * 2 * SWEEP_EDGE_DEG;
}

/** Status meter on the device panel: the exported pre-amp as a VU meter with a "start quiet" lamp for strong boosts. */
@Component({
  selector: 'app-panel-status',
  imports: [],
  templateUrl: './panel-status.html',
  styleUrl: './panel-status.scss',
})
export class PanelStatus {
  /** Source of the pre-amp and the volume hint. */
  protected readonly eqService = inject(EqCalc);

  /** The pre-amp of the current export in dB. */
  protected readonly preAmp = computed(() => this.eqService.exportConfig().preAmp);

  /** The lowest possible pre-amp, the meter's full scale. */
  protected readonly lowestPreAmp = LOWEST_PRE_AMP_DB;

  /** The printed scale values with the angle each one sits at. */
  protected readonly scale = SCALE_DB.map((db) => ({ db, angle: toNeedleAngle(db) }));

  /** Where the "start quiet" zone begins, in percent of the scale arc. */
  protected readonly startQuietShare = (START_QUIET_PRE_AMP_DB / LOWEST_PRE_AMP_DB) * 100;

  /** The needle angle for the current pre-amp. */
  protected readonly needleAngle = computed(() => toNeedleAngle(this.preAmp()));
}

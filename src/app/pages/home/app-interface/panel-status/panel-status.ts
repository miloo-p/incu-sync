import { Component, computed, inject } from '@angular/core';
import { MAX_GAIN_DB } from '../../../../core/calculations/pogo';
import { calculatePreAmp } from '../../../../core/calculations/pre-amp';
import { EqCalc } from '../../../../core/services/eq-calc';

/** The lowest pre-amp the export can contain: the gain cap plus the headroom, i.e. a full meter. */
const LOWEST_PRE_AMP_DB = calculatePreAmp([MAX_GAIN_DB]);

/** Number of LED segments in the pre-amp meter. */
const METER_SEGMENTS = 10;

/** Status row on the device panel: the exported pre-amp as an LED meter and a warning LED for strong boosts. */
@Component({
  selector: 'app-panel-status',
  imports: [],
  templateUrl: './panel-status.html',
  styleUrl: './panel-status.scss',
})
export class PanelStatus {
  /** Source of the pre-amp and the volume warning. */
  protected readonly eqService = inject(EqCalc);

  /** The pre-amp of the current export in dB. */
  protected readonly preAmp = computed(() => this.eqService.exportConfig().preAmp);

  /** The lowest possible pre-amp, the meter's full scale. */
  protected readonly lowestPreAmp = LOWEST_PRE_AMP_DB;

  /** Index of every meter segment, from left to right. */
  protected readonly segments = Array.from({ length: METER_SEGMENTS }, (_, i) => i);

  /** How many segments light up: in proportion to how far the pre-amp lowers the level. */
  protected readonly litSegments = computed(() =>
    Math.round((this.preAmp() / LOWEST_PRE_AMP_DB) * METER_SEGMENTS),
  );
}

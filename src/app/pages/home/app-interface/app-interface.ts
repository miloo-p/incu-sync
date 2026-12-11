import { Component, computed, HostListener, inject } from '@angular/core';
import { combinedGainDb } from '../../../core/calculations/filter-curve';
import { buildEqualizerConfiguration } from '../../../core/generators/equalizer-apo';
import { EqCalc } from '../../../core/services/eq-calc';
import { Export } from '../../../core/services/export';
import { ExportBtn } from '../../../shared/components/export-btn/export-btn';
import { AdaptationKnob } from './adaptation-knob/adaptation-knob';
import { PanelStatus } from './panel-status/panel-status';
import { RotateHint } from './rotate-hint/rotate-hint';

@Component({
  selector: 'app-app-interface',
  standalone: true,
  imports: [AdaptationKnob, ExportBtn, PanelStatus, RotateHint],
  templateUrl: './app-interface.html',
  styleUrl: './app-interface.scss',
})
export class AppInterface {
  eqService = inject(EqCalc);
  exportService = inject(Export);

  private readonly svgWidth = 700;
  private readonly svgHeight = 400;
  private readonly paddingX = 50;
  private readonly paddingY = 40;

  /** Best threshold an audiogram shows, in dB HL: better than average hearing. */
  protected readonly minDb = -10;

  /** Worst threshold an audiogram shows, in dB HL. */
  protected readonly maxDb = 120;

  draggingIndex: number | null = null;

  /** Points per octave the EQ curve is sampled at; enough to show the rounded Q shape between the bands. */
  private readonly curveStepsPerOctave = 16;

  /**
   * The EQ curve of the active ear as SVG geometry, drawn behind the audiogram on the same dB scale.
   * Its rounded slopes come from the Q of the peaking filters.
   */
  protected readonly eqCurve = computed(() => {
    const filters = this.eqService.activeEarFilters();
    const octaves = this.eqService.frequencies.length - 1;
    const lowestFrequency = this.eqService.frequencies[0];
    const points: string[] = [];

    for (let step = 0; step <= octaves * this.curveStepsPerOctave; step++) {
      const octave = step / this.curveStepsPerOctave;
      const gain = combinedGainDb(filters, lowestFrequency * 2 ** octave);
      points.push(`${this.getXPosition(octave)},${this.getYPosition(gain)}`);
    }

    const baseline = this.getYPosition(0);
    return {
      line: points.join(' '),
      area: `M ${this.getXPosition(0)},${baseline} L ${points.join(' L ')} L ${this.getXPosition(octaves)},${baseline} Z`,
    };
  });

  getXPosition(index: number): number {
    const usableWidth = this.svgWidth - this.paddingX * 2;
    const step = usableWidth / (this.eqService.frequencies.length - 1);
    return this.paddingX + index * step;
  }

  getYPosition(dbValue: number): number {
    const usableHeight = this.svgHeight - this.paddingY * 2;
    const percentage = (dbValue - this.minDb) / (this.maxDb - this.minDb);
    return this.paddingY + percentage * usableHeight;
  }

  /**
   * Formats a band's gain for the readout below its input, rounded like in the export.
   *
   * @param gain - Gain in dB, 0 or higher.
   * @returns E.g. `+27.5`, or `0` if the band isn't boosted.
   */
  formatGain(gain: number): string {
    const rounded = Number(gain.toFixed(1));
    return rounded > 0 ? `+${rounded}` : '0';
  }

  getPolylinePoints(dbArray: number[]): string {
    return dbArray
      .map((db, index) => {
        const x = this.getXPosition(index);
        const y = this.getYPosition(db);
        return `${x},${y}`;
      })
      .join(' ');
  }

  onInputChange(index: number, event: Event) {
    const inputElement = event.target as HTMLInputElement;
    let value = parseInt(inputElement.value, 10);

    if (isNaN(value)) value = 0;
    if (value < this.minDb) value = this.minDb;
    if (value > this.maxDb) value = this.maxDb;

    this.eqService.updateValue(index, value);
  }

  /**
   * Selects one ear for editing. While both ears are linked, pressing one of them unlinks them,
   * so the pressed key is the only one left active.
   *
   * @param channel - The ear whose key was pressed.
   */
  selectEar(channel: 'right' | 'left'): void {
    if (this.eqService.earsLinked()) this.eqService.setEarsLinked(false);
    this.eqService.setChannel(channel);
  }

  /**
   * Links or unlinks both ears when the switch is flipped.
   *
   * @param event - The change event of the switch.
   */
  onEarLinkChange(event: Event): void {
    const switchElement = event.target as HTMLInputElement;
    this.eqService.setEarsLinked(switchElement.checked);
  }

  startDrag(event: MouseEvent, index: number) {
    event.preventDefault();
    this.draggingIndex = index;
  }

  @HostListener('window:mousemove', ['$event'])
  onDrag(event: MouseEvent) {
    if (this.draggingIndex === null) return;

    const svgElement = document.querySelector('.audiogram-svg') as SVGSVGElement;
    if (!svgElement) return;

    const rect = svgElement.getBoundingClientRect();
    const screenPercentageY = (event.clientY - rect.top) / rect.height;
    const viewBoxY = screenPercentageY * this.svgHeight;

    const usableHeight = this.svgHeight - this.paddingY * 2;
    const dbPercentage = (viewBoxY - this.paddingY) / usableHeight;

    let dbValue = Math.round(this.minDb + dbPercentage * (this.maxDb - this.minDb));
    dbValue = Math.max(this.minDb, Math.min(this.maxDb, dbValue));

    this.eqService.updateValue(this.draggingIndex, dbValue);
  }

  @HostListener('window:mouseup')
  stopDrag() {
    this.draggingIndex = null;
  }

  /** Generates the Equalizer APO config and downloads it as `config.txt`. */
  configDownload() {
    const configText = buildEqualizerConfiguration(this.eqService.exportConfig());
    const filename = 'config.txt';
    this.exportService.download(configText, filename);
  }
}

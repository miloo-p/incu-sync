import { TestBed } from '@angular/core/testing';

import { combinedGainDb } from '../calculations/filter-curve';
import { EqCalc } from './eq-calc';

describe('EqCalc', () => {
  let service: EqCalc;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(EqCalc);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('updates only the active ear and gives it a new array', () => {
    // Vorbereiten
    const leftBefore = service.leftEarDb();
    service.setChannel('left');

    // Ausführen
    service.updateValue(2, 40);

    // Prüfen
    expect(service.leftEarDb()).toEqual([0, 0, 40, 0, 0, 0, 0]);
    expect(service.leftEarDb()).not.toBe(leftBefore);
    expect(service.rightEarDb()).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });

  it('copies the active ear to the other ear when both ears get linked', () => {
    // Vorbereiten
    service.updateValue(2, 40);
    service.updateValue(5, 60);

    // Ausführen
    service.setEarsLinked(true);

    // Prüfen
    expect(service.leftEarDb()).toEqual([0, 0, 40, 0, 0, 60, 0]);
  });

  it('keeps linked ears in sync until they are unlinked', () => {
    // Vorbereiten
    service.setEarsLinked(true);

    // Ausführen
    service.updateValue(0, 10);
    service.setEarsLinked(false);
    service.updateValue(1, 30);

    // Prüfen
    expect(service.rightEarDb()).toEqual([10, 30, 0, 0, 0, 0, 0]);
    expect(service.leftEarDb()).toEqual([10, 0, 0, 0, 0, 0, 0]);
  });

  it('does not offer linking when an empty ear would wipe the other one', () => {
    // Vorbereiten
    const bothEmpty = service.canLinkEars();
    service.updateValue(4, 30);

    // Ausführen
    service.setChannel('left');

    // Prüfen
    expect(bothEmpty).toBe(true);
    expect(service.canLinkEars()).toBe(false);
  });

  it('knows when an ear has a hearing loss', () => {
    // Vorbereiten
    const before = service.hasHearingLoss();
    service.setChannel('left');

    // Ausführen
    service.updateValue(6, 10);

    // Prüfen
    expect(before).toBe(false);
    expect(service.hasHearingLoss()).toBe(true);
  });

  it('counts a loss above 60 dB HL as 60, also in the average', () => {
    // Vorbereiten
    service.rightEarDb.set([0, 0, 60, 0, 60, 60, 0]);
    const at60 = service.activeEarTargets();

    // Ausführen
    service.rightEarDb.set([0, 0, 90, 0, 90, 90, 0]);

    // Prüfen
    expect(service.activeEarTargets()).toEqual(at60);
  });

  it('reports the 60 dB limit and a skipped 8 kHz band of either ear', () => {
    // Vorbereiten
    service.updateValue(5, 59);
    const below = service.reachesLossLimit();
    service.setChannel('left');

    // Ausführen
    service.updateValue(6, 69);
    const at69 = [service.reachesLossLimit(), service.skips8k()];
    service.updateValue(6, 70);

    // Prüfen
    expect(below).toBe(false);
    expect(at69).toEqual([true, false]);
    expect(service.skips8k()).toBe(true);
  });

  it('warns about the volume from a gain of 15 dB on', () => {
    // Ausführen: 38 dB HL at 1 kHz → 14.7 dB
    service.updateValue(3, 38);
    const below15 = service.needsVolumeWarning();
    // 39 dB HL → 15.04 dB
    service.updateValue(3, 39);
    const above15 = service.needsVolumeWarning();

    // Prüfen
    expect(below15).toBe(false);
    expect(above15).toBe(true);
  });

  it('scales every gain and the pre-amp by the acclimatization level', () => {
    // Vorbereiten
    service.updateValue(4, 55);

    // Ausführen
    service.setAcclimatization(0.4);

    // Prüfen
    expect(service.activeEarTargets()[4].gain).toBeCloseTo(7.52);
    expect(service.exportConfig().preAmp).toBe(-9);
    expect(service.exportConfig().rightEar[4].gain).toBeCloseTo(7.52);
  });

  it('gives the NAL-R gain of the active ear for every band', () => {
    // Vorbereiten
    service.rightEarDb.set([10, 10, 20, 30, 45, 60, 0]);

    // Ausführen
    const right = service.activeEarTargets().map((target) => Number(target.gain.toFixed(2)));
    service.setChannel('left');
    const left = service.activeEarTargets().map((target) => target.gain);

    // Prüfen
    expect(right).toEqual([0, 0, 2.95, 15.05, 17.7, 20, 0]);
    expect(left).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });

  it('gives the peaking filters of the active ear for the EQ curve', () => {
    // Vorbereiten
    service.updateValue(3, 40);

    // Ausführen
    const right = service.activeEarFilters();
    service.setChannel('left');
    const left = service.activeEarFilters();

    // Prüfen
    expect(combinedGainDb(right, 1000)).toBeCloseTo(15.4, 1);
    expect(right.every((filter) => filter.qFactor === 1.41)).toBe(true);
    expect(combinedGainDb(left, 1000)).toBeCloseTo(0, 1);
  });

  it('recalculates the export config when the audiogram changes', () => {
    // Vorbereiten
    const before = service.exportConfig();

    // Ausführen
    service.updateValue(3, 40);
    const after = service.exportConfig();

    // Prüfen
    expect(before.preAmp).toBe(-1);
    expect(after.preAmp).toBe(-17);
    expect(after.rightEar[3].gain).toBeCloseTo(15.4);
    expect(after.leftEar.every((filter) => filter.gain === 0)).toBe(true);
    expect(before.volumeWarning).toBe(false);
    expect(after.volumeWarning).toBe(true);
  });
});

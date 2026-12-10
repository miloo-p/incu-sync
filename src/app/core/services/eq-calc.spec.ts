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

  it('warns about the volume from a gain of 20 dB on', () => {
    // Ausführen: 38 dB HL at 1 kHz → POGO 19 dB
    service.updateValue(3, 38);
    const at19 = service.needsVolumeWarning();
    // 40 dB HL → POGO 20 dB
    service.updateValue(3, 40);
    const at20 = service.needsVolumeWarning();

    // Prüfen
    expect(at19).toBe(false);
    expect(at20).toBe(true);
  });

  it('scales every POGO gain and the pre-amp by the acclimatization level', () => {
    // Vorbereiten
    service.updateValue(4, 55);

    // Ausführen
    service.setAcclimatization(0.4);

    // Prüfen
    expect(service.activeEarTargets()[4].gain).toBeCloseTo(11);
    expect(service.exportConfig().preAmp).toBe(-12);
    expect(service.exportConfig().rightEar[4].gain).toBeCloseTo(11);
  });

  it('gives the POGO gain of the active ear for every band', () => {
    // Vorbereiten
    service.updateValue(4, 55);

    // Ausführen
    const right = service.activeEarTargets().map((target) => target.gain);
    service.setChannel('left');
    const left = service.activeEarTargets().map((target) => target.gain);

    // Prüfen
    expect(right).toEqual([0, 0, 0, 0, 27.5, 0, 0]);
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
    expect(combinedGainDb(right, 1000)).toBeCloseTo(20, 1);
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
    expect(after.preAmp).toBe(-21);
    expect(after.rightEar[3].gain).toBe(20);
    expect(after.leftEar.every((filter) => filter.gain === 0)).toBe(true);
    expect(before.volumeWarning).toBe(false);
    expect(after.volumeWarning).toBe(true); // 20 dB gain reaches the warning
  });
});

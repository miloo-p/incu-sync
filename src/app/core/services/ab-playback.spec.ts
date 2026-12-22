import { TestBed } from '@angular/core/testing';

import { AbPlayback } from './ab-playback';
import { EqCalc } from './eq-calc';

describe('AbPlayback', () => {
  let service: AbPlayback;
  let eqService: EqCalc;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AbPlayback);
    eqService = TestBed.inject(EqCalc);
  });

  it('uses the filters of each ear for the corrected sound', () => {
    // Vorbereiten
    eqService.updateValue(3, 40);

    // Ausführen
    const { left, right } = service.gains();

    // Prüfen
    expect(right).toEqual(eqService.filters().right.map((filter) => filter.gain));
    expect(right[3]).toBeGreaterThan(10);
    expect(left).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });

  it('sets every filter to 0 dB for the original', () => {
    // Vorbereiten
    eqService.setBothEars([19, 19, 28, 40, 52, 58, 63]);

    // Ausführen
    service.corrected.set(false);

    // Prüfen
    expect(service.gains()).toEqual({
      left: [0, 0, 0, 0, 0, 0, 0],
      right: [0, 0, 0, 0, 0, 0, 0],
    });
  });
});

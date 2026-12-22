import { calculateNalRGain } from './nal-r';

describe('calculateNalRGain', () => {
  it('matches a NAL-R example calculated by hand', () => {
    // Vorbereiten
    const averageLossDb = (20 + 30 + 45) / 3;

    // Ausführen
    const at500 = calculateNalRGain(500, 20, averageLossDb);
    const at1000 = calculateNalRGain(1000, 30, averageLossDb);
    const at2000 = calculateNalRGain(2000, 45, averageLossDb);
    const at4000 = calculateNalRGain(4000, 50, averageLossDb);

    // Prüfen
    expect(at500).toBeCloseTo(2.95);
    expect(at1000).toBeCloseTo(15.05);
    expect(at2000).toBeCloseTo(17.7);
    expect(at4000).toBeCloseTo(18.25);
  });

  it('never boosts 125 Hz or a frequency without a loss', () => {
    // Ausführen
    const at125 = calculateNalRGain(125, 60, 60);
    const withoutLoss = calculateNalRGain(1000, 0, 30);

    // Prüfen
    expect(at125).toBe(0);
    expect(withoutLoss).toBe(0);
  });

  it('boosts 8 kHz only below 70 dB HL', () => {
    // Ausführen
    const at69 = calculateNalRGain(8000, 69, 30);
    const at70 = calculateNalRGain(8000, 70, 30);

    // Prüfen
    expect(at69).toBe(20);
    expect(at70).toBe(0);
  });

  it('counts a loss above 60 dB HL as 60', () => {
    // Ausführen
    const at60 = calculateNalRGain(2000, 60, 10);
    const at90 = calculateNalRGain(2000, 90, 10);

    // Prüfen
    expect(at60).toBeCloseTo(19.1);
    expect(at90).toBe(at60);
  });

  it('never returns a negative gain', () => {
    // Ausführen
    const result = calculateNalRGain(250, 10, 10);

    // Prüfen
    expect(result).toBe(0);
  });

  it('caps the gain at 20 dB', () => {
    // Ausführen
    const result = calculateNalRGain(4000, 120, 60);

    // Prüfen
    expect(result).toBe(20);
  });
});

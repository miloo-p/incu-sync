import { calculatePogoGain } from './pogo';

describe('calculatePogoGain', () => {
  it('matches the POGO examples', () => {
    // Ausführen
    const at250 = calculatePogoGain(250, 15);
    const at500 = calculatePogoGain(500, 30);
    const at1000 = calculatePogoGain(1000, 15);
    const at4000 = calculatePogoGain(4000, 40);

    // Prüfen
    expect(at250).toBe(0);
    expect(at500).toBe(10);
    expect(at1000).toBe(7.5);
    expect(at4000).toBe(20);
  });

  it('subtracts 10 dB at 125 Hz like at 250 Hz', () => {
    // Ausführen
    const result = calculatePogoGain(125, 40);

    // Prüfen
    expect(result).toBe(10);
  });

  it('never returns a negative gain', () => {
    // Ausführen
    const result = calculatePogoGain(125, 0);

    // Prüfen
    expect(result).toBe(0);
  });

  it('caps the gain at 30 dB', () => {
    // Ausführen
    const result = calculatePogoGain(4000, 120);

    // Prüfen
    expect(result).toBe(30);
  });
});

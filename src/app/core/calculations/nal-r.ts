/**
 * NAL-R corrections in dB, by frequency in Hz (Byrne & Dillon 1986).
 * NAL-R ends at 6000 Hz; using its -2 dB at 8000 Hz too is our own assumption.
 */
const CORRECTION_DB: Record<number, number> = {
  250: -17,
  500: -8,
  1000: 1,
  2000: -1,
  4000: -2,
  8000: -2,
};

/** Largest boost per frequency in dB. A stronger one could get too loud once people turn the volume up. */
export const MAX_GAIN_DB = 20;

/**
 * Calculates the boost for one frequency with the NAL-R formula: a share of the average loss,
 * a share of the loss at this frequency, and a fixed correction.
 * 125 Hz and frequencies without a loss are never boosted.
 *
 * @param frequency - Frequency in Hz.
 * @param hearingLossDb - Hearing threshold at this frequency in dB HL (air conduction).
 * @param averageLossDb - Average threshold of the same ear at 500, 1000 and 2000 Hz in dB HL.
 * @returns The gain in dB, between 0 and `MAX_GAIN_DB`.
 */
export function calculateNalRGain(
  frequency: number,
  hearingLossDb: number,
  averageLossDb: number,
): number {
  if (frequency === 125 || hearingLossDb <= 0) return 0;

  const gain = 0.15 * averageLossDb + 0.31 * hearingLossDb + CORRECTION_DB[frequency];
  return Math.min(MAX_GAIN_DB, Math.max(0, gain));
}

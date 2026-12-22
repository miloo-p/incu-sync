import { ExampleAudiogram } from '../../../../models/interfaces';

/**
 * Typical hearing losses for the public demo, from mild to strong; all of them affect the highs most.
 * The values are the mild, moderate and moderate-severe audiograms of the Clarity project
 * (hearing aid research, `clarity/utils/audiogram.py`), limited to our 7 frequencies.
 */
export const EXAMPLE_AUDIOGRAMS: ExampleAudiogram[] = [
  { name: 'Mild', thresholds: [5, 10, 15, 19, 25, 31, 38] },
  { name: 'Moderate', thresholds: [15, 20, 20, 25, 35, 45, 55] },
  { name: 'Strong', thresholds: [19, 19, 28, 40, 52, 58, 63] },
];

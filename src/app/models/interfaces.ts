/** Content of a single card in the features section. */
export interface FeatureItem {
  title: string;
  description: string;
  imagePath: string;
}

/** One question of the FAQ that folds out to show its answer. */
export interface FaqEntry {
  question: string;
  answer: string;
  /** Instructions shown as a numbered list below the answer. */
  steps?: string[];
}

/**
 * One point of the EQ curve. The Equalizer APO export writes it as a `frequency gain` pair
 * in the `GraphicEQ:` line; `qFactor` is only needed when it is used as a peaking filter (A/B player).
 */
export interface FilterConfig {
  /** Frequency given as Hz */
  frequency: number;
  /** Gain given as dB */
  gain: number;
  /** Width of the filter. Higher values = narrower band. */
  qFactor: number;
}

/** Everything needed to generate an Equalizer APO config: shared pre-amp plus filters per ear. */
export interface ExportConfig {
  /** Pre-amp in dB, shared by both ears. Always negative: it lowers the overall level so the boosting filters can't clip. */
  preAmp: number;
  /** True if the boost is strong enough that the export should carry a volume warning. */
  volumeWarning: boolean;
  /** Curve points for the left ear, sorted by frequency. Together they form its `GraphicEQ:` line. */
  leftEar: FilterConfig[];
  /** Curve points for the right ear, sorted by frequency. Together they form its `GraphicEQ:` line. */
  rightEar: FilterConfig[];
}

/** A recording the A/B player can play. */
export interface Track {
  /** Label of its key. */
  name: string;
  /** Path of the audio file, relative to the page. */
  file: string;
}

/** A typical hearing loss that can be loaded with one key. */
export interface ExampleAudiogram {
  /** Label of its key. */
  name: string;
  /** Thresholds in dB HL for both ears, one per entry in `EqCalc.frequencies`. */
  thresholds: number[];
}

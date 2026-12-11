import { Component, computed, inject } from '@angular/core';
import { EqCalc } from '../../../../core/services/eq-calc';

/** What the ear keys can select: one ear for editing, or both ears linked. */
type EarChoice = 'right' | 'both' | 'left';

/** The three interlocked keys from left to right; the suffix is hidden on small screens. */
const OPTIONS: readonly { choice: EarChoice; name: string; suffix: string }[] = [
  { choice: 'right', name: 'Right', suffix: ' ear' },
  { choice: 'both', name: 'Both', suffix: ' ears' },
  { choice: 'left', name: 'Left', suffix: ' ear' },
];

/** Top row of the device panel: interlocked keys for right ear, both ears and left ear, with a signal lamp per ear. */
@Component({
  selector: 'app-channel-toggle',
  imports: [],
  templateUrl: './channel-toggle.html',
  styleUrl: './channel-toggle.scss',
})
export class ChannelToggle {
  /** Holds which ear is active and whether both ears are linked. */
  protected readonly eqService = inject(EqCalc);

  /** The keys in panel order. */
  protected readonly options = OPTIONS;

  /** The key that is pressed in: "both" while the ears are linked, otherwise the active ear. */
  protected readonly choice = computed<EarChoice>(() =>
    this.eqService.earsLinked() ? 'both' : this.eqService.activeChannel(),
  );

  /**
   * Presses one key. "Both" links the ears and copies the active ear to the other one;
   * a single ear unlinks them and becomes the ear that is edited.
   *
   * @param choice - The key that was pressed.
   */
  select(choice: EarChoice): void {
    if (choice === 'both') {
      this.eqService.setEarsLinked(true);
      return;
    }
    this.eqService.setEarsLinked(false);
    this.eqService.setChannel(choice);
  }
}

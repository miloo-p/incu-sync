import { Component, signal } from '@angular/core';

/**
 * Overlay on the device panel that asks phone users in portrait to turn their phone sideways,
 * because the audiogram editor needs more width. Only visible on small portrait screens.
 */
@Component({
  selector: 'app-rotate-hint',
  imports: [],
  templateUrl: './rotate-hint.html',
  styleUrl: './rotate-hint.scss',
  host: {
    '[class.dismissed]': 'dismissed()',
  },
})
export class RotateHint {
  /** Whether the user chose to use the editor in portrait anyway. */
  protected readonly dismissed = signal(false);
}

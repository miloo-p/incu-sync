import { Component, signal } from '@angular/core';
import { HeroWaves } from './hero-waves/hero-waves';

/** Landing hero with headline, CTA and an animated sound-wave background. */
@Component({
  selector: 'app-hero',
  imports: [HeroWaves],
  templateUrl: './hero.html',
  styleUrl: './hero.scss',
})
export class Hero {
  /** Whether the CTA is hovered or focused; drives the wave highlight and pulse. */
  protected readonly ctaActive = signal(false);

  /**
   * Scrolls the audiogram device into the middle of the screen, so the CTA leads straight to the tool.
   * Scrolls smoothly unless the user prefers reduced motion.
   */
  protected scrollToTool(): void {
    const panel = document.querySelector('app-app-interface .interface-container');
    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    panel?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
  }
}

import { Component, signal } from '@angular/core';

/** The two ways to put the downloaded config.txt in place: copy it in File Explorer or save it from the Configuration Editor. */
type LoadWay = 'explorer' | 'editor';

/** Titles of the setup steps in the order they are done; each one becomes a card. */
const STEP_TITLES = [
  'Install Equalizer APO',
  'Pick your headphones',
  'Load your config.txt',
  "Check it's active",
  'Start quiet',
] as const;

/**
 * Setup guide after the export: five cards from installing Equalizer APO to the first quiet listen.
 * One card is open at a time and shows a real screenshot; the others fold into narrow strips.
 */
@Component({
  selector: 'app-tutorial',
  imports: [],
  templateUrl: './tutorial.html',
  styleUrl: './tutorial.scss',
})
export class Tutorial {
  /** The step titles in card order. */
  protected readonly steps = STEP_TITLES;

  /** Index of the open card. */
  protected readonly openStep = signal(0);

  /** How the config is loaded in step 3; picks the screenshot and the instructions shown there. */
  protected readonly way = signal<LoadWay>('explorer');
}

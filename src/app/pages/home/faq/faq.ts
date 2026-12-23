import { Component, signal } from '@angular/core';
import { GENERAL_ENTRIES, TROUBLESHOOTING_ENTRIES } from './faq-entries';

/** The lists of the FAQ with the name on their key, in the order they are shown. */
const TOPICS = [
  { name: 'General & Tech', entries: GENERAL_ENTRIES },
  { name: 'Troubleshooting', entries: TROUBLESHOOTING_ENTRIES },
];

/**
 * FAQ below the setup guide: two keys switch between general questions and troubleshooting.
 * The texts live in `faq-entries.ts`; this component only picks the list to show.
 * Both lists stay on the page on top of each other, so switching never changes the height.
 */
@Component({
  selector: 'app-faq',
  imports: [],
  templateUrl: './faq.html',
  styleUrl: './faq.scss',
})
export class Faq {
  /** The keys and their lists. */
  protected readonly topics = TOPICS;

  /** The topic of the pressed key. */
  protected readonly topic = signal(TOPICS[0]);
}

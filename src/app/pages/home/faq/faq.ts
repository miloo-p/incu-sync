import { Component, computed, signal } from '@angular/core';
import { GENERAL_ENTRIES, TROUBLESHOOTING_ENTRIES } from './faq-entries';

/** The two lists of the FAQ: questions about IncuSync or help when something goes wrong. */
type FaqTopic = 'general' | 'troubleshooting';

/**
 * FAQ below the setup guide: two keys switch between general questions and troubleshooting.
 * The texts live in `faq-entries.ts`; this component only picks the list to show.
 */
@Component({
  selector: 'app-faq',
  imports: [],
  templateUrl: './faq.html',
  styleUrl: './faq.scss',
})
export class Faq {
  /** The pressed key. */
  protected readonly topic = signal<FaqTopic>('general');

  /** The questions of the pressed key. */
  protected readonly entries = computed(() =>
    this.topic() === 'general' ? GENERAL_ENTRIES : TROUBLESHOOTING_ENTRIES,
  );
}

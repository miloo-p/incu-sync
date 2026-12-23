import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Faq } from './faq';
import { GENERAL_ENTRIES, TROUBLESHOOTING_ENTRIES } from './faq-entries';

describe('Faq', () => {
  let fixture: ComponentFixture<Faq>;
  let element: HTMLElement;

  const keys = () => [...element.querySelectorAll<HTMLButtonElement>('.faq__topic')];
  const visibleList = () => element.querySelector('.faq__list:not(.faq__list--hidden)')!;
  const questions = () =>
    [...visibleList().querySelectorAll('.faq__question')].map((question) => question.textContent);

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Faq],
    }).compileComponents();

    fixture = TestBed.createComponent(Faq);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('starts with the general questions', () => {
    // Prüfen
    expect(keys().map((key) => key.getAttribute('aria-pressed'))).toEqual(['true', 'false']);
    expect(questions()).toEqual(GENERAL_ENTRIES.map((entry) => entry.question));
  });

  it('shows the problems with their steps after pressing Troubleshooting', async () => {
    // Vorbereiten
    const steps = TROUBLESHOOTING_ENTRIES.flatMap((entry) => entry.steps ?? []);

    // Ausführen
    keys()[1].click();
    await fixture.whenStable();

    // Prüfen
    expect(keys().map((key) => key.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
    expect(questions()).toEqual(TROUBLESHOOTING_ENTRIES.map((entry) => entry.question));
    expect(
      [...visibleList().querySelectorAll('.faq__steps li')].map((step) => step.textContent),
    ).toEqual(steps);
  });

  it('keeps an answer open while the other topic is shown', async () => {
    // Vorbereiten
    visibleList().querySelector('details')!.open = true;

    // Ausführen
    keys()[1].click();
    await fixture.whenStable();
    keys()[0].click();
    await fixture.whenStable();

    // Prüfen
    expect(visibleList().querySelector('details')!.open).toBe(true);
  });
});

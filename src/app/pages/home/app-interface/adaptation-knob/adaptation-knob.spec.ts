import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EqCalc } from '../../../../core/services/eq-calc';
import { AdaptationKnob } from './adaptation-knob';

describe('AdaptationKnob', () => {
  let fixture: ComponentFixture<AdaptationKnob>;
  let service: EqCalc;
  let knob: HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdaptationKnob],
    }).compileComponents();

    fixture = TestBed.createComponent(AdaptationKnob);
    service = TestBed.inject(EqCalc);
    await fixture.whenStable();
    knob = fixture.nativeElement.querySelector('[role="slider"]');
  });

  it('turns down by one detent with the arrow key', async () => {
    // Vorbereiten
    const before = knob.getAttribute('aria-valuenow');

    // Ausführen
    knob.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    await fixture.whenStable();

    // Prüfen
    expect(before).toBe('100');
    expect(service.acclimatization()).toBe(0.8);
    expect(knob.getAttribute('aria-valuenow')).toBe('80');
  });

  it('jumps to a level when its mark is clicked', () => {
    // Vorbereiten
    const marks: HTMLElement[] = [...fixture.nativeElement.querySelectorAll('.adaptation-knob__mark')];

    // Ausführen
    marks[0].click();

    // Prüfen
    expect(marks.map((mark) => mark.textContent?.trim())).toEqual(['20', '40', '60', '80', '100']);
    expect(service.acclimatization()).toBe(0.2);
  });
});

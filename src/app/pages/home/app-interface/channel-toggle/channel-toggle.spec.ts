import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EqCalc } from '../../../../core/services/eq-calc';
import { ChannelToggle } from './channel-toggle';

describe('ChannelToggle', () => {
  let fixture: ComponentFixture<ChannelToggle>;
  let service: EqCalc;
  let element: HTMLElement;

  const keys = (): HTMLElement[] => [...element.querySelectorAll<HTMLElement>('.channel-toggle__option')];
  const pressed = () => keys().map((key) => key.getAttribute('aria-pressed'));
  const litLamps = () => element.querySelectorAll('.channel-toggle__lamp--on').length;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChannelToggle],
    }).compileComponents();

    fixture = TestBed.createComponent(ChannelToggle);
    service = TestBed.inject(EqCalc);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('links both ears with the middle key and lights both lamps', async () => {
    // Vorbereiten
    service.updateValue(0, 40);
    await fixture.whenStable();

    // Ausführen
    keys()[1].click();
    await fixture.whenStable();

    // Prüfen
    expect(service.earsLinked()).toBe(true);
    expect(service.leftEarDb()[0]).toBe(40);
    expect(pressed()).toEqual(['false', 'true', 'false']);
    expect(litLamps()).toBe(2);
  });

  it('unlinks the ears when a single ear is pressed', async () => {
    // Vorbereiten
    service.setEarsLinked(true);
    await fixture.whenStable();

    // Ausführen
    keys()[2].click();
    await fixture.whenStable();

    // Prüfen
    expect(service.earsLinked()).toBe(false);
    expect(service.activeChannel()).toBe('left');
    expect(pressed()).toEqual(['false', 'false', 'true']);
    expect(litLamps()).toBe(1);
  });
});

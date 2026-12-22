import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EqCalc } from '../../../../core/services/eq-calc';
import { PanelStatus } from './panel-status';

describe('PanelStatus', () => {
  let fixture: ComponentFixture<PanelStatus>;
  let service: EqCalc;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PanelStatus],
    }).compileComponents();

    fixture = TestBed.createComponent(PanelStatus);
    service = TestBed.inject(EqCalc);
    await fixture.whenStable();
  });

  it('shows the pre-amp and lights the start quiet lamp from 15 dB gain on', async () => {
    // Vorbereiten
    const element: HTMLElement = fixture.nativeElement;
    const ledBefore = element.querySelector('.panel-status__led--on');

    // Ausführen
    service.updateValue(3, 40);
    await fixture.whenStable();

    // Prüfen
    expect(ledBefore).toBeNull();
    expect(element.querySelector('.panel-status__meter .panel-status__readout')?.textContent?.trim()).toBe(
      '-17 dB',
    );
    expect(element.querySelector('.panel-status__led--on')).not.toBeNull();
  });

  it('swings the needle in proportion to the lowest possible pre-amp', async () => {
    // Vorbereiten
    const element: HTMLElement = fixture.nativeElement;
    const angle = () =>
      parseFloat(
        element.querySelector<SVGElement>('.panel-status__needle')?.style.getPropertyValue('--angle') ?? '',
      );

    // Ausführen
    service.updateValue(3, 40);
    await fixture.whenStable();
    const atMinus17 = angle();
    service.updateValue(4, 60);
    service.updateValue(5, 60);
    await fixture.whenStable();

    // Prüfen
    expect(atMinus17).toBeCloseTo(27.86, 1);
    expect(angle()).toBe(45);
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EqCalc } from '../../../core/services/eq-calc';
import { AppInterface } from './app-interface';

describe('AppInterface', () => {
  let component: AppInterface;
  let fixture: ComponentFixture<AppInterface>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppInterface],
    }).compileComponents();

    fixture = TestBed.createComponent(AppInterface);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('accepts thresholds down to -10 dB HL and clamps lower ones', () => {
    // Vorbereiten
    const service = TestBed.inject(EqCalc);
    const inputs: HTMLInputElement[] = [...fixture.nativeElement.querySelectorAll('.manual-input-grid input')];

    // Ausführen
    inputs[0].value = '-5';
    inputs[0].dispatchEvent(new Event('input'));
    inputs[1].value = '-25';
    inputs[1].dispatchEvent(new Event('input'));

    // Prüfen
    expect(service.rightEarDb().slice(0, 2)).toEqual([-5, -10]);
  });

  it('shows the gain of every band below its input', async () => {
    // Vorbereiten
    const service = TestBed.inject(EqCalc);

    // Ausführen
    service.updateValue(4, 55);
    await fixture.whenStable();

    // Prüfen
    const gains = [...fixture.nativeElement.querySelectorAll('.input-column__gain')].map(
      (gain: HTMLElement) => gain.textContent?.trim(),
    );
    expect(gains).toEqual(['0', '0', '0', '0', '+27.5', '0', '0']);
  });
});

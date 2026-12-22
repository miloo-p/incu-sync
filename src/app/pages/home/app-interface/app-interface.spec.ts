import { ComponentFixture, TestBed } from '@angular/core/testing';

import { environment } from '../../../../environments/environment';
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
    expect(gains).toEqual(['0', '0', '0', '0', '+18.8', '0', '0']);
  });

  it('allows the export and shows the volume warning in development', async () => {
    // Vorbereiten
    const element: HTMLElement = fixture.nativeElement;

    // Ausführen
    TestBed.inject(EqCalc).updateValue(4, 55);
    await fixture.whenStable();

    // Prüfen
    expect(element.querySelector<HTMLButtonElement>('.btn-export')?.disabled).toBe(false);
    expect(element.querySelector('.export-container__warning')).toBeTruthy();
    expect(element.querySelector('.export-container__demo')).toBeNull();
  });

  it('keeps the export on above 60 dB HL and says that it counts as 60', async () => {
    // Vorbereiten
    const element: HTMLElement = fixture.nativeElement;

    // Ausführen
    TestBed.inject(EqCalc).updateValue(5, 80);
    await fixture.whenStable();

    // Prüfen
    expect(element.querySelector<HTMLButtonElement>('.btn-export')?.disabled).toBe(false);
    expect(element.querySelector('[role="status"]')?.textContent).toContain('above 60 dB HL as 60');
  });

  describe('in the public demo', () => {
    beforeEach(() => {
      environment.exportEnabled = false;
    });

    afterEach(() => {
      environment.exportEnabled = true;
    });

    it('keeps the export off despite entered values and explains why', async () => {
      // Vorbereiten
      const demo = TestBed.createComponent(AppInterface);
      const element: HTMLElement = demo.nativeElement;

      // Ausführen
      TestBed.inject(EqCalc).updateValue(4, 55);
      await demo.whenStable();

      // Prüfen
      expect(element.querySelector<HTMLButtonElement>('.btn-export')?.disabled).toBe(true);
      expect(element.querySelector('details')?.open).toBe(false);
      expect(element.querySelector('details')?.textContent).toContain('medical device');
      expect(element.querySelector('.export-container__warning')).toBeNull();
    });

    it('shows the same example file whatever is entered', async () => {
      // Vorbereiten
      const demo = TestBed.createComponent(AppInterface);

      // Ausführen
      TestBed.inject(EqCalc).updateValue(4, 55);
      await demo.whenStable();

      // Prüfen
      const text: string = demo.nativeElement.querySelector('pre').textContent;
      const lines = text.replaceAll('\u00a0', ' ').trim().split('\n');
      expect(lines).toEqual([
        'Preamp: -10 dB',
        'Channel: L',
        'GraphicEQ: 125 0; 250 0; 500 0; 1000 8.2; 2000 7.7; 4000 8.3; 8000 8.3; 16000 0',
        'Channel: R',
        'GraphicEQ: 125 0; 250 0; 500 0; 1000 7.7; 2000 5.7; 4000 6.2; 8000 6.2; 16000 0',
      ]);
    });
  });
});

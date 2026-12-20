import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EqCalc } from '../../../../core/services/eq-calc';
import { AmbientLight } from './ambient-light';

describe('AmbientLight', () => {
  let fixture: ComponentFixture<AmbientLight>;
  let service: EqCalc;
  let element: HTMLElement;

  const ear = (side: 'right' | 'left') => element.querySelector<HTMLElement>(`.ambient-light__ear--${side}`)!;
  const beams = (side: 'right' | 'left') => [...ear(side).querySelectorAll<HTMLElement>('.ambient-light__beam')];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AmbientLight],
    }).compileComponents();

    fixture = TestBed.createComponent(AmbientLight);
    service = TestBed.inject(EqCalc);
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('lights only the edited ear and lets each band shine with its threshold', async () => {
    // Vorbereiten
    service.updateValue(6, 60);

    // Ausführen
    await fixture.whenStable();

    // Prüfen
    expect(ear('right').classList).toContain('ambient-light__ear--lit');
    expect(ear('left').classList).not.toContain('ambient-light__ear--lit');
    expect(beams('right')[6].style.getPropertyValue('--strength')).toBe('0.5');
    expect(beams('right')[0].style.getPropertyValue('--strength')).toBe('0');
  });

  it('lights both ears while they are linked', async () => {
    // Vorbereiten
    service.setEarsLinked(true);

    // Ausführen
    await fixture.whenStable();

    // Prüfen
    expect(element.querySelectorAll('.ambient-light__ear--lit').length).toBe(2);
  });
});

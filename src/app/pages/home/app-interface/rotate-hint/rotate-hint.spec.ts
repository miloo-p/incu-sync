import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RotateHint } from './rotate-hint';

describe('RotateHint', () => {
  let fixture: ComponentFixture<RotateHint>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RotateHint],
    }).compileComponents();

    fixture = TestBed.createComponent(RotateHint);
    await fixture.whenStable();
  });

  it('can be dismissed to use the editor in portrait anyway', async () => {
    // Vorbereiten
    const host: HTMLElement = fixture.nativeElement;
    const dismissedBefore = host.classList.contains('dismissed');

    // Ausführen
    host.querySelector('button')?.click();
    await fixture.whenStable();

    // Prüfen
    expect(host.textContent).toContain('Turn your phone sideways');
    expect(dismissedBefore).toBe(false);
    expect(host.classList.contains('dismissed')).toBe(true);
  });
});

import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Tutorial } from './tutorial';

describe('Tutorial', () => {
  let component: Tutorial;
  let fixture: ComponentFixture<Tutorial>;
  let element: HTMLElement;

  const tabs = () => [...element.querySelectorAll<HTMLButtonElement>('.tutorial__tab')];
  const panels = () => [...element.querySelectorAll<HTMLElement>('.tutorial__panel')];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Tutorial],
    }).compileComponents();

    fixture = TestBed.createComponent(Tutorial);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('opens the clicked card, closes the others and moves the indicator', async () => {
    // Vorbereiten
    const third = tabs()[2];

    // Ausführen
    third.click();
    await fixture.whenStable();

    // Prüfen
    expect(tabs().map((tab) => tab.getAttribute('aria-expanded'))).toEqual([
      'false',
      'false',
      'true',
      'false',
      'false',
    ]);
    expect(panels().map((panel) => panel.hasAttribute('inert'))).toEqual([
      true,
      true,
      false,
      true,
      true,
    ]);
    expect(element.querySelector('.tutorial__progress')!.textContent).toContain('3 of 5');
  });

  it('shows the editor screenshot after pressing the editor key in step 3', async () => {
    // Vorbereiten
    tabs()[2].click();
    await fixture.whenStable();
    const [explorerKey, editorKey] = [...panels()[2].querySelectorAll<HTMLButtonElement>('.tutorial__way')];

    // Ausführen
    editorKey.click();
    await fixture.whenStable();

    // Prüfen
    expect(editorKey.getAttribute('aria-pressed')).toBe('true');
    expect(explorerKey.getAttribute('aria-pressed')).toBe('false');
    expect(panels()[2].querySelector<HTMLImageElement>('.tutorial__shot')!.src).toContain('03-editor.webp');
  });
});

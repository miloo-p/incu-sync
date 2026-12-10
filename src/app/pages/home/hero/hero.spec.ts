import { ComponentFixture, TestBed } from '@angular/core/testing';

import { Hero } from './hero';

describe('Hero', () => {
  let component: Hero;
  let fixture: ComponentFixture<Hero>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Hero],
    }).compileComponents();

    fixture = TestBed.createComponent(Hero);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('scrolls the audiogram device into view when the CTA is clicked', () => {
    // Vorbereiten: a stand-in for the device panel that AppInterface renders next to the hero
    const tool = document.createElement('app-app-interface');
    const panel = document.createElement('section');
    panel.className = 'interface-container';
    tool.append(panel);
    document.body.append(tool);
    const scrollIntoView = vi.fn();
    panel.scrollIntoView = scrollIntoView;

    // Ausführen
    fixture.nativeElement.querySelector('.btn-primary').click();

    // Prüfen
    expect(scrollIntoView).toHaveBeenCalledWith(expect.objectContaining({ block: 'center' }));
    tool.remove();
  });
});

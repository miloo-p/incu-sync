import { ComponentFixture, TestBed } from '@angular/core/testing';

import { environment } from '../../../../../environments/environment';
import { AbPlayback } from '../../../../core/services/ab-playback';
import { EqCalc } from '../../../../core/services/eq-calc';
import { AbPlayer } from './ab-player';

describe('AbPlayer', () => {
  let fixture: ComponentFixture<AbPlayer>;
  let element: HTMLElement;

  const createPlayer = async () => {
    fixture = TestBed.createComponent(AbPlayer);
    element = fixture.nativeElement;
    await fixture.whenStable();
  };

  const findKey = (name: string) =>
    [...element.querySelectorAll('button')].find(
      (key) => (key.getAttribute('aria-label') ?? key.textContent?.trim()) === name,
    )!;

  afterEach(() => {
    environment.exportEnabled = true;
  });

  it('can only play once there is a hearing loss to correct', async () => {
    // Vorbereiten
    await createPlayer();
    const before = findKey('Play').disabled;

    // Ausführen
    TestBed.inject(EqCalc).updateValue(4, 55);
    await fixture.whenStable();

    // Prüfen
    expect(before).toBe(true);
    expect(findKey('Play').disabled).toBe(false);
    expect(findKey('Mild')).toBeUndefined();
  });

  it('switches the recording while playing, but does not start one by itself', async () => {
    // Vorbereiten
    TestBed.inject(EqCalc).updateValue(4, 55);
    const playback = TestBed.inject(AbPlayback);
    const play = vi.spyOn(playback, 'play').mockImplementation(() => playback.playing.set(true));
    await createPlayer();

    // Ausführen
    findKey('Music').click();
    const callsWhilePaused = play.mock.calls.length;
    findKey('Play').click();
    findKey('Speech').click();

    // Prüfen
    expect(callsWhilePaused).toBe(0);
    expect(play.mock.calls).toEqual([['assets/audio/music.mp3'], ['assets/audio/speech.mp3']]);
  });

  it('starts with the corrected sound and switches to the original', async () => {
    // Vorbereiten
    await createPlayer();
    const before = findKey('B Corrected').getAttribute('aria-pressed');

    // Ausführen
    findKey('A Original').click();
    await fixture.whenStable();

    // Prüfen
    expect(before).toBe('true');
    expect(findKey('B Corrected').getAttribute('aria-pressed')).toBe('false');
    expect(TestBed.inject(AbPlayback).corrected()).toBe(false);
  });

  it('only plays the examples in the public demo and stops for own values', async () => {
    // Vorbereiten
    environment.exportEnabled = false;
    const eqService = TestBed.inject(EqCalc);
    const playback = TestBed.inject(AbPlayback);
    const pause = vi.spyOn(playback, 'pause');
    await createPlayer();

    // Ausführen
    findKey('Mild').click();
    await fixture.whenStable();
    const withExample = findKey('Play').disabled;
    playback.playing.set(true);
    eqService.updateValue(4, 60);
    await fixture.whenStable();

    // Prüfen
    expect(withExample).toBe(false);
    expect(eqService.leftEarDb()).toEqual([5, 10, 15, 19, 60, 31, 38]);
    expect(findKey('Play').disabled).toBe(true);
    expect(findKey('Mild').getAttribute('aria-pressed')).toBe('false');
    expect(pause).toHaveBeenCalled();
  });
});

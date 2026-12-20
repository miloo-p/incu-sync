import { Component } from '@angular/core';
import { Hero } from './hero/hero';
import { AppInterface } from './app-interface/app-interface';
import { ShareStory } from './share-story/share-story';
import { Thanks } from './thanks/thanks';
import { ParticleCanvas } from './particle-canvas/particle-canvas';
import { Features } from './features/features';
import { Tutorial } from '../tutorial/tutorial';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [Hero, AppInterface, Tutorial, ShareStory, Thanks, ParticleCanvas, Features],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {}

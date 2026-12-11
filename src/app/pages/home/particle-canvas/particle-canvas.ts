import {
  Component,
  ElementRef,
  ViewChild,
  AfterViewInit,
  OnDestroy,
  HostListener,
  inject,
  effect,
} from '@angular/core';
import { EqCalc } from '../../../core/services/eq-calc';
import { CtaPulse } from '../../../core/services/cta-pulse';

/** Number of gaps between the 7 audiogram frequency bands. */
const FREQ_SEGMENTS = 6;

/** Upper bound of the audiogram scale in dB HL. */
const MAX_DB = 120;

/** Maximum terrain elevation in world units, reached at MAX_DB. */
const CURVE_AMPLITUDE = 300;

/** Normalized depth (0 = front, 1 = back) of the right ear ridge crest. */
const RIGHT_EAR_DEPTH = 0.2;

/** Normalized depth (0 = front, 1 = back) of the left ear ridge crest. */
const LEFT_EAR_DEPTH = 0.5;

/** Normalized distance from a ridge crest to where its terrain flattens out. */
const EAR_RIDGE_WIDTH = 0.2;

/** Particles with a larger radius in px are drawn as circles; smaller ones as squares, which look the same. */
const CIRCLE_MIN_RADIUS = 1.5;

/** Number of brightness steps particles are grouped into, so each step needs only one fill call. */
const ALPHA_STEPS = 32;

/** Perspective focal length of the camera. */
const FOCAL_LENGTH = 500;

/** Distance of the camera in front of the scene origin. */
const CAMERA_Z = 600;

/** Horizontal offset of the hero-state projection centre from the viewport centre, in px. */
const PROJECTION_OFFSET_X = -350;

/** Vertical offset of the hero-state projection centre from the viewport centre, in px. */
const PROJECTION_OFFSET_Y = 200;

/** Horizontal anchor of the grid within the tool section (0 = left edge, 1 = right edge). */
const GRID_ANCHOR_X = 0.25;

/** Vertical anchor of the grid within the device panel (0 = top edge, 1 = bottom edge). */
const GRID_ANCHOR_Y = 0.72;

/** Viewport height fraction the tool's top edge reaches when the grid is complete. */
const FORM_END_Y = 0.45;

/** Viewport height fraction the tool's top edge is at when the grid starts to form (>1 = still below the fold). */
const FORM_START_Y = 1.3;

/** Viewport height fraction of the tool's bottom edge at which the grid starts to fade out. */
const FADE_START_Y = 0.5;

/** Share of the transition by which the highest frequency starts later than the lowest. */
const BUILD_STAGGER = 0.5;

/** Random extra delay per particle, relative to the transition, so columns do not move in lockstep. */
const BUILD_JITTER = 0.08;

/** Outer radius of the particle cloud around the black hole, in world units. */
const CLOUD_RADIUS = 2000;

/** Radius in world units at which a particle falls into the black hole and respawns at the edge. */
const HOLE_RADIUS = 90;

/** Width in world units of the band in which particles fade in after respawn and out before falling in. */
const HOLE_FADE = 160;

/** Infall speed at the outer edge in world units per second; it grows towards the centre like gravity. */
const INFALL_SPEED = 5;

/** Fastest infall speed in world units per second, reached close to the centre. */
const INFALL_SPEED_MAX = 15;

/** Largest outward displacement of a particle at the cloud edge after a CTA pulse, in world units. */
const PULSE_PUSH_DISTANCE = 15;

/** Time in seconds until the CTA pulse push peaks; afterwards the particles spring back. */
const PULSE_PUSH_RISE = 0.15;

/**
 * Vertical position of the hero centre relative to the viewport height at scroll 0:
 * half of the hero's `min-height: 85dvh`, since its content is centred.
 */
const HERO_CENTER_Y = 0.425;

/** Longest frame step in seconds, so the cloud does not jump after a paused tab. */
const MAX_FRAME_STEP = 0.1;

/** World position of the black hole the cloud falls into. */
interface Attractor {
  /** Horizontal world coordinate. */
  x: number;
  /** Vertical world coordinate. */
  y: number;
}

/**
 * Returns a random number within a range.
 *
 * @param min - Lower bound (inclusive).
 * @param max - Upper bound (exclusive).
 * @returns A random number between `min` and `max`.
 */
const randomBetween = (min: number, max: number): number => min + Math.random() * (max - min);

/** Eases a 0–1 value along an S-curve (smooth start and end). */
function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

/**
 * Eases a 0–1 value in and out along a cubic curve.
 *
 * @param t - Progress from 0 to 1.
 * @returns The eased progress from 0 to 1.
 */
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
}

/**
 * Limits a value to the range 0–1.
 *
 * @param t - Any value.
 * @returns The value clamped to 0–1.
 */
const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));

/**
 * Represents an individual 3D particle operating within an interpolated coordinate system,
 * transitioning smoothly from a cloud falling into a black hole to an undulating grid structure.
 */
class Particle3D {
  /** Target horizontal position within the ordered grid. */
  gridX: number;

  /** Target depth position within the ordered grid. */
  gridZ: number;

  /** Index of the left neighbouring frequency band (0–5). */
  freqIndex: number;

  /** Fraction of the way to right neighbouring frequency band (0-1). */
  freqFrac: number;

  /** Influence of the right ear curve at this depth (0–1). */
  rightEarWeight: number;

  /** Influence of the left ear curve at this depth (0–1). */
  leftEarWeight: number;

  /** Direction from the black hole in the horizontal plane, in radians. */
  angle = 0;

  /** Distance to the black hole in the horizontal plane, in world units. */
  radius = 0;

  /** Vertical offset from the disk plane at the outer edge; the cloud flattens towards the centre. */
  height = 0;

  /** Phase seed of the ambient float movement. */
  seed = 0;

  /** Visibility from 0 to 1, fading particles in after respawn and out before they fall in. */
  life = 1;

  /** Current intermediate horizontal world coordinate after inertia calculation. */
  currentX: number;

  /** Current intermediate vertical world coordinate after inertia calculation. */
  currentY: number;

  /** Current intermediate depth world coordinate after inertia calculation. */
  currentZ: number;

  /** Rendered coordinate along the horizontal axis prior to projection. */
  x: number = 0;

  /** Rendered coordinate along the vertical axis prior to projection. */
  y: number = 0;

  /** Rendered coordinate along the depth axis prior to projection. */
  z: number = 0;

  /** Inertia resistance factor applied during linear interpolation step. */
  inertia: number;

  /** Start delay within the transition: low frequencies start first, so the grid builds left to right. */
  delay: number;

  /** Whether the next update snaps to the target instead of gliding (after a respawn). */
  private snap = true;

  /**
   * Instantiates a single 3D particle at a random point of the cloud.
   *
   * @param gridX - Grid-relative horizontal target coordinate.
   * @param gridZ - Grid-relative depth target coordinate.
   * @param normX - Normalized horizontal grid position (0–1).
   * @param normZ - Normalized depth grid position (0–1).
   */
  constructor(gridX: number, gridZ: number, normX: number, normZ: number) {
    this.gridX = gridX;
    this.gridZ = gridZ;

    const freqPos = normX * FREQ_SEGMENTS;
    this.freqIndex = Math.min(Math.floor(freqPos), FREQ_SEGMENTS - 1);
    this.freqFrac = smoothstep(freqPos - this.freqIndex);

    this.rightEarWeight = smoothstep(
      Math.max(0, 1 - Math.abs(normZ - RIGHT_EAR_DEPTH) / EAR_RIDGE_WIDTH),
    );
    this.leftEarWeight = smoothstep(
      Math.max(0, 1 - Math.abs(normZ - LEFT_EAR_DEPTH) / EAR_RIDGE_WIDTH),
    );

    this.respawn();
    this.radius = randomBetween(HOLE_RADIUS, CLOUD_RADIUS);
    this.currentX = 0;
    this.currentY = 0;
    this.currentZ = 0;

    this.inertia = 0.1 + Math.random() * 0.15;
    this.delay = normX * BUILD_STAGGER + Math.random() * BUILD_JITTER;
  }

  /**
   * Computes mathematical wave oscillation, non-linear progression easing,
   * the black hole infall, ambient floating offsets, and frame-by-frame interpolation.
   * The grid is only computed once the transition has started, the cloud only until it has ended.
   *
   * @param scrollFactor - Progress of the cloud-to-grid transition from 0 to 1.
   * @param time - Continuous elapsed time counter governing trigonometric wave movements.
   * @param dt - Infall time step in seconds (0 while motion is reduced).
   * @param push - Current outward displacement from a CTA pulse at the cloud edge, in world units.
   * @param hole - World position of the black hole.
   * @param rightDb - Right ear audiogram values in dB HL.
   * @param leftDb - Left ear audiogram values in dB HL.
   */
  update(
    scrollFactor: number,
    time: number,
    dt: number,
    push: number,
    hole: Attractor,
    rightDb: number[],
    leftDb: number[],
  ): void {
    const ease = easeInOutCubic(
      clamp01((scrollFactor - this.delay) / (1 - BUILD_STAGGER - BUILD_JITTER)),
    );
    const waveY = ease > 0 ? this.waveHeight(time, rightDb, leftDb) : 0;

    let targetX = this.gridX;
    let targetY = waveY;
    let targetZ = this.gridZ;
    this.life = 1;

    if (ease < 1) {
      this.fall(dt);

      const flatten = Math.sqrt(this.radius / CLOUD_RADIUS);
      const pushedRadius = this.radius + push * Math.sqrt(CLOUD_RADIUS / this.radius) * (1 - ease);
      const cloudX = hole.x + Math.cos(this.angle) * pushedRadius;
      const cloudY = hole.y + this.height * flatten;
      const cloudZ = Math.sin(this.angle) * pushedRadius;

      const floatX = Math.sin(this.seed + time * 0.4) * 60 * flatten;
      const floatY = Math.cos(this.seed * 1.5 + time * 0.45) * 40 * flatten;
      const floatZ = Math.sin(this.seed * 0.7 + time * 0.25) * 60 * flatten;

      const startX = cloudX + floatX * (1 - ease);
      const startY = cloudY + floatY * (1 - ease);
      const startZ = cloudZ + floatZ * (1 - ease);

      const cloudLife =
        smoothstep(Math.min(1, Math.max(0, (this.radius - HOLE_RADIUS) / HOLE_FADE))) *
        smoothstep(Math.min(1, Math.max(0, (CLOUD_RADIUS - this.radius) / HOLE_FADE)));
      this.life = cloudLife + (1 - cloudLife) * ease;

      targetX = startX + (this.gridX - startX) * ease;
      targetY = startY + (waveY - startY) * ease;
      targetZ = startZ + (this.gridZ - startZ) * ease;
    }

    const glide = this.snap ? 1 : this.inertia;
    this.snap = false;
    this.currentX += (targetX - this.currentX) * glide;
    this.currentY += (targetY - this.currentY) * glide;
    this.currentZ += (targetZ - this.currentZ) * glide;

    this.x = this.currentX;
    this.y = this.currentY;
    this.z = this.currentZ;
  }

  /**
   * Height of the grid at this particle: the ambient waves plus the audiogram curves of both ears.
   *
   * @param time - Continuous elapsed time counter governing trigonometric wave movements.
   * @param rightDb - Right ear audiogram values in dB HL.
   * @param leftDb - Left ear audiogram values in dB HL.
   * @returns Vertical world coordinate of the particle within the finished grid.
   */
  private waveHeight(time: number, rightDb: number[], leftDb: number[]): number {
    const rightLeftPost = rightDb[this.freqIndex];
    const rightRightPost = rightDb[this.freqIndex + 1];
    const rightHere = rightLeftPost + (rightRightPost - rightLeftPost) * this.freqFrac;

    const leftLeftPost = leftDb[this.freqIndex];
    const leftRightPost = leftDb[this.freqIndex + 1];
    const leftHere = leftLeftPost + (leftRightPost - leftLeftPost) * this.freqFrac;

    const curveDb = rightHere * this.rightEarWeight + leftHere * this.leftEarWeight;
    const curveY = -(curveDb / MAX_DB) * CURVE_AMPLITUDE;

    const wave1 = Math.sin(this.gridX * 0.005 + time * 0.2) * 6;
    const wave2 = Math.cos(this.gridZ * 0.005 + time * 0.5) * 2;
    const wave3 = Math.sin((this.gridX - this.gridZ) * 0.015 + time * 1.4) * 8;
    return wave1 + wave2 + wave3 + curveY;
  }

  /**
   * Pulls the particle straight towards the black hole, faster the closer it gets.
   * Once it falls in, it respawns at the edge of the cloud.
   *
   * @param dt - Time step in seconds.
   */
  private fall(dt: number): void {
    const closeness = CLOUD_RADIUS / this.radius;
    this.radius -= Math.min(INFALL_SPEED * closeness, INFALL_SPEED_MAX) * dt;
    if (this.radius < HOLE_RADIUS) {
      this.respawn();
      this.snap = true;
    }
  }

  /** Places the particle at the edge of the cloud with a new random direction, height and phase. */
  private respawn(): void {
    this.radius = CLOUD_RADIUS;
    this.angle = randomBetween(0, Math.PI * 2);
    this.height = randomBetween(-CLOUD_RADIUS, CLOUD_RADIUS) / 2;
    this.seed = randomBetween(0, Math.PI * 2);
  }
}

/**
 * High-performance standalone component managing a 3D perspective projection particle canvas.
 * Implements camera projection and scroll-driven opacity transitions; where the device panel leaves no room beside it, the canvas is hidden and idle.
 */
@Component({
  selector: 'app-particle-canvas',
  standalone: true,
  templateUrl: './particle-canvas.html',
  styleUrl: './particle-canvas.scss',
})
export class ParticleCanvas implements AfterViewInit, OnDestroy {
  private eqService = inject(EqCalc);

  /** Seconds since the last CTA pulse; drives the elastic outward push of the cloud. */
  private pushAge = Infinity;

  /** Pushes the cloud outward whenever the hero CTA sends a pulse. */
  constructor() {
    const ctaPulse = inject(CtaPulse);
    effect(() => {
      if (ctaPulse.count()) this.pushAge = 0;
    });
  }
  /** DOM element reference pointing to the native HTML5 rendering canvas. */
  @ViewChild('particleCanvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;

  /** Two-dimensional canvas graphics rendering pipeline. */
  private ctx!: CanvasRenderingContext2D;

  /** Identifier token used to terminate the recursive animation frame loop. */
  private animationFrameId: number = 0;

  /** Progress of the cloud-to-grid transition from 0 to 1, driven by the tool's scroll position. */
  private scrollFactor: number = 0;

  /** Tool section the grid is placed next to; drives the horizontal position, forming and fading. */
  private tool: Element | null = null;

  /** Device panel inside the tool; drives only the vertical position, so content below it can't move the grid. */
  private panel: Element | null = null;

  /** Projection centre of the finished grid in px, anchored to the tool. */
  private gridCenter = { x: 0, y: 0 };

  /** Global opacity scalar applied across the complete particle collective. */
  private fadeOpacity: number = 1;

  /** Internal monotonic tick counter tracking wave phase progression. */
  private time: number = 0;

  /** Whether the user prefers reduced motion; the ambient movement then stands still. */
  private reducedMotion = false;

  /** Whether the canvas has been cleared after fading out, so idle frames can skip all work. */
  private cleared = false;

  /** Whether the canvas is shown; the stylesheet hides it where the grid would end up behind the device panel. */
  private visible = false;

  /** Timestamp of the previous animation frame in ms, or 0 before the first frame. */
  private lastTime = 0;

  /** Collection of allocated active 3D particle entities. */
  private particles: Particle3D[] = [];

  /** Horizontal dimension count for ordered point array synthesis. */
  private cols = 100;

  /** Longitudinal dimension count providing scene depth representation. */
  private rows = 150;

  /** Equidistant spacing constant separating discrete particle nodes. */
  private spacing = 7;

  /**
   * Initializes canvas drawing context, resolves base viewport dimensions,
   * populates the coordinate matrix, and commences frame iteration.
   */
  ngAfterViewInit(): void {
    const canvas = this.canvasRef.nativeElement;
    this.ctx = canvas.getContext('2d')!;
    this.reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    this.resizeCanvas();
    this.startLoop();
  }

  /**
   * Halts active animation sequences to prevent browser thread leaks upon component destruction.
   */
  ngOnDestroy(): void {
    cancelAnimationFrame(this.animationFrameId);
  }

  /**
   * Resets rendering buffer dimensions to correspond directly to client viewport size
   * and builds the grid the first time the canvas is shown.
   */
  @HostListener('window:resize')
  resizeCanvas(): void {
    const canvas = this.canvasRef.nativeElement;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    this.visible = canvas.offsetWidth > 0;
    if (this.visible && !this.particles.length) this.initParticles();
    this.onScroll();
  }

  /**
   * Derives transition progress, fade-out and grid position from where the tool currently is:
   * the grid forms while the tool scrolls in, sits next to it and fades out as it leaves.
   */
  @HostListener('window:scroll')
  onScroll(): void {
    if (!this.panel?.isConnected) {
      this.tool = document.querySelector('app-app-interface');
      this.panel = document.querySelector('app-app-interface .interface-container');
    }
    if (!this.tool) return;
    const rect = this.tool.getBoundingClientRect();
    const panelRect = this.panel?.getBoundingClientRect() ?? rect;
    const vh = window.innerHeight;

    this.scrollFactor = clamp01((vh * FORM_START_Y - rect.top) / (vh * (FORM_START_Y - FORM_END_Y)));
    this.fadeOpacity = clamp01(rect.bottom / (vh * FADE_START_Y));
    this.gridCenter = {
      x: rect.left + rect.width * GRID_ANCHOR_X,
      y: panelRect.top + panelRect.height * GRID_ANCHOR_Y,
    };
  }

  /** Constructs the particle objects of the grid, row by row. */
  private initParticles(): void {
    this.particles = [];

    for (let z = 0; z < this.rows; z++) {
      const normZ = z / (this.rows - 1);
      for (let x = 0; x < this.cols; x++) {
        const gridX = (x - this.cols / 2) * this.spacing;
        const normX = x / (this.cols - 1);
        const gridZ = z * this.spacing;
        this.particles.push(new Particle3D(gridX, gridZ, normX, normZ));
      }
    }
  }

  /**
   * Recursive animation routine driving coordinate mutation and rendering.
   * While hidden or fully faded out, the canvas is cleared once and all further work is skipped.
   */
  private startLoop = (now = 0): void => {
    const dt = this.lastTime ? Math.min((now - this.lastTime) / 1000, MAX_FRAME_STEP) : 0;
    this.lastTime = now;

    if (this.visible && this.fadeOpacity > 0) {
      if (!this.reducedMotion) this.time += 0.004;
      this.update(this.reducedMotion ? 0 : dt);
      this.draw();
      this.cleared = false;
    } else if (!this.cleared) {
      this.draw();
      this.cleared = true;
    }
    this.animationFrameId = requestAnimationFrame(this.startLoop);
  };

  /**
   * Steps the state of each particle forward.
   *
   * @param dt - Infall time step in seconds.
   */
  private update(dt: number): void {
    const hole = this.blackHole();
    this.pushAge += dt;
    const pushPhase = this.pushAge / PULSE_PUSH_RISE;
    const push = pushPhase < 50 ? PULSE_PUSH_DISTANCE * pushPhase * Math.exp(1 - pushPhase) : 0;
    const rightEarDb = this.eqService.rightEarDb();
    const leftEarDb = this.eqService.leftEarDb();
    for (const p of this.particles) {
      p.update(this.scrollFactor, this.time, dt, push, hole, rightEarDb, leftEarDb);
    }
  }

  /**
   * Places the black hole in world space so that it projects onto the hero centre,
   * which also makes it follow the hero while scrolling.
   *
   * @returns World position of the black hole in the plane z = 0.
   */
  private blackHole(): Attractor {
    const canvas = this.canvasRef.nativeElement;
    const scale = FOCAL_LENGTH / CAMERA_Z;
    const heroY = canvas.height * HERO_CENTER_Y - window.scrollY;
    return {
      x: -PROJECTION_OFFSET_X / scale,
      y: (heroY - canvas.height / 2 - PROJECTION_OFFSET_Y) / scale,
    };
  }

  /**
   * Projects 3D spatial points onto the 2D surface using perspective division
   * and executes draw operations based on distance and visual density thresholds.
   * The projection centre moves from the hero position to the tool anchor during the transition.
   *
   * Particles are grouped into {@link ALPHA_STEPS} brightness steps with one path and one fill
   * per step. No depth sorting is needed: all particles share one colour and only differ in
   * opacity, so the blended result does not depend on the draw order.
   */
  private draw(): void {
    const canvas = this.canvasRef.nativeElement;
    this.ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (this.fadeOpacity === 0) return;

    const progress = easeInOutCubic(this.scrollFactor);
    const heroCenterX = canvas.width / 2 + PROJECTION_OFFSET_X;
    const heroCenterY = canvas.height / 2 + PROJECTION_OFFSET_Y;
    const centerX = heroCenterX + (this.gridCenter.x - heroCenterX) * progress;
    const centerY = heroCenterY + (this.gridCenter.y - heroCenterY) * progress;

    this.ctx.fillStyle = 'rgba(236, 236, 236, 0.9)';

    const densityAlpha =
      progress < 0.5 ? 0.3 - 0.2 * (progress * 2) : 0.1 + 0.8 * ((progress - 0.5) * 2);

    const steps = Array.from({ length: ALPHA_STEPS }, () => new Path2D());
    const used = new Array<boolean>(ALPHA_STEPS).fill(false);

    for (const p of this.particles) {
      const zPos = p.z + CAMERA_Z;
      if (zPos <= 0) continue;

      const scale = FOCAL_LENGTH / zPos;
      const alpha = Math.min(1, scale * densityAlpha * p.life);
      if (alpha <= 0) continue;

      const screenX = centerX + p.x * scale;
      const screenY = centerY + p.y * scale - p.z * 0.3;
      const radius = Math.max(0.1, 1.2 * scale);

      const step = Math.min(ALPHA_STEPS - 1, Math.floor(alpha * ALPHA_STEPS));
      const path = steps[step];
      used[step] = true;

      if (radius > CIRCLE_MIN_RADIUS) {
        path.moveTo(screenX + radius, screenY);
        path.arc(screenX, screenY, radius, 0, Math.PI * 2);
      } else {
        path.rect(screenX - radius, screenY - radius, radius * 2, radius * 2);
      }
    }

    steps.forEach((path, step) => {
      if (!used[step]) return;
      this.ctx.globalAlpha = ((step + 0.5) / ALPHA_STEPS) * this.fadeOpacity;
      this.ctx.fill(path);
    });

    this.ctx.globalAlpha = 1;
  }
}

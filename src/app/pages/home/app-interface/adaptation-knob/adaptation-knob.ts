import { Component, computed, inject } from '@angular/core';
import { ACCLIMATIZATION_LEVELS, EqCalc } from '../../../../core/services/eq-calc';

/** Angle of the first and last detent, in degrees from 12 o'clock; the others spread evenly in between. */
const SWEEP_EDGE_DEG = 135;

/** Pointer travel in px that turns the knob by one detent while dragging. */
const DRAG_PX_PER_STEP = 24;

/** Pointer travel in px below which a press counts as a click instead of a drag. */
const CLICK_TOLERANCE_PX = 4;

/** Rotary knob on the device panel for the acclimatization level: how much of the full NAL-R gain is used. */
@Component({
  selector: 'app-adaptation-knob',
  imports: [],
  templateUrl: './adaptation-knob.html',
  styleUrl: './adaptation-knob.scss',
})
export class AdaptationKnob {
  /** Holds the acclimatization level the knob shows and sets. */
  protected readonly eqService = inject(EqCalc);

  /** The detents around the knob: level, its percent label and its angle. */
  protected readonly detents = ACCLIMATIZATION_LEVELS.map((level, i) => ({
    level,
    percent: Math.round(level * 100),
    angle: -SWEEP_EDGE_DEG + (i * 2 * SWEEP_EDGE_DEG) / (ACCLIMATIZATION_LEVELS.length - 1),
  }));

  /** Index of the detent the knob currently points at. */
  protected readonly index = computed(() =>
    ACCLIMATIZATION_LEVELS.indexOf(this.eqService.acclimatization()),
  );

  /** The detent the knob currently points at. */
  protected readonly current = computed(() => this.detents[this.index()]);

  /** Where a press on the knob started, or null while it isn't pressed. */
  private press: { x: number; y: number; index: number; dragged: boolean } | null = null;

  /**
   * Turns the knob to a detent, clamped to the ends of the scale.
   *
   * @param index - Position in `detents`.
   */
  protected select(index: number): void {
    const clamped = Math.min(this.detents.length - 1, Math.max(0, index));
    this.eqService.setAcclimatization(this.detents[clamped].level);
  }

  /**
   * Arrow keys turn the knob by one detent, Home and End jump to the ends.
   *
   * @param event - The key pressed while the knob has focus.
   */
  protected onKeydown(event: KeyboardEvent): void {
    const turns: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 };
    if (event.key in turns) {
      this.select(this.index() + turns[event.key]);
    } else if (event.key === 'Home') {
      this.select(0);
    } else if (event.key === 'End') {
      this.select(this.detents.length - 1);
    } else {
      return;
    }
    event.preventDefault();
  }

  /**
   * Starts turning: the pointer stays with the knob even if it leaves it while dragging.
   *
   * @param event - The press on the knob.
   */
  protected onPointerDown(event: PointerEvent): void {
    (event.currentTarget as Element).setPointerCapture?.(event.pointerId);
    this.press = { x: event.clientX, y: event.clientY, index: this.index(), dragged: false };
  }

  /**
   * Dragging up or to the right turns the knob up, down or to the left turns it down.
   *
   * @param event - The pointer movement while pressed.
   */
  protected onPointerMove(event: PointerEvent): void {
    if (!this.press) return;
    const travel = this.press.y - event.clientY + (event.clientX - this.press.x);
    if (Math.abs(travel) > CLICK_TOLERANCE_PX) this.press.dragged = true;
    this.select(this.press.index + Math.trunc(travel / DRAG_PX_PER_STEP));
  }

  /** A press without dragging turns the knob one detent further, from 100 % back to the start. */
  protected onPointerUp(): void {
    if (this.press && !this.press.dragged) {
      this.select((this.press.index + 1) % this.detents.length);
    }
    this.press = null;
  }

  /** Ends a press the browser interrupted, without turning the knob. */
  protected onPointerCancel(): void {
    this.press = null;
  }
}

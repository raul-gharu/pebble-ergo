import { Settings } from '../core/SaveManager';
import { InputManager } from './InputManager';
import { uiRoot } from '../ui/dom';

/** Multi-touch D-pad/joystick plus contextual jump/slide buttons. */
export class TouchControls {
  private root: HTMLDivElement;
  private input: InputManager;
  private settings: Settings;
  private stickBase: HTMLDivElement | null = null;
  private stickKnob: HTMLDivElement | null = null;
  private stickPointer: number | null = null;

  constructor(input: InputManager, settings: Settings) {
    this.input = input;
    this.settings = settings;
    this.root = document.createElement('div');
    this.root.className = 'pp-touch auto-hidden';
    this.root.id = 'touch-controls';
    uiRoot().appendChild(this.root);
    this.build();
    this.layout();
    window.addEventListener('resize', this.layout);
    window.addEventListener('orientationchange', this.layout);
    if (this.isTouchDevice() || settings.showTouchControls) this.root.classList.remove('auto-hidden');
  }

  private layout = (): void => {
    const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas canvas');
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const portrait = window.matchMedia('(orientation: portrait)').matches;
    const spaceBelow = window.innerHeight - rect.bottom;
    if (portrait && spaceBelow > 130) {
      // Wide gameplay viewport above, dedicated control panel below.
      this.root.style.left = '0px';
      this.root.style.top = `${rect.bottom}px`;
      this.root.style.width = `${window.innerWidth}px`;
      this.root.style.height = `${spaceBelow}px`;
    } else {
      this.root.style.left = `${rect.left}px`;
      this.root.style.top = `${rect.top}px`;
      this.root.style.width = `${rect.width}px`;
      this.root.style.height = `${rect.height}px`;
    }
    this.root.style.right = 'auto';
    this.root.style.bottom = 'auto';
  }

  private isTouchDevice(): boolean {
    return typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
  }

  updateSettings(settings: Settings): void {
    this.settings = settings;
    this.build();
    if (this.isTouchDevice() || settings.showTouchControls) this.root.classList.remove('auto-hidden');
  }

  private build(): void {
    this.root.replaceChildren();
    this.root.style.opacity = String(this.settings.touchOpacity);
    const scale = this.settings.touchScale;
    const leftSide = !this.settings.leftHanded;
    if (this.settings.touchLayout === 'joystick') this.buildJoystick(leftSide, scale);
    else this.buildDpad(leftSide, scale);
    const jump = this.makeButton('JUMP', leftSide, 18 * scale, 92 * scale, scale);
    const slide = this.makeButton('SLIDE', leftSide, 92 * scale, 18 * scale, scale);
    this.bindHold(jump, 'jump');
    this.bindHold(slide, 'slide');
  }

  private makeButton(text: string, leftSide: boolean, right: number, bottom: number, scale: number): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.className = 'action';
    if (leftSide) button.style.right = `${right}px`;
    else button.style.left = `${right}px`;
    button.style.bottom = `calc(${bottom}px + env(safe-area-inset-bottom))`;
    button.style.width = `${68 * scale}px`;
    button.style.height = `${68 * scale}px`;
    button.setAttribute('aria-label', text);
    this.root.appendChild(button);
    return button;
  }

  private buildDpad(leftSide: boolean, scale: number): void {
    const container = document.createElement('div');
    container.className = 'dpad';
    this.root.appendChild(container);
    const positions: [string, string, number, number][] = [
      ['▲', 'up', 1, 0],
      ['◀', 'left', 0, 1],
      ['▶', 'right', 2, 1],
      ['▼', 'down', 1, 2],
    ];
    for (const [symbol, action, col, row] of positions) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = symbol;
      b.setAttribute('aria-label', action);
      const x = col * 54 * scale;
      const y = (2 - row) * 54 * scale;
      if (leftSide) b.style.left = `${18 * scale + x}px`;
      else b.style.right = `${18 * scale + x}px`;
      b.style.bottom = `calc(${18 * scale + y}px + env(safe-area-inset-bottom))`;
      b.style.width = `${50 * scale}px`;
      b.style.height = `${50 * scale}px`;
      this.bindDirectional(b, action as 'up' | 'down' | 'left' | 'right');
      container.appendChild(b);
    }
  }

  private buildJoystick(leftSide: boolean, scale: number): void {
    const base = document.createElement('div');
    base.className = 'stick-base';
    const knob = document.createElement('div');
    knob.className = 'stick-knob';
    const offset = 18 * scale;
    if (leftSide) base.style.left = `${offset}px`;
    else base.style.right = `${offset}px`;
    base.style.bottom = `calc(${offset}px + env(safe-area-inset-bottom))`;
    knob.style.left = `${32 * scale}px`;
    knob.style.top = `${32 * scale}px`;
    base.appendChild(knob);
    this.root.appendChild(base);
    this.stickBase = base;
    this.stickKnob = knob;
    base.style.pointerEvents = 'auto';
    base.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      base.setPointerCapture(event.pointerId);
      this.stickPointer = event.pointerId;
      this.updateStick(event);
    });
    base.addEventListener('pointermove', (event) => {
      if (event.pointerId === this.stickPointer) this.updateStick(event);
    });
    const end = (event: PointerEvent): void => {
      if (event.pointerId !== this.stickPointer) return;
      this.stickPointer = null;
      this.input.setTouchAxis(0, 0);
      knob.style.transform = 'translate(0px,0px)';
    };
    base.addEventListener('pointerup', end);
    base.addEventListener('pointercancel', end);
  }

  private updateStick(event: PointerEvent): void {
    if (!this.stickBase || !this.stickKnob) return;
    const rect = this.stickBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = event.clientX - cx;
    const dy = event.clientY - cy;
    const max = rect.width * 0.34;
    const len = Math.hypot(dx, dy) || 1;
    const scale = Math.min(1, max / len);
    this.input.setTouchAxis((dx * scale) / max, (dy * scale) / max);
    this.stickKnob.style.transform = `translate(${dx * scale}px, ${dy * scale}px)`;
  }

  private bindHold(button: HTMLButtonElement, action: 'jump' | 'slide'): void {
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      this.input.setTouchButton(action, true);
    });
    const up = (event: PointerEvent): void => {
      event.preventDefault();
      this.input.setTouchButton(action, false);
    };
    button.addEventListener('pointerup', up);
    button.addEventListener('pointercancel', up);
    button.addEventListener('lostpointercapture', up);
  }

  private bindDirectional(button: HTMLButtonElement, action: 'up' | 'down' | 'left' | 'right'): void {
    button.dataset.action = action;
    button.dataset.held = 'false';
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      button.dataset.held = 'true';
      this.applyDpad();
    });
    const up = (event: PointerEvent): void => {
      event.preventDefault();
      button.dataset.held = 'false';
      this.applyDpad();
    };
    button.addEventListener('pointerup', up);
    button.addEventListener('pointercancel', up);
    button.addEventListener('lostpointercapture', up);
  }

  private applyDpad(): void {
    const buttons = this.root.querySelectorAll<HTMLButtonElement>('.dpad button');
    let x = 0;
    let y = 0;
    buttons.forEach((b) => {
      if (b.dataset.held === 'true') {
        const action = b.dataset.action;
        if (action === 'left') x -= 1;
        if (action === 'right') x += 1;
        if (action === 'up') y -= 1;
        if (action === 'down') y += 1;
      }
    });
    this.input.setTouchAxis(Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y)));
  }

  destroy(): void {
    window.removeEventListener('resize', this.layout);
    window.removeEventListener('orientationchange', this.layout);
    this.root.remove();
  }
}
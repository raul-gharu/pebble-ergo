import { ActionSnapshot, NEUTRAL_INPUT } from '../physics/controller';

export type DigitalAction = 'left' | 'right' | 'up' | 'down' | 'jump' | 'slide' | 'pause' | 'confirm' | 'back';
export type Bindings = Record<DigitalAction, string[]>;

export const DEFAULT_BINDINGS: Bindings = {
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  jump: ['Space'],
  slide: ['ShiftLeft', 'ShiftRight'],
  pause: ['Escape'],
  confirm: ['Enter'],
  back: ['Escape'],
};

export const DEFAULT_GAMEPAD = { jump: 0, slide: 2, pause: 9, confirm: 0, back: 1 };
export type GamepadBindings = typeof DEFAULT_GAMEPAD;
const BINDINGS_KEY = 'pebble.bindings.v1';

export function loadStoredBindings(): { keyboard: Bindings; gamepad: GamepadBindings } | null {
  try {
    const raw = localStorage.getItem(BINDINGS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { keyboard?: Bindings; gamepad?: GamepadBindings };
    return { keyboard: parsed.keyboard ?? cloneBindings(DEFAULT_BINDINGS), gamepad: { ...DEFAULT_GAMEPAD, ...parsed.gamepad } };
  } catch {
    return null;
  }
}

interface TouchState {
  x: number;
  y: number;
  jump: boolean;
  slide: boolean;
}

function cloneBindings(bindings: Bindings): Bindings {
  return Object.fromEntries(Object.entries(bindings).map(([k, v]) => [k, [...v]])) as Bindings;
}

/** Owns browser listeners and produces one normalized action snapshot per fixed step. */
export class InputManager {
  private bindings: Bindings;
  private held = new Set<string>();
  private pressed = new Set<string>();
  private released = new Set<string>();
  private touch: TouchState = { x: 0, y: 0, jump: false, slide: false };
  private touchPressed = new Set<'jump' | 'slide'>();
  private touchReleased = new Set<'jump' | 'slide'>();
  private padHeld = new Set<string>();
  private padPressed = new Set<string>();
  private padReleased = new Set<string>();
  private padAxes = { x: 0, y: 0 };
  private gamepadBindings: GamepadBindings;
  private toggleSlide: boolean;
  private toggleLatched = false;
  private enabled = true;
  private attached = false;

  constructor(options: { toggleSlide?: boolean; bindings?: Bindings; gamepad?: GamepadBindings } = {}) {
    this.toggleSlide = options.toggleSlide ?? false;
    this.bindings = options.bindings ? cloneBindings(options.bindings) : cloneBindings(DEFAULT_BINDINGS);
    this.gamepadBindings = { ...DEFAULT_GAMEPAD, ...options.gamepad };
  }

  getBindings(): Bindings {
    return cloneBindings(this.bindings);
  }

  setToggleSlide(enabled: boolean): void {
    this.toggleSlide = enabled;
    this.toggleLatched = false;
  }

  /** Assign a key, removing it from conflicting actions. */
  remap(action: DigitalAction, code: string): void {
    for (const key of Object.keys(this.bindings) as DigitalAction[]) {
      this.bindings[key] = this.bindings[key].filter((c) => c !== code);
    }
    this.bindings[action] = [code];
  }

  resetBindings(): void {
    this.bindings = cloneBindings(DEFAULT_BINDINGS);
    this.gamepadBindings = { ...DEFAULT_GAMEPAD };
  }

  getGamepadBindings(): GamepadBindings {
    return { ...this.gamepadBindings };
  }

  remapGamepad(action: keyof GamepadBindings, buttonIndex: number): void {
    this.gamepadBindings[action] = buttonIndex;
  }

  persistBindings(): void {
    try {
      localStorage.setItem(BINDINGS_KEY, JSON.stringify({ keyboard: this.bindings, gamepad: this.gamepadBindings }));
    } catch {
      // Storage may be blocked; remaps still apply for this session.
    }
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) this.clearAll();
  }

  attach(): void {
    if (this.attached) return;
    this.attached = true;
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp, { passive: false });
    window.addEventListener('blur', this.onBlur);
    document.addEventListener('visibilitychange', this.onBlur);
  }

  detach(): void {
    if (!this.attached) return;
    this.attached = false;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    document.removeEventListener('visibilitychange', this.onBlur);
  }

  private isGameCode(code: string): boolean {
    return Object.values(this.bindings).some((codes) => codes.includes(code));
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (!this.isGameCode(event.code)) return;
    const target = event.target;
    if (typeof HTMLInputElement !== 'undefined' && target instanceof HTMLInputElement) return;
    if (typeof HTMLTextAreaElement !== 'undefined' && target instanceof HTMLTextAreaElement) return;
    event.preventDefault();
    if (!this.held.has(event.code)) this.pressed.add(event.code);
    this.held.add(event.code);
  };

  private onKeyUp = (event: KeyboardEvent): void => {
    if (!this.isGameCode(event.code)) return;
    event.preventDefault();
    if (this.held.has(event.code)) this.released.add(event.code);
    this.held.delete(event.code);
  };

  private onBlur = (): void => {
    this.clearAll();
  };

  /** Clear transition edges but preserve keys that are still physically held. */
  clearEdges(): void {
    this.pressed.clear();
    this.released.clear();
    this.touchPressed.clear();
    this.touchReleased.clear();
    this.padPressed.clear();
    this.padReleased.clear();
    this.toggleLatched = false;
  }

  /** Full reset for focus loss/disable, where held browser state is no longer trustworthy. */
  clearAll(): void {
    this.held.clear();
    this.touch = { x: 0, y: 0, jump: false, slide: false };
    this.padHeld.clear();
    this.clearEdges();
  }

  setTouchAxis(x: number, y: number): void {
    this.touch.x = Math.max(-1, Math.min(1, x));
    this.touch.y = Math.max(-1, Math.min(1, y));
  }

  setTouchButton(button: 'jump' | 'slide', down: boolean): void {
    if (down && !this.touch[button]) this.touchPressed.add(button);
    if (!down && this.touch[button]) this.touchReleased.add(button);
    this.touch[button] = down;
  }

  private actionHeld(action: DigitalAction): boolean {
    return this.bindings[action].some((code) => this.held.has(code));
  }

  private actionPressed(action: DigitalAction): boolean {
    return this.bindings[action].some((code) => this.pressed.has(code));
  }

  private actionReleased(action: DigitalAction): boolean {
    return this.bindings[action].some((code) => this.released.has(code));
  }

  private pollGamepad(): void {
    this.padPressed.clear();
    this.padReleased.clear();
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = Array.from(pads).find((p): p is Gamepad => Boolean(p));
    const nextHeld = new Set<string>();
    let x = 0;
    let y = 0;
    if (pad) {
      const deadzone = 0.24;
      const ax = Math.abs(pad.axes[0] ?? 0) > deadzone ? pad.axes[0] : 0;
      const ay = Math.abs(pad.axes[1] ?? 0) > deadzone ? pad.axes[1] : 0;
      x = ax;
      y = ay;
      const button = (index: number): boolean => Boolean(pad.buttons[index]?.pressed);
      if (button(14) || ax < -0.4) x = -1;
      if (button(15) || ax > 0.4) x = 1;
      if (button(12) || ay < -0.4) y = -1;
      if (button(13) || ay > 0.4) y = 1;
      for (const [name, index] of Object.entries(this.gamepadBindings)) {
        if (button(index)) nextHeld.add(name);
      }
    }
    for (const name of nextHeld) if (!this.padHeld.has(name)) this.padPressed.add(name);
    for (const name of this.padHeld) if (!nextHeld.has(name)) this.padReleased.add(name);
    this.padHeld = nextHeld;
    this.padAxes = { x, y };
  }

  /** Consume edges for one fixed simulation step. */
  snapshot(): ActionSnapshot {
    if (!this.enabled) return { ...NEUTRAL_INPUT };
    this.pollGamepad();
    const left = this.actionHeld('left');
    const right = this.actionHeld('right');
    const up = this.actionHeld('up');
    const down = this.actionHeld('down');
    let x = (right ? 1 : 0) - (left ? 1 : 0);
    let y = (down ? 1 : 0) - (up ? 1 : 0);
    if (x === 0) x = this.padAxes.x;
    if (y === 0) y = this.padAxes.y;
    if (Math.abs(this.touch.x) > 0.05) x = this.touch.x;
    if (Math.abs(this.touch.y) > 0.05) y = this.touch.y;
    x = Math.max(-1, Math.min(1, x));
    y = Math.max(-1, Math.min(1, y));

    const rawSlidePressed = this.actionPressed('slide') || this.touchPressed.has('slide') || this.padPressed.has('slide');
    const rawSlideReleased = this.actionReleased('slide') || this.touchReleased.has('slide') || this.padReleased.has('slide');
    let slideHeld = this.actionHeld('slide') || this.touch.slide || this.padHeld.has('slide');
    let slidePressed = rawSlidePressed;
    let slideReleased = rawSlideReleased;
    if (this.toggleSlide) {
      if (rawSlidePressed) this.toggleLatched = !this.toggleLatched;
      slideHeld = this.toggleLatched;
      slidePressed = rawSlidePressed && this.toggleLatched;
      slideReleased = rawSlidePressed && !this.toggleLatched;
    }

    const result: ActionSnapshot = {
      x,
      y,
      jumpPressed: this.actionPressed('jump') || this.touchPressed.has('jump') || this.padPressed.has('jump'),
      jumpHeld: this.actionHeld('jump') || this.touch.jump || this.padHeld.has('jump'),
      jumpReleased: this.actionReleased('jump') || this.touchReleased.has('jump') || this.padReleased.has('jump'),
      slidePressed,
      slideHeld,
      slideReleased,
    };
    this.pressed.clear();
    this.released.clear();
    this.touchPressed.clear();
    this.touchReleased.clear();
    return result;
  }

  /** Non-consuming pause check for gameplay scenes (fixed-step snapshot owns edges). */
  isPausePressed(): boolean {
    return this.actionPressed('pause') || this.padHeld.has('pause');
  }

  /** Menu-only edges; same physical inputs but independent of gameplay consumption. */
  menuSnapshot(): { confirm: boolean; back: boolean; pause: boolean; x: number; y: number } {
    this.pollGamepad();
    const confirm = this.actionPressed('confirm') || this.padPressed.has('confirm') || this.touchPressed.has('jump');
    const back = this.actionPressed('back') || this.padPressed.has('back');
    const pause = this.actionPressed('pause') || this.padPressed.has('pause');
    const left = this.actionHeld('left');
    const right = this.actionHeld('right');
    const up = this.actionHeld('up');
    const down = this.actionHeld('down');
    let x = (right ? 1 : 0) - (left ? 1 : 0);
    let y = (down ? 1 : 0) - (up ? 1 : 0);
    if (x === 0) x = this.padAxes.x;
    if (y === 0) y = this.padAxes.y;
    this.pressed.clear();
    this.released.clear();
    this.touchPressed.clear();
    this.touchReleased.clear();
    return { confirm, back, pause, x, y };
  }
}

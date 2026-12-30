import { AudioManager } from '../audio/AudioManager';
import { SaveManager, Settings } from '../core/SaveManager';
import { DigitalAction, InputManager } from '../input/InputManager';
import { TouchControls } from '../input/TouchControls';
import { button, heading, label, overlay, panel, paragraph, row } from './dom';

export interface GameServices {
  save: SaveManager;
  audio: AudioManager;
  input: InputManager;
  settings: Settings;
  touch: TouchControls | null;
}

const REMAPPABLE: { action: DigitalAction; label: string }[] = [
  { action: 'left', label: 'Move left' },
  { action: 'right', label: 'Move right' },
  { action: 'up', label: 'Swim up / climb' },
  { action: 'down', label: 'Swim down' },
  { action: 'jump', label: 'Jump' },
  { action: 'slide', label: 'Slide / dive' },
  { action: 'pause', label: 'Pause' },
];

function captureGamepadButton(callback: (index: number) => void, onCancel: () => void): void {
  const started = performance.now();
  const poll = (): void => {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = Array.from(pads).find((p): p is Gamepad => Boolean(p));
    if (pad) {
      const index = pad.buttons.findIndex((b) => b.pressed);
      if (index >= 0) {
        callback(index);
        return;
      }
    }
    if (performance.now() - started > 6000) {
      onCancel();
      return;
    }
    requestAnimationFrame(poll);
  };
  requestAnimationFrame(poll);
}

export function openSettings(services: GameServices, onClose: () => void): () => void {
  const backdrop = overlay();
  const root = panel(backdrop);
  heading(root, 'Settings', 1);
  const settings = services.settings;

  const volume = (labelText: string, key: 'masterVolume' | 'musicVolume' | 'sfxVolume'): void => {
    const line = row(root);
    label(line, labelText);
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.value = String(Math.round(settings[key] * 100));
    slider.setAttribute('aria-label', labelText);
    slider.addEventListener('input', () => {
      settings[key] = Number(slider.value) / 100;
      services.audio.updateSettings(settings);
      services.save.saveSettings(settings);
    });
    line.appendChild(slider);
  };
  volume('Master volume', 'masterVolume');
  volume('Music volume', 'musicVolume');
  volume('SFX volume', 'sfxVolume');

  const toggle = (labelText: string, key: keyof Settings, onChange?: (value: boolean) => void): void => {
    const line = row(root);
    const id = `setting-${String(key)}`;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = id;
    input.checked = Boolean(settings[key]);
    input.addEventListener('change', () => {
      (settings as unknown as Record<string, boolean>)[key as string] = input.checked;
      onChange?.(input.checked);
      services.audio.updateSettings(settings);
      services.save.saveSettings(settings);
      services.touch?.updateSettings(settings);
    });
    const text = document.createElement('label');
    text.htmlFor = id;
    text.textContent = labelText;
    line.append(input, text);
  };
  toggle('Mute all audio', 'muted');
  toggle('Reduced motion', 'reducedMotion');
  toggle('Screen shake', 'screenShake');
  toggle('High contrast UI', 'highContrast');
  toggle('Toggle slide assist (accessibility)', 'toggleSlide', (value) => services.input.setToggleSlide(value));
  toggle('Show touch controls on desktop', 'showTouchControls');
  toggle('Left-handed touch layout', 'leftHanded');

  const selectRow = (labelText: string, options: [string, string][], value: string, onChange: (v: string) => void): void => {
    const line = row(root);
    label(line, labelText);
    const select = document.createElement('select');
    for (const [v, text] of options) {
      const option = document.createElement('option');
      option.value = v;
      option.textContent = text;
      select.appendChild(option);
    }
    select.value = value;
    select.addEventListener('change', () => onChange(select.value));
    line.appendChild(select);
  };
  selectRow('Graphics quality', [['auto', 'Auto'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], settings.quality,
    (value) => {
      settings.quality = value as Settings['quality'];
      services.save.saveSettings(settings);
    });
  selectRow('Touch direction', [['dpad', 'Directional pad'], ['joystick', 'Virtual joystick']], settings.touchLayout,
    (value) => {
      settings.touchLayout = value === 'joystick' ? 'joystick' : 'dpad';
      services.save.saveSettings(settings);
      services.touch?.updateSettings(settings);
    });
  selectRow('Text size', [['0.85', 'Small'], ['1', 'Normal'], ['1.15', 'Large'], ['1.3', 'Extra large']],
    String(settings.textScale),
    (value) => {
      settings.textScale = Number(value);
      services.save.saveSettings(settings);
    });

  const touchSize = row(root);
  label(touchSize, 'Touch control size');
  const sizeSlider = document.createElement('input');
  sizeSlider.type = 'range';
  sizeSlider.min = '80';
  sizeSlider.max = '140';
  sizeSlider.value = String(Math.round(settings.touchScale * 100));
  sizeSlider.setAttribute('aria-label', 'Touch control size');
  sizeSlider.addEventListener('input', () => {
    settings.touchScale = Number(sizeSlider.value) / 100;
    services.save.saveSettings(settings);
    services.touch?.updateSettings(settings);
  });
  touchSize.appendChild(sizeSlider);

  const opacity = row(root);
  label(opacity, 'Touch opacity');
  const opacitySlider = document.createElement('input');
  opacitySlider.type = 'range';
  opacitySlider.min = '30';
  opacitySlider.max = '100';
  opacitySlider.value = String(Math.round(settings.touchOpacity * 100));
  opacitySlider.setAttribute('aria-label', 'Touch opacity');
  opacitySlider.addEventListener('input', () => {
    settings.touchOpacity = Number(opacitySlider.value) / 100;
    services.save.saveSettings(settings);
    services.touch?.updateSettings(settings);
  });
  opacity.appendChild(opacitySlider);

  heading(root, 'Keyboard controls', 2);
  const bindings = services.input.getBindings();
  for (const { action, label: actionLabel } of REMAPPABLE) {
    const line = row(root);
    label(line, actionLabel);
    const keyButton = button(line, bindings[action].join(' / ') || 'Unbound', () => {
      keyButton.textContent = 'Press a key…';
      const handler = (event: KeyboardEvent): void => {
        event.preventDefault();
        event.stopPropagation();
        window.removeEventListener('keydown', handler, true);
        if (event.code !== 'Escape') {
          services.input.remap(action, event.code);
          services.input.persistBindings();
        }
        keyButton.textContent = services.input.getBindings()[action].join(' / ') || 'Unbound';
      };
      window.addEventListener('keydown', handler, true);
    }, { className: 'pp-key' });
  }
  button(root, 'Reset keyboard defaults', () => {
    services.input.resetBindings();
    services.input.persistBindings();
    onClose();
  });

  heading(root, 'Gamepad', 2);
  paragraph(root, 'D-pad or left stick moves; south face button jumps; west face button slides/dives; Start pauses.',
    'pp-help');
  const padRow = row(root);
  const pad = services.input.getGamepadBindings();
  button(padRow, `Jump: button ${pad.jump}`, () => {
    captureGamepadButton((index) => {
      services.input.remapGamepad('jump', index);
      services.input.persistBindings();
      onClose();
    }, () => undefined);
  });
  button(padRow, `Slide: button ${pad.slide}`, () => {
    captureGamepadButton((index) => {
      services.input.remapGamepad('slide', index);
      services.input.persistBindings();
      onClose();
    }, () => undefined);
  });

  heading(root, 'Controls help', 2);
  paragraph(root,
    'Move: arrows or WASD. Jump: Space (hold for height). Slide: hold Shift while moving; release to stand when there is room. In the air, press Shift once to dive. Swim with direction + jump near the surface. Pause: Esc. Gamepad and touch use the same actions.',
    'pp-help');

  const closeRow = row(root);
  const close = (): void => {
    backdrop.remove();
    onClose();
  };
  button(closeRow, 'Done', close, { primary: true });
  root.querySelector<HTMLElement>('input, select, button')?.focus();
  root.scrollTop = 0;
  return close;
}
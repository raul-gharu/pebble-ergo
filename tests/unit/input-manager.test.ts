import { describe, expect, it } from 'vitest';
import { InputManager } from '../../src/input/InputManager';

function keyEvent(code: string): KeyboardEvent {
  return { code, target: null, preventDefault: () => undefined } as unknown as KeyboardEvent;
}

describe('InputManager scene-transition state', () => {
  it('keeps a physically held direction across clearEdges but resets it on full clear', () => {
    const input = new InputManager();
    const handlers = input as unknown as {
      onKeyDown: (event: KeyboardEvent) => void;
      onKeyUp: (event: KeyboardEvent) => void;
    };
    handlers.onKeyDown(keyEvent('ArrowRight'));
    expect(input.snapshot().x).toBe(1);

    // Scene create/restart clears stale edges, not the key still held by the player.
    input.clearEdges();
    expect(input.snapshot().x).toBe(1);

    handlers.onKeyUp(keyEvent('ArrowRight'));
    expect(input.snapshot().x).toBe(0);

    handlers.onKeyDown(keyEvent('ArrowRight'));
    input.clearAll();
    expect(input.snapshot().x).toBe(0);
  });
});
let styleInstalled = false;

function installStyle(): void {
  if (styleInstalled) return;
  styleInstalled = true;
  const style = document.createElement('style');
  style.textContent = `
    .pp-overlay { position:absolute; inset:0; display:flex; align-items:center; justify-content:center; background:rgba(8,15,28,.66); z-index:30; padding:16px; box-sizing:border-box; }
    .pp-panel { background:linear-gradient(180deg,#1b3050,#121e30); border:2px solid #426487; border-radius:10px; padding:18px 20px; max-width:min(560px,94vw); max-height:88vh; overflow:auto; box-shadow:0 8px 0 rgba(0,0,0,.35); color:#f3fafc; font-family:ui-monospace,Menlo,Consolas,monospace; }
    .pp-panel h1,.pp-panel h2 { margin:0 0 10px; color:#b8e7f5; font-size:22px; letter-spacing:1px; }
    .pp-panel p { line-height:1.45; font-size:14px; }
    .pp-row { display:flex; flex-wrap:wrap; gap:8px; margin:10px 0; align-items:center; }
    .pp-button { appearance:none; border:2px solid #42718d; background:#233b5d; color:#f3fafc; border-radius:6px; padding:10px 16px; min-height:44px; font:inherit; font-size:15px; cursor:pointer; }
    .pp-button:hover { background:#2f4d73; }
    .pp-button:active { transform:translateY(1px); }
    .pp-button.primary { background:#d63845; border-color:#f05257; }
    .pp-button.primary:hover { background:#f05257; }
    .pp-button:disabled { opacity:.45; cursor:not-allowed; }
    .pp-label { font-size:13px; color:#b8e7f5; min-width:150px; }
    .pp-panel input[type=range] { flex:1; min-width:120px; accent-color:#62dccd; }
    .pp-panel select { background:#121e30; color:#f3fafc; border:1px solid #426487; border-radius:4px; min-height:38px; padding:4px 8px; font:inherit; }
    .pp-panel input[type=checkbox] { width:22px; height:22px; accent-color:#62dccd; }
    .pp-key { min-width:110px; text-align:center; font-size:12px; }
    .pp-help { font-size:12px; color:#8fb6ca; }
    .pp-title-menu { position:absolute; left:7%; bottom:10%; display:flex; flex-direction:column; gap:8px; z-index:20; }
    .pp-title-menu .pp-button { min-width:210px; text-align:left; background:rgba(18,30,48,.9); }
    .pp-dialogue { position:absolute; left:50%; bottom:8%; transform:translateX(-50%); width:min(620px,90vw); background:rgba(10,18,32,.92); border:2px solid #b8e7f5; border-radius:8px; padding:12px 16px; z-index:25; font-size:15px; line-height:1.4; }
    .pp-toast { position:absolute; left:50%; top:18%; transform:translateX(-50%); background:rgba(18,30,48,.9); border:1px solid #62dccd; padding:8px 14px; border-radius:6px; z-index:22; font-size:13px; }
    .pp-hud-button { position:absolute; top:8px; right:8px; z-index:24; min-width:44px; min-height:44px; padding:6px 10px; font-size:16px; }
    .pp-touch { position:absolute; inset:0; z-index:18; pointer-events:none; }
    .pp-touch button { pointer-events:auto; position:absolute; border:2px solid rgba(184,231,245,.65); background:rgba(24,43,67,.55); color:#f3fafc; border-radius:50%; width:64px; height:64px; font:inherit; font-size:13px; touch-action:none; user-select:none; -webkit-user-select:none; }
    .pp-touch .dpad button { border-radius:10px; width:52px; height:52px; }
    .pp-touch .action { width:70px; height:70px; }
    .pp-touch .stick-base { position:absolute; width:116px; height:116px; border:2px solid rgba(184,231,245,.4); border-radius:50%; pointer-events:none; }
    .pp-touch .stick-knob { position:absolute; width:52px; height:52px; border-radius:50%; background:rgba(98,220,205,.55); pointer-events:none; }
    @media (pointer:fine) { .pp-touch.auto-hidden { display:none; } }
    @media (orientation:portrait) { .pp-panel { max-height:70vh; } }
  `;
  document.head.appendChild(style);
}

export function uiRoot(): HTMLElement {
  installStyle();
  const root = document.getElementById('ui-root');
  if (!root) throw new Error('Missing #ui-root');
  return root;
}

export function clearUI(): void {
  uiRoot().replaceChildren();
}

export function overlay(): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'pp-overlay';
  uiRoot().appendChild(el);
  return el;
}

export function panel(parent: HTMLElement = uiRoot()): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'pp-panel';
  parent.appendChild(el);
  return el;
}

export function heading(parent: HTMLElement, text: string, level: 1 | 2 = 2): HTMLHeadingElement {
  const el = document.createElement(level === 1 ? 'h1' : 'h2');
  el.textContent = text;
  parent.appendChild(el);
  return el;
}

export function paragraph(parent: HTMLElement, text: string, className = ''): HTMLParagraphElement {
  const el = document.createElement('p');
  el.textContent = text;
  if (className) el.className = className;
  parent.appendChild(el);
  return el;
}

export function row(parent: HTMLElement): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'pp-row';
  parent.appendChild(el);
  return el;
}

export function button(
  parent: HTMLElement,
  label: string,
  onClick: () => void,
  options: { primary?: boolean; className?: string; ariaLabel?: string } = {},
): HTMLButtonElement {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `pp-button${options.primary ? ' primary' : ''}${options.className ? ` ${options.className}` : ''}`;
  el.textContent = label;
  if (options.ariaLabel) el.setAttribute('aria-label', options.ariaLabel);
  el.addEventListener('click', onClick);
  parent.appendChild(el);
  return el;
}

export function label(parent: HTMLElement, text: string): HTMLSpanElement {
  const span = document.createElement('span');
  span.className = 'pp-label';
  span.textContent = text;
  parent.appendChild(span);
  return span;
}

export function toast(text: string, durationMs = 2400): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'pp-toast';
  el.setAttribute('role', 'status');
  el.textContent = text;
  uiRoot().appendChild(el);
  window.setTimeout(() => el.remove(), durationMs);
  return el;
}

export function dialogue(speaker: string, text: string, onAdvance?: () => void): HTMLDivElement {
  document.querySelectorAll('.pp-dialogue').forEach((el) => el.remove());
  const el = document.createElement('div');
  el.className = 'pp-dialogue';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-live', 'polite');
  el.textContent = `${speaker}: ${text}`;
  uiRoot().appendChild(el);
  if (onAdvance) {
    const advance = (): void => {
      el.remove();
      onAdvance();
    };
    el.addEventListener('click', advance, { once: true });
  }
  return el;
}

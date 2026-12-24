let ctx = null;

function getCtx(enabled) {
  if (!enabled) return null;
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function beepMove(enabled) {
  const c = getCtx(enabled);
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(260, c.currentTime);
  o.frequency.exponentialRampToValueAtTime(120, c.currentTime + 0.07);
  g.gain.setValueAtTime(0.14, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.08);
  o.connect(g).connect(c.destination);
  o.start();
  o.stop(c.currentTime + 0.09);
}

export function beepCapture(enabled, combo = 1) {
  const c = getCtx(enabled);
  if (!c) return;
  const freq = 350 + Math.min(combo, 4) * 65;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(freq, c.currentTime);
  o.frequency.exponentialRampToValueAtTime(freq * 1.4, c.currentTime + 0.14);
  g.gain.setValueAtTime(0.12, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.16);
  o.connect(g).connect(c.destination);
  o.start();
  o.stop(c.currentTime + 0.17);
}

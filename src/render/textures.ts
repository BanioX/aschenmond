/**
 * Laufzeit-Texturen aus Code: Leuchten, Funken, Rauch, Splitter, Ringe, Runen, Geschosse, Schatten, Ziffern.
 * Alle weiß (oder neutral) gemalt und später eingefärbt (tint).
 */
export type TexMap = Record<string, HTMLCanvasElement>;

function cv(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  return c;
}
function radial(size: number, stops: [number, string][]): HTMLCanvasElement {
  return cv(size, size, (g) => {
    const r = size / 2, gr = g.createRadialGradient(r, r, 0, r, r, r);
    for (const [o, c] of stops) gr.addColorStop(o, c);
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
  });
}

export function makeTextures(): TexMap {
  const T: TexMap = {};
  T.glow = radial(128, [[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,255,255,0.55)'], [0.6, 'rgba(255,255,255,0.15)'], [1, 'rgba(255,255,255,0)']]);
  T.light = radial(256, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,0.7)'], [0.7, 'rgba(255,255,255,0.22)'], [1, 'rgba(255,255,255,0)']]);
  T.soft = radial(64, [[0, 'rgba(255,255,255,0.9)'], [0.5, 'rgba(255,255,255,0.35)'], [1, 'rgba(255,255,255,0)']]);
  T.dot = cv(4, 4, (g) => { g.fillStyle = '#fff'; g.fillRect(1, 0, 2, 4); g.fillRect(0, 1, 4, 2); });
  T.px = cv(2, 2, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 2, 2); });
  T.spark = cv(16, 4, (g) => { const gr = g.createLinearGradient(0, 0, 16, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, '#fff'); g.fillStyle = gr; g.fillRect(0, 1, 16, 2); });
  T.smoke = cv(48, 48, (g) => {
    for (let i = 0; i < 7; i++) {
      const x = 24 + Math.cos(i * 2.1) * 8, y = 24 + Math.sin(i * 1.7) * 7, r = 10 + (i % 3) * 3;
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    }
  });
  T.shard = cv(10, 10, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(5, 0); g.lineTo(8, 5); g.lineTo(5, 10); g.lineTo(2, 5); g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.moveTo(5, 0); g.lineTo(8, 5); g.lineTo(5, 10); g.closePath(); g.fill(); });
  T.rock = cv(10, 9, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(2, 2); g.lineTo(7, 0); g.lineTo(10, 5); g.lineTo(6, 9); g.lineTo(0, 7); g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(4, 5, 6, 4); });
  T.ember = cv(6, 6, (g) => { const gr = g.createRadialGradient(3, 3, 0, 3, 3, 3); gr.addColorStop(0, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 6, 6); });
  T.leaf = cv(8, 5, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(4, 2.5, 4, 2, 0.3, 0, 7); g.fill(); });
  T.flake = cv(5, 5, (g) => { g.fillStyle = '#fff'; g.fillRect(2, 0, 1, 5); g.fillRect(0, 2, 5, 1); g.fillRect(1, 1, 3, 3); });
  T.drop = cv(2, 10, (g) => { const gr = g.createLinearGradient(0, 0, 0, 10); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.8)'); g.fillStyle = gr; g.fillRect(0, 0, 2, 10); });
  T.ring = cv(128, 128, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.stroke(); g.globalAlpha = 0.35; g.lineWidth = 14; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); });
  T.ringthin = cv(128, 128, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.stroke(); });
  T.disc = radial(64, [[0, 'rgba(255,255,255,0.5)'], [0.85, 'rgba(255,255,255,0.3)'], [1, 'rgba(255,255,255,0)']]);
  T.shadow = cv(64, 32, (g) => { const gr = g.createRadialGradient(32, 16, 0, 32, 16, 32); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.setTransform(1, 0, 0, 0.5, 0, 8); g.fillStyle = gr; g.fillRect(0, -16, 64, 64); });
  T.slash = cv(96, 96, (g) => {
    // Schwungbogen (zeigt nach rechts, Mitte links)
    for (let i = 0; i < 18; i++) {
      const a0 = -1.1 + i * 0.12, a = 1 - Math.abs(i - 9) / 10;
      g.strokeStyle = `rgba(255,255,255,${0.15 + a * 0.75})`; g.lineWidth = 2 + a * 6;
      g.beginPath(); g.arc(20, 48, 58, a0, a0 + 0.14); g.stroke();
    }
  });
  T.rune = cv(48, 48, (g) => {
    g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.lineCap = 'round';
    g.beginPath(); g.arc(24, 24, 20, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(24, 8); g.lineTo(24, 40); g.moveTo(14, 16); g.lineTo(34, 32); g.moveTo(34, 16); g.lineTo(14, 32); g.stroke();
    g.beginPath(); g.arc(24, 24, 7, 0, 7); g.stroke();
  });
  T.circle = cv(192, 96, (g) => {
    // Bannkreis am Boden (Iso-Ellipse) mit Zeichen
    g.translate(96, 48); g.scale(1, 0.5);
    g.strokeStyle = '#fff'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 88, 0, 7); g.stroke();
    g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 74, 0, 7); g.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.save(); g.rotate(a); g.beginPath(); g.moveTo(76, -6); g.lineTo(86, 0); g.lineTo(76, 6); g.stroke(); g.restore(); }
    g.beginPath(); for (let i = 0; i <= 5; i++) { const a = (i * 2 * Math.PI * 2) / 5 - Math.PI / 2; const x = Math.cos(a) * 70, y = Math.sin(a) * 70; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
  });
  // Geschosse (zeigen nach rechts)
  T.p_arrow = cv(34, 7, (g) => { g.fillStyle = '#6b4a2b'; g.fillRect(4, 3, 24, 1.5); g.fillStyle = '#d8d8e0'; g.beginPath(); g.moveTo(34, 3.5); g.lineTo(27, 0.5); g.lineTo(27, 6.5); g.fill(); g.fillStyle = '#e8e0d0'; g.fillRect(0, 1, 6, 1.5); g.fillRect(0, 4.5, 6, 1.5); });
  T.p_bolt = cv(26, 7, (g) => { g.fillStyle = '#4a3420'; g.fillRect(2, 2.5, 18, 2); g.fillStyle = '#c8ccd8'; g.beginPath(); g.moveTo(26, 3.5); g.lineTo(19, 0); g.lineTo(19, 7); g.fill(); g.fillStyle = '#9a2a2a'; g.fillRect(0, 1, 4, 5); });
  T.p_knife = cv(18, 6, (g) => { g.fillStyle = '#d0d4e0'; g.beginPath(); g.moveTo(18, 3); g.lineTo(7, 0.5); g.lineTo(7, 5.5); g.fill(); g.fillStyle = '#3a2a1e'; g.fillRect(0, 2, 7, 2); });
  T.p_feather = cv(20, 8, (g) => { g.fillStyle = '#20202a'; g.beginPath(); g.ellipse(10, 4, 10, 3, 0, 0, 7); g.fill(); g.strokeStyle = '#6a6a80'; g.beginPath(); g.moveTo(0, 4); g.lineTo(20, 4); g.stroke(); });
  T.p_spit = radial(20, [[0, 'rgba(255,255,255,1)'], [0.5, 'rgba(255,255,255,0.8)'], [1, 'rgba(255,255,255,0)']]);
  T.p_orb = radial(32, [[0, '#ffffff'], [0.3, 'rgba(255,255,255,0.95)'], [0.6, 'rgba(255,255,255,0.4)'], [1, 'rgba(255,255,255,0)']]);
  T.p_wave = cv(24, 48, (g) => { const gr = g.createLinearGradient(0, 0, 24, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.9)'); g.fillStyle = gr; g.beginPath(); g.ellipse(12, 24, 12, 23, 0, -1.6, 1.6); g.fill(); });
  T.ground_arc = cv(4, 4, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 4, 4); });
  return T;
}

/** Ziffern-Schrift (fest breit) für Schadenszahlen: "0123456789+-!.*" */
export const FONT_CHARS = '0123456789+-!.* ';
export function makeDigitFont(): HTMLCanvasElement {
  const W = 10, H = 14;
  return cv(W * FONT_CHARS.length, H, (g) => {
    g.font = 'bold 13px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < FONT_CHARS.length; i++) {
      const ch = FONT_CHARS[i], x = i * W + W / 2;
      g.lineWidth = 3; g.strokeStyle = '#140c0c'; g.strokeText(ch, x, H / 2 + 1);
      g.fillStyle = '#ffffff'; g.fillText(ch, x, H / 2 + 1);
    }
    // Pixel-hart machen
    const d = g.getImageData(0, 0, W * FONT_CHARS.length, H), p = d.data;
    for (let i = 3; i < p.length; i += 4) p[i] = p[i] > 100 ? 255 : 0;
    g.putImageData(d, 0, 0);
  });
}

import { getSettings, FONTS } from './settings';

// يرسم الذكر في صورة بألوان الموقع (1080 عرض — مناسبة لواتساب والستوري)
const W = 1080;
const PAD = 110;

const wrapLines = (ctx, text, maxWidth) => {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
};

const star8 = (ctx, cx, cy, r) => {
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI / 8) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.42;
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath();
};

export async function renderDhikrImage({ text, title, footer }) {
  const fontCss = (FONTS[getSettings().font] || FONTS.amiri).css;
  try {
    await Promise.all([document.fonts.load(`700 60px ${fontCss}`), document.fonts.load(`700 40px 'Cairo'`)]);
  } catch (e) {}

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.direction = 'rtl';

  // حجم الخط حسب طول النص
  let size = text.length < 80 ? 70 : text.length < 200 ? 58 : text.length < 420 ? 48 : 40;
  let lines;
  let lineH;
  for (;;) {
    ctx.font = `700 ${size}px ${fontCss}`;
    lines = wrapLines(ctx, text, W - PAD * 2);
    lineH = size * 1.85;
    if (lines.length * lineH < 1500 || size <= 30) break;
    size -= 4;
  }

  const textH = lines.length * lineH;
  const H = Math.max(1080, Math.min(1920, Math.round(textH + 560)));
  canvas.width = W;
  canvas.height = H;
  ctx.direction = 'rtl';

  // الخلفية
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#0f3d30');
  g.addColorStop(1, '#061a14');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // زخرفة النجوم
  ctx.strokeStyle = 'rgba(200, 162, 74, 0.12)';
  ctx.lineWidth = 2;
  for (let y = 0; y < H + 90; y += 90) {
    for (let x = (y / 90) % 2 ? 45 : 0; x < W + 90; x += 90) {
      star8(ctx, x, y, 30);
      ctx.stroke();
    }
  }

  // الإطار
  ctx.strokeStyle = 'rgba(200, 162, 74, 0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(40, 40, W - 80, H - 80, 36) : ctx.rect(40, 40, W - 80, H - 80);
  ctx.stroke();

  // العنوان
  ctx.textAlign = 'center';
  ctx.fillStyle = '#c8a24a';
  ctx.font = `800 34px 'Cairo', sans-serif`;
  ctx.fillText(title, W / 2, 150);
  ctx.fillRect(W / 2 - 40, 180, 80, 3);

  // النص
  ctx.fillStyle = '#fdf8ea';
  ctx.font = `700 ${size}px ${fontCss}`;
  const startY = (H - textH) / 2 + size;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, startY + i * lineH));

  // التذييل
  ctx.fillStyle = 'rgba(239, 226, 189, 0.75)';
  ctx.font = `700 28px 'Cairo', sans-serif`;
  ctx.fillText(footer, W / 2, H - 100);

  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

/** يشارك الصورة لو الجهاز يسمح، ولو لأ ينزّلها */
export async function shareDhikrImage({ text, title, footer, filename = 'dhikr.png' }) {
  const blob = await renderDhikrImage({ text, title, footer });
  const file = new File([blob], filename, { type: 'image/png' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'downloaded';
}

// The HUD's shared look: dark peat-wood panels with a brass rule, parchment text.

export const FONT = {
  title: "Georgia, 'Palatino Linotype', 'Book Antiqua', serif",
  body: "'Trebuchet MS', 'Segoe UI', Verdana, sans-serif",
};

export function panel(ctx, x, y, w, h, alpha = 0.86) {
  ctx.save();
  ctx.fillStyle = `rgba(28, 22, 17, ${alpha})`;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201, 165, 74, 0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 4, w - 8, h - 8, 5);
  ctx.stroke();
  ctx.restore();
}

/** Text with a dark outline so it reads over any ground. */
export function outlinedText(ctx, text, x, y, fill = '#efe2c2', stroke = 'rgba(15, 12, 9, 0.9)', width = 4) {
  ctx.lineWidth = width;
  ctx.strokeStyle = stroke;
  ctx.lineJoin = 'round';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

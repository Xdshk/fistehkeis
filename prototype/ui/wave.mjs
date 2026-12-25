// Волна на первом экране и у названия проекта. Чистое украшение: ни данных, ни движения.
const LINES = 34;

function draw(wave) {
  const pen = wave.getContext("2d");
  const { width, height } = wave;

  const fade = pen.createLinearGradient(0, 0, width, 0);
  fade.addColorStop(0.08, "rgba(240,239,234,0)");
  fade.addColorStop(0.34, "rgba(240,239,234,0.3)");
  fade.addColorStop(0.5, "rgba(240,239,234,0.75)");
  fade.addColorStop(0.86, "rgba(240,239,234,0.42)");
  fade.addColorStop(1, "rgba(240,239,234,0)");
  pen.strokeStyle = fade;
  pen.lineWidth = 1.5;

  // Размах пучка меняет знак, поэтому линии сходятся и расходятся снова.
  // Небольшой сдвиг между линиями растягивает схождение, чтобы не было жёсткой точки.
  for (let line = 0; line < LINES; line++) {
    const place = line / (LINES - 1) - 0.5;
    pen.beginPath();
    for (let step = 0; step <= 150; step++) {
      const x = step / 150;
      const phase = x - 0.46 + place * 0.16;
      const y = (0.5 - 0.07 * Math.sin(x * Math.PI * 2) - 0.84 * place * Math.sin(phase * Math.PI * 1.15)) * height;
      if (step) pen.lineTo(x * width, y);
      else pen.moveTo(0, y);
    }
    pen.stroke();
  }
}

for (const wave of document.querySelectorAll(".board-wave")) draw(wave);

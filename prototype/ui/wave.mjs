const wave = document.querySelector(".economic-strip canvas");
const pen = wave.getContext("2d");
const fade = pen.createLinearGradient(0, 0, wave.width, 0);
fade.addColorStop(0, "transparent");
fade.addColorStop(0.48, "rgba(255,255,255,0.82)");
fade.addColorStop(1, "transparent");
pen.strokeStyle = fade;
pen.lineWidth = 1.3;
for (let line = 0; line < 17; line++) {
  const offset = line * 8;
  pen.beginPath();
  pen.moveTo(0, 60 + offset);
  pen.bezierCurveTo(405, 380 - offset * 1.7, 535, -240 + offset * 2.3, 1000, 160 - offset);
  pen.stroke();
}

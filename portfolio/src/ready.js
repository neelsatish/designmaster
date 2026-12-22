// The laptop's screen: one word, "Ready?", in the face of the name on the page, on the background the page has behind it,
// so falling into the screen lands on the same dark.
export function drawReady(x, w, h) {
  x.fillStyle = '#141414'; x.fillRect(0, 0, w, h);
  x.fillStyle = '#ece8db'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.letterSpacing = `${-0.045 * w * 0.155}px`; x.font = `600 ${w * 0.155}px "Unbounded Variable", "Arial Black", sans-serif`;
  x.fillText('Ready?', w / 2, h * 0.51);
}

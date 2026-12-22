// For pictures drawn once and then left alone (the sky, the planet): the shader draws on a hidden canvas and the result is
// copied to a plain one on the page. Phones throw away WebGL pictures when the page has been in the background, and allow
// only so many at once; a plain canvas stays.
export function drawnOnce(canvas, options) {
  const work = document.createElement('canvas'), gl = work.getContext('webgl2', { ...options, preserveDrawingBuffer: true });
  if (!gl) return null;
  const page = canvas.getContext('2d');
  return {
    gl,
    size(w, h) { work.width = w; work.height = h; },
    keep() {
      if (gl.isContextLost()) return;                        // keep the last good picture
      canvas.width = work.width; canvas.height = work.height; page.drawImage(work, 0, 0);
    },
  };
}

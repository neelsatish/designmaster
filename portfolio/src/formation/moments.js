// The three views of each real piece that become Formation cards. The piece is drawn at 16:10 and a portrait window is
// cut from it: crop = [centre x, centre y, height], as fractions of the picture (y from the top); t = shader time.
export const MOMENTS = {
  glyphs: [{ t: 2.2, crop: [0.14, 0.5, 0.52] }, { t: 2.2, crop: [0.38, 0.5, 0.52] }, { t: 2.2, crop: [0.62, 0.5, 0.52] }],
  moss: [{ t: 0, crop: [0.5, 0.47, 0.92] }, { t: 3, mouse: [0.2, 0.8], crop: [0.42, 0.52, 0.42] }, { t: 6, mouse: [0.9, 0.25], crop: [0.62, 0.38, 0.5] }],
  prism: [{ t: 4, crop: [0.5, 0.5, 1] }, { t: 9, crop: [0.78, 0.62, 0.6] }, { t: 15, crop: [0.4, 0.45, 0.5] }],
  horizon: [{ t: 5.5, crop: [0.75, 0.45, 1] }, { t: 14, crop: [0.3, 0.5, 0.6] }, { t: 25, crop: [0.72, 0.3, 0.5] }],
};

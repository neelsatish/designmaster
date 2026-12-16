// Wireframe stand-ins for designed pieces. They are deliberately plain: each one only says
// what kind of piece will sit there. Swap each for a real 16:10 image of the piece.

const svg = (body, bg) =>
  `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect width="320" height="200" fill="${bg}"/>${body}</svg>`;
const line = 'stroke-opacity=".55" fill="none"';

const art = {
  // Interfaces: light navy on deep navy
  ui: () =>
    svg(
      `<g stroke="#8fa3f0" ${line}>
         <rect x="20" y="18" width="280" height="164" rx="8"/>
         <line x1="88" y1="18" x2="88" y2="182"/>
         ${[38, 54, 70, 86].map((y) => `<line x1="32" y1="${y}" x2="76" y2="${y}"/>`).join('')}
         <rect x="104" y="34" width="120" height="22" rx="6"/>
         <rect x="160" y="68" width="124" height="30" rx="6"/>
         <rect x="104" y="110" width="104" height="20" rx="6"/>
         <rect x="104" y="156" width="180" height="16" rx="5"/>
       </g>`,
      '#10132a'
    ),
  dash: () =>
    svg(
      `<g stroke="#8fa3f0" ${line}>
         <rect x="20" y="18" width="84" height="52" rx="6"/><rect x="118" y="18" width="84" height="52" rx="6"/><rect x="216" y="18" width="84" height="52" rx="6"/>
         <rect x="20" y="84" width="182" height="98" rx="6"/><rect x="216" y="84" width="84" height="98" rx="6"/>
       </g>
       <polyline points="32,164 62,140 92,150 122,112 152,124 188,98" stroke="#8fa3f0" fill="none" stroke-width="2"/>
       ${[0, 1, 2, 3].map((i) => `<rect x="228" y="${100 + i * 20}" width="${56 - i * 10}" height="8" rx="2" fill="#8fa3f0" fill-opacity=".45"/>`).join('')}`,
      '#10132a'
    ),
  // Brands: gold on warm near-black
  mark: () =>
    svg(
      `<circle cx="160" cy="88" r="36" fill="none" stroke="#f2b33d" stroke-width="2"/>
       <path d="M160 64 L180 104 L140 104 Z" fill="#f2b33d" fill-opacity=".85"/>
       <rect x="110" y="142" width="100" height="10" rx="2" fill="#f2e9d6" fill-opacity=".7"/>
       ${[0, 1, 2, 3, 4].map((i) => `<rect x="${86 + i * 32}" y="168" width="20" height="14" rx="2" fill="${['#f2b33d', '#f2e9d6', '#8a5f14', '#3a2a0e', '#d9b77a'][i]}"/>`).join('')}`,
      '#16130c'
    ),
  poster: () =>
    svg(
      `<rect x="108" y="12" width="104" height="176" fill="#241c0c" stroke="#f2b33d" stroke-opacity=".5"/>
       <circle cx="160" cy="74" r="30" fill="#f2b33d" fill-opacity=".85"/>
       <rect x="120" y="128" width="80" height="12" fill="#f2e9d6" fill-opacity=".8"/>
       <rect x="120" y="146" width="60" height="12" fill="#f2e9d6" fill-opacity=".8"/>
       <rect x="120" y="170" width="44" height="5" fill="#f2e9d6" fill-opacity=".4"/>`,
      '#16130c'
    ),
  // Motion: orange on deep brown-black
  timeline: () =>
    svg(
      `<rect x="60" y="16" width="200" height="112" rx="6" fill="none" stroke="#ec6a2c" stroke-opacity=".55"/>
       <rect x="96" y="58" width="128" height="14" rx="2" fill="#f2e9d6" fill-opacity=".8"/>
       <rect x="120" y="80" width="80" height="6" rx="2" fill="#ec6a2c" fill-opacity=".6"/>
       <rect x="20" y="146" width="280" height="38" rx="4" fill="#2a160c"/>
       ${[0, 1, 2, 3, 4].map((i) => `<rect x="${24 + i * 56}" y="${150 + (i % 2) * 16}" width="${48 - (i % 2) * 14}" height="12" rx="2" fill="#ec6a2c" fill-opacity="${0.35 + (i % 3) * 0.2}"/>`).join('')}
       <rect x="150" y="140" width="2" height="50" fill="#f2e9d6"/>`,
      '#170e0a'
    ),
  orbit: () =>
    svg(
      `<g fill="none" stroke="#ec6a2c" stroke-opacity=".5">
         <ellipse cx="160" cy="100" rx="110" ry="40"/><ellipse cx="160" cy="100" rx="70" ry="25"/>
       </g>
       <circle cx="160" cy="100" r="14" fill="#f2e9d6"/>
       ${[0, 1, 2, 3, 4, 5].map((i) => {
         const a = i * 1.05;
         return `<circle cx="${160 + Math.cos(a) * 110}" cy="${100 + Math.sin(a) * 40}" r="${3 + (i % 3)}" fill="#ec6a2c" fill-opacity="${0.4 + i * 0.1}"/>`;
       }).join('')}`,
      '#170e0a'
    ),
  // Games: light red on deep red-black
  arcade: () =>
    svg(
      `${Array.from({ length: 8 }, (_, i) => {
        const x = 22 + (i % 4) * 72, y = 26 + Math.floor(i / 4) * 78;
        return `<rect x="${x}" y="${y}" width="64" height="66" rx="6" fill="#2a1210" stroke="#f0705d" stroke-opacity=".5"/><rect x="${x + 20}" y="${y + 18}" width="24" height="24" fill="#f0705d" fill-opacity="${0.4 + (i % 4) * 0.15}" ${i % 2 ? 'rx="12"' : ''}/>`;
      }).join('')}`,
      '#160b0b'
    ),
  sprites: () =>
    svg(
      `${Array.from({ length: 6 }, (_, i) => {
        const x = 28 + i * 46;
        return `<g transform="translate(${x} 70)" fill="#f0705d" fill-opacity=".8">
          <rect x="12" y="0" width="12" height="12"/><rect x="6" y="14" width="24" height="18"/>
          <rect x="${6 + (i % 2) * 4}" y="34" width="8" height="${14 - (i % 3) * 3}"/><rect x="${22 - (i % 2) * 4}" y="34" width="8" height="${8 + (i % 3) * 3}"/>
        </g>`;
      }).join('')}
       <line x1="20" y1="132" x2="300" y2="132" stroke="#f0705d" stroke-opacity=".3"/>`,
      '#160b0b'
    ),
};

export const artFor = (key) => (art[key] ? art[key]() : svg('', '#111'));

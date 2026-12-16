// Small hand-drawn SVG stand-ins for each project's real screenshot.
// Each one uses that project's own palette so the card reads as the project, not as a grey box.
// Replace with real screenshots later (keep 16:10).

const svg = (body, bg) =>
  `<svg viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><rect width="320" height="200" fill="${bg}"/>${body}</svg>`;

const art = {
  // Design master: the vault as a linked-note graph.
  vault: () => {
    const n = [
      [160, 100, 9], [92, 62, 5], [230, 58, 6], [250, 140, 5], [96, 146, 6], [180, 40, 4],
      [54, 104, 4], [282, 96, 4], [140, 164, 4], [208, 172, 3], [126, 30, 3], [40, 44, 3],
    ];
    const e = [[0,1],[0,2],[0,3],[0,4],[0,5],[1,6],[2,7],[4,8],[3,9],[1,10],[6,11],[2,5],[3,7]];
    return svg(
      e.map(([a, b]) => `<line x1="${n[a][0]}" y1="${n[a][1]}" x2="${n[b][0]}" y2="${n[b][1]}" stroke="#cfd8ff" stroke-opacity=".28"/>`).join('') +
        n.map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${i ? '#cfd8ff' : '#fff6e8'}" fill-opacity="${i ? 0.75 : 1}"/>`).join('') +
        `<text x="16" y="186" fill="#cfd8ff" fill-opacity=".6" font-family="JetBrains Mono Variable, monospace" font-size="10">vault.py pack "portfolio"</text>`,
      '#0a0c14'
    );
  },
  // Myriad: true-black window, monochrome chat.
  myriad: () =>
    svg(
      `<rect x="14" y="14" width="292" height="172" rx="8" fill="#0b0b0d" stroke="#26262b"/>
       <rect x="14" y="14" width="70" height="172" rx="8" fill="#151518"/>
       ${[40, 58, 76, 94].map((y, i) => `<rect x="24" y="${y}" width="${i ? 44 : 50}" height="7" rx="3" fill="#fff" fill-opacity="${i ? 0.18 : 0.7}"/>`).join('')}
       <rect x="100" y="40" width="130" height="26" rx="8" fill="#1c1c20"/>
       <rect x="160" y="78" width="132" height="34" rx="8" fill="#fff" fill-opacity=".92"/>
       <rect x="100" y="124" width="110" height="20" rx="8" fill="#1c1c20"/>
       <rect x="100" y="158" width="192" height="18" rx="6" fill="none" stroke="#3f3f46"/>
       <circle cx="282" cy="167" r="4" fill="#4ade80"/>`,
      '#000'
    ),
  // The Cinder Project: paper, ink rules, an ember mark.
  cinder: () =>
    svg(
      `<rect x="24" y="24" width="272" height="152" fill="#fffaf2" stroke="#2e160a"/>
       <rect x="40" y="42" width="24" height="24" fill="#b24e17"/>
       <rect x="74" y="48" width="90" height="10" fill="#2e160a"/>
       <line x1="40" y1="82" x2="280" y2="82" stroke="#2e160a"/>
       ${[96, 110, 124, 138].map((y, i) => `<rect x="40" y="${y}" width="${[200, 180, 210, 120][i]}" height="5" fill="#5c4132" fill-opacity=".55"/>`).join('')}
       <rect x="40" y="152" width="64" height="14" fill="#b24e17"/>`,
      '#f7f1e7'
    ),
  cinderSite: () =>
    svg(
      `<rect x="20" y="18" width="280" height="164" fill="#fffaf2" stroke="#2e160a"/>
       <line x1="20" y1="36" x2="300" y2="36" stroke="#2e160a"/>
       ${[0, 1, 2].map((i) => `<circle cx="${32 + i * 10}" cy="27" r="3" fill="#806b5e"/>`).join('')}
       <rect x="38" y="56" width="150" height="18" fill="#2e160a"/>
       <rect x="38" y="80" width="110" height="18" fill="#2e160a"/>
       <rect x="38" y="110" width="160" height="5" fill="#5c4132" fill-opacity=".5"/>
       <rect x="38" y="120" width="130" height="5" fill="#5c4132" fill-opacity=".5"/>
       <rect x="38" y="140" width="72" height="18" fill="#b24e17"/>
       <rect x="214" y="56" width="68" height="102" fill="#eee4d6"/>
       <rect x="232" y="92" width="32" height="32" fill="#d9631f"/>`,
      '#f7f1e7'
    ),
  forge: () =>
    svg(
      `${Array.from({ length: 18 }, (_, i) => {
        const x = 26 + (i % 6) * 46, y = 30 + Math.floor(i / 6) * 50;
        return `<rect x="${x}" y="${y}" width="38" height="40" fill="${i === 7 ? '#b24e17' : '#fffaf2'}" stroke="#2e160a"/>`;
      }).join('')}`,
      '#eee4d6'
    ),
  // OpenCodeVideo: a vertical short with a horizon sky and a timeline.
  video: () =>
    svg(
      `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b4dd6"/><stop offset="1" stop-color="#ffb36b"/></linearGradient></defs>
       <rect x="116" y="10" width="88" height="150" rx="6" fill="url(#sky)"/>
       <path d="M116 122 L146 104 L170 116 L204 96 L204 160 L116 160 Z" fill="#14213d"/>
       <circle cx="160" cy="112" r="5" fill="none" stroke="#fff" stroke-width="2"/>
       <path d="M160 117 v14 M160 131 l-6 10 M160 131 l6 10 M160 122 l-8 4 M160 122 l8 -6" stroke="#fff" stroke-width="2" fill="none"/>
       <rect x="20" y="172" width="280" height="14" rx="3" fill="#0f2a2a"/>
       ${[0, 1, 2, 3, 4].map((i) => `<rect x="${22 + i * 56}" y="174" width="${50 - (i % 2) * 12}" height="10" rx="2" fill="#46e0cf" fill-opacity="${0.35 + (i % 3) * 0.2}"/>`).join('')}
       <rect x="150" y="168" width="2" height="22" fill="#fff"/>`,
      '#06191a'
    ),
  arcade: () =>
    svg(
      `${Array.from({ length: 8 }, (_, i) => {
        const x = 22 + (i % 4) * 72, y = 26 + Math.floor(i / 4) * 78;
        const c = ['#c8f24a', '#ff5c8a', '#46e0cf', '#ffd23f'][i % 4];
        return `<rect x="${x}" y="${y}" width="64" height="66" rx="6" fill="#141a08" stroke="${c}" stroke-opacity=".6"/><rect x="${x + 20}" y="${y + 18}" width="24" height="24" fill="${c}" ${i % 2 ? 'rx="12"' : ''}/>`;
      }).join('')}`,
      '#0b0f04'
    ),
  engine: () =>
    svg(
      `<g stroke="#c8f24a" stroke-opacity=".5" fill="none">
         ${Array.from({ length: 9 }, (_, i) => `<line x1="${40 + i * 30}" y1="190" x2="${160 + (i - 4) * 8}" y2="110"/>`).join('')}
         ${[190, 160, 138, 122, 112].map((y) => `<line x1="20" y1="${y}" x2="300" y2="${y}"/>`).join('')}
       </g>
       <path d="M160 34 L196 54 L196 94 L160 114 L124 94 L124 54 Z" fill="#141a08" stroke="#c8f24a"/>
       <path d="M124 54 L160 74 L196 54 M160 74 V114" stroke="#c8f24a" fill="none"/>`,
      '#0b0f04'
    ),
};

export const artFor = (key) => (art[key] ? art[key]() : svg('', '#111'));

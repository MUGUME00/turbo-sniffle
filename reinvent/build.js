// Builds poster.html (illustration as inline SVG) and renders poster.png in high resolution.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const C = {
  paper: '#F5EEE2', ink: '#1E2740', navy: '#22305A', navyLight: '#2F4174',
  terra: '#D7623A', mustard: '#E8AA3A', teal: '#2E7D78', blush: '#F2B9A0',
  sage: '#9DB59A', lilac: '#B7A6D6', sky: '#8FC1D9', cream: '#FBF6EC',
  wall: '#EADBC4', wallDark: '#DFCDB2', wood: '#B9774A', woodDark: '#94592F',
  skin: '#E9B48E', hair: '#3A271E',
};

// ---------- masks ----------
const MASK = 'M -50,-58 C -52,-84 52,-84 50,-58 L 48,8 C 46,52 22,76 0,76 C -22,76 -46,52 -48,8 Z';

function eyes(type, ink) {
  const L = -20, R = 20, y = -16;
  const s = `stroke="${ink}" stroke-width="5" fill="none" stroke-linecap="round"`;
  switch (type) {
    case 'dot': return `<circle cx="${L}" cy="${y}" r="6" fill="${ink}"/><circle cx="${R}" cy="${y}" r="6" fill="${ink}"/>`;
    case 'closed': return `<path d="M ${L-10},${y} Q ${L},${y+8} ${L+10},${y}" ${s}/><path d="M ${R-10},${y} Q ${R},${y+8} ${R+10},${y}" ${s}/>`;
    case 'happy': return `<path d="M ${L-10},${y+3} Q ${L},${y-9} ${L+10},${y+3}" ${s}/><path d="M ${R-10},${y+3} Q ${R},${y-9} ${R+10},${y+3}" ${s}/>`;
    case 'angry': return `<circle cx="${L}" cy="${y+2}" r="5.5" fill="${ink}"/><circle cx="${R}" cy="${y+2}" r="5.5" fill="${ink}"/><path d="M ${L-12},${y-14} L ${L+9},${y-7}" ${s}/><path d="M ${R+12},${y-14} L ${R-9},${y-7}" ${s}/>`;
    case 'sad': return `<circle cx="${L}" cy="${y+2}" r="5.5" fill="${ink}"/><circle cx="${R}" cy="${y+2}" r="5.5" fill="${ink}"/><path d="M ${L-11},${y-8} L ${L+9},${y-15}" ${s}/><path d="M ${R+11},${y-8} L ${R-9},${y-15}" ${s}/><path d="M ${R+2},${y+12} q 4,8 0,12 q -4,-4 0,-12 Z" fill="${C.sky}"/>`;
    case 'wink': return `<circle cx="${L}" cy="${y}" r="6" fill="${ink}"/><path d="M ${R-10},${y+1} Q ${R},${y-8} ${R+10},${y+1}" ${s}/>`;
    case 'wide': return `<circle cx="${L}" cy="${y}" r="10" fill="${C.cream}" stroke="${ink}" stroke-width="4"/><circle cx="${R}" cy="${y}" r="10" fill="${C.cream}" stroke="${ink}" stroke-width="4"/><circle cx="${L}" cy="${y}" r="4" fill="${ink}"/><circle cx="${R}" cy="${y}" r="4" fill="${ink}"/>`;
    case 'clown': return `<path d="M ${L},${y-16} L ${L+8},${y} L ${L},${y+16} L ${L-8},${y} Z" fill="${C.navy}"/><path d="M ${R},${y-16} L ${R+8},${y} L ${R},${y+16} L ${R-8},${y} Z" fill="${C.navy}"/><circle cx="${L}" cy="${y}" r="4" fill="${C.cream}"/><circle cx="${R}" cy="${y}" r="4" fill="${C.cream}"/>`;
    case 'cool': return `<path d="M ${L-16},${y-6} H ${R+16} V ${y+2} Q ${R+12},${y+12} ${R},${y+10} Q ${R-8},${y+10} ${R-9},${y+1} H ${L+9} Q ${L+8},${y+10} ${L},${y+10} Q ${L-12},${y+12} ${L-16},${y+2} Z" fill="${C.ink}"/>`;
  }
  return '';
}
function mouth(type, ink) {
  const y = 32, s = `stroke="${ink}" stroke-width="5" fill="none" stroke-linecap="round"`;
  switch (type) {
    case 'smile': return `<path d="M -16,${y-4} Q 0,${y+12} 16,${y-4}" ${s}/>`;
    case 'grin': return `<path d="M -20,${y-6} Q 0,${y+22} 20,${y-6} Z" fill="${ink}"/><path d="M -13,${y+1} Q 0,${y+7} 13,${y+1}" stroke="${C.cream}" stroke-width="3" fill="none"/>`;
    case 'frown': return `<path d="M -15,${y+6} Q 0,${y-8} 15,${y+6}" ${s}/>`;
    case 'flat': return `<path d="M -13,${y+1} H 13" ${s}/>`;
    case 'open': return `<ellipse cx="0" cy="${y+2}" rx="8" ry="11" fill="${ink}"/>`;
    case 'wavy': return `<path d="M -18,${y+2} q 6,-7 12,0 t 12,0 t 12,0" ${s}/>`;
    case 'smirk': return `<path d="M -12,${y+3} Q 6,${y+6} 16,${y-5}" ${s}/>`;
    case 'clown': return `<path d="M -26,${y-10} Q 0,${y+26} 26,${y-10} Q 0,${y+6} -26,${y-10} Z" fill="${C.terra}"/><circle cx="0" cy="${y-18}" r="9" fill="${C.terra}"/>`;
  }
  return '';
}
function mask({ x, y, color, e, m, rot = 0, ink = C.ink, cheeks = null, extra = '' }) {
  const ch = cheeks ? `<circle cx="-32" cy="16" r="9" fill="${cheeks}" opacity=".75"/><circle cx="32" cy="16" r="9" fill="${cheeks}" opacity=".75"/>` : '';
  return `<g transform="translate(${x},${y}) rotate(${rot})">
    <path d="${MASK}" transform="translate(7,9)" fill="#000" opacity=".12"/>
    <path d="${MASK}" fill="${color}"/>
    <path d="M 0,-78 C 30,-78 52,-72 50,-58 L 48,8 C 46,52 22,76 0,76 Z" fill="#000" opacity=".08"/>
    <path d="M -38,-60 C -36,-70 -20,-72 -12,-71" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".45"/>
    ${ch}${eyes(e, ink)}${mouth(m, ink)}${extra}
  </g>`;
}
function hanger(x, y, empty = false) {
  const ny = y - 125;
  const strings = empty
    ? `<path d="M ${x},${ny} L ${x-18},${ny+55} M ${x},${ny} Q ${x+14},${ny+40} ${x+4},${ny+70}" stroke="${C.ink}" stroke-width="2.5" fill="none" opacity=".55"/>`
    : `<path d="M ${x-40},${y-66} L ${x},${ny} L ${x+40},${y-66}" stroke="${C.ink}" stroke-width="2.5" fill="none" opacity=".6"/>`;
  return `${strings}<circle cx="${x}" cy="${ny}" r="6" fill="${C.woodDark}"/><circle cx="${x-1.5}" cy="${ny-1.5}" r="2" fill="#fff" opacity=".5"/>`;
}

const wallMasks = [
  { x: 270, y: 215, color: C.mustard, e: 'happy', m: 'grin', cheeks: C.terra },
  { x: 520, y: 215, color: C.sky, e: 'sad', m: 'frown' },
  { x: 1075, y: 215, color: C.blush, e: 'closed', m: 'smile' },
  { x: 1320, y: 215, color: C.cream, e: 'clown', m: 'clown' },
  { x: 380, y: 445, color: C.terra, e: 'angry', m: 'wavy', ink: C.ink },
  { x: 1180, y: 445, color: C.sage, e: 'closed', m: 'flat' },
  { x: 1420, y: 445, color: C.lilac, e: 'cool', m: 'smirk',
    extra: `<path d="M -54,-56 C -40,-100 40,-100 54,-56 Z" fill="${C.teal}"/><circle cx="0" cy="-92" r="7" fill="${C.teal}"/>` },
  { x: 250, y: 670, color: C.teal, e: 'wide', m: 'open', ink: C.ink },
  { x: 520, y: 670, color: C.cream, e: 'wink', m: 'smirk', cheeks: C.blush },
  { x: 1020, y: 670, color: C.mustard, e: 'dot', m: 'flat',
    extra: `<path d="M -30,-30 l 10,4 M 22,40 l 10,-6 M -26,48 l 6,6" stroke="${C.woodDark}" stroke-width="3" stroke-linecap="round"/>` },
  { x: 1250, y: 670, color: C.blush, e: 'dot', m: 'smile', ink: C.ink,
    extra: `<path d="M -26,4 c -4,-6 4,-10 6,-3 c 2,-7 10,-3 6,3 l -6,6 z M 26,4 c -4,-6 4,-10 6,-3 c 2,-7 10,-3 6,3 l -6,6 z" fill="${C.terra}" transform="translate(-6,0)"/>` },
];

// ---------- scene ----------
const W = 1560, H = 900;
const sparkle = (x, y, r, c = C.mustard) =>
  `<path d="M ${x},${y-r} Q ${x+r*0.18},${y-r*0.18} ${x+r},${y} Q ${x+r*0.18},${y+r*0.18} ${x},${y+r} Q ${x-r*0.18},${y+r*0.18} ${x-r},${y} Q ${x-r*0.18},${y-r*0.18} ${x},${y-r} Z" fill="${c}"/>`;

const figureShadow = `<g opacity=".10" transform="translate(70,12) skewX(-8)">
  <ellipse cx="780" cy="352" rx="58" ry="68" fill="#000"/>
  <path d="M 735,455 L 825,455 Q 885,465 905,505 L 890,770 L 905,900 L 655,900 L 670,770 L 655,505 Q 675,465 735,455 Z" fill="#000"/>
  <path d="M 890,505 L 965,440 L 930,330" stroke="#000" stroke-width="54" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <g transform="translate(915,270) rotate(-12)"><path d="${MASK}" fill="#000"/></g>
</g>`;

const figure = `
<!-- left arm (down, holding old mask) -->
<path d="M 668,512 Q 606,610 660,690" stroke="${C.navy}" stroke-width="54" fill="none" stroke-linecap="round"/>
<!-- jacket -->
<path d="M 735,455 L 825,455 Q 885,465 905,505 L 890,770 L 905,900 L 655,900 L 670,770 L 655,505 Q 675,465 735,455 Z" fill="${C.navy}"/>
<path d="M 735,455 L 780,455 L 780,900 L 655,900 L 670,770 L 655,505 Q 675,465 735,455 Z" fill="${C.navyLight}"/>
<path d="M 780,470 V 900 M 780,800 L 772,900" stroke="${C.ink}" stroke-width="3" opacity=".55" fill="none"/>
<path d="M 700,520 Q 712,640 700,760 M 860,520 Q 848,640 860,760" stroke="${C.ink}" stroke-width="2.5" opacity=".3" fill="none"/>
<!-- collar & neck -->
<rect x="758" y="405" width="44" height="60" rx="14" fill="${C.skin}"/>
<path d="M 752,448 Q 780,462 808,448 L 812,468 Q 780,482 748,468 Z" fill="${C.cream}"/>
<path d="M 740,462 Q 780,486 820,462 L 830,476 Q 780,500 730,476 Z" fill="${C.ink}" opacity=".85"/>
<!-- head -->
<ellipse cx="724" cy="362" rx="11" ry="18" fill="${C.skin}"/>
<ellipse cx="836" cy="362" rx="11" ry="18" fill="${C.skin}"/>
<ellipse cx="780" cy="352" rx="56" ry="66" fill="${C.skin}"/>
<path d="M 722,372 C 712,300 740,278 780,278 C 830,276 852,306 840,378 C 836,402 826,416 812,420 C 800,408 760,408 748,420 C 734,416 726,398 722,372 Z" fill="${C.hair}"/>
<path d="M 742,300 C 760,282 800,280 822,296 C 806,292 790,298 778,290 C 768,302 752,296 742,300 Z" fill="#5A3E30"/>
<path d="M 760,330 q 18,10 40,2 M 752,360 q 25,12 54,0" stroke="#5A3E30" stroke-width="4" fill="none" stroke-linecap="round"/>
<!-- old mask, lowered in left hand -->
${mask({ x: 652, y: 742, color: C.cream, e: 'dot', m: 'frown', rot: 18,
  extra: `<path d="M 0,-78 C 30,-78 52,-72 50,-58 L 48,8 C 46,52 22,76 0,76 Z" fill="${C.ink}"/><circle cx="20" cy="-16" r="6" fill="${C.cream}"/><path d="M 0,38 Q 8,30 15,38" stroke="${C.cream}" stroke-width="5" fill="none" stroke-linecap="round"/>` })}
<circle cx="664" cy="688" r="21" fill="${C.skin}"/>
<path d="M 650,678 q 8,-6 18,-2" stroke="#C98D68" stroke-width="3" fill="none" stroke-linecap="round"/>
<!-- right arm (raised) -->
<path d="M 888,508 L 962,442 L 930,348" stroke="${C.navy}" stroke-width="54" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<!-- the new mask -->
<g opacity=".9">
  <circle cx="912" cy="262" r="120" fill="url(#glow)"/>
  ${sparkle(812, 170, 16)}${sparkle(1010, 180, 12)}${sparkle(1022, 330, 9, C.terra)}${sparkle(838, 120, 8, C.terra)}${sparkle(980, 120, 18)}
  <path d="M 912,130 V 108 M 990,158 L 1004,144 M 834,158 L 820,144" stroke="${C.mustard}" stroke-width="5" stroke-linecap="round"/>
</g>
${mask({ x: 912, y: 262, color: '#F7C65A', e: 'happy', m: 'smile', rot: -12, cheeks: C.terra,
  extra: `<path d="M -50,-58 C -52,-84 52,-84 50,-58" stroke="${C.terra}" stroke-width="6" fill="none"/>` })}
<!-- hand on the new mask -->
<path d="M 916,332 C 904,322 904,300 916,296 C 928,292 948,300 952,316 C 956,334 940,346 926,344 Z" fill="${C.skin}"/>
<path d="M 914,306 q 12,-2 22,6 M 912,318 q 12,-2 22,6" stroke="#C98D68" stroke-width="3" fill="none" stroke-linecap="round"/>
`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<defs>
  <radialGradient id="glow"><stop offset="0" stop-color="#FFE7A3" stop-opacity=".95"/><stop offset=".55" stop-color="#FFE7A3" stop-opacity=".35"/><stop offset="1" stop-color="#FFE7A3" stop-opacity="0"/></radialGradient>
  <linearGradient id="beam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF6DC" stop-opacity=".85"/><stop offset="1" stop-color="#FFF6DC" stop-opacity="0"/></linearGradient>
  <radialGradient id="lampglow" cx=".5" cy="0"><stop offset="0" stop-color="#FFE3A0" stop-opacity=".8"/><stop offset="1" stop-color="#FFE3A0" stop-opacity="0"/></radialGradient>
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" stitchTiles="stitch"/>
    <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 0"/>
  </filter>
  <clipPath id="frame"><rect width="${W}" height="${H}" rx="28"/></clipPath>
</defs>
<g clip-path="url(#frame)">
  <!-- wall -->
  <rect width="${W}" height="${H}" fill="${C.wall}"/>
  ${Array.from({ length: 40 }, (_, i) => `<rect x="${i * 40}" y="0" width="20" height="${H}" fill="${C.wallDark}" opacity=".35"/>`).join('')}
  <!-- window on the left -->
  <rect x="-20" y="90" width="120" height="520" fill="#CFE4EA"/>
  <path d="M -20,90 H 100 V 610 H -20" stroke="${C.wood}" stroke-width="16" fill="none"/>
  <path d="M 40,90 V 610 M -20,350 H 100" stroke="${C.wood}" stroke-width="8"/>
  <circle cx="30" cy="190" r="34" fill="#FFF3C8"/>
  <!-- light beam -->
  <path d="M 100,98 L 100,602 L 1180,900 L 1560,900 L 1560,640 Z" fill="url(#beam)" opacity=".55"/>
  <!-- empty hook: the face he just took down -->
  ${hanger(780, 215, true)}
  <!-- masks -->
  ${wallMasks.map(m => hanger(m.x, m.y) + mask(m)).join('')}
  <!-- desk -->
  <rect x="0" y="760" width="${W}" height="26" fill="${C.wood}"/>
  <rect x="0" y="786" width="${W}" height="${H - 786}" fill="${C.woodDark}"/>
  <path d="M 0,786 H ${W}" stroke="#000" opacity=".15" stroke-width="4"/>
  ${Array.from({ length: 9 }, (_, i) => `<path d="M ${i * 190 + 40},812 q 60,8 120,0" stroke="#7A4824" stroke-width="3" fill="none" opacity=".5"/>`).join('')}
  <!-- plant -->
  <g transform="translate(150,760)">
    ${[[-70, -150], [-40, -190], [-5, -205], [30, -185], [62, -145], [-90, -95], [88, -100], [10, -160]].map(([dx, dy], i) =>
      `<path d="M 0,-40 Q ${dx * 0.4},${dy * 0.55} ${dx},${dy} Q ${dx * 0.75},${dy * 0.5} 0,-40 Z" fill="${i % 2 ? C.teal : '#3F9A80'}"/>`).join('')}
    <path d="M -46,-46 H 46 L 36,0 H -36 Z" fill="${C.terra}"/>
    <rect x="-52" y="-56" width="104" height="14" rx="4" fill="#BF5230"/>
  </g>
  <!-- papers, sketches of new faces -->
  <g transform="translate(1290,742) rotate(-6)"><rect width="110" height="30" fill="${C.cream}" rx="2"/><circle cx="30" cy="15" r="9" stroke="${C.ink}" stroke-width="2" fill="none"/><path d="M 55,10 h 40 M 55,20 h 30" stroke="${C.ink}" stroke-width="2" opacity=".5"/></g>
  <g transform="translate(1160,748) rotate(5)"><rect width="90" height="22" fill="#fff" rx="2"/><path d="M 10,11 h 60" stroke="${C.terra}" stroke-width="2"/></g>
  <!-- lamp -->
  <path d="M 1340,610 L 1480,760" stroke="none"/>
  <path d="M 1400,645 L 1180,900 L 1560,900 Z" fill="url(#lampglow)" opacity=".35"/>
  <g>
    <ellipse cx="1500" cy="754" rx="54" ry="12" fill="${C.ink}"/>
    <path d="M 1500,750 L 1470,650 L 1445,628" stroke="${C.ink}" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="1470" cy="650" r="10" fill="${C.mustard}"/>
    <path d="M 1460,585 L 1385,612 Q 1390,655 1425,668 L 1472,616 Z" fill="${C.terra}"/>
    <ellipse cx="1404" cy="642" rx="10" ry="26" transform="rotate(-50 1404 642)" fill="#FFEFB8"/>
  </g>
  <!-- figure -->
  ${figureShadow}
  ${figure}
  <!-- print grain -->
  <rect width="${W}" height="${H}" filter="url(#grain)" opacity=".18"/>
</g>
<rect x="1.5" y="1.5" width="${W - 3}" height="${H - 3}" rx="27" fill="none" stroke="${C.ink}" stroke-width="3"/>
</svg>`;

const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>You Can Reinvent Yourself</title>
<style>
@font-face { font-family: 'Playfair'; src: url(playfair-display-latin-500-normal.woff2); font-weight: 500; }
@font-face { font-family: 'SourceSerif'; src: url(source-serif-4-latin-400-normal.woff2); }
html, body { margin: 0; background: ${C.paper}; }
.poster { width: 1600px; box-sizing: border-box; padding: 90px 20px 100px; text-align: center; color: ${C.ink}; background: ${C.paper}; }
.label { font-family: 'JetBrains Mono', monospace; font-size: 27px; letter-spacing: .12em; color: ${C.terra}; margin: 0 0 30px; }
h1 { font-family: 'Playfair', serif; font-weight: 500; font-size: 98px; line-height: 1.08; letter-spacing: -0.01em; margin: 0 0 70px; }
.art svg { display: block; margin: 0 auto; width: 1560px; height: auto; }
p { font-family: 'SourceSerif', serif; font-size: 40px; line-height: 1.45; max-width: 1220px; margin: 70px auto 0; }
</style></head><body>
<div class="poster">
  <div class="label">UNDERRATED LIFE ADVICE:</div>
  <h1>You Can Reinvent Yourself<br>As Many Times As You Need</h1>
  <div class="art">${svg}</div>
  <p>New habits. New standards. New people. New career. You’re never stuck. You’re allowed to change. Today, tomorrow, and as many times as it takes to create the life you want.</p>
</div></body></html>`;

const dir = __dirname;
fs.writeFileSync(path.join(dir, 'poster.html'), html);
fs.writeFileSync(path.join(dir, 'illustration.svg'), svg);

(async () => {
  const scale = Number(process.argv[2] || 2.5);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: scale });
  await page.goto('file://' + path.join(dir, 'poster.html'));
  await page.evaluate(() => document.fonts.ready);
  await page.locator('.poster').screenshot({ path: path.resolve(dir, process.argv[3] || 'poster.png') });
  await browser.close();
})();

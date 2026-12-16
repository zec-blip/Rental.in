const INK = "#1D1A2F";
const PAPER = "#FFF4DC";
const TOMAT = "#FF5A3C";
const KUNING = "#FFC93C";

export function escapeXml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parseHex(hex) {
  const clean = String(hex || "#FF8FB8").replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function luminance(hex) {
  const { r, g, b } = parseHex(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function isLight(hex) {
  return luminance(hex) > 0.64;
}

function contrast(hex) {
  return isLight(hex) ? INK : PAPER;
}

function shade(hex, amount) {
  const { r, g, b } = parseHex(hex);
  const f = (v) =>
    Math.max(0, Math.min(255, Math.round(v + (amount < 0 ? v : 255 - v) * amount)));
  return `#${[f(r), f(g), f(b)]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")}`;
}

function measure(font, text, size) {
  const path = font.getPath(text, 0, 0, size);
  const bbox = path.getBoundingBox();
  return { path, bbox, width: bbox.x2 - bbox.x1 };
}

function centeredBagel(font, text, cx, cy, size, fill, opacity, rotate = 0) {
  const fontSize = text.length > 1 ? size * 0.64 : size;
  const { path, bbox } = measure(font, text, fontSize);
  const tx = cx - (bbox.x1 + bbox.x2) / 2;
  const ty = cy - (bbox.y1 + bbox.y2) / 2;
  return `<g transform="rotate(${rotate} ${cx} ${cy})"><path transform="translate(${tx.toFixed(
    2
  )} ${ty.toFixed(2)})" d="${path.toPathData(2)}" fill="${fill}" opacity="${opacity}"/></g>`;
}

function titlePath(font, text, cx, baselineY, size, fill, stroke) {
  const { path, bbox } = measure(font, text, size);
  const dx = cx - (bbox.x1 + bbox.x2) / 2;
  const d = path.toPathData(2);
  const sw = Math.max(7, Math.round(size * 0.072));
  return `<g transform="translate(${dx.toFixed(2)} ${baselineY})">
    <path d="${d}" fill="${INK}" opacity="0.28" transform="translate(7 9)"/>
    <path d="${d}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="${d}" fill="${fill}"/>
  </g>`;
}

function splitTwo(words) {
  let best = null;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(" ");
    const b = words.slice(i).join(" ");
    const score = Math.max(a.length, b.length);
    if (!best || score < best.score) best = { score, lines: [a, b] };
  }
  return best?.lines ?? [words.join(" ")];
}

function splitThree(words) {
  let best = null;
  for (let i = 1; i < words.length - 1; i++) {
    for (let j = i + 1; j < words.length; j++) {
      const lines = [
        words.slice(0, i).join(" "),
        words.slice(i, j).join(" "),
        words.slice(j).join(" "),
      ];
      const score = Math.max(...lines.map((l) => l.length));
      if (!best || score < best.score) best = { score, lines };
    }
  }
  return best?.lines ?? splitTwo(words);
}

function layoutTitle(font, title) {
  const words = title.split(/\s+/).filter(Boolean);
  const maxWidth = 900;
  const candidates = [];

  const oneWidth = measure(font, title, 100).width;
  const oneSize = Math.min(218, Math.floor((maxWidth / oneWidth) * 100));
  if (words.length === 1 || oneSize >= 128) {
    candidates.push({ lines: [title], size: oneSize });
  }

  if (words.length >= 2) {
    const two = splitTwo(words);
    const twoWidth = Math.max(...two.map((l) => measure(font, l, 100).width));
    const twoSize = Math.min(202, Math.floor((maxWidth / twoWidth) * 100));
    if (twoSize >= 96) candidates.push({ lines: two, size: twoSize });
  }

  if (words.length >= 3) {
    const three = splitThree(words);
    const threeWidth = Math.max(...three.map((l) => measure(font, l, 100).width));
    const threeSize = Math.min(176, Math.floor((maxWidth / threeWidth) * 100));
    if (threeSize >= 96) candidates.push({ lines: three, size: threeSize });
  }

  candidates.sort((a, b) => b.size - a.size || a.lines.length - b.lines.length);
  const chosen = candidates[0] ?? { lines: [title], size: 100 };

  // Keep the title block inside roughly 440 px of art height.
  const maxBlock = 430;
  const lh = 0.98;
  const block = chosen.lines.length * chosen.size * lh;
  if (block > maxBlock) chosen.size = Math.floor((maxBlock / (chosen.lines.length * lh)) * 1);
  return { ...chosen, lineHeight: chosen.size * lh };
}

function sparkle(cx, cy, radius, fill, opacity = 1) {
  const inner = radius * 0.3;
  return `<path d="M${cx} ${cy - radius} L${cx + inner} ${cy - inner} L${
    cx + radius
  } ${cy} L${cx + inner} ${cy + inner} L${cx} ${cy + radius} L${
    cx - inner
  } ${cy + inner} L${cx - radius} ${cy} L${cx - inner} ${cy - inner} Z" fill="${fill}" opacity="${opacity}"/>`;
}

function kosi(cx, cy, size, rotate = 0) {
  const scale = size / 96;
  const left = cx - size / 2;
  const top = cy - size / 2;
  return `<g transform="translate(${left} ${top}) rotate(${rotate} ${
    size / 2
  } ${size / 2}) scale(${scale})">
    <g opacity="0.22" fill="${INK}" transform="translate(5 7)">
      <rect x="10" y="18" width="68" height="64" rx="28"/>
      <circle cx="21" cy="22" r="8"/>
      <circle cx="67" cy="22" r="8"/>
      <path d="M72 68C83 68 89 59 86 49C84 42 89 37 92 38" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/>
    </g>
    <path d="M72 68C83 68 89 59 86 49C84 42 89 37 92 38" stroke="${INK}" stroke-opacity="0.55" stroke-width="3.5" stroke-linecap="round" fill="none"/>
    <rect x="85" y="30" width="9" height="10" rx="2" fill="${KUNING}" stroke="${INK}" stroke-width="2.5"/>
    <rect x="10" y="18" width="68" height="64" rx="28" fill="${PAPER}" stroke="${INK}" stroke-width="3.5"/>
    <circle cx="21" cy="22" r="8" fill="${PAPER}" stroke="${INK}" stroke-width="3.5"/>
    <circle cx="67" cy="22" r="8" fill="${PAPER}" stroke="${INK}" stroke-width="3.5"/>
    <rect x="13" y="20" width="62" height="58" rx="25" fill="${PAPER}"/>
    <ellipse cx="26" cy="54" rx="5" ry="3" fill="${TOMAT}" opacity="0.45"/>
    <ellipse cx="62" cy="54" rx="5" ry="3" fill="${TOMAT}" opacity="0.45"/>
    <ellipse cx="32" cy="45" rx="4.5" ry="5.5" fill="${INK}"/>
    <ellipse cx="56" cy="45" rx="4.5" ry="5.5" fill="${INK}"/>
    <circle cx="30.5" cy="43" r="1.6" fill="${PAPER}"/>
    <circle cx="54.5" cy="43" r="1.6" fill="${PAPER}"/>
    <path d="M39 54C42 58 46 58 49 54" stroke="${INK}" stroke-width="3" stroke-linecap="round" fill="none"/>
  </g>`;
}

function motif(slug) {
  const common = `fill="${PAPER}" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"`;
  switch (slug) {
    case "catan":
      return `<g ${common}>
        <polygon points="100,20 170,60 170,140 100,180 30,140 30,60"/>
        <polygon points="100,46 148,73 148,127 100,154 52,127 52,73" fill="${KUNING}"/>
        <circle cx="88" cy="92" r="5" fill="${INK}"/>
        <circle cx="112" cy="108" r="5" fill="${INK}"/>
        <circle cx="80" cy="120" r="5" fill="${INK}"/>
        <path d="M100 154 L100 180" stroke-width="8"/>
        <path d="M100 154 L130 168" stroke-width="8"/>
      </g>`;
    case "uno":
      return `<g transform="rotate(-10 100 100)">
        <rect x="42" y="35" width="95" height="130" rx="12" ${common}/>
        <rect x="64" y="50" width="95" height="130" rx="12" fill="${TOMAT}" stroke="${INK}" stroke-width="8"/>
        <ellipse cx="111" cy="115" rx="31" ry="43" fill="${PAPER}" stroke="${INK}" stroke-width="7"/>
        <ellipse cx="111" cy="115" rx="18" ry="28" fill="${KUNING}" stroke="${INK}" stroke-width="5"/>
      </g>`;
    case "monopoly":
      return `<g ${common}>
        <path d="M55 98 L100 58 L145 98 L145 155 L55 155 Z"/>
        <rect x="86" y="116" width="28" height="39" fill="${TOMAT}" stroke="${INK}" stroke-width="5"/>
        <rect x="126" y="30" width="48" height="48" rx="8" fill="${KUNING}" stroke="${INK}" stroke-width="7" transform="rotate(12 150 54)"/>
        <circle cx="140" cy="46" r="4" fill="${INK}"/><circle cx="162" cy="46" r="4" fill="${INK}"/>
        <circle cx="140" cy="66" r="4" fill="${INK}"/><circle cx="162" cy="66" r="4" fill="${INK}"/>
      </g>`;
    case "codenames":
      return `<g ${common}>
        <rect x="32" y="42" width="136" height="116" rx="8"/>
        <line x1="77" y1="42" x2="77" y2="158" stroke-width="4"/>
        <line x1="123" y1="42" x2="123" y2="158" stroke-width="4"/>
        <line x1="32" y1="81" x2="168" y2="81" stroke-width="4"/>
        <line x1="32" y1="119" x2="168" y2="119" stroke-width="4"/>
        <rect x="40" y="50" width="28" height="22" fill="${TOMAT}" stroke="${INK}" stroke-width="3"/>
        <rect x="85" y="88" width="28" height="22" fill="${KUNING}" stroke="${INK}" stroke-width="3"/>
        <rect x="131" y="126" width="28" height="22" fill="${PAPER}" stroke="${INK}" stroke-width="3"/>
      </g>`;
    case "exploding-kittens":
      return `<g ${common}>
        <circle cx="100" cy="112" r="55"/>
        <path d="M58 72 L74 30 L94 66" />
        <path d="M142 72 L126 30 L106 66" />
        <circle cx="82" cy="102" r="5" fill="${INK}" stroke="none"/>
        <circle cx="118" cy="102" r="5" fill="${INK}" stroke="none"/>
        <path d="M100 114 L100 124" stroke-width="5"/>
        <path d="M90 132 Q100 140 110 132" stroke-width="5"/>
        <path d="M100 55 Q120 24 146 30" stroke="${TOMAT}" stroke-width="7" fill="none"/>
        <path d="M146 30 L162 17 M146 30 L164 39 M146 30 L151 11" stroke="${KUNING}" stroke-width="6"/>
      </g>`;
    case "splendor":
      return `<g ${common}>
        <polygon points="100,28 136,70 100,96 64,70" fill="${TOMAT}"/>
        <polygon points="70,96 106,126 70,162 34,126" fill="${KUNING}"/>
        <polygon points="130,96 166,126 130,162 94,126" fill="${PAPER}"/>
        <path d="M100 96 L100 126" stroke-width="5"/>
      </g>`;
    case "jenga":
      return `<g ${common}>
        <rect x="45" y="141" width="110" height="22" rx="5"/>
        <rect x="60" y="116" width="80" height="22" rx="5"/>
        <rect x="45" y="91" width="110" height="22" rx="5"/>
        <rect x="60" y="66" width="80" height="22" rx="5"/>
        <rect x="45" y="41" width="110" height="22" rx="5" fill="${KUNING}"/>
        <rect x="70" y="16" width="60" height="22" rx="5" fill="${TOMAT}"/>
      </g>`;
    case "ultimate-werewolf":
      return `<g ${common}>
        <path d="M124 30 A58 58 0 1 0 124 170 A46 46 0 1 1 124 30" fill="${KUNING}" stroke="none"/>
        <path d="M52 75 L38 32 L76 54" fill="${PAPER}"/>
        <path d="M98 75 L112 32 L128 58" fill="${PAPER}"/>
        <path d="M58 114 Q82 92 106 114 L96 146 L68 146 Z" fill="${PAPER}"/>
        <circle cx="76" cy="112" r="4" fill="${INK}" stroke="none"/>
        <circle cx="94" cy="112" r="4" fill="${INK}" stroke="none"/>
        <path d="M78 130 L92 130" stroke-width="4"/>
      </g>`;
    case "ticket-to-ride":
      return `<g ${common}>
        <rect x="34" y="86" width="132" height="55" rx="12" fill="${TOMAT}"/>
        <rect x="50" y="66" width="58" height="36" rx="8"/>
        <rect x="61" y="45" width="14" height="26" rx="4" fill="${KUNING}" stroke="${INK}" stroke-width="5"/>
        <circle cx="61" cy="146" r="12" fill="${KUNING}"/>
        <circle cx="140" cy="146" r="12" fill="${KUNING}"/>
        <path d="M20 178 Q100 154 180 178" stroke="${KUNING}" stroke-width="7" stroke-dasharray="10 10" fill="none"/>
      </g>`;
    case "carcassonne":
      return `<g ${common}>
        <path d="M38 152 L38 82 L60 82 L60 60 L82 60 L82 82 L118 82 L118 60 L140 60 L140 82 L162 82 L162 152 Z"/>
        <rect x="80" y="110" width="40" height="42" fill="${KUNING}" stroke="${INK}" stroke-width="6"/>
        <path d="M100 28 L116 50 L100 72 L84 50 Z" fill="${TOMAT}" stroke="${INK}" stroke-width="6"/>
        <circle cx="100" cy="50" r="6" fill="${INK}" stroke="none"/>
      </g>`;
    case "dixit":
      return `<g transform="rotate(-6 100 100)" ${common}>
        <rect x="38" y="32" width="124" height="144" rx="12" fill="${TOMAT}"/>
        <circle cx="100" cy="96" r="38" fill="${KUNING}"/>
        <path d="M74 76 Q100 44 126 76" stroke="${PAPER}" stroke-width="7" fill="none"/>
        <circle cx="88" cy="96" r="5" fill="${INK}" stroke="none"/>
        <circle cx="112" cy="96" r="5" fill="${INK}" stroke="none"/>
        <path d="M90 116 Q100 126 110 116" stroke-width="5"/>
        <path d="M100 134 L100 156" stroke="${PAPER}" stroke-width="6"/>
      </g>`;
    case "pandemic":
      return `<g>
        <circle cx="100" cy="100" r="50" fill="${TOMAT}" stroke="${INK}" stroke-width="8"/>
        <circle cx="100" cy="100" r="22" fill="${PAPER}" stroke="${INK}" stroke-width="7"/>
        <g stroke="${INK}" stroke-width="10" stroke-linecap="round">
          <line x1="100" y1="34" x2="100" y2="56"/><line x1="100" y1="144" x2="100" y2="166"/>
          <line x1="34" y1="100" x2="56" y2="100"/><line x1="144" y1="100" x2="166" y2="100"/>
          <line x1="53" y1="53" x2="69" y2="69"/><line x1="131" y1="131" x2="147" y2="147"/>
          <line x1="147" y1="53" x2="131" y2="69"/><line x1="69" y1="131" x2="53" y2="147"/>
        </g>
      </g>`;
    case "cluedo":
      return `<g ${common}>
        <circle cx="84" cy="84" r="45" fill="none" stroke-width="12"/>
        <line x1="118" y1="118" x2="166" y2="166" stroke-width="14"/>
        <path d="M70 70 Q84 56 98 70" stroke="${KUNING}" stroke-width="6" fill="none"/>
        <circle cx="84" cy="84" r="9" fill="${TOMAT}" stroke="${INK}" stroke-width="4"/>
        <path d="M52 148 Q68 132 84 148 Q100 164 116 148" stroke="${PAPER}" stroke-width="7" fill="none"/>
      </g>`;
    case "taboo":
      return `<g ${common}>
        <path d="M32 54 Q32 34 52 34 L148 34 Q168 34 168 54 L168 114 Q168 134 148 134 L92 134 L60 168 L66 134 L52 134 Q32 134 32 114 Z"/>
        <path d="M100 58 L80 100 L100 100 L92 132 L126 88 L106 88 Z" fill="${TOMAT}" stroke="${INK}" stroke-width="5"/>
      </g>`;
    case "azul":
      return `<g ${common}>
        <rect x="34" y="34" width="132" height="132" rx="10"/>
        <rect x="47" y="47" width="34" height="34" fill="${TOMAT}" stroke="${INK}" stroke-width="4"/>
        <rect x="85" y="47" width="34" height="34" fill="${KUNING}" stroke="${INK}" stroke-width="4"/>
        <rect x="123" y="47" width="30" height="34" fill="${PAPER}" stroke="${INK}" stroke-width="4"/>
        <rect x="47" y="85" width="34" height="34" fill="${KUNING}" stroke="${INK}" stroke-width="4"/>
        <rect x="85" y="85" width="34" height="34" fill="${PAPER}" stroke="${INK}" stroke-width="4"/>
        <rect x="123" y="85" width="30" height="34" fill="${TOMAT}" stroke="${INK}" stroke-width="4"/>
        <rect x="47" y="123" width="34" height="30" fill="${PAPER}" stroke="${INK}" stroke-width="4"/>
        <rect x="85" y="123" width="34" height="30" fill="${TOMAT}" stroke="${INK}" stroke-width="4"/>
        <rect x="123" y="123" width="30" height="30" fill="${KUNING}" stroke="${INK}" stroke-width="4"/>
      </g>`;
    case "kingdomino":
      return `<g ${common}>
        <path d="M55 66 L75 34 L90 62 L100 28 L110 62 L125 34 L145 66 Z" fill="${KUNING}"/>
        <rect x="44" y="82" width="56" height="96" rx="8"/>
        <rect x="100" y="82" width="56" height="96" rx="8" fill="${TOMAT}"/>
        <circle cx="72" cy="106" r="5" fill="${INK}" stroke="none"/>
        <circle cx="72" cy="132" r="5" fill="${INK}" stroke="none"/>
        <circle cx="72" cy="158" r="5" fill="${INK}" stroke="none"/>
        <circle cx="128" cy="106" r="5" fill="${KUNING}" stroke="none"/>
        <circle cx="128" cy="132" r="5" fill="${KUNING}" stroke="none"/>
        <circle cx="128" cy="158" r="5" fill="${KUNING}" stroke="none"/>
      </g>`;
    default:
      return `<g ${common}>
        <rect x="40" y="40" width="120" height="120" rx="18"/>
        <path d="M70 70 L130 130 M130 70 L70 130" stroke-width="10"/>
      </g>`;
  }
}

export function buildTypographySvg(entry, font) {
  const accent = entry.accent || "#FF8FB8";
  const fg = contrast(accent);
  const outline = fg === INK ? PAPER : INK;
  const deep = shade(accent, -0.18);
  const monogram = entry.monogram || entry.title.slice(0, 1).toUpperCase();
  const boardLabel = entry.platforms?.includes("BOARD") ? "BOARD GAME" : "VIDEO GAME";

  const dots = `<pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse">
    <circle cx="5" cy="5" r="2.4" fill="${fg}" opacity="0.16"/>
  </pattern>`;

  const title = layoutTitle(font, entry.title);
  const firstBaseline = 240 + title.size * 0.82;
  const titleSvg = title.lines
    .map((line, i) =>
      titlePath(
        font,
        line,
        540,
        firstBaseline + i * title.lineHeight,
        title.size,
        fg,
        outline
      )
    )
    .join("\n");

  const underlineY = firstBaseline + (title.lines.length - 1) * title.lineHeight + 42;
  const underline = `<rect x="${540 - 86}" y="${underlineY}" width="172" height="14" rx="7" fill="${KUNING}" stroke="${INK}" stroke-width="6"/>`;

  const monogramSvg = centeredBagel(
    font,
    monogram,
    540,
    1090,
    760,
    fg,
    0.14,
    -7
  );

  const sticker = `<g transform="rotate(-4 190 110)">
    <rect x="52" y="82" width="276" height="58" rx="29" fill="${PAPER}" stroke="${INK}" stroke-width="6"/>
    <text x="190" y="120" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="26" font-weight="800" fill="${INK}" letter-spacing="2">${boardLabel}</text>
  </g>`;

  const motifBadge = (() => {
    const cx = 862;
    const cy = 1372;
    const r = 152;
    return `<g transform="rotate(-7 ${cx} ${cy})">
      <circle cx="${cx + 9}" cy="${cy + 11}" r="${r}" fill="${INK}" opacity="0.24"/>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="${PAPER}" stroke="${INK}" stroke-width="9"/>
      <g transform="translate(${cx - 110} ${cy - 110}) scale(1.12)">${motif(entry.slug)}</g>
    </g>`;
  })();

  const art = [
    `<rect width="1080" height="1920" fill="${accent}"/>`,
    `<rect width="1080" height="1920" fill="url(#dots)"/>`,
    `<circle cx="540" cy="1200" r="520" fill="${deep}" opacity="0.35"/>`,
    monogramSvg,
    titleSvg,
    underline,
    `<g transform="translate(0 60)">${sticker}</g>`,
    motifBadge,
    kosi(508, 1292, 470, -3),
    sparkle(212, 800, 34, KUNING, 0.95),
    sparkle(898, 700, 24, PAPER, 0.9),
    sparkle(186, 1420, 27, PAPER, 0.8),
    sparkle(742, 860, 19, KUNING, 0.9),
    sparkle(936, 1652, 22, KUNING, 0.85),
    `<rect x="28" y="28" width="1024" height="1864" rx="26" fill="none" stroke="${fg}" stroke-width="6" opacity="0.18"/>`,
  ].join("\n");

  return Buffer.from(`<svg width="1080" height="1920" viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">
  <defs>${dots}</defs>
  ${art}
</svg>`);
}

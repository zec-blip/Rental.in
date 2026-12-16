import fs from "node:fs";
import sharp from "sharp";

const manifest = JSON.parse(
  fs.readFileSync("scripts/covers.manifest.json", "utf8")
);
const cols = 11;
const tw = 145;
const th = 258;
const gap = 6;
const labelH = 14;

const groups = [manifest.slice(0, 33), manifest.slice(33)];

for (let g = 0; g < groups.length; g++) {
  const items = groups[g];
  const rows = Math.ceil(items.length / cols);
  const comps = [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    const x = (i % cols) * (tw + gap);
    const y = Math.floor(i / cols) * (th + labelH + gap);
    const buf = await sharp(`public/covers/${it.slug}.avif`)
      .resize(tw, th, { fit: "fill" })
      .png()
      .toBuffer();
    comps.push({ input: buf, left: x, top: y });
    const label = `<svg width="${tw}" height="${labelH}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#111"/><text x="2" y="11" font-family="monospace" font-size="9" fill="#ddd">${it.slug}</text></svg>`;
    comps.push({ input: Buffer.from(label), left: x, top: y + th });
  }
  await sharp({
    create: {
      width: cols * (tw + gap),
      height: rows * (th + labelH + gap),
      channels: 3,
      background: "#222",
    },
  })
    .composite(comps)
    .png()
    .toFile(`.cache/final-sheet-${g + 1}.png`);
  console.log("sheet", g + 1, items.length);
}

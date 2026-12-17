import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";

const ROOT = process.cwd();
const MANIFEST_PATH = path.join(ROOT, "scripts", "covers.manifest.json");
const GENERATED_PATH = path.join(ROOT, "src", "data", "covers.generated.json");
const SEED_PATH = path.join(ROOT, "src", "data", "seed.ts");
const REPORT_PATH = path.join(ROOT, "src", "data", "covers.report.json");
const COVERS_DIR = path.join(ROOT, "public", "covers");

const W = 540;
const H = 960;
const MAX_BYTES = 80 * 1024;
const ALLOWED_PLATFORMS = new Set(["PS4", "PS5", "BOARD"]);

const OFFICIAL_SOURCE_HOSTS = new Set([
  "www.playstation.com",
  "playstation.com",
  "store.playstation.com",
  "blog.playstation.com",
  "www.ea.com",
  "ea.com",
  "newsroom.2k.com",
  "www.2k.com",
  "2k.com",
  "www.rockstargames.com",
  "rockstargames.com",
  "www.callofduty.com",
  "callofduty.com",
  "www.ioi.dk",
  "ioi.dk",
]);

const BOARD_SOURCE_HOSTS = new Set([
  "www.catan.com",
  "catan.com",
  "shop.mattel.com",
  "www.mattel.com",
  "shop.hasbro.com",
  "www.hasbro.com",
  "czechgames.com",
  "www.czechgames.com",
  "www.explodingkittens.com",
  "explodingkittens.com",
  "www.spacecowboys.fr",
  "spacecowboys.fr",
  "beziergames.com",
  "www.beziergames.com",
  "www.daysofwonder.com",
  "daysofwonder.com",
  "www.zmangames.com",
  "zmangames.com",
  "www.libellud.com",
  "libellud.com",
  "www.nextmovegames.com",
  "nextmovegames.com",
  "blueorangegames.com",
  "www.blueorangegames.com",
]);

const ASSET_HOSTS = new Set([
  "image.api.playstation.com",
  "blog.playstation.com",
  "www.rockstargames.com",
  "rockstargames.com",
  "imgs.callofduty.com",
  "drop-assets.ea.com",
  "cdn.prgloo.com",
  "cms.ioi.dk",
  "shared.fastly.steamstatic.com",
  "store-images.s-microsoft.com",
]);

const DENY = [
  /\bxbox\b/i,
  /\bnintendo\b/i,
  /\bsteam\b/i,
  /\besrb\b/i,
  /\bpegi\b/i,
  /\busk\b/i,
  /\baustralia\b/i,
  /\bplaystation\s+hits\b/i,
  /\bhits\b/i,
  /\bcomplete\s+edition\b/i,
  /\banniversary\b/i,
  /\b10th\b/i,
  /\bviking\b/i,
  /\ball\s+legends\s+unlocked\b/i,
  /\bmy\s+hero\s+academia\b/i,
  /\bgta\s+online\b/i,
  /\bmockup\b/i,
  /\bai[-\s]?generated\b/i,
];

const failures = [];

function fail(slug, message) {
  failures.push({ slug, message });
}

function ok(condition, slug, message) {
  if (!condition) fail(slug, message);
  return condition;
}

function hostOf(url) {
  try {
    return new URL(url).hostname.toLowerCase();
  } catch {
    return "";
  }
}

function isHttps(url) {
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}

function fileKb(bytes) {
  return (bytes / 1024).toFixed(1);
}

function parseSeedSlugs() {
  const source = fs.readFileSync(SEED_PATH, "utf8");
  const slugs = [];
  for (const match of source.matchAll(/slug:\s*"([^"]+)"/g)) {
    slugs.push(match[1]);
  }
  return [...new Set(slugs)];
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
const generated = JSON.parse(fs.readFileSync(GENERATED_PATH, "utf8"));
const seedSlugs = parseSeedSlugs();

ok(manifest.length === 66, "*", `manifest berisi ${manifest.length}, harus 66`);
ok(new Set(manifest.map((e) => e.slug)).size === 66, "*", "slug manifest duplikat");
ok(seedSlugs.length === 66, "*", `seed berisi ${seedSlugs.length} game, harus 66`);
ok(
  manifest.every((e) => seedSlugs.includes(e.slug)),
  "*",
  "ada slug manifest yang tidak ada di seed"
);
ok(
  seedSlugs.every((slug) => manifest.some((e) => e.slug === slug)),
  "*",
  "ada game seed yang tidak punya entri manifest"
);
ok(Object.keys(generated).length === 66, "*", "covers.generated.json harus 66 entri");

const rows = [];

for (let i = 0; i < manifest.length; i++) {
  const entry = manifest[i];
  const slug = entry.slug;
  const where = `${String(i + 1).padStart(2, "0")} ${slug}`;

  ok(typeof slug === "string" && slug.length > 0, slug, "slug kosong");
  ok(typeof entry.title === "string" && entry.title.trim().length > 2, slug, "title kosong");
  ok(typeof entry.edition === "string" && entry.edition.trim().length > 0, slug, "edition kosong");
  ok(
    Array.isArray(entry.platforms) &&
      entry.platforms.length > 0 &&
      entry.platforms.every((p) => ALLOWED_PLATFORMS.has(p)),
    slug,
    "platforms harus berisi PS4/PS5/BOARD"
  );
  ok(
    entry.mode === "official_art" || entry.mode === "typography",
    slug,
    "mode tidak valid"
  );
  ok(typeof entry.source_url === "string" && isHttps(entry.source_url), slug, "source_url bukan https");
  ok(typeof entry.credit === "string" && entry.credit.trim().length > 0, slug, "credit kosong");
  ok(
    typeof entry.focal_x === "number" && entry.focal_x >= 0 && entry.focal_x <= 1,
    slug,
    "focal_x harus 0..1"
  );
  ok(
    typeof entry.focal_y === "number" && entry.focal_y >= 0 && entry.focal_y <= 1,
    slug,
    "focal_y harus 0..1"
  );

  const isBoard = entry.platforms?.includes("BOARD");
  ok(
    (entry.mode === "typography") === isBoard,
    slug,
    "board game wajib tipografi, video game wajib official art"
  );

  for (const pattern of DENY) {
    const haystack = [
      entry.title,
      entry.edition,
      entry.credit,
      entry.source_url,
      (entry.asset_url ?? "").replace(/\/steam(?=\/)/gi, ""),
    ].join(" ");
    ok(!pattern.test(haystack), slug, `mengandung kata terlarang ${pattern}`);
  }

  if (entry.mode === "official_art") {
    ok(
      OFFICIAL_SOURCE_HOSTS.has(hostOf(entry.source_url)),
      slug,
      `source host ${hostOf(entry.source_url) || "?"} tidak resmi`
    );
    ok(
      typeof entry.asset_url === "string" && isHttps(entry.asset_url),
      slug,
      "asset_url official art tidak valid"
    );
    ok(
      ASSET_HOSTS.has(hostOf(entry.asset_url)),
      slug,
      `asset host ${hostOf(entry.asset_url) || "?"} tidak resmi`
    );
    if (entry.trim_top !== undefined) {
      ok(
        typeof entry.trim_top === "number" &&
          entry.trim_top >= 0 &&
          entry.trim_top <= 0.5,
        slug,
        "trim_top harus 0..0.5"
      );
    }
    if (entry.trim_bottom !== undefined) {
      ok(
        typeof entry.trim_bottom === "number" &&
          entry.trim_bottom >= 0 &&
          entry.trim_bottom <= 0.5,
        slug,
        "trim_bottom harus 0..0.5"
      );
    }
    if (entry.zoom !== undefined) {
      ok(
        typeof entry.zoom === "number" &&
          Number.isFinite(entry.zoom) &&
          entry.zoom >= 1 &&
          entry.zoom <= 2,
        slug,
        "zoom harus 1..2"
      );
      ok(
        entry.fit !== "extend" && entry.fit !== "contain",
        slug,
        "zoom tidak boleh digabung dengan fit extend/contain"
      );
    }
    if (entry.fit !== undefined) {
      ok(
        entry.fit === "contain" || entry.fit === "extend",
        slug,
        "fit hanya boleh contain atau extend"
      );
      if (entry.fit === "contain") {
        ok(
          typeof entry.background === "string" &&
            /^#[0-9a-f]{6}$/i.test(entry.background),
          slug,
          "fit contain wajib background hex"
        );
      }
    }
  } else {
    ok(
      BOARD_SOURCE_HOSTS.has(hostOf(entry.source_url)),
      slug,
      `source host board ${hostOf(entry.source_url) || "?"} tidak resmi`
    );
    ok(
      typeof entry.accent === "string" && /^#[0-9a-f]{6}$/i.test(entry.accent),
      slug,
      "accent tipografi tidak valid"
    );
    ok(
      typeof entry.monogram === "string" && entry.monogram.length > 0,
      slug,
      "monogram tipografi kosong"
    );
  }

  // Exact-edition guards.
  const title = entry.title.toLowerCase();
  if (slug === "fc-27") {
    ok(title.includes("fc 27"), slug, "harus EA Sports FC 27");
    ok(!title.includes("fc 26"), slug, "tidak boleh FC 26");
  }
  if (slug === "nba-2k27") {
    ok(title.includes("2k27"), slug, "harus NBA 2K27");
    ok(!title.includes("2k26"), slug, "tidak boleh NBA 2K26");
  }
  if (slug === "cod-mw4") {
    ok(title.includes("modern warfare 4"), slug, "harus Modern Warfare 4");
    ok(!/\bmw\s*2019\b/i.test(entry.title), slug, "tidak boleh MW 2019");
  }
  if (slug === "minecraft") {
    ok(title === "minecraft", slug, "harus Minecraft PS4/PS5");
    ok(/ps4/i.test(entry.edition) && /ps5/i.test(entry.edition), slug, "edition harus PS4 / PS5");
  }
  if (slug === "007-first-light") {
    ok(title.includes("007 first light"), slug, "harus 007 First Light");
  }
  if (slug === "astro-bot") ok(title.includes("astro bot"), slug, "harus Astro Bot");
  if (slug === "ghost-of-yotei") {
    ok(title.includes("ghost of y"), slug, "harus Ghost of Yōtei");
  }
  if (slug === "gran-turismo-7") {
    ok(title.includes("gran turismo 7"), slug, "harus Gran Turismo 7");
  }
  if (slug === "crash-team-racing") {
    ok(title.includes("crash team racing"), slug, "harus Crash Team Racing");
  }
  if (slug === "rayman-legends") {
    ok(title.includes("rayman legends"), slug, "harus Rayman Legends");
  }
  if (slug === "rocket-league") {
    ok(title.includes("rocket league"), slug, "harus Rocket League");
  }

  const meta = generated[slug];
  if (!ok(Boolean(meta), slug, "tidak ada entri generated")) {
    rows.push({ where, mode: entry.mode, avif: 0, webp: 0, pass: false });
    continue;
  }

  ok(meta.cover_mode === entry.mode, slug, "cover_mode generated tidak cocok");
  ok(meta.edition === entry.edition, slug, "edition generated tidak cocok");
  ok(meta.source_url === entry.source_url, slug, "source_url generated tidak cocok");
  ok(meta.credit === entry.credit, slug, "credit generated tidak cocok");
  ok(
    JSON.stringify(meta.platforms) === JSON.stringify(entry.platforms),
    slug,
    "platforms generated tidak cocok"
  );
  ok(
    typeof meta.version === "string" && /^[a-f0-9]{10}$/.test(meta.version),
    slug,
    "version harus hash 10 karakter hex"
  );
  ok(meta.cover_url === `/covers/${slug}.avif`, slug, "cover_url harus AVIF lokal");
  ok(meta.webp_url === `/covers/${slug}.webp`, slug, "webp_url harus WebP lokal");
  ok(meta.width === W && meta.height === H, slug, "generated width/height bukan 540x960");
  ok(
    typeof meta.blur === "string" &&
      meta.blur.startsWith("data:image/webp;base64,"),
    slug,
    "blur bukan data URL WebP"
  );

  const avifPath = path.join(COVERS_DIR, `${slug}.avif`);
  const webpPath = path.join(COVERS_DIR, `${slug}.webp`);

  if (!ok(fs.existsSync(avifPath), slug, "file AVIF tidak ada")) {
    rows.push({ where, mode: entry.mode, avif: 0, webp: 0, pass: false });
    continue;
  }
  if (!ok(fs.existsSync(webpPath), slug, "file WebP tidak ada")) {
    rows.push({ where, mode: entry.mode, avif: 0, webp: 0, pass: false });
    continue;
  }

  const avifBytes = fs.statSync(avifPath).size;
  const webpBytes = fs.statSync(webpPath).size;
  const avifHash = crypto
    .createHash("sha256")
    .update(fs.readFileSync(avifPath))
    .digest("hex")
    .slice(0, 10);
  ok(meta.version === avifHash, slug, "version tidak cocok dengan isi file AVIF");
  ok(avifBytes <= MAX_BYTES, slug, `AVIF ${fileKb(avifBytes)} KB > 80 KB`);
  ok(webpBytes <= MAX_BYTES, slug, `WebP ${fileKb(webpBytes)} KB > 80 KB`);
  ok(meta.bytes === avifBytes, slug, "bytes generated tidak sama dengan file AVIF");
  ok(meta.avif_bytes === avifBytes, slug, "avif_bytes generated tidak sama");
  ok(meta.webp_bytes === webpBytes, slug, "webp_bytes generated tidak sama");

  const avifMeta = await sharp(avifPath).metadata();
  ok(
    avifMeta.format === "heif" && avifMeta.compression === "av1",
    slug,
    `file AVIF bukan AV1 (${avifMeta.format}/${avifMeta.compression})`
  );
  ok(avifMeta.width === W && avifMeta.height === H, slug, "dimensi AVIF bukan 540x960");

  const webpMeta = await sharp(webpPath).metadata();
  ok(webpMeta.format === "webp", slug, "file fallback bukan WebP");
  ok(webpMeta.width === W && webpMeta.height === H, slug, "dimensi WebP bukan 540x960");

  if (meta.blur?.startsWith("data:image/webp;base64,")) {
    try {
      const blurBuf = Buffer.from(meta.blur.split(",")[1], "base64");
      const blurMeta = await sharp(blurBuf).metadata();
      ok(blurMeta.format === "webp", slug, "blur bukan WebP");
      ok(blurMeta.width === 24, slug, `blur width ${blurMeta.width}, harus 24`);
      ok(
        Math.abs(blurMeta.height - 43) <= 1,
        slug,
        `blur height ${blurMeta.height}, harus ~43`
      );
    } catch (err) {
      fail(slug, `blur tidak bisa dibaca: ${err.message}`);
    }
  }

  const pass = !failures.some((f) => f.slug === slug);
  rows.push({
    where,
    mode: entry.mode,
    avif: avifBytes,
    webp: webpBytes,
    pass,
  });
}

const passCount = rows.filter((r) => r.pass).length;
const officialCount = manifest.filter((e) => e.mode === "official_art").length;
const typographyCount = manifest.filter((e) => e.mode === "typography").length;

for (const row of rows) {
  console.log(
    `${row.where.padEnd(36)} ${row.mode.padEnd(13)} ` +
      `AVIF ${fileKb(row.avif).padStart(5)} KB · WebP ${fileKb(row.webp).padStart(5)} KB ` +
      `${row.pass ? "PASS" : "FAIL"}`
  );
}

const maxAvif = Math.max(0, ...rows.map((r) => r.avif));
const maxWebp = Math.max(0, ...rows.map((r) => r.webp));
const totalAvif = rows.reduce((a, r) => a + r.avif, 0);
const totalWebp = rows.reduce((a, r) => a + r.webp, 0);

console.log(
  `\n${passCount}/${manifest.length} PASS · ` +
    `max AVIF ${fileKb(maxAvif)} KB · max WebP ${fileKb(maxWebp)} KB · ` +
    `total ${(totalAvif / 1024 / 1024).toFixed(2)} MB + ${(
      totalWebp /
      1024 /
      1024
    ).toFixed(2)} MB`
);
console.log(`Official art: ${officialCount} · Tipografi: ${typographyCount}`);

if (failures.length > 0) {
  console.error(`\n${failures.length} masalah:`);
  for (const f of failures) console.error(`- ${f.slug}: ${f.message}`);
}

const report = {
  ok: failures.length === 0,
  checked_at: new Date().toISOString(),
  total: manifest.length,
  passed: passCount,
  official_art: officialCount,
  typography: typographyCount,
  max_avif_bytes: maxAvif,
  max_webp_bytes: maxWebp,
  failures,
};
fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + "\n");

process.exit(failures.length === 0 ? 0 : 1);

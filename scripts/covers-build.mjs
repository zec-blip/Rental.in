import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import sharp from "sharp";
import opentype from "opentype.js";
import {
  buildTypographySvg,
} from "./lib/typography-art.mjs";

const ROOT = process.cwd();
const MANIFEST_PATH = path.join(ROOT, "scripts", "covers.manifest.json");
const CACHE_DIR = path.join(ROOT, ".cache", "covers-raw");
const OUT_DIR = path.join(ROOT, "public", "covers");
const GENERATED_JSON = path.join(ROOT, "src", "data", "covers.generated.json");
const FONT_PATH = path.join(ROOT, "scripts", "assets", "BagelFatOne-Regular.ttf");

const TARGET_W = 540;
const TARGET_H = 960;
const ART_W = 540;
const ART_H = 960;
const MAX_BYTES = 80 * 1024;
const MIN_SOURCE_PIXELS = 2_000_000;
const MIN_SOURCE_LONG_EDGE = 1900;
const MIN_PORTRAIT_PIXELS = 450_000;
const MIN_PORTRAIT_LONG_EDGE = 900;
const BUCKET = "covers";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";

fs.mkdirSync(CACHE_DIR, { recursive: true });
fs.mkdirSync(OUT_DIR, { recursive: true });

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
const font = opentype.parse(fs.readFileSync(FONT_PATH).buffer);

function loadEnv() {
  const out = {};
  for (const name of [".env.local", ".env"]) {
    const file = path.join(ROOT, name);
    if (!fs.existsSync(file)) continue;
    for (const raw of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq < 1) continue;
      const key = line.slice(0, eq).trim();
      let value = line.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      out[key] = value;
    }
  }
  return out;
}

async function fetchSource(entry) {
  const bin = path.join(CACHE_DIR, `${entry.slug}.bin`);
  const sidecar = path.join(CACHE_DIR, `${entry.slug}.url`);
  const cachedUrl = fs.existsSync(sidecar)
    ? fs.readFileSync(sidecar, "utf8").trim()
    : "";
  const fresh =
    cachedUrl === entry.asset_url &&
    fs.existsSync(bin) &&
    fs.statSync(bin).size > 2000;

  if (fresh) return bin;

  const headers = { "User-Agent": UA, Accept: "image/avif,image/webp,image/*,*/*" };
  if (entry.source_url) headers.Referer = entry.source_url;

  let lastError = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(entry.asset_url, { headers });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 2000) throw new Error(`too small (${buf.length} B)`);
      fs.writeFileSync(bin, buf);
      fs.writeFileSync(sidecar, entry.asset_url);
      return bin;
    } catch (err) {
      lastError = err;
      if (attempt < 3) await new Promise((r) => setTimeout(r, 800 * attempt));
    }
  }
  throw new Error(`gagal ambil ${entry.asset_url}: ${lastError?.message}`);
}

async function validateSource(entry, src) {
  const meta = await sharp(src).metadata();
  const w = meta.width ?? 0;
  const h = meta.height ?? 0;
  const pixels = w * h;
  const longEdge = Math.max(w, h);
  const isPortrait = w > 0 && h > 0 && w / h <= 0.72;
  const minPixels = isPortrait ? MIN_PORTRAIT_PIXELS : MIN_SOURCE_PIXELS;
  const minLongEdge = isPortrait ? MIN_PORTRAIT_LONG_EDGE : MIN_SOURCE_LONG_EDGE;
  if (pixels < minPixels || longEdge < minLongEdge) {
    throw new Error(
      `sumber terlalu kecil ${w}x${h} (butuh >= ${(minPixels / 1_000_000).toFixed(2)} MP dan sisi panjang >= ${minLongEdge})`
    );
  }
  return meta;
}

async function cropOfficial(entry, src) {
  const meta = await sharp(src).metadata();
  const trimTop = Math.round((meta.height ?? 0) * (entry.trim_top ?? 0));
  const trimBottom = Math.round((meta.height ?? 0) * (entry.trim_bottom ?? 0));
  const srcW = meta.width ?? 0;
  const srcH = (meta.height ?? 0) - trimTop - trimBottom;
  if (srcW < 200 || srcH < 200) throw new Error("sumber kosong setelah trim");

  if (entry.fit === "contain") {
    const background = entry.background || "#FFFFFF";
    return sharp(src)
      .flatten({ background })
      .resize(ART_W, ART_H, {
        fit: "contain",
        background,
        kernel: sharp.kernel.lanczos3,
      })
      .toColourspace("srgb")
      .png()
      .toBuffer();
  }

  if (entry.fit === "extend") {
    let trimmed = src;
    if (trimTop > 0 || trimBottom > 0) {
      trimmed = await sharp(src)
        .extract({ left: 0, top: trimTop, width: srcW, height: srcH })
        .png()
        .toBuffer();
    }
    const fg = await sharp(trimmed)
      .resize(ART_W, ART_H, { fit: "inside", kernel: sharp.kernel.lanczos3 })
      .toColourspace("srgb")
      .png()
      .toBuffer();
    const fgMeta = await sharp(fg).metadata();
    const fgW = fgMeta.width ?? ART_W;
    const fgH = fgMeta.height ?? ART_H;
    const left = Math.round((ART_W - fgW) / 2);
    const top = Math.round((ART_H - fgH) / 2);
    const bg = await sharp(trimmed)
      .resize(TARGET_W, TARGET_H, { fit: "cover", position: "centre" })
      .blur(32)
      .modulate({ brightness: 0.86, saturation: 1.05 })
      .toColourspace("srgb")
      .png()
      .toBuffer();
    return sharp(bg)
      .composite([{ input: fg, left, top }])
      .toColourspace("srgb")
      .png()
      .toBuffer();
  }

  const ratio = ART_W / ART_H;
  let cropW = srcW;
  let cropH = srcH;
  if (srcW / srcH > ratio) cropW = Math.round(srcH * ratio);
  else cropH = Math.round(srcW / ratio);

  const zoom = Math.min(2, Math.max(1, entry.zoom ?? 1));
  if (zoom > 1) {
    cropW = Math.max(1, Math.round(cropW / zoom));
    cropH = Math.max(1, Math.round(cropH / zoom));
  }

  const maxLeft = srcW - cropW;
  const maxTop = srcH - cropH;
  const fx = Math.min(1, Math.max(0, entry.focal_x ?? 0.5));
  const fy = Math.min(1, Math.max(0, entry.focal_y ?? 0.5));
  const left = Math.min(maxLeft, Math.max(0, Math.round(maxLeft * fx)));
  const top = trimTop + Math.min(maxTop, Math.max(0, Math.round(maxTop * fy)));

  return sharp(src)
    .extract({ left, top, width: Math.max(1, cropW), height: Math.max(1, cropH) })
    .resize(ART_W, ART_H, { kernel: sharp.kernel.lanczos3 })
    .toColourspace("srgb")
    .png()
    .toBuffer();
}

async function composeOfficial(entry) {
  const src = await fetchSource(entry);
  await validateSource(entry, src);
  return cropOfficial(entry, src);
}

async function composeTypography(entry) {
  const svg = buildTypographySvg(entry, font);
  return sharp(svg)
    .resize(TARGET_W, TARGET_H, { fit: "fill", kernel: sharp.kernel.lanczos3 })
    .png()
    .toBuffer();
}

async function encodeWithin(png, format) {
  let best = null;
  const start = format === "avif" ? 62 : 82;
  const floor = 28;
  for (let quality = start; quality >= floor; quality -= 4) {
    const options =
      format === "avif"
        ? { quality, effort: 7, bitdepth: 8 }
        : { quality, effort: 6, smartSubsample: true };
    const buf = await sharp(png)[format](options).toBuffer();
    best = { buf, quality };
    if (buf.length <= MAX_BYTES) return best;
  }
  if (!best || best.buf.length > MAX_BYTES) {
    throw new Error(
      `${format} tetap ${(best?.buf.length / 1024).toFixed(1)} KB pada kualitas ${best?.quality}`
    );
  }
  return best;
}

async function blurPlaceholder(png) {
  const buf = await sharp(png).resize({ width: 24 }).webp({ quality: 40 }).toBuffer();
  const meta = await sharp(buf).metadata();
  if (meta.width !== 24) throw new Error("blur bukan 24 px");
  return `data:image/webp;base64,${buf.toString("base64")}`;
}

async function buildOne(entry) {
  const png =
    entry.mode === "typography"
      ? await composeTypography(entry)
      : await composeOfficial(entry);

  const meta = await sharp(png).metadata();
  if (meta.width !== TARGET_W || meta.height !== TARGET_H) {
    throw new Error(`kanvas ${meta.width}x${meta.height}, harus 540x960`);
  }

  const avif = await encodeWithin(png, "avif");
  const webp = await encodeWithin(png, "webp");
  const blur = await blurPlaceholder(png);

  fs.writeFileSync(path.join(OUT_DIR, `${entry.slug}.avif`), avif.buf);
  fs.writeFileSync(path.join(OUT_DIR, `${entry.slug}.webp`), webp.buf);

  const version = crypto
    .createHash("sha256")
    .update(avif.buf)
    .digest("hex")
    .slice(0, 10);

  return {
    cover_url: `/covers/${entry.slug}.avif`,
    webp_url: `/covers/${entry.slug}.webp`,
    version,
    blur,
    cover_mode: entry.mode,
    edition: entry.edition,
    platforms: entry.platforms,
    source_url: entry.source_url,
    credit: entry.credit,
    focal_x: entry.focal_x ?? 0.5,
    focal_y: entry.focal_y ?? 0.5,
    width: TARGET_W,
    height: TARGET_H,
    bytes: avif.buf.length,
    avif_bytes: avif.buf.length,
    webp_bytes: webp.buf.length,
    avif_quality: avif.quality,
    webp_quality: webp.quality,
  };
}

async function uploadAndPatch(generated) {
  const env = loadEnv();
  const url =
    process.env.NEXT_PUBLIC_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || "";
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    env.SUPABASE_SERVICE_ROLE_KEY ||
    "";

  if (!url || !key) {
    console.log(
      "· Supabase env tidak ada — cover lokal dibuat, upload Storage & patch DB dilewati."
    );
    return;
  }

  const { createClient } = await import("@supabase/supabase-js");
  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  console.log("· Upload cover ke Supabase Storage…");
  for (const [slug] of Object.entries(generated)) {
    for (const ext of ["avif", "webp"]) {
      const body = fs.readFileSync(path.join(OUT_DIR, `${slug}.${ext}`));
      const { error } = await supabase.storage.from(BUCKET).upload(
        `${slug}.${ext}`,
        body,
        {
          contentType: ext === "avif" ? "image/avif" : "image/webp",
          cacheControl: "31536000",
          upsert: true,
        }
      );
      if (error) throw new Error(`${slug}.${ext}: ${error.message}`);
    }
  }

  console.log("· Patch tabel games…");
  const base = url.replace(/\/$/, "");
  for (const [slug, meta] of Object.entries(generated)) {
    const { error } = await supabase
      .from("games")
      .update({
        cover_url: `${base}/storage/v1/object/public/${BUCKET}/${slug}.avif?v=${meta.version}`,
        blur: meta.blur,
        cover_mode: meta.cover_mode,
        platforms: meta.platforms,
        focal_x: meta.focal_x,
        focal_y: meta.focal_y,
        source_url: meta.source_url,
        credit: meta.credit,
      })
      .eq("slug", slug);
    if (error) throw new Error(`${slug}: ${error.message}`);
  }
  console.log(`· ${Object.keys(generated).length} cover di-upload & DB dipatch.`);
}

const generated = {};
const failures = [];

for (let i = 0; i < manifest.length; i++) {
  const entry = manifest[i];
  const label = `${String(i + 1).padStart(2, "0")}/${manifest.length} ${entry.slug}`;
  try {
    const meta = await buildOne(entry);
    generated[entry.slug] = meta;
    console.log(
      `${label.padEnd(38)} ${String(meta.width)}x${meta.height} ` +
        `AVIF ${(meta.avif_bytes / 1024).toFixed(1)} KB · ` +
        `WebP ${(meta.webp_bytes / 1024).toFixed(1)} KB · ` +
        `q${meta.avif_quality}/${meta.webp_quality}`
    );
  } catch (err) {
    failures.push({ slug: entry.slug, error: err.message });
    console.error(`${label.padEnd(38)} GAGAL — ${err.message}`);
  }
}

// Keep the JSON in manifest order.
const ordered = {};
for (const entry of manifest) {
  if (generated[entry.slug]) ordered[entry.slug] = generated[entry.slug];
}
fs.writeFileSync(GENERATED_JSON, JSON.stringify(ordered, null, 2) + "\n");

if (failures.length > 0) {
  console.error(`\n${failures.length} cover gagal dibuat:`);
  for (const f of failures) console.error(`- ${f.slug}: ${f.error}`);
  process.exit(1);
}

console.log(
  `\n${Object.keys(ordered).length}/${manifest.length} cover dibuat di public/covers.`
);

try {
  await uploadAndPatch(ordered);
} catch (err) {
  console.error(`\nUpload/DB dilewati karena error: ${err.message}`);
}

const totalAvif = Object.values(ordered).reduce((a, m) => a + m.avif_bytes, 0);
const totalWebp = Object.values(ordered).reduce((a, m) => a + m.webp_bytes, 0);
const biggest = Object.entries(ordered).sort(
  (a, b) => b[1].avif_bytes - a[1].avif_bytes
)[0];
console.log(
  `Total AVIF ${(totalAvif / 1024 / 1024).toFixed(2)} MB · ` +
    `WebP ${(totalWebp / 1024 / 1024).toFixed(2)} MB · ` +
    `terbesar ${biggest[0]} ${(biggest[1].avif_bytes / 1024).toFixed(1)} KB`
);

import crypto from "node:crypto";

if (typeof window !== "undefined") {
  throw new Error("admin/qr.ts must only be imported on the server.");
}

function getSecret(): string {
  const s = process.env.QR_SIGNING_SECRET;
  if (s && s.length >= 32) return s;
  return crypto.createHash("sha256").update(process.env.SUPABASE_SERVICE_ROLE_KEY ?? "dev-qr-fallback").digest("hex");
}

export interface QrTokenPayload {
  k: "booking_checkin" | "food_delivery";
  r: string; // booking code or order id (NO personal data!)
  s?: string; // optional shopId for food delivery
  n: string; // random nonce
  e: number; // expiry epoch seconds
}

export function signQrToken(payload: Omit<QrTokenPayload, "n">): {
  token: string;
  hash: string;
} {
  const full: QrTokenPayload = {
    ...payload,
    n: crypto.randomBytes(8).toString("hex"),
  };
  const body = Buffer.from(JSON.stringify(full), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(body)
    .digest("base64url");
  const token = `${body}.${sig}`;
  const hash = crypto.createHash("sha256").update(token).digest("hex");
  return { token, hash };
}

export function verifyQrToken(token: string): {
  valid: true;
  payload: QrTokenPayload;
  hash: string;
} | { valid: false; reason: string } {
  const parts = token.trim().split(".");
  if (parts.length !== 2) return { valid: false, reason: "Format QR tidak valid." };
  const [body, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(body)
    .digest("base64url");
  if (
    sig.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))
  ) {
    return { valid: false, reason: "Tanda tangan QR palsu atau sudah rusak." };
  }
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as QrTokenPayload;
    if (typeof payload.e !== "number" || Date.now() / 1000 > payload.e) {
      return { valid: false, reason: "QR sudah kedaluwarsa." };
    }
    const hash = crypto.createHash("sha256").update(token.trim()).digest("hex");
    return { valid: true, payload, hash };
  } catch {
    return { valid: false, reason: "Isi QR tidak dapat dibaca." };
  }
}

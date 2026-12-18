import { NextResponse, type NextRequest } from "next/server";
import { validateIndonesianWhatsApp } from "@/lib/domain/whatsapp";

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as
    | { phone?: string }
    | null;
  const rawPhone = body?.phone ?? "";
  const check = validateIndonesianWhatsApp(rawPhone);

  if (!check.valid) {
    return NextResponse.json(
      { ok: false, verified: false, error: check.error },
      { status: 400 }
    );
  }

  // Optional live WhatsApp gateway check (e.g. Fonnte / Wablas) when configured
  const gatewayUrl = process.env.WHATSAPP_VERIFY_API_URL;
  const gatewayToken = process.env.WHATSAPP_VERIFY_TOKEN;
  if (gatewayUrl && gatewayToken) {
    try {
      const res = await fetch(gatewayUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: gatewayToken,
        },
        body: JSON.stringify({ target: check.normalized }),
      });
      if (res.ok) {
        const data = (await res.json().catch(() => null)) as {
          registered?: boolean;
          status?: boolean;
        } | null;
        if (data && data.registered === false) {
          return NextResponse.json(
            {
              ok: false,
              verified: false,
              error: "Nomor tidak terdaftar di WhatsApp.",
            },
            { status: 400 }
          );
        }
      }
    } catch {
      // Fallback to carrier & format validation if gateway is unreachable
    }
  }

  return NextResponse.json({
    ok: true,
    verified: true,
    normalized: check.normalized,
    display: check.display,
    carrier: check.carrier,
  });
}

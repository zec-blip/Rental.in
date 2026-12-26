import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";

function applySecurityHeaders(res: NextResponse, noindex = false): NextResponse {
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  res.headers.set("Permissions-Policy", "camera=(self), microphone=(), geolocation=()");
  if (process.env.NODE_ENV === "production") {
    res.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
  }
  if (noindex) {
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return res;
}

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // Block direct access to internal admin routes & legacy /admin with 404
  if (
    pathname.startsWith("/panel-internal") ||
    pathname.startsWith("/_internal_admin") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  ) {
    return applySecurityHeaders(new NextResponse("Not Found", { status: 404 }), true);
  }

  // Rewrite secret ADMIN_PATH -> /panel-internal/*
  const rawAdminPath = process.env.ADMIN_PATH?.trim();
  if (rawAdminPath && rawAdminPath.length >= 24 && /^[a-z0-9-]+$/.test(rawAdminPath)) {
    const prefix = `/${rawAdminPath}`;
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      const subPath = pathname.slice(prefix.length) || "";
      const targetUrl = request.nextUrl.clone();
      targetUrl.pathname = `/panel-internal${subPath}`;
      const requestHeaders = new Headers(request.headers);
      requestHeaders.set("x-rentalin-admin", "1");
      const res = NextResponse.rewrite(targetUrl, {
        request: { headers: requestHeaders },
      });
      return applySecurityHeaders(res, true);
    }
  }

  if (!isSupabaseConfigured()) {
    return applySecurityHeaders(NextResponse.next());
  }

  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          response = NextResponse.next({
            request: { headers: request.headers },
          });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
          Object.entries(headers).forEach(([key, value]) => {
            response.headers.set(key, value);
          });
        },
      },
    }
  );

  // Refresh auth cookie
  await supabase.auth.getUser();

  return applySecurityHeaders(response);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|api/payments/webhook|api/cron/|favicon.ico|covers/|food/|logos/|payments/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico)$).*)",
  ],
};

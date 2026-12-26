"use client";

const LOGO_FILES: Record<string, { src: string; alt: string }> = {
  qris: { src: "/logos/payments/qris.svg", alt: "Logo QRIS" },
  gopay: { src: "/logos/payments/gopay.svg", alt: "Logo GoPay" },
  ovo: { src: "/logos/payments/ovo.svg", alt: "Logo OVO" },
  dana: { src: "/logos/payments/dana.svg", alt: "Logo DANA" },
  shopeepay: { src: "/logos/payments/shopeepay.svg", alt: "Logo ShopeePay" },
  linkaja: { src: "/logos/payments/linkaja.svg", alt: "Logo LinkAja" },
  va_bca: { src: "/logos/payments/va_bca.svg", alt: "Logo BCA" },
  va_bri: { src: "/logos/payments/va_bri.svg", alt: "Logo BRI" },
  va_bni: { src: "/logos/payments/va_bni.svg", alt: "Logo BNI" },
  va_mandiri: { src: "/logos/payments/va_mandiri.svg", alt: "Logo Mandiri" },
  va_bsi: { src: "/logos/payments/va_bsi.svg", alt: "Logo BSI" },
};

export function PaymentLogo({ id }: { id: string }) {
  const logo = LOGO_FILES[id];

  return (
    <span className="flex h-11 w-[72px] shrink-0 items-center justify-center rounded-xl bg-white p-2 shadow-sm">
      {logo ? (
        <img
          src={logo.src}
          alt={logo.alt}
          loading="lazy"
          decoding="async"
          className="max-h-full max-w-full object-contain"
        />
      ) : (
        <svg viewBox="0 0 48 28" className="h-6 w-auto" aria-hidden="true">
          <rect x="2" y="3" width="44" height="22" rx="4" fill="#16A34A" />
          <circle cx="24" cy="14" r="6" fill="#DCFCE7" />
          <text x="24" y="17" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="9" fill="#15803D">Rp</text>
        </svg>
      )}
    </span>
  );
}

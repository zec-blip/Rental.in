"use client";

export function PaymentLogo({ id }: { id: string }) {
  return (
    <span className="flex h-8 w-12 shrink-0 items-center justify-center rounded-lg bg-white px-1.5 shadow-sm">
      {id === "qris" && (
        <svg viewBox="0 0 64 24" className="h-4 w-auto" aria-hidden="true">
          <rect x="2" y="4" width="12" height="12" fill="none" stroke="#111827" strokeWidth="2.5" />
          <rect x="6" y="8" width="4" height="4" fill="#DC2626" />
          <text x="19" y="16" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="13" fill="#111827">QRIS</text>
        </svg>
      )}
      {id === "gopay" && (
        <svg viewBox="0 0 64 24" className="h-4 w-auto" aria-hidden="true">
          <circle cx="9" cy="12" r="7" fill="#00AED6" />
          <circle cx="9" cy="12" r="3" fill="#FFFFFF" />
          <text x="20" y="16" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="11.5" fill="#00AED6">gopay</text>
        </svg>
      )}
      {id === "ovo" && (
        <svg viewBox="0 0 64 24" className="h-4 w-auto" aria-hidden="true">
          <text x="32" y="17" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="16" fill="#4C3494">OVO</text>
        </svg>
      )}
      {id === "dana" && (
        <svg viewBox="0 0 64 24" className="h-4 w-auto" aria-hidden="true">
          <circle cx="10" cy="12" r="7" fill="#118EEA" />
          <path d="M6 12C8 9 12 9 14 12C12 15 8 15 6 12Z" fill="#FFFFFF" />
          <text x="21" y="16" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="11.5" fill="#118EEA">DANA</text>
        </svg>
      )}
      {id === "shopeepay" && (
        <svg viewBox="0 0 64 24" className="h-4 w-auto" aria-hidden="true">
          <rect x="2" y="5" width="12" height="14" rx="2" fill="#EE4D2D" />
          <text x="8" y="16" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="10" fill="#FFFFFF">S</text>
          <text x="18" y="16" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="10.5" fill="#EE4D2D">SPay</text>
        </svg>
      )}
      {id === "linkaja" && (
        <svg viewBox="0 0 64 24" className="h-4 w-auto" aria-hidden="true">
          <rect x="10" y="3" width="44" height="18" rx="4" fill="#E11D48" />
          <text x="32" y="16" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="10" fill="#FFFFFF">LinkAja</text>
        </svg>
      )}
      {id === "va_bca" && (
        <svg viewBox="0 0 64 24" className="h-4 w-auto" aria-hidden="true">
          <text x="32" y="17" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="16" fill="#003D79">BCA</text>
        </svg>
      )}
      {id === "va_bri" && (
        <svg viewBox="0 0 64 24" className="h-4 w-auto" aria-hidden="true">
          <text x="32" y="17" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="16" fill="#00529C">BRI</text>
        </svg>
      )}
      {id === "va_bni" && (
        <svg viewBox="0 0 64 24" className="h-4 w-auto" aria-hidden="true">
          <text x="32" y="17" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="16" fill="#F15A22">BNI</text>
        </svg>
      )}
      {id === "va_mandiri" && (
        <svg viewBox="0 0 64 24" className="h-4 w-auto" aria-hidden="true">
          <text x="32" y="15.5" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="12" fill="#003D79">mandiri</text>
          <path d="M12 18Q32 14 52 18" fill="none" stroke="#FDB913" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      )}
      {id === "va_bsi" && (
        <svg viewBox="0 0 64 24" className="h-4 w-auto" aria-hidden="true">
          <text x="32" y="17" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="15" fill="#00A39D">BSI</text>
        </svg>
      )}
      {id === "tunai_kasir" && (
        <svg viewBox="0 0 64 24" className="h-4 w-auto" aria-hidden="true">
          <rect x="6" y="4" width="22" height="16" rx="2" fill="#16A34A" />
          <circle cx="17" cy="12" r="4" fill="#DCFCE7" />
          <text x="33" y="15.5" fontFamily="Arial, sans-serif" fontWeight="800" fontSize="10" fill="#15803D">Rp</text>
        </svg>
      )}
    </span>
  );
}

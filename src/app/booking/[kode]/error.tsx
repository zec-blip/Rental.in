"use client";

import { RouteErrorState } from "@/components/ui/RouteErrorState";

export default function BookingError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteErrorState
      title="Gagal memuat detail booking"
      description="Data struk atau pembayaran tidak dapat dimuat saat ini."
      onRetry={reset}
      backHref="/denah"
      backLabel="Kembali ke Denah"
    />
  );
}

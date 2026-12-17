"use client";

import { RouteErrorState } from "@/components/ui/RouteErrorState";

export default function GameError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteErrorState
      title="Gagal memuat katalog game"
      description="Daftar game tidak dapat dimuat saat ini."
      onRetry={reset}
      backHref="/"
      backLabel="Kembali ke Beranda"
    />
  );
}

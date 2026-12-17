"use client";

import { RouteErrorState } from "@/components/ui/RouteErrorState";

export default function DenahError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteErrorState
      title="Gagal memuat denah meja"
      description="Ketersediaan meja tidak dapat dimuat saat ini."
      onRetry={reset}
      backHref="/"
      backLabel="Kembali ke Beranda"
    />
  );
}

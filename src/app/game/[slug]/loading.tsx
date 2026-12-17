import Link from "next/link";
import { Skeleton } from "@/components/ui/Skeleton";

export default function GameDetailLoading() {
  return (
    <div
      className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6"
      aria-busy="true"
      aria-label="Memuat detail game"
    >
      <Link href="/game" className="inline-block text-xs font-bold underline">
        ← Semua Game
      </Link>

      <div
        className="sticker-box relative overflow-hidden rounded-3xl p-6 text-white"
        style={{ backgroundColor: "#13151C" }}
      >
        <div className="relative z-10">
          <div className="flex flex-wrap items-center gap-2">
            <Skeleton className="h-5 w-14 rounded-full" />
            <Skeleton className="h-5 w-36 rounded-full" />
          </div>

          <Skeleton className="mt-4 h-9 w-64 rounded-xl sm:h-12 sm:w-80" />
          <div className="mt-3 space-y-2">
            <Skeleton className="h-[1lh] w-full max-w-xl rounded-md text-sm sm:text-base" />
            <Skeleton className="h-[1lh] w-4/5 max-w-md rounded-md text-sm sm:text-base" />
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Skeleton className="h-11 w-44 rounded-full" />
            <Skeleton className="h-11 w-40 rounded-full" />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <Skeleton className="h-[1lh] w-56 rounded-md text-lg" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-20 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

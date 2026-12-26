import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Admin · Rental.in",
  robots: { index: false, follow: false, nocache: true },
};

export default function InternalAdminLayout({ children }: { children: ReactNode }) {
  return (
    <div data-admin-root="true" className="min-h-dvh bg-[#0B0F17] text-white">
      {children}
    </div>
  );
}

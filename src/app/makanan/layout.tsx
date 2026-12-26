import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Tal.Food — Pesan Makanan & Minuman Mabar",
  description:
    "Pesan makanan dan minuman dari Official Rental.in serta warung sekitar langsung ke meja bermainmu.",
};

export default function MakananLayout({ children }: { children: ReactNode }) {
  return children;
}

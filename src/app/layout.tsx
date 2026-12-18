import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Bagel_Fat_One, DM_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ui/ThemeProvider";
import { VenueProvider } from "@/lib/realtime/VenueProvider";
import { CardTransitionProvider } from "@/components/ui/CardTransitionProvider";
import { AppShell } from "@/components/ui/AppShell";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const dmMono = DM_Mono({
  variable: "--font-dm-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const bagel = Bagel_Fat_One({
  variable: "--font-bagel",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Rental.in — Pantau Meja PS & Board Game Secara Langsung",
  description:
    "Cek meja PS4, PS5, VIP, dan Board Game secara live, ajak teman di Lobi Main, dan kunci meja tanpa spam grup WhatsApp.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      data-theme="dark"
      suppressHydrationWarning
      className={`${jakarta.variable} ${dmMono.variable} ${bagel.variable} min-h-dvh antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('rentalin-theme');document.documentElement.setAttribute('data-theme',t==='light'?'light':'dark');}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-dvh">
        <ThemeProvider>
          <VenueProvider>
            <CardTransitionProvider>
              <AppShell>{children}</AppShell>
            </CardTransitionProvider>
          </VenueProvider>
        </ThemeProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}

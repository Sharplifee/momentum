import type { Metadata, Viewport } from "next";
import { Inter, Inter_Tight, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { getServiceArea, citiesSentence } from "@/lib/serviceArea";
import EventLogClient from "@/components/EventLogClient";
import Script from "next/script";

// Tight grotesk for display, neutral grotesk for body, mono for micro-labels and IDs.
const display = Inter_Tight({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-display", display: "swap" });
const body = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-mono", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const area = await getServiceArea();
  return {
  title: `Momentum Landscaping | Lawn Care in the ${area.short}`,
  description:
    `Weekly and biweekly lawn maintenance, aeration, and cleanups across ${citiesSentence(area, 4)}.`,
  // iOS (Safari and, above all, the Crew app's WebView) rewrites dates,
  // numbers and addresses into tappable links before React hydrates. The text
  // then differs from the server HTML (React #425 → #422) and React throws the
  // whole page away and redraws it on every open. Phone/email/address links
  // the app wants are written as real <a href="tel:"> links already.
  formatDetection: { telephone: false, date: false, address: false, email: false, url: false },
  other: {
    "facebook-domain-verification": process.env.NEXT_PUBLIC_META_DOMAIN_VERIFICATION ?? "",
  },
  };
}

// viewport-fit=cover lets the page run under the notch and the home indicator
// inside the iOS WebView shells; the Shell pads header and tab bar with the
// safe-area insets so nothing hides behind them.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0a0a0a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The background is set inline as well as in globals.css so the very first
    // paint is already #0a0a0a — before the stylesheet arrives — and the Crew
    // app's launch screen fades into the CRM with no white frame in between.
    <html lang="en" className={`dark ${display.variable} ${body.variable} ${mono.variable}`} style={{ background: "#0a0a0a", colorScheme: "dark" }} suppressHydrationWarning>
      <body className="min-h-screen font-sans antialiased" style={{ background: "#0a0a0a" }}>
        <EventLogClient />
        {children}
        {/* Marauder's Map: usage, replay and heat map. Typed text never leaves the device; the CRM's
            work area is starred out in replays (mm-mask) so customer details are never recorded. */}
        <Script src="https://cdn.jsdelivr.net/gh/Sharplifee/garage@main/marauders-map/web/marauders-map.js" data-app="momentum" strategy="afterInteractive" />
      </body>
    </html>
  );
}

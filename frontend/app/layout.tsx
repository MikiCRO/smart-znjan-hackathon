import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Sans } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { ToastProvider } from "@/components/toast";
import { RoleProvider } from "@/lib/role-context";

/**
 * Display: Bricolage Grotesque — a grotesk with actual character, sized for the
 * headline voice. Body: Instrument Sans — warm, legible at 13-15px.
 * Both are self-hosted by next/font at build time; no runtime CDN dependency.
 */
const display = Bricolage_Grotesque({
  subsets: ["latin", "latin-ext"],
  variable: "--font-display",
  display: "swap",
  weight: ["500", "600", "700"],
});

const body = Instrument_Sans({
  subsets: ["latin", "latin-ext"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Smart Žnjan · Grad Split",
    template: "%s · Smart Žnjan",
  },
  description:
    "Pametno upravljanje područjem Žnjana — parking, sportski tereni, komunalne prijave s AI klasifikacijom, loyalty bodovi, javna rasvjeta i navodnjavanje.",
  applicationName: "Smart Žnjan",
  authors: [{ name: "Smart Žnjan tim" }],
  keywords: ["Žnjan", "Split", "smart city", "parking", "komunalne prijave", "Claude"],
  openGraph: {
    title: "Smart Žnjan · Grad Split",
    description:
      "Parking u stvarnom vremenu, rezervacija terena, AI klasifikacija komunalnih prijava i loyalty bodovi.",
    locale: "hr_HR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#050608",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hr" className={`dark ${display.variable} ${body.variable}`}>
      <body className="font-sans antialiased">
        <ToastProvider>
          <RoleProvider>
            <AppShell>{children}</AppShell>
          </RoleProvider>
        </ToastProvider>
      </body>
    </html>
  );
}

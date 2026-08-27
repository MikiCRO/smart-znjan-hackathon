"use client";

import { RefreshCw, ServerCrash } from "lucide-react";
import { Header } from "./header";
import { MobileNav } from "./nav";
import { Banner, Button } from "./ui";
import { useRole } from "@/lib/role-context";

/**
 * Frame shared by every page: header, backend-offline notice, content column,
 * footer and (on phones) the bottom tab bar.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { error, reload, loading } = useRole();

  return (
    <>
      <a
        href="#sadrzaj"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-sun-400 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-950"
      >
        Preskoči na sadržaj
      </a>

      <Header />

      <main
        id="sadrzaj"
        className="mx-auto w-full max-w-[1240px] px-4 pb-24 pt-6 sm:px-6 sm:pb-14 sm:pt-8"
      >
        {error && (
          <Banner
            tone="danger"
            icon={<ServerCrash className="h-4 w-4" />}
            title="Backend nije dostupan"
            className="mb-6"
          >
            <p className="mt-1">{error}</p>
            <Button size="sm" variant="secondary" className="mt-3" loading={loading} onClick={() => void reload()}>
              <RefreshCw className="h-3.5 w-3.5" /> Pokušaj ponovno
            </Button>
          </Banner>
        )}

        {children}
      </main>

      <footer className="mx-auto w-full max-w-[1240px] px-4 pb-24 sm:px-6 sm:pb-10">
        <div className="rule mb-6" />
        <div className="flex flex-col items-center justify-between gap-2 text-center text-xs text-ink-500 sm:flex-row sm:text-left">
          <span>
            Smart Žnjan · prototip za Grad Split · {new Date().getFullYear()}
          </span>
          <span>Next.js 15 · FastAPI · Claude</span>
        </div>
      </footer>

      <MobileNav />
    </>
  );
}

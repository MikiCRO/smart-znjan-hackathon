"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Cpu,
  Database,
  ExternalLink,
  RefreshCw,
  Sparkles,
  TriangleAlert,
  Wifi,
} from "lucide-react";

import {
  Badge,
  Banner,
  Button,
  Card,
  CardContent,
  Metric,
  PageHeader,
} from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import type { Health } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Check {
  label: string;
  ok: boolean;
  info: string;
  icon: React.ComponentType<{ className?: string }>;
}

export default function SustavPage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pingMs, setPingMs] = useState<number | null>(null);
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const [busy, setBusy] = useState(false);

  const probe = useCallback(async () => {
    setBusy(true);
    setError(null);
    const t0 = performance.now();
    try {
      const h = await api.health();
      setHealth(h);
      setPingMs(Math.round(performance.now() - t0));
    } catch (e) {
      setHealth(null);
      setPingMs(null);
      setError(errorMessage(e));
    } finally {
      setCheckedAt(new Date());
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void probe();
  }, [probe]);

  const checks: Check[] = [
    {
      label: "Backend API",
      ok: health?.status === "ok",
      info: pingMs !== null ? `odgovor za ${pingMs} ms` : "nedostupan",
      icon: Wifi,
    },
    {
      label: "Baza podataka",
      ok: Boolean(health),
      info: "SQLite · lokalno (smart_znjan.db)",
      icon: Database,
    },
    {
      label: "Claude (AI)",
      ok: health?.ai ?? false,
      info: health?.ai
        ? `model: ${health.model}`
        : "nema API ključa — offline heuristika je aktivna",
      icon: Sparkles,
    },
    {
      label: "Frontend",
      ok: true,
      info: "Next.js 15 · React 19",
      icon: Cpu,
    },
  ];

  const healthy = checks.filter((c) => c.ok).length;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Status sustava"
        description="Operativni status servisa i integracija Smart Žnjan platforme."
        actions={
          <Button variant="secondary" size="sm" loading={busy} onClick={() => void probe()}>
            <RefreshCw className="h-3.5 w-3.5" /> Provjeri ponovno
          </Button>
        }
      />

      {error && (
        <Banner tone="danger" icon={<TriangleAlert className="h-4 w-4" />} title="Backend ne odgovara">
          {error}
        </Banner>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Metric
          label="Provjere"
          value={`${healthy} / ${checks.length}`}
          sub="komponenti u redu"
          tone={healthy === checks.length ? "ok" : "danger"}
        />
        <Metric label="Latencija API-ja" value={pingMs !== null ? `${pingMs} ms` : "—"} tone="accent" />
        <Metric label="AI način rada" value={health?.ai ? "Claude" : "Heuristika"} />
        <Metric
          label="Zadnja provjera"
          value={checkedAt ? checkedAt.toLocaleTimeString("hr-HR") : "—"}
          sub={health?.version ? `API v${health.version}` : undefined}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {checks.map(({ label, ok, info, icon: Icon }) => (
          <Card key={label} className={cn(ok ? "border-ok-400/20" : "border-danger-400/25")}>
            <CardContent className="flex items-start justify-between gap-3 pt-5">
              <div className="flex items-start gap-3">
                <span
                  className={cn(
                    "grid h-10 w-10 shrink-0 place-items-center rounded-xl border",
                    ok
                      ? "border-ok-400/25 bg-ok-400/10 text-ok-300"
                      : "border-danger-400/25 bg-danger-500/10 text-danger-300",
                  )}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-[15px] font-semibold text-ink-50">{label}</h3>
                  <p className="mt-0.5 text-xs text-ink-400">{info}</p>
                </div>
              </div>
              <Badge tone={ok ? "ok" : "danger"}>
                {ok ? <CheckCircle2 className="h-3 w-3" /> : <TriangleAlert className="h-3 w-3" />}
                {ok ? "OK" : "Pažnja"}
              </Badge>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="space-y-3 pt-5 text-sm leading-relaxed text-ink-200">
          <h2 className="text-[15px] font-semibold text-ink-50">O Smart Žnjan platformi</h2>
          <p>
            Pilot platforma za upravljanje područjem Žnjana u Splitu. Integrira parking, sportske
            terene, komunalne prijave, javnu rasvjetu i navodnjavanje u jedinstveno sučelje s tri
            sloja pristupa — građanin, komunalna služba i gradska uprava.
          </p>
          <p>
            AI komponente: <span className="text-sun-300">klasifikacija prijava</span> (Claude vision +
            tekst, forced tool use) i <span className="text-sun-300">loyalty coach</span>{" "}
            (personalizirane preporuke). Bez API ključa platforma koristi offline heuristike kako bi
            demo uvijek radio.
          </p>
          <p className="text-ink-400">
            Backend: FastAPI · SQLAlchemy · SQLite · Frontend: Next.js 15 · React 19 · Tailwind 3
          </p>
          <a
            href="http://127.0.0.1:8081/docs"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-sun-300 hover:text-sun-200"
          >
            Otvori API dokumentaciju (Swagger) <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </CardContent>
      </Card>
    </div>
  );
}

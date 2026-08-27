"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { Gauge, Lightbulb, LightbulbOff, Moon, RefreshCw, Zap } from "lucide-react";

import {
  Banner,
  Button,
  Card,
  CardContent,
  Metric,
  PageHeader,
  SkeletonCard,
  Toggle,
} from "@/components/ui";
import { useToast } from "@/components/toast";
import { api, errorMessage } from "@/lib/api";
import { useResource } from "@/lib/use-resource";
import type { LightZone } from "@/lib/types";
import { cn, formatEur } from "@/lib/utils";

/** Rough municipal tariff, only used to make kW readable as money. */
const EUR_PER_KWH = 0.16;
const SLIDER_DEBOUNCE_MS = 260;

export default function RasvjetaPage() {
  const toast = useToast();
  const zones = useResource(() => api.listLights(), []);
  const [busy, setBusy] = useState<string | null>(null);

  // One timer per zone: dragging a slider must not fire a PUT per pixel.
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const push = useCallback(
    async (id: string, patch: Partial<LightZone>) => {
      try {
        const updated = await api.updateLight(id, patch);
        zones.setData((prev) => (prev ?? []).map((z) => (z.id === id ? updated : z)));
      } catch (e) {
        toast.error("Promjena nije spremljena", errorMessage(e));
        void zones.reload();
      }
    },
    [toast, zones],
  );

  /** Optimistic local update + debounced write-through. */
  const setBrightness = useCallback(
    (zone: LightZone, brightness: number) => {
      zones.setData((prev) =>
        (prev ?? []).map((z) => (z.id === zone.id ? { ...z, brightness } : z)),
      );
      const existing = timers.current.get(zone.id);
      if (existing) clearTimeout(existing);
      timers.current.set(
        zone.id,
        setTimeout(() => void push(zone.id, { brightness }), SLIDER_DEBOUNCE_MS),
      );
    },
    [push, zones],
  );

  async function toggle(zone: LightZone, on: boolean) {
    setBusy(zone.id);
    zones.setData((prev) => (prev ?? []).map((z) => (z.id === zone.id ? { ...z, is_on: on } : z)));
    await push(zone.id, { is_on: on });
    setBusy(null);
  }

  async function setMode(zone: LightZone, mode: "auto" | "manual") {
    setBusy(zone.id);
    await push(zone.id, { mode });
    setBusy(null);
  }

  async function bulk(on: boolean) {
    const list = zones.data ?? [];
    setBusy("bulk");
    try {
      await Promise.all(list.map((z) => api.updateLight(z.id, { is_on: on })));
      await zones.reload();
      toast.ok(on ? "Sve zone upaljene" : "Sve zone ugašene", `${list.length} zona`);
    } catch (e) {
      toast.error("Grupna radnja nije prošla", errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  const summary = useMemo(() => {
    const list = zones.data ?? [];
    const on = list.filter((z) => z.is_on);
    // Dimming saves power roughly linearly — good enough for an ops readout.
    const kw = on.reduce((s, z) => s + z.power_kw * (z.brightness / 100), 0);
    return {
      total: list.length,
      on: on.length,
      auto: list.filter((z) => z.mode === "auto").length,
      manual: list.filter((z) => z.mode === "manual").length,
      kw,
      eurPerNight: kw * 10 * EUR_PER_KWH, // ~10 h of darkness
    };
  }, [zones.data]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Upravljanje rasvjetom Žnjana"
        description="Auto režim prati senzore svjetla. Ručno preuzmi zonu za događaje ili intervencije."
        actions={
          <>
            <Button variant="secondary" size="sm" loading={busy === "bulk"} onClick={() => void bulk(true)}>
              <Lightbulb className="h-3.5 w-3.5" /> Upali sve
            </Button>
            <Button variant="secondary" size="sm" loading={busy === "bulk"} onClick={() => void bulk(false)}>
              <LightbulbOff className="h-3.5 w-3.5" /> Ugasi sve
            </Button>
            <Button variant="ghost" size="sm" loading={zones.refreshing} onClick={() => void zones.reload()}>
              <RefreshCw className="h-3.5 w-3.5" />
            </Button>
          </>
        }
      />

      {zones.error && <Banner tone="danger">{zones.error}</Banner>}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Metric
          label="Aktivne zone"
          value={`${summary.on} / ${summary.total}`}
          loading={zones.loading}
          icon={<Lightbulb className="h-4 w-4" />}
        />
        <Metric
          label="Potrošnja sada"
          value={`${summary.kw.toFixed(1)} kW`}
          sub="uz trenutnu svjetlinu"
          tone="accent"
          loading={zones.loading}
          icon={<Zap className="h-4 w-4" />}
        />
        <Metric
          label="Trošak po noći"
          value={formatEur(summary.eurPerNight)}
          sub={`≈ 10 h · ${formatEur(EUR_PER_KWH)}/kWh`}
          loading={zones.loading}
        />
        <Metric
          label="Auto / ručno"
          value={`${summary.auto} / ${summary.manual}`}
          sub="zona"
          loading={zones.loading}
          icon={<Gauge className="h-4 w-4" />}
        />
      </div>

      {zones.loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(zones.data ?? []).map((zone) => (
            <Card key={zone.id} className={cn(zone.is_on && "border-sun-400/25")}>
              <CardContent className="space-y-4 pt-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "grid h-11 w-11 place-items-center rounded-xl border transition-colors",
                        zone.is_on
                          ? "border-sun-400/35 bg-sun-400/15 text-sun-300"
                          : "border-white/10 bg-white/[0.04] text-ink-500",
                      )}
                    >
                      {zone.is_on ? <Lightbulb className="h-5 w-5" /> : <LightbulbOff className="h-5 w-5" />}
                    </span>
                    <div>
                      <h3 className="text-[15px] font-semibold text-ink-50">{zone.name}</h3>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-ink-400">
                        <Zap className="h-3 w-3" />
                        <span className="tabular">
                          {(zone.power_kw * (zone.is_on ? zone.brightness / 100 : 0)).toFixed(1)} kW
                        </span>
                        <span className="text-ink-500">/ {zone.power_kw.toFixed(1)} kW max</span>
                      </p>
                    </div>
                  </div>
                  <Toggle
                    on={zone.is_on}
                    disabled={busy === zone.id}
                    label={`Uključi zonu ${zone.name}`}
                    onChange={(v) => void toggle(zone, v)}
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <label htmlFor={`b-${zone.id}`} className="text-ink-300">
                      Svjetlina
                    </label>
                    <span className="tabular text-ink-50">{zone.brightness}%</span>
                  </div>
                  <input
                    id={`b-${zone.id}`}
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={zone.brightness}
                    disabled={!zone.is_on}
                    onChange={(e) => setBrightness(zone, Number(e.target.value))}
                    style={{ ["--range-pct" as string]: `${zone.brightness}%` }}
                    className="w-full"
                  />
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void setMode(zone, "auto")}
                    className={cn(
                      "h-8 rounded-full px-3 text-xs font-medium transition-colors",
                      zone.mode === "auto"
                        ? "bg-sun-400 text-ink-950"
                        : "border border-white/12 bg-white/[0.04] text-ink-300 hover:bg-white/[0.09]",
                    )}
                  >
                    <Moon className="mr-1 inline h-3 w-3" /> Auto
                  </button>
                  <button
                    type="button"
                    onClick={() => void setMode(zone, "manual")}
                    className={cn(
                      "h-8 rounded-full px-3 text-xs font-medium transition-colors",
                      zone.mode === "manual"
                        ? "bg-sun-400 text-ink-950"
                        : "border border-white/12 bg-white/[0.04] text-ink-300 hover:bg-white/[0.09]",
                    )}
                  >
                    Ručno
                  </button>
                  <span className="ml-auto text-[11px] text-ink-500">
                    {zone.mode === "auto" ? "prati senzor svjetla" : "pod kontrolom službe"}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

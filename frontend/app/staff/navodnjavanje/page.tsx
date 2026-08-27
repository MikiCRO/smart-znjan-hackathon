"use client";

import { useMemo, useState } from "react";
import { Clock, Droplet, Droplets, RefreshCw, TriangleAlert } from "lucide-react";

import {
  Badge,
  Banner,
  Button,
  Card,
  CardContent,
  Field,
  Input,
  Metric,
  PageHeader,
  ProgressBar,
  SkeletonCard,
  Toggle,
} from "@/components/ui";
import { useToast } from "@/components/toast";
import { api, errorMessage } from "@/lib/api";
import { useResource } from "@/lib/use-resource";
import type { IrrigationZone } from "@/lib/types";
import { cn } from "@/lib/utils";

const DRY_THRESHOLD = 30;
const OK_THRESHOLD = 55;

function moistureTone(v: number) {
  return v < DRY_THRESHOLD ? "danger" : v < OK_THRESHOLD ? "accent" : "ok";
}

export default function NavodnjavanjePage() {
  const toast = useToast();
  const zones = useResource(() => api.listIrrigation(), []);
  const [busy, setBusy] = useState<string | null>(null);
  const [scheduleDraft, setScheduleDraft] = useState<Record<string, string>>({});

  async function update(zone: IrrigationZone, patch: Partial<IrrigationZone>, message?: string) {
    setBusy(zone.id);
    try {
      const updated = await api.updateIrrigation(zone.id, patch);
      zones.setData((prev) => (prev ?? []).map((z) => (z.id === zone.id ? updated : z)));
      if (message) toast.ok(message, zone.name);
    } catch (e) {
      toast.error("Promjena nije spremljena", errorMessage(e));
      void zones.reload();
    } finally {
      setBusy(null);
    }
  }

  const summary = useMemo(() => {
    const list = zones.data ?? [];
    const active = list.filter((z) => z.is_on).length;
    const avg = list.length
      ? Math.round(list.reduce((s, z) => s + z.soil_moisture, 0) / list.length)
      : 0;
    const dry = list.filter((z) => z.soil_moisture < DRY_THRESHOLD);
    return { total: list.length, active, avg, dry };
  }, [zones.data]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Sustav navodnjavanja"
        description="Vlažnost tla po zonama i rasporedi zalijevanja. Zone ispod 30 % traže intervenciju."
        actions={
          <Button variant="secondary" size="sm" loading={zones.refreshing} onClick={() => void zones.reload()}>
            <RefreshCw className="h-3.5 w-3.5" /> Osvježi
          </Button>
        }
      />

      {zones.error && <Banner tone="danger">{zones.error}</Banner>}

      {summary.dry.length > 0 && (
        <Banner
          tone="warn"
          icon={<TriangleAlert className="h-4 w-4" />}
          title={`${summary.dry.length} ${summary.dry.length === 1 ? "zona je suha" : "zone su suhe"}`}
        >
          {summary.dry.map((z) => z.name).join(", ")} — uključi zalijevanje ili pomakni raspored na raniji termin.
        </Banner>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Metric
          label="Aktivne zone"
          value={`${summary.active} / ${summary.total}`}
          loading={zones.loading}
          icon={<Droplets className="h-4 w-4" />}
        />
        <Metric
          label="Prosječna vlažnost"
          value={`${summary.avg}%`}
          tone={summary.avg < 40 ? "danger" : "ok"}
          loading={zones.loading}
        />
        <Metric
          label="Suhe zone"
          value={summary.dry.length}
          sub={`ispod ${DRY_THRESHOLD}%`}
          tone={summary.dry.length ? "danger" : "neutral"}
          loading={zones.loading}
        />
        <Metric
          label="Status"
          value={summary.dry.length ? "Upozorenje" : "Uredno"}
          sub={summary.dry.length ? "potrebna akcija" : "sve u granicama"}
          tone={summary.dry.length ? "danger" : "ok"}
          loading={zones.loading}
        />
      </div>

      {zones.loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(zones.data ?? []).map((zone) => {
            const tone = moistureTone(zone.soil_moisture);
            const draft = scheduleDraft[zone.id] ?? zone.schedule;
            const dirty = draft !== zone.schedule;

            return (
              <Card key={zone.id} className={cn(zone.is_on && "border-sun-400/25")}>
                <CardContent className="space-y-4 pt-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "grid h-11 w-11 place-items-center rounded-xl border",
                          zone.is_on
                            ? "border-sun-400/35 bg-sun-400/15 text-sun-300"
                            : "border-white/10 bg-white/[0.04] text-ink-500",
                        )}
                      >
                        <Droplet className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="text-[15px] font-semibold text-ink-50">{zone.name}</h3>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-400">
                          <Clock className="h-3 w-3" /> {zone.schedule}
                        </p>
                      </div>
                    </div>
                    <Toggle
                      on={zone.is_on}
                      disabled={busy === zone.id}
                      label={`Uključi zalijevanje zone ${zone.name}`}
                      onChange={(v) =>
                        void update(zone, { is_on: v }, v ? "Zalijevanje uključeno" : "Zalijevanje isključeno")
                      }
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <span className="text-ink-300">Vlažnost tla</span>
                      <Badge tone={tone === "danger" ? "danger" : tone === "accent" ? "warn" : "ok"}>
                        {zone.soil_moisture}%
                      </Badge>
                    </div>
                    <ProgressBar
                      value={zone.soil_moisture}
                      tone={tone}
                      label={`Vlažnost tla zone ${zone.name}`}
                    />
                    <p className="mt-1.5 text-[11px] text-ink-500">
                      {zone.soil_moisture < DRY_THRESHOLD
                        ? "Suho — biljke pod stresom, zalij danas."
                        : zone.soil_moisture < OK_THRESHOLD
                          ? "Granično — prati kroz dan."
                          : "Optimalno."}
                    </p>
                  </div>

                  <Field label="Raspored zalijevanja" hint={dirty ? "Nespremljena promjena" : undefined}>
                    {(p) => (
                      <div className="flex gap-2">
                        <Input
                          {...p}
                          value={draft}
                          placeholder="04:30–05:30"
                          onChange={(e) =>
                            setScheduleDraft((prev) => ({ ...prev, [zone.id]: e.target.value }))
                          }
                        />
                        <Button
                          size="md"
                          variant={dirty ? "primary" : "secondary"}
                          disabled={!dirty}
                          loading={busy === zone.id}
                          onClick={() => void update(zone, { schedule: draft }, "Raspored spremljen")}
                        >
                          Spremi
                        </Button>
                      </div>
                    )}
                  </Field>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

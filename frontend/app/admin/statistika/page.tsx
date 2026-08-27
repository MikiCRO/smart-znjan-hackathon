"use client";

import { useMemo, useState } from "react";
import { Clock, MapPin, Megaphone, TrendingUp } from "lucide-react";

import {
  Badge,
  Banner,
  Card,
  CardContent,
  EmptyState,
  Metric,
  PageHeader,
  Pill,
  PillGroup,
  SkeletonCard,
} from "@/components/ui";
import { api } from "@/lib/api";
import { useResource } from "@/lib/use-resource";
import type { AdminStats, LocationStat } from "@/lib/types";
import { CATEGORY_LABEL, DOW_SHORT, cn, formatNumber, hourLabel } from "@/lib/utils";

const PERIODS = [7, 14, 30];

export default function StatistikaPage() {
  const [days, setDays] = useState(14);
  const stats = useResource(() => api.stats(days), [days]);
  const data = stats.data;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Statistika područja Žnjana"
        description="Parking po satu i danu, distribucija kategorija prijava i najproblematičnije lokacije."
        actions={
          <PillGroup>
            {PERIODS.map((d) => (
              <Pill key={d} active={days === d} onClick={() => setDays(d)}>
                {d} dana
              </Pill>
            ))}
          </PillGroup>
        }
      />

      {stats.error && <Banner tone="danger">{stats.error}</Banner>}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Metric
          label="Parking sesija"
          value={formatNumber(data?.parking_heatmap.total_events ?? 0)}
          sub={`u zadnjih ${data?.period_days ?? days} dana`}
          loading={stats.loading}
        />
        <Metric
          label="Najprometniji sat"
          value={hourLabel(data?.parking_heatmap.busiest_hour ?? 0)}
          sub={`vrh tjedna: ${DOW_SHORT[data?.parking_heatmap.busiest_dow ?? 0]}`}
          tone="accent"
          loading={stats.loading}
        />
        <Metric
          label="Prijave ukupno"
          value={formatNumber(data?.categories.total ?? 0)}
          sub={`${data?.categories.items.length ?? 0} kategorija`}
          loading={stats.loading}
        />
        <Metric
          label="Problematičnih lokacija"
          value={data?.top_locations.items.length ?? 0}
          sub="s barem jednom prijavom"
          tone="danger"
          loading={stats.loading}
        />
      </div>

      {stats.loading ? (
        <div className="space-y-5">
          <SkeletonCard lines={7} />
          <div className="grid gap-5 lg:grid-cols-5">
            <SkeletonCard className="lg:col-span-2" lines={5} />
            <SkeletonCard className="lg:col-span-3" lines={5} />
          </div>
        </div>
      ) : data ? (
        <>
          <HeatmapCard stats={data} />

          <div className="grid gap-5 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <CategoryCard stats={data} />
            </div>
            <div className="lg:col-span-3">
              <LocationsCard items={data.top_locations.items} />
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

/* ───────────────────────────────────────────────────────────── Heatmap */

function HeatmapCard({ stats }: { stats: AdminStats }) {
  const h = stats.parking_heatmap;
  const max = Math.max(1, h.max_cell);

  return (
    <Card>
      <CardContent className="pt-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink-50">
              <Clock className="h-4 w-4 text-sun-400" /> Parking — zauzetost po satu i danu
            </h2>
            <p className="mt-1 text-xs text-ink-400">
              {formatNumber(h.total_events)} plaćenih sesija · svjetlije = mirnije, žuto = špica
            </p>
          </div>
          <Legend max={max} />
        </div>

        <div className="mt-5 overflow-x-auto">
          <div className="inline-block min-w-full">
            {/* hour axis */}
            <div className="flex pl-12">
              {Array.from({ length: 24 }, (_, hour) => (
                <div key={hour} className="w-7 text-center text-[10px] tabular text-ink-500">
                  {hour % 3 === 0 ? String(hour).padStart(2, "0") : ""}
                </div>
              ))}
            </div>

            {h.grid.map((row, dow) => (
              <div key={dow} className="mt-1 flex items-center">
                <div className="w-12 pr-2 text-right text-xs text-ink-400">{DOW_SHORT[dow]}</div>
                {row.map((count, hour) => {
                  const intensity = count / max;
                  const isPeak = count === max && count > 0;
                  return (
                    <div
                      key={hour}
                      title={`${DOW_SHORT[dow]} ${hourLabel(hour)} — ${count} sesija`}
                      className={cn(
                        "h-7 w-7 rounded-md border border-white/[0.05] transition-transform hover:scale-110",
                        isPeak && "ring-1 ring-sun-300",
                      )}
                      style={{
                        background:
                          count === 0
                            ? "rgba(255,255,255,0.035)"
                            : `rgba(255, 208, 40, ${0.12 + intensity * 0.8})`,
                      }}
                    />
                  );
                })}
                <div className="ml-3 w-10 text-[11px] tabular text-ink-400">{h.by_dow[dow]}</div>
              </div>
            ))}

            {/* hour totals */}
            <div className="mt-3 flex border-t border-white/[0.07] pl-12 pt-2">
              {h.by_hour.map((v, hour) => (
                <div
                  key={hour}
                  className={cn(
                    "w-7 text-center text-[10px] tabular",
                    hour === h.busiest_hour ? "font-semibold text-sun-300" : "text-ink-500",
                  )}
                >
                  {v || ""}
                </div>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-4 text-xs text-ink-400">
          Vrh:{" "}
          <span className="font-semibold text-sun-300">
            {DOW_SHORT[h.busiest_dow]} u {hourLabel(h.busiest_hour)}
          </span>{" "}
          ({h.max_cell} sesija u tom satu)
        </p>
      </CardContent>
    </Card>
  );
}

function Legend({ max }: { max: number }) {
  return (
    <div className="flex items-center gap-2 text-[11px] tabular text-ink-500">
      <span>0</span>
      <div className="flex overflow-hidden rounded">
        {[0.06, 0.24, 0.42, 0.6, 0.78, 0.92].map((a, i) => (
          <div key={i} className="h-3 w-5" style={{ background: `rgba(255, 208, 40, ${a})` }} />
        ))}
      </div>
      <span>{max}</span>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────── Categories */

function CategoryCard({ stats }: { stats: AdminStats }) {
  const items = stats.categories.items;
  const maxPct = Math.max(...items.map((i) => i.pct), 1);

  return (
    <Card className="h-full">
      <CardContent className="pt-5">
        <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink-50">
          <Megaphone className="h-4 w-4 text-sun-400" /> Distribucija kategorija
        </h2>
        <p className="mt-1 text-xs text-ink-400">{formatNumber(stats.categories.total)} prijava ukupno</p>

        {items.length === 0 ? (
          <EmptyState
            icon={<Megaphone className="h-6 w-6" />}
            title="Nema prijava"
            description="U odabranom periodu nema zabilježenih prijava."
          />
        ) : (
          <div className="mt-4 space-y-3.5">
            {items.map((item, idx) => (
              <div key={item.category}>
                <div className="mb-1.5 flex items-center justify-between text-[13px]">
                  <span className="text-ink-100">{CATEGORY_LABEL[item.category] ?? item.category}</span>
                  <span className="tabular text-ink-400">
                    <span className="font-semibold text-ink-100">{item.count}</span> · {item.pct}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full transition-[width] duration-700 ease-out"
                    style={{
                      width: `${(item.pct / maxPct) * 100}%`,
                      // Rank fade keeps one hue but still separates the bars.
                      background: `rgba(255, 208, 40, ${Math.max(0.35, 1 - idx * 0.12)})`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/* ──────────────────────────────────────────────────────────── Locations */

function LocationsCard({ items }: { items: LocationStat[] }) {
  const [sortBy, setSortBy] = useState<"count" | "cleanliness">("count");

  const sorted = useMemo(
    () =>
      [...items].sort((a, b) =>
        sortBy === "count"
          ? b.count - a.count || a.cleanliness_score - b.cleanliness_score
          : a.cleanliness_score - b.cleanliness_score || b.count - a.count,
      ),
    [items, sortBy],
  );

  return (
    <Card className="h-full">
      <CardContent className="pt-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink-50">
              <MapPin className="h-4 w-4 text-sun-400" /> Top problematične lokacije
            </h2>
            <p className="mt-1 text-xs text-ink-400">
              Ocjena čistoće: 100 = najčišće. Kritične prijave imaju najveću težinu.
            </p>
          </div>
          <PillGroup>
            <Pill active={sortBy === "count"} onClick={() => setSortBy("count")}>
              Broj prijava
            </Pill>
            <Pill active={sortBy === "cleanliness"} onClick={() => setSortBy("cleanliness")}>
              Najprljavije
            </Pill>
          </PillGroup>
        </div>

        {sorted.length === 0 ? (
          <EmptyState
            icon={<MapPin className="h-6 w-6" />}
            title="Nema lokacija"
            description="Prijave u ovom periodu nemaju definiranu lokaciju."
          />
        ) : (
          <div className="mt-4 space-y-2.5">
            {sorted.map((loc, idx) => (
              <LocationRow key={loc.location} loc={loc} rank={idx + 1} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function LocationRow({ loc, rank }: { loc: LocationStat; rank: number }) {
  const sb = loc.severity_breakdown;
  const total = sb.low + sb.medium + sb.high + sb.critical || 1;
  const tone = loc.cleanliness_score >= 75 ? "ok" : loc.cleanliness_score >= 45 ? "warn" : "danger";

  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 transition-colors hover:bg-white/[0.045]">
      <div className="flex items-center gap-3">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.05] text-xs font-semibold tabular text-sun-300">
          {rank}
        </span>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm text-ink-50" title={loc.location}>
            {loc.location}
          </div>
          <div className="mt-0.5 text-[11px] tabular text-ink-400">
            {loc.count} prijava · prosječan prioritet {loc.avg_priority} · pretežno{" "}
            {CATEGORY_LABEL[loc.top_category] ?? loc.top_category}
          </div>
        </div>
        <Badge tone={tone} className="shrink-0">
          <TrendingUp className="h-3 w-3" /> {loc.cleanliness_score}/100
        </Badge>
      </div>

      <div
        className="mt-2.5 flex h-1.5 overflow-hidden rounded-full bg-white/[0.05]"
        title={`nizak ${sb.low} · srednji ${sb.medium} · visok ${sb.high} · kritičan ${sb.critical}`}
      >
        {sb.low > 0 && <span className="bg-white/30" style={{ width: `${(sb.low / total) * 100}%` }} />}
        {sb.medium > 0 && (
          <span className="bg-sun-500/70" style={{ width: `${(sb.medium / total) * 100}%` }} />
        )}
        {sb.high > 0 && <span className="bg-sun-400" style={{ width: `${(sb.high / total) * 100}%` }} />}
        {sb.critical > 0 && (
          <span className="bg-danger-400" style={{ width: `${(sb.critical / total) * 100}%` }} />
        )}
      </div>
    </div>
  );
}

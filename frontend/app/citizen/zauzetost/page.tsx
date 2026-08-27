"use client";

import { useState } from "react";
import {
  CalendarClock,
  CircleParking,
  Clock,
  MapPin,
  Sparkles,
  TriangleAlert,
  Volleyball,
} from "lucide-react";

import {
  Badge,
  Banner,
  Card,
  CardContent,
  EmptyState,
  PageHeader,
  Pill,
  PillGroup,
  SectionTitle,
  SkeletonCard,
} from "@/components/ui";
import { SportIcon } from "@/components/icons";
import { api } from "@/lib/api";
import { useResource } from "@/lib/use-resource";
import type { CitizenInsights, CourtSportDemand } from "@/lib/types";
import {
  CATEGORY_LABEL,
  DOW_SHORT,
  cn,
  formatNumber,
  hourLabel,
} from "@/lib/utils";

const PERIODS = [7, 14, 30];

export default function ZauzetostPage() {
  const [days, setDays] = useState(14);
  const insights = useResource(() => api.citizenInsights(days), [days]);
  const data = insights.data;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Kad ići na Žnjan"
        description="Kad su parkinzi puni, koji su tereni najtraženiji i koje lokacije najčešće zovu po popravak."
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

      {insights.error && <Banner tone="danger">{insights.error}</Banner>}

      {insights.loading ? (
        <div className="space-y-5">
          <SkeletonCard lines={6} />
          <div className="grid gap-4 md:grid-cols-2">
            <SkeletonCard lines={3} />
            <SkeletonCard lines={3} />
          </div>
        </div>
      ) : data ? (
        <>
          <ParkingInsight insights={data.parking} days={data.period_days} />

          <section>
            <SectionTitle icon={<Volleyball className="h-5 w-5" />}>
              Sportski tereni — kad su najtraženiji
            </SectionTitle>
            {data.courts.items.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<Volleyball className="h-6 w-6" />}
                  title="Još nema dovoljno rezervacija"
                  description="Kad se skupi nekoliko termina, ovdje se pojavi potražnja po sportu."
                />
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {data.courts.items.map((c) => (
                  <CourtDemandCard key={c.sport} demand={c} />
                ))}
              </div>
            )}
          </section>

          <section>
            <SectionTitle icon={<MapPin className="h-5 w-5" />}>
              Lokacije koje najčešće zovu po popravak
            </SectionTitle>
            <Card>
              <CardContent className="space-y-3 pt-5">
                {data.problem_locations.length === 0 ? (
                  <EmptyState
                    icon={<Sparkles className="h-6 w-6 text-sun-400" />}
                    title="Nema problematičnih lokacija"
                    description="U odabranom periodu nijedna lokacija ne odskače — Žnjan diše punim plućima."
                  />
                ) : (
                  data.problem_locations.map((loc, i) => (
                    <ProblemRow key={loc.location} loc={loc} rank={i + 1} />
                  ))
                )}
              </CardContent>
            </Card>
          </section>
        </>
      ) : null}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────── Parking */

function ParkingInsight({
  insights,
  days,
}: {
  insights: CitizenInsights["parking"];
  days: number;
}) {
  const currentHour = new Date().getHours();

  return (
    <Card>
      <CardContent className="space-y-6 pt-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink-50">
              <CircleParking className="h-4 w-4 text-sun-400" /> Parking — kad su gužve
            </h2>
            <p className="mt-1 text-xs text-ink-400">
              {formatNumber(insights.total_events)} plaćenih sesija u zadnjih {days} dana
            </p>
          </div>
          <Badge tone="ai">
            <Sparkles className="h-3 w-3" /> {insights.tip}
          </Badge>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-danger-400/20 bg-danger-500/[0.07] p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-danger-300">
              <TriangleAlert className="h-3 w-3" /> Najjača špica
            </div>
            <div className="mt-1.5 text-2xl font-semibold tabular text-ink-50">
              {DOW_SHORT[insights.busiest_dow]} · {hourLabel(insights.busiest_hour)}
            </div>
            <p className="mt-1 text-xs text-ink-400">tada izbjegavaj dolazak autom</p>
          </div>

          <div className="rounded-xl border border-ok-400/20 bg-ok-400/[0.07] p-4">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-ok-300">
              <Clock className="h-3 w-3" /> Najmirnije
            </div>
            <div className="mt-1.5 text-2xl font-semibold tabular text-ink-50">
              {DOW_SHORT[insights.quietest_dow]} · {hourLabel(insights.quietest_hour)}
            </div>
            <p className="mt-1 text-xs text-ink-400">parkiraš iz prve</p>
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-ink-400">
              Gužva po satu (prosjek)
            </span>
            <span className="flex items-center gap-3 text-[10px] text-ink-500">
              <LegendSwatch className="bg-sun-400" label="špica" />
              <LegendSwatch className="bg-white/25" label="ostalo" />
              <LegendSwatch className="bg-ok-400" label="sada" />
            </span>
          </div>

          <div className="flex h-32 items-stretch gap-[3px]">
            {insights.density_by_hour.map((d, h) => {
              const isPeak = h === insights.busiest_hour;
              const isNow = h === currentHour;
              return (
                <div key={h} className="group flex flex-1 flex-col items-center gap-1.5">
                  <div className="flex w-full min-h-0 flex-1 items-end">
                    <div
                      title={`${hourLabel(h)} — ${d}% relativne gužve`}
                      style={{ height: `${Math.max(3, d)}%` }}
                      className={cn(
                        "w-full rounded-t transition-all duration-500",
                        isPeak
                          ? "bg-gradient-to-t from-sun-500 to-sun-300"
                          : isNow
                            ? "bg-ok-400/80"
                            : "bg-white/20 group-hover:bg-white/35",
                      )}
                    />
                  </div>
                  <span
                    className={cn(
                      "text-[9px] tabular",
                      isPeak ? "font-semibold text-sun-300" : isNow ? "text-ok-300" : "text-ink-500",
                    )}
                  >
                    {h % 3 === 0 ? String(h).padStart(2, "0") : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function LegendSwatch({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className={cn("h-2 w-2 rounded-sm", className)} />
      {label}
    </span>
  );
}

/* ──────────────────────────────────────────────────────────────── Courts */

function CourtDemandCard({ demand }: { demand: CourtSportDemand }) {
  return (
    <Card interactive>
      <CardContent className="space-y-4 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/[0.05] text-ink-200 ring-1 ring-white/10">
              <SportIcon sport={demand.sport} />
            </span>
            <div>
              <div className="text-[15px] font-semibold text-ink-50">{demand.sport_label}</div>
              <div className="text-xs text-ink-400">
                {formatNumber(demand.reservation_count)} rezervacija
              </div>
            </div>
          </div>
          <Badge tone="accent" className="shrink-0">
            <CalendarClock className="h-3 w-3" /> {DOW_SHORT[demand.peak_dow]} ·{" "}
            {hourLabel(demand.peak_hour)}
          </Badge>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-2.5">
          <div className="text-[11px] uppercase tracking-[0.09em] text-ink-400">
            Najpopularniji teren
          </div>
          <div className="mt-0.5 text-sm text-ink-50">{demand.most_booked_court_name}</div>
        </div>

        <p className="flex items-start gap-2 text-[13px] leading-relaxed text-sun-100">
          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sun-400" />
          {demand.tip}
        </p>
      </CardContent>
    </Card>
  );
}

/* ─────────────────────────────────────────────────────── Problem location */

function ProblemRow({
  loc,
  rank,
}: {
  loc: CitizenInsights["problem_locations"][number];
  rank: number;
}) {
  const tone = loc.cleanliness_score >= 55 ? "warn" : "danger";

  return (
    <div className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5 transition-colors hover:bg-white/[0.045]">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/[0.05] text-xs font-semibold tabular text-sun-300">
        {rank}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="truncate text-sm text-ink-50" title={loc.location}>
            {loc.location}
          </span>
          <Badge tone="neutral">{CATEGORY_LABEL[loc.top_issue] ?? loc.top_issue}</Badge>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-ink-400">{loc.note}</p>
      </div>
      <Badge tone={tone} className="shrink-0" title="Ocjena čistoće: 100 = najčišće">
        {loc.cleanliness_score}/100
      </Badge>
    </div>
  );
}

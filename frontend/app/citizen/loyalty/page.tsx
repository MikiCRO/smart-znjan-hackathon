"use client";

import { useMemo } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CircleParking,
  Coins,
  Megaphone,
  RefreshCw,
  Sparkles,
  Trophy,
  Volleyball,
} from "lucide-react";

import {
  Banner,
  Button,
  Card,
  CardContent,
  EmptyState,
  Metric,
  PageHeader,
  ProgressBar,
  Skeleton,
} from "@/components/ui";
import { api } from "@/lib/api";
import { useRole } from "@/lib/role-context";
import { useResource } from "@/lib/use-resource";
import type { LoyaltyEvent } from "@/lib/types";
import { cn, formatEur, formatNumber, formatPoints, relativeTime } from "@/lib/utils";

const KIND_META: Record<
  LoyaltyEvent["kind"],
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  report: { label: "Komunalna prijava", icon: Megaphone },
  reservation: { label: "Rezervacija terena", icon: Volleyball },
  parking: { label: "Parking", icon: CircleParking },
  redeem: { label: "Potrošeno", icon: Coins },
};

/** What the current balance already buys — makes points feel like money. */
const REWARDS = [
  { label: "1 sat parkinga", cost: 150, icon: CircleParking },
  { label: "Sat košarke", cost: 600, icon: Volleyball },
  { label: "Sat tenisa", cost: 1200, icon: Volleyball },
];

export default function LoyaltyPage() {
  const { user } = useRole();

  const coach = useResource(
    () => (user ? api.loyaltyCoach(user.id) : Promise.resolve(null)),
    [user?.id],
  );
  const events = useResource(
    () => (user ? api.loyaltyEvents(user.id) : Promise.resolve([])),
    [user?.id],
  );

  const totals = useMemo(() => {
    const list = events.data ?? [];
    return {
      earned: list.filter((e) => e.delta_points > 0).reduce((s, e) => s + e.delta_points, 0),
      spent: list.filter((e) => e.delta_points < 0).reduce((s, e) => s + Math.abs(e.delta_points), 0),
      reports: list.filter((e) => e.kind === "report").length,
    };
  }, [events.data]);

  if (!user) {
    return (
      <Card>
        <EmptyState
          icon={<Trophy className="h-6 w-6" />}
          title="Odaberi građanina"
          description="Loyalty je vezan uz korisnika — promijeni ulogu gore desno."
        />
      </Card>
    );
  }

  const milestone = coach.data?.next_milestone_points ?? (Math.floor(user.points / 250) + 1) * 250;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Tvoj Žnjan loyalty"
        description="Bodovi za svaku građansku akciju — vrati ih kroz parking i sportske terene."
        actions={
          <Button
            variant="secondary"
            size="sm"
            loading={coach.refreshing}
            onClick={() => {
              void coach.reload();
              void events.reload();
            }}
          >
            <RefreshCw className="h-3.5 w-3.5" /> Osvježi coach
          </Button>
        }
      />

      {coach.error && <Banner tone="danger">{coach.error}</Banner>}

      {/* ── Balance */}
      <Card className="relative overflow-hidden">
        <div className="pointer-events-none absolute -right-24 -top-28 h-64 w-64 rounded-full bg-sun-400/12 blur-3xl" />
        <CardContent className="relative pt-6">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                Stanje bodova
              </div>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="text-[56px] font-semibold leading-none tabular tracking-[-0.03em] text-sun-300">
                  {formatNumber(user.points)}
                </span>
                <span className="text-sm text-ink-400">≈ {formatEur(user.points / 100)}</span>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                Sljedeća razina
              </div>
              <div className="tabular text-2xl font-semibold text-ink-50">{formatNumber(milestone)}</div>
              <div className="text-xs text-ink-400">
                još {formatPoints(Math.max(0, milestone - user.points))}
              </div>
            </div>
          </div>

          <ProgressBar
            className="mt-5"
            value={user.points}
            max={milestone}
            size="lg"
            label="Napredak do sljedeće razine"
          />

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {REWARDS.map(({ label, cost, icon: Icon }) => {
              const affordable = user.points >= cost;
              return (
                <div
                  key={label}
                  className={cn(
                    "flex items-center gap-3 rounded-xl border px-3.5 py-3",
                    affordable
                      ? "border-sun-400/25 bg-sun-400/[0.07]"
                      : "border-white/[0.07] bg-white/[0.02]",
                  )}
                >
                  <Icon className={cn("h-4 w-4 shrink-0", affordable ? "text-sun-400" : "text-ink-500")} />
                  <div className="min-w-0">
                    <div className={cn("text-[13px] font-medium", affordable ? "text-ink-50" : "text-ink-400")}>
                      {label}
                    </div>
                    <div className="text-[11px] tabular text-ink-500">
                      {formatNumber(cost)} bod.
                      {!affordable && ` · nedostaje ${formatNumber(cost - user.points)}`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* ── AI coach */}
      <Card>
        <CardContent className="pt-5">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-sun-400">
            <Sparkles className="h-3.5 w-3.5" /> AI coach
          </div>

          {coach.loading ? (
            <div className="mt-4 space-y-3">
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-3/5" />
              <div className="grid gap-3 sm:grid-cols-3">
                <Skeleton className="h-20" />
                <Skeleton className="h-20" />
                <Skeleton className="h-20" />
              </div>
            </div>
          ) : coach.data ? (
            <>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-100 text-pretty">
                {coach.data.summary}
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {coach.data.recommendations.map((rec, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-4 text-[13px] leading-relaxed text-ink-200"
                  >
                    <span className="mb-2 inline-flex h-6 w-6 items-center justify-center rounded-lg bg-sun-400/15 text-[11px] font-semibold tabular text-sun-300">
                      {i + 1}
                    </span>
                    <p>{rec}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="mt-3 text-sm text-ink-400">Coach poruka trenutno nije dostupna.</p>
          )}
        </CardContent>
      </Card>

      {/* ── Totals */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Metric label="Zarađeno ukupno" value={formatNumber(totals.earned)} tone="accent" loading={events.loading} />
        <Metric label="Potrošeno" value={formatNumber(totals.spent)} loading={events.loading} />
        <Metric label="Prijava poslano" value={totals.reports} loading={events.loading} />
        <Metric
          label="Vrijednost stanja"
          value={formatEur(user.points / 100)}
          sub="100 bod. = 1 €"
          tone="ok"
        />
      </div>

      {/* ── Activity */}
      <Card>
        <CardContent className="pt-5">
          <h2 className="text-[15px] font-semibold text-ink-50">Aktivnost</h2>

          {events.loading ? (
            <div className="mt-4 space-y-2">
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
              <Skeleton className="h-12" />
            </div>
          ) : (events.data ?? []).length === 0 ? (
            <EmptyState
              icon={<Coins className="h-6 w-6" />}
              title="Još nema aktivnosti"
              description="Prva komunalna prijava nosi 15–50 bodova, ovisno o ozbiljnosti."
            />
          ) : (
            <ul className="mt-2 divide-y divide-white/[0.06]">
              {(events.data ?? []).map((e) => {
                const meta = KIND_META[e.kind] ?? KIND_META.redeem;
                const Icon = meta.icon;
                const positive = e.delta_points > 0;
                return (
                  <li key={e.id} className="flex items-center gap-3 py-3">
                    <span
                      className={cn(
                        "grid h-9 w-9 shrink-0 place-items-center rounded-lg border",
                        positive
                          ? "border-sun-400/25 bg-sun-400/10 text-sun-300"
                          : "border-white/10 bg-white/[0.04] text-ink-300",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-ink-50">{meta.label}</div>
                      <div className="truncate text-xs text-ink-400">{e.note}</div>
                    </div>
                    <div className="text-right">
                      <div
                        className={cn(
                          "flex items-center justify-end gap-1 text-sm font-semibold tabular",
                          positive ? "text-sun-300" : "text-ink-300",
                        )}
                      >
                        {positive ? (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDownRight className="h-3.5 w-3.5" />
                        )}
                        {positive ? "+" : ""}
                        {formatNumber(e.delta_points)}
                      </div>
                      <div className="text-[11px] text-ink-500">{relativeTime(e.created_at)}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

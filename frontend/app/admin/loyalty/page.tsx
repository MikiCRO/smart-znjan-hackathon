"use client";

import { useMemo } from "react";
import { Coins, Crown, RefreshCw, Users } from "lucide-react";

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
import { useResource } from "@/lib/use-resource";
import type { LoyaltyEvent, User } from "@/lib/types";
import { cn, formatEur, formatNumber, formatPoints } from "@/lib/utils";

const RULES = [
  { label: "Prijava · nizak prioritet", value: "+15 bodova" },
  { label: "Prijava · srednji prioritet", value: "+30 bodova" },
  { label: "Prijava · visok prioritet", value: "+40 bodova" },
  { label: "Prijava · kritično", value: "+50 bodova" },
  { label: "Rezervacija terena", value: "+5 bod. / 1 €" },
  { label: "Plaćanje parkinga", value: "+10 bod. / 1 €" },
  { label: "Konverzija pri trošenju", value: "100 bod. = 1 €" },
];

export default function AdminLoyalty() {
  const data = useResource(async () => {
    const users = await api.listUsers();
    const citizens = users.filter((u) => u.role === "citizen");
    const lists = await Promise.all(citizens.map((u) => api.loyaltyEvents(u.id)));
    const events: Record<string, LoyaltyEvent[]> = {};
    citizens.forEach((u, i) => {
      events[u.id] = lists[i];
    });
    return { citizens, events };
  }, []);

  const totals = useMemo(() => {
    const citizens = data.data?.citizens ?? [];
    const all = Object.values(data.data?.events ?? {}).flat();
    return {
      citizens: citizens.length,
      balance: citizens.reduce((s, u) => s + u.points, 0),
      earned: all.filter((e) => e.delta_points > 0).reduce((s, e) => s + e.delta_points, 0),
      redeemed: all.filter((e) => e.delta_points < 0).reduce((s, e) => s + Math.abs(e.delta_points), 0),
      reports: all.filter((e) => e.kind === "report").length,
    };
  }, [data.data]);

  // Never sort state in place — copy first, or React re-renders on stale order.
  const leaderboard = useMemo(
    () => [...(data.data?.citizens ?? [])].sort((a, b) => b.points - a.points),
    [data.data],
  );

  const topPoints = leaderboard[0]?.points ?? 1;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Loyalty program — analitika"
        description="Tko zarađuje, tko troši i koliko je bodova u opticaju."
        actions={
          <Button variant="secondary" size="sm" loading={data.refreshing} onClick={() => void data.reload()}>
            <RefreshCw className="h-3.5 w-3.5" /> Osvježi
          </Button>
        }
      />

      {data.error && <Banner tone="danger">{data.error}</Banner>}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Metric label="Aktivnih građana" value={totals.citizens} loading={data.loading} icon={<Users className="h-4 w-4" />} />
        <Metric
          label="Bodova u opticaju"
          value={formatNumber(totals.balance)}
          sub={`≈ ${formatEur(totals.balance / 100)}`}
          tone="accent"
          loading={data.loading}
        />
        <Metric label="Zarađeno ukupno" value={formatNumber(totals.earned)} loading={data.loading} />
        <Metric
          label="Iskorišteno"
          value={formatNumber(totals.redeemed)}
          sub={`${totals.reports} prijava`}
          tone="ok"
          loading={data.loading}
          icon={<Coins className="h-4 w-4" />}
        />
      </div>

      <Card>
        <CardContent className="pt-5">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink-50">
            <Crown className="h-4 w-4 text-sun-400" /> Leaderboard
          </h2>

          {data.loading ? (
            <div className="mt-4 space-y-2">
              <Skeleton className="h-14" />
              <Skeleton className="h-14" />
            </div>
          ) : leaderboard.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="Nema aktivnih građana"
              description="Kad se pojavi prvi korisnik s bodovima, ovdje se pojavljuje rang lista."
            />
          ) : (
            <ul className="mt-3 space-y-2">
              {leaderboard.map((user, idx) => (
                <LeaderRow
                  key={user.id}
                  user={user}
                  rank={idx + 1}
                  events={data.data?.events[user.id] ?? []}
                  topPoints={topPoints}
                />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-5">
          <h2 className="text-[15px] font-semibold text-ink-50">Pravila bodovanja</h2>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {RULES.map((rule) => (
              <div
                key={rule.label}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-[13px]"
              >
                <span className="text-ink-200">{rule.label}</span>
                <span className="shrink-0 font-semibold tabular text-sun-300">{rule.value}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function LeaderRow({
  user,
  rank,
  events,
  topPoints,
}: {
  user: User;
  rank: number;
  events: LoyaltyEvent[];
  topPoints: number;
}) {
  const reports = events.filter((e) => e.kind === "report").length;
  const reservations = events.filter((e) => e.kind === "reservation").length;
  const parkings = events.filter((e) => e.kind === "parking").length;

  return (
    <li className="flex items-center gap-4 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
      <span
        className={cn(
          "grid h-9 w-9 shrink-0 place-items-center rounded-lg border text-sm font-semibold tabular",
          rank === 1
            ? "border-sun-400/40 bg-sun-400/20 text-sun-200"
            : rank === 2
              ? "border-white/20 bg-white/10 text-ink-50"
              : "border-white/10 bg-white/[0.05] text-ink-300",
        )}
      >
        {rank}
      </span>
      <span className="text-2xl" aria-hidden>
        {user.avatar_emoji}
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-semibold text-ink-50">{user.name}</div>
        <div className="text-[11px] text-ink-400">
          {reports} prijava · {reservations} rezervacija · {parkings} parking sesija
        </div>
        <ProgressBar
          className="mt-2"
          size="sm"
          value={user.points}
          max={topPoints}
          label={`Bodovi korisnika ${user.name}`}
        />
      </div>
      <div className="shrink-0 text-right">
        <div className="text-sm font-semibold tabular text-sun-300">{formatPoints(user.points)}</div>
        <div className="text-[11px] tabular text-ink-500">≈ {formatEur(user.points / 100)}</div>
      </div>
    </li>
  );
}

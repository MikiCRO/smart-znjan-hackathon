"use client";

import { useMemo, useState } from "react";
import { CalendarClock, Lightbulb, RefreshCw } from "lucide-react";

import {
  Badge,
  Banner,
  Button,
  Card,
  CardContent,
  EmptyState,
  Metric,
  PageHeader,
  Pill,
  PillGroup,
  SkeletonCard,
} from "@/components/ui";
import { SportIcon } from "@/components/icons";
import { api } from "@/lib/api";
import { useResource } from "@/lib/use-resource";
import type { Court, Reservation, User } from "@/lib/types";
import {
  RESERVATION_STATUS_LABEL,
  SPORT_LABEL,
  cn,
  formatDateTime,
  formatEur,
  formatTime,
  isFuture,
  parseApiDate,
} from "@/lib/utils";

type Scope = "upcoming" | "today" | "all";

interface CourtLoad {
  court: Court;
  reservations: Reservation[];
}

export default function StaffTereni() {
  const [scope, setScope] = useState<Scope>("upcoming");

  const data = useResource(async () => {
    const [courts, users] = await Promise.all([api.listCourts(), api.listUsers()]);
    const perCourt = await Promise.all(courts.map((c) => api.courtReservations(c.id)));
    const loads: CourtLoad[] = courts.map((court, i) => ({ court, reservations: perCourt[i] }));
    return { loads, users };
  }, []);

  const isToday = (r: Reservation) => {
    const d = parseApiDate(r.starts_at);
    const now = new Date();
    return d.toDateString() === now.toDateString();
  };

  const inScope = (r: Reservation) =>
    scope === "all" ? true : scope === "today" ? isToday(r) : isFuture(r.starts_at);

  const summary = useMemo(() => {
    const loads = data.data?.loads ?? [];
    const all = loads.flatMap((l) => l.reservations);
    const upcoming = all.filter((r) => isFuture(r.starts_at) && r.status !== "cancelled");
    const today = all.filter(isToday);
    const revenue = all.reduce((s, r) => s + r.paid_eur, 0);
    return {
      courts: loads.length,
      total: all.length,
      upcoming: upcoming.length,
      today: today.length,
      revenue,
      lit: loads.filter((l) => l.court.has_lights).length,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.data]);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Operacije sportskih terena"
        description="Iskoristivost terena, tko dolazi i kad — po terenu i po danu."
        actions={
          <Button variant="secondary" size="sm" loading={data.refreshing} onClick={() => void data.reload()}>
            <RefreshCw className="h-3.5 w-3.5" /> Osvježi
          </Button>
        }
      />

      {data.error && <Banner tone="danger">{data.error}</Banner>}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Metric label="Terena ukupno" value={summary.courts} loading={data.loading} />
        <Metric label="Danas" value={summary.today} sub="termina" tone="accent" loading={data.loading} />
        <Metric label="Nadolazeće" value={summary.upcoming} loading={data.loading} />
        <Metric
          label="Prihod (ukupno)"
          value={formatEur(summary.revenue)}
          sub="plaćeno novcem"
          tone="ok"
          loading={data.loading}
        />
      </div>

      <PillGroup>
        <Pill active={scope === "upcoming"} onClick={() => setScope("upcoming")}>
          Nadolazeće
        </Pill>
        <Pill active={scope === "today"} onClick={() => setScope("today")}>
          Danas
        </Pill>
        <Pill active={scope === "all"} onClick={() => setScope("all")}>
          Sve
        </Pill>
      </PillGroup>

      {data.loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2">
          {(data.data?.loads ?? []).map(({ court, reservations }) => {
            const shown = reservations
              .filter(inScope)
              .sort((a, b) => parseApiDate(a.starts_at).getTime() - parseApiDate(b.starts_at).getTime())
              .slice(0, 6);

            return (
              <Card key={court.id}>
                <CardContent className="space-y-4 pt-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/[0.05] text-ink-200 ring-1 ring-white/10">
                        <SportIcon sport={court.sport} />
                      </span>
                      <div>
                        <h3 className="text-[15px] font-semibold text-ink-50">{court.name}</h3>
                        <p className="mt-0.5 text-xs text-ink-400">
                          {SPORT_LABEL[court.sport] ?? court.sport} · {court.surface} ·{" "}
                          {formatEur(court.price_per_hour_eur)}/h
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <Badge tone="accent">{reservations.length} rez.</Badge>
                      {court.has_lights && (
                        <Badge tone="neutral">
                          <Lightbulb className="h-3 w-3 text-sun-400" /> reflektori
                        </Badge>
                      )}
                    </div>
                  </div>

                  {shown.length === 0 ? (
                    <EmptyState
                      className="py-8"
                      icon={<CalendarClock className="h-5 w-5" />}
                      title="Nema termina"
                      description={
                        scope === "today"
                          ? "Danas nema rezervacija za ovaj teren."
                          : "U odabranom rasponu nema rezervacija."
                      }
                    />
                  ) : (
                    <ul className="divide-y divide-white/[0.06]">
                      {shown.map((r) => (
                        <ReservationRow key={r.id} reservation={r} users={data.data?.users ?? []} />
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ReservationRow({ reservation, users }: { reservation: Reservation; users: User[] }) {
  const user = users.find((u) => u.id === reservation.user_id);
  const upcoming = isFuture(reservation.starts_at) && reservation.status !== "cancelled";

  return (
    <li className="flex items-center gap-3 py-2.5">
      <span
        className={cn(
          "grid h-9 w-9 shrink-0 place-items-center rounded-lg text-base",
          upcoming ? "bg-sun-400/12 ring-1 ring-sun-400/25" : "bg-white/[0.04]",
        )}
      >
        {user?.avatar_emoji ?? "👤"}
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm text-ink-50">{user?.name ?? reservation.user_id}</div>
        <div className="text-xs tabular text-ink-400">
          {formatDateTime(reservation.starts_at)} – {formatTime(reservation.ends_at)}
        </div>
      </div>
      <div className="text-right">
        <Badge tone={upcoming ? "ok" : "neutral"}>
          {upcoming ? "Nadolazi" : (RESERVATION_STATUS_LABEL[reservation.status] ?? reservation.status)}
        </Badge>
        <div className="mt-1 text-[11px] tabular text-ink-500">
          {reservation.paid_points > 0
            ? `${reservation.paid_points} bod.`
            : formatEur(reservation.paid_eur)}
        </div>
      </div>
    </li>
  );
}

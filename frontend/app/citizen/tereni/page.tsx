"use client";

import { useMemo, useState } from "react";
import {
  CalendarClock,
  CalendarDays,
  Check,
  Coins,
  Lightbulb,
  Volleyball,
} from "lucide-react";

import {
  Badge,
  Banner,
  Button,
  Card,
  CardContent,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Pill,
  PillGroup,
  SkeletonCard,
} from "@/components/ui";
import { SportIcon } from "@/components/icons";
import { useToast } from "@/components/toast";
import { api, errorMessage } from "@/lib/api";
import { useRole } from "@/lib/role-context";
import { useResource } from "@/lib/use-resource";
import type { Court, Reservation } from "@/lib/types";
import {
  RESERVATION_STATUS_LABEL,
  SPORT_LABEL,
  cn,
  clamp,
  eurToPoints,
  formatDateTime,
  formatEur,
  formatNumber,
  formatTime,
  isFuture,
  parseApiDate,
} from "@/lib/utils";

/** Bookable window on Žnjan — courts without lights close at dusk anyway. */
const OPEN_HOUR = 8;
const CLOSE_HOUR = 22;

function toDateInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export default function TereniPage() {
  const { user, refresh } = useRole();
  const toast = useToast();

  const courts = useResource(() => api.listCourts(), []);
  const [sport, setSport] = useState<string>("all");
  const [courtId, setCourtId] = useState<string | null>(null);
  const [date, setDate] = useState(() => toDateInput(new Date()));
  const [startHour, setStartHour] = useState<number | null>(null);
  const [hours, setHours] = useState(1);
  const [busy, setBusy] = useState(false);

  const selectedId = courtId ?? courts.data?.[0]?.id ?? null;

  const dayReservations = useResource(
    () => (selectedId ? api.courtReservations(selectedId) : Promise.resolve([])),
    [selectedId],
  );
  const myReservations = useResource(
    () => (user ? api.userReservations(user.id) : Promise.resolve([])),
    [user?.id],
  );

  const sports = useMemo(
    () => Array.from(new Set(courts.data?.map((c) => c.sport) ?? [])),
    [courts.data],
  );

  const visibleCourts = useMemo(
    () => (courts.data ?? []).filter((c) => sport === "all" || c.sport === sport),
    [courts.data, sport],
  );

  const court = courts.data?.find((c) => c.id === selectedId) ?? null;

  /** Hours already taken on the chosen day, from confirmed reservations. */
  const takenHours = useMemo(() => {
    const taken = new Set<number>();
    for (const r of dayReservations.data ?? []) {
      if (r.status === "cancelled") continue;
      const start = parseApiDate(r.starts_at);
      const end = parseApiDate(r.ends_at);
      if (toDateInput(start) !== date) continue;
      for (let h = start.getHours(); h < Math.max(start.getHours() + 1, end.getHours()); h++) {
        taken.add(h);
      }
    }
    return taken;
  }, [dayReservations.data, date]);

  const slots = useMemo(() => {
    const now = new Date();
    const out: { hour: number; disabled: boolean; reason?: string }[] = [];
    for (let h = OPEN_HOUR; h < CLOSE_HOUR; h++) {
      const slotStart = new Date(`${date}T00:00:00`);
      slotStart.setHours(h);
      const past = slotStart.getTime() < now.getTime();
      const taken = takenHours.has(h);
      out.push({
        hour: h,
        disabled: past || taken,
        reason: taken ? "zauzeto" : past ? "prošlo" : undefined,
      });
    }
    return out;
  }, [date, takenHours]);

  // Keep the duration inside opening hours and off booked slots.
  const maxDuration = useMemo(() => {
    if (startHour === null) return 1;
    let d = 0;
    for (let h = startHour; h < CLOSE_HOUR && !takenHours.has(h); h++) d++;
    return Math.max(1, Math.min(4, d));
  }, [startHour, takenHours]);

  const effectiveHours = Math.min(hours, maxDuration);
  const eurCost = court ? court.price_per_hour_eur * effectiveHours : 0;
  const ptsCost = eurToPoints(eurCost);
  const canPayPoints = (user?.points ?? 0) >= ptsCost;
  const ready = Boolean(user && court && startHour !== null);

  async function reserve(withPoints: boolean) {
    if (!user || !court || startHour === null) return;
    setBusy(true);
    try {
      const startsAt = new Date(`${date}T00:00:00`);
      startsAt.setHours(startHour, 0, 0, 0);

      const res = await api.reserve({
        user_id: user.id,
        court_id: court.id,
        starts_at: startsAt.toISOString(),
        hours: effectiveHours,
        pay_with_points: withPoints,
      });

      toast.ok(
        `Rezervirano · ${court.name}`,
        <>
          {formatDateTime(res.starts_at)} – {formatTime(res.ends_at)} ·{" "}
          {withPoints ? `${formatNumber(res.paid_points)} bodova` : formatEur(res.paid_eur)}
        </>,
      );
      setStartHour(null);
      await Promise.all([dayReservations.reload(), myReservations.reload(), refresh()]);
    } catch (e) {
      toast.error("Rezervacija nije prošla", errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Rezerviraj svoj termin"
        description="Odaberi teren, dan i sat — zauzeti termini su odmah vidljivi. Plati novcem ili bodovima."
        actions={
          user && (
            <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2 text-right">
              <div className="text-[10px] font-semibold uppercase tracking-[0.1em] text-ink-400">
                Tvoji bodovi
              </div>
              <div className="tabular text-lg font-semibold text-sun-300">
                {formatNumber(user.points)}
              </div>
            </div>
          )
        }
      />

      {courts.error && <Banner tone="danger">{courts.error}</Banner>}

      <PillGroup>
        <Pill active={sport === "all"} onClick={() => setSport("all")}>
          Svi sportovi
        </Pill>
        {sports.map((s) => (
          <Pill key={s} active={sport === s} onClick={() => setSport(s)}>
            <SportIcon sport={s} className="h-3.5 w-3.5" /> {SPORT_LABEL[s] ?? s}
          </Pill>
        ))}
      </PillGroup>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* ── Court picker */}
        <div className="lg:col-span-3">
          {courts.loading ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <SkeletonCard lines={2} />
              <SkeletonCard lines={2} />
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2" role="radiogroup" aria-label="Odabir terena">
              {visibleCourts.map((c) => (
                <CourtOption
                  key={c.id}
                  court={c}
                  selected={c.id === selectedId}
                  onSelect={() => {
                    setCourtId(c.id);
                    setStartHour(null);
                  }}
                />
              ))}
              {visibleCourts.length === 0 && (
                <Card className="sm:col-span-2">
                  <EmptyState
                    icon={<Volleyball className="h-6 w-6" />}
                    title="Nema terena za ovaj sport"
                    description="Promijeni filter iznad."
                  />
                </Card>
              )}
            </div>
          )}
        </div>

        {/* ── Booking panel */}
        <div className="lg:col-span-2 space-y-4 lg:sticky lg:top-[152px] lg:self-start">
          <Card>
            <CardContent className="space-y-5 pt-5">
              <div className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-sun-400" />
                <h2 className="text-[15px] font-semibold text-ink-50">
                  {court ? court.name : "Odaberi teren"}
                </h2>
              </div>

              <Field label={<><CalendarDays className="h-3 w-3" /> Datum</>}>
                {(p) => (
                  <Input
                    {...p}
                    type="date"
                    value={date}
                    min={toDateInput(new Date())}
                    onChange={(e) => {
                      setDate(e.target.value);
                      setStartHour(null);
                    }}
                  />
                )}
              </Field>

              <div>
                <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.09em] text-ink-400">
                  Slobodni termini
                </span>
                {dayReservations.loading ? (
                  <div className="grid grid-cols-4 gap-2">
                    {Array.from({ length: 8 }).map((_, i) => (
                      <div key={i} className="skeleton h-9 rounded-lg" />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-2">
                    {slots.map(({ hour, disabled, reason }) => {
                      const active = startHour === hour;
                      return (
                        <button
                          key={hour}
                          type="button"
                          disabled={disabled}
                          title={reason}
                          aria-pressed={active}
                          onClick={() => {
                            setStartHour(hour);
                            setHours(1);
                          }}
                          className={cn(
                            "h-9 rounded-lg text-xs font-medium tabular transition-colors",
                            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-400",
                            active
                              ? "bg-sun-400 text-ink-950 font-semibold"
                              : disabled
                                ? "cursor-not-allowed border border-white/[0.06] bg-white/[0.02] text-ink-500 line-through"
                                : "border border-white/12 bg-white/[0.04] text-ink-200 hover:border-sun-400/40 hover:text-sun-200",
                          )}
                        >
                          {String(hour).padStart(2, "0")}:00
                        </button>
                      );
                    })}
                  </div>
                )}
                <p className="mt-2 text-[11px] text-ink-500">
                  Precrtani termini su zauzeti ili su prošli.
                </p>
              </div>

              <Field
                label="Trajanje"
                hint={
                  startHour === null
                    ? "Prvo odaberi termin."
                    : maxDuration < 4
                      ? `Najviše ${maxDuration} h do sljedeće rezervacije.`
                      : undefined
                }
              >
                {(p) => (
                  <Input
                    {...p}
                    type="number"
                    min={1}
                    max={maxDuration}
                    step={1}
                    value={effectiveHours}
                    disabled={startHour === null}
                    onChange={(e) => setHours(clamp(Number(e.target.value) || 1, 1, maxDuration))}
                  />
                )}
              </Field>

              <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-4 py-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-ink-400">Termin</span>
                  <span className="tabular text-ink-50">
                    {startHour === null
                      ? "—"
                      : `${String(startHour).padStart(2, "0")}:00 – ${String(startHour + effectiveHours).padStart(2, "0")}:00`}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between">
                  <span className="text-ink-400">Cijena</span>
                  <span className="font-semibold tabular text-ink-50">{formatEur(eurCost)}</span>
                </div>
                <div className="mt-1 flex items-center justify-between text-xs">
                  <span className="text-ink-500">ili u bodovima</span>
                  <span className={cn("tabular", canPayPoints ? "text-sun-300" : "text-ink-500")}>
                    {formatNumber(ptsCost)} bod.
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button disabled={!ready} loading={busy} onClick={() => void reserve(false)}>
                  Plati novcem
                </Button>
                <Button
                  variant="secondary"
                  disabled={!ready || !canPayPoints}
                  loading={busy}
                  onClick={() => void reserve(true)}
                  title={!canPayPoints ? `Trebaš ${formatNumber(ptsCost)} bodova` : undefined}
                >
                  <Coins className="h-3.5 w-3.5 text-sun-300" /> {formatNumber(ptsCost)}
                </Button>
              </div>
            </CardContent>
          </Card>

          <MyReservations
            reservations={myReservations.data ?? []}
            courts={courts.data ?? []}
            loading={myReservations.loading}
          />
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────── Court option */

function CourtOption({
  court,
  selected,
  onSelect,
}: {
  court: Court;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "group h-full rounded-2xl surface surface-interactive p-5 text-left",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-400",
        selected && "surface-selected",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/[0.05] text-ink-200 ring-1 ring-white/10">
            <SportIcon sport={court.sport} />
          </span>
          <div className="min-w-0">
            <div className="truncate text-[15px] font-semibold text-ink-50">{court.name}</div>
            <div className="mt-0.5 text-xs text-ink-400">
              {SPORT_LABEL[court.sport] ?? court.sport} · {court.surface}
            </div>
          </div>
        </div>
        {selected && (
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-sun-400 text-ink-950">
            <Check className="h-3.5 w-3.5" />
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge tone="accent">{formatEur(court.price_per_hour_eur)}/h</Badge>
        <Badge tone="neutral">{formatNumber(eurToPoints(court.price_per_hour_eur))} bod./h</Badge>
        {court.has_lights && (
          <Badge tone="neutral">
            <Lightbulb className="h-3 w-3 text-sun-400" /> reflektori
          </Badge>
        )}
      </div>
    </button>
  );
}

/* ────────────────────────────────────────────────────── My reservations */

function MyReservations({
  reservations,
  courts,
  loading,
}: {
  reservations: Reservation[];
  courts: Court[];
  loading: boolean;
}) {
  const sorted = useMemo(() => {
    const upcoming = reservations
      .filter((r) => isFuture(r.starts_at) && r.status !== "cancelled")
      .sort((a, b) => parseApiDate(a.starts_at).getTime() - parseApiDate(b.starts_at).getTime());
    const past = reservations
      .filter((r) => !isFuture(r.starts_at) || r.status === "cancelled")
      .sort((a, b) => parseApiDate(b.starts_at).getTime() - parseApiDate(a.starts_at).getTime());
    return [...upcoming, ...past].slice(0, 6);
  }, [reservations]);

  return (
    <Card>
      <CardContent className="pt-5">
        <h2 className="text-[15px] font-semibold text-ink-50">Tvoje rezervacije</h2>

        {loading ? (
          <div className="mt-4 space-y-2">
            <div className="skeleton h-10 rounded-lg" />
            <div className="skeleton h-10 rounded-lg" />
          </div>
        ) : sorted.length === 0 ? (
          <p className="mt-3 text-sm text-ink-400">Još nemaš rezervacija — odaberi termin lijevo.</p>
        ) : (
          <ul className="mt-3 divide-y divide-white/[0.06]">
            {sorted.map((r) => {
              const court = courts.find((c) => c.id === r.court_id);
              const upcoming = isFuture(r.starts_at) && r.status !== "cancelled";
              return (
                <li key={r.id} className="flex items-center gap-3 py-2.5">
                  <span
                    className={cn(
                      "grid h-9 w-9 shrink-0 place-items-center rounded-lg text-base",
                      upcoming ? "bg-sun-400/12 ring-1 ring-sun-400/25" : "bg-white/[0.04]",
                    )}
                  >
                    <SportIcon sport={court?.sport ?? ""} className="h-[18px] w-[18px]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm text-ink-50">{court?.name ?? r.court_id}</div>
                    <div className="text-xs tabular text-ink-400">
                      {formatDateTime(r.starts_at)} – {formatTime(r.ends_at)}
                    </div>
                  </div>
                  <Badge tone={upcoming ? "ok" : "neutral"} className="shrink-0">
                    {upcoming ? "Nadolazi" : (RESERVATION_STATUS_LABEL[r.status] ?? r.status)}
                  </Badge>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

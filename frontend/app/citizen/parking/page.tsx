"use client";

import { useMemo, useState } from "react";
import {
  CircleParking,
  Coins,
  Info,
  MapPin,
  RefreshCw,
  Undo2,
  Wallet,
} from "lucide-react";

import {
  Badge,
  Banner,
  Button,
  Card,
  CardContent,
  Input,
  Metric,
  PageHeader,
  Pill,
  PillGroup,
  ProgressBar,
  SkeletonCard,
} from "@/components/ui";
import { useToast } from "@/components/toast";
import { api, errorMessage } from "@/lib/api";
import { useRole } from "@/lib/role-context";
import { useResource } from "@/lib/use-resource";
import type { ParkingLot } from "@/lib/types";
import { cn, clamp, eurToPoints, formatEur, formatNumber, formatPoints } from "@/lib/utils";

const QUICK_HOURS = [1, 2, 3, 5];
type SortKey = "free" | "price";

export default function ParkingPage() {
  const { user, refresh } = useRole();
  const toast = useToast();

  const lots = useResource(() => api.listLots(), []);
  const [hours, setHours] = useState(2);
  const [sort, setSort] = useState<SortKey>("free");
  const [onlyFree, setOnlyFree] = useState(false);
  const [pending, setPending] = useState<string | null>(null);

  const visible = useMemo(() => {
    const list = [...(lots.data ?? [])];
    if (onlyFree) {
      return sortLots(
        list.filter((l) => l.capacity - l.occupied > 0),
        sort,
      );
    }
    return sortLots(list, sort);
  }, [lots.data, sort, onlyFree]);

  const totals = useMemo(() => {
    const list = lots.data ?? [];
    const capacity = list.reduce((s, l) => s + l.capacity, 0);
    const occupied = list.reduce((s, l) => s + l.occupied, 0);
    return {
      capacity,
      occupied,
      free: capacity - occupied,
      pct: capacity ? Math.round((occupied / capacity) * 100) : 0,
      cheapest: list.length ? Math.min(...list.map((l) => l.price_per_hour_eur)) : 0,
    };
  }, [lots.data]);

  async function startSession(lot: ParkingLot, payWithPoints: boolean) {
    if (!user) return;
    setPending(`${lot.id}:${payWithPoints ? "p" : "e"}`);
    try {
      const res = await api.startParking({
        user_id: user.id,
        lot_id: lot.id,
        hours,
        pay_with_points: payWithPoints,
      });
      toast.ok(
        `Parkirano · ${res.lot.name}`,
        payWithPoints ? (
          <>
            Iskorišteno <strong>{formatNumber(res.paid_points)}</strong> bodova · novo stanje{" "}
            <strong>{formatPoints(res.new_balance)}</strong>
          </>
        ) : (
          <>
            Naplaćeno {formatEur(res.paid_eur)} · <strong>+{res.points_earned}</strong> bodova · stanje{" "}
            <strong>{formatPoints(res.new_balance)}</strong>
          </>
        ),
      );
      await Promise.all([lots.reload(), refresh()]);
    } catch (e) {
      toast.error("Plaćanje nije prošlo", errorMessage(e));
    } finally {
      setPending(null);
    }
  }

  /** Demo helper — pretend a car left, so the occupancy bar can move both ways. */
  async function freeOne(lot: ParkingLot) {
    setPending(`${lot.id}:f`);
    try {
      const res = await api.freeOne(lot.id);
      lots.setData((prev) =>
        (prev ?? []).map((l) => (l.id === lot.id ? { ...l, occupied: res.occupied } : l)),
      );
      toast.info("Jedno vozilo je otišlo", `${lot.name} · ${res.free} slobodnih mjesta`);
    } catch (e) {
      toast.error("Nije uspjelo", errorMessage(e));
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Slobodna parking mjesta"
        description="Stanje se osvježava pri svakoj radnji. Plati karticom ili iskoristi loyalty bodove."
        actions={
          <Button variant="secondary" size="sm" loading={lots.refreshing} onClick={() => void lots.reload()}>
            <RefreshCw className="h-3.5 w-3.5" /> Osvježi
          </Button>
        }
      />

      {lots.error && (
        <Banner tone="danger" title="Parkinge nije moguće dohvatiti">
          {lots.error}
        </Banner>
      )}

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Metric
          label="Slobodno sada"
          value={formatNumber(totals.free)}
          sub={`od ${formatNumber(totals.capacity)} mjesta`}
          tone="accent"
          loading={lots.loading}
          icon={<CircleParking className="h-4 w-4" />}
        />
        <Metric
          label="Zauzetost"
          value={`${totals.pct}%`}
          sub={`${formatNumber(totals.occupied)} vozila`}
          tone={totals.pct > 85 ? "danger" : "neutral"}
          loading={lots.loading}
        />
        <Metric
          label="Najniža cijena"
          value={totals.cheapest ? formatEur(totals.cheapest) : "—"}
          sub="po satu"
          loading={lots.loading}
        />
        <Metric
          label="Tvoji bodovi"
          value={user ? formatNumber(user.points) : "—"}
          sub={user ? `≈ ${formatEur(user.points / 100)}` : "prijavi se"}
          tone="accent"
          icon={<Wallet className="h-4 w-4" />}
        />
      </div>

      {/* Controls */}
      <Card>
        <CardContent className="flex flex-wrap items-end gap-x-6 gap-y-4 pt-5">
          <div>
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.09em] text-ink-400">
              Trajanje
            </span>
            <PillGroup>
              {QUICK_HOURS.map((h) => (
                <Pill key={h} active={hours === h} onClick={() => setHours(h)}>
                  {h} h
                </Pill>
              ))}
              <Input
                type="number"
                min={0.5}
                max={24}
                step={0.5}
                value={hours}
                aria-label="Trajanje parkinga u satima"
                onChange={(e) => setHours(clamp(Number(e.target.value) || 1, 0.5, 24))}
                className="h-9 w-24 text-xs"
              />
            </PillGroup>
          </div>

          <div>
            <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.09em] text-ink-400">
              Poredaj
            </span>
            <PillGroup>
              <Pill active={sort === "free"} onClick={() => setSort("free")}>
                Najviše slobodnih
              </Pill>
              <Pill active={sort === "price"} onClick={() => setSort("price")}>
                Najjeftinije
              </Pill>
              <Pill active={onlyFree} onClick={() => setOnlyFree((v) => !v)}>
                Sakrij popunjene
              </Pill>
            </PillGroup>
          </div>
        </CardContent>
      </Card>

      {/* Lots */}
      {lots.loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((lot) => (
            <LotCard
              key={lot.id}
              lot={lot}
              hours={hours}
              points={user?.points ?? 0}
              disabled={!user}
              pending={pending}
              onPay={startSession}
              onFreeOne={freeOne}
            />
          ))}
        </div>
      )}

      <p className="flex items-center gap-2 text-xs text-ink-500">
        <Info className="h-3.5 w-3.5" />
        Demo podaci. “Oslobodi mjesto” simulira odlazak vozila kako bi se vidjelo kretanje zauzetosti.
      </p>
    </div>
  );
}

function sortLots(list: ParkingLot[], key: SortKey): ParkingLot[] {
  return list.sort((a, b) =>
    key === "price"
      ? a.price_per_hour_eur - b.price_per_hour_eur
      : b.capacity - b.occupied - (a.capacity - a.occupied),
  );
}

/* ────────────────────────────────────────────────────────────── Lot card */

function LotCard({
  lot,
  hours,
  points,
  disabled,
  pending,
  onPay,
  onFreeOne,
}: {
  lot: ParkingLot;
  hours: number;
  points: number;
  disabled: boolean;
  pending: string | null;
  onPay: (lot: ParkingLot, withPoints: boolean) => void;
  onFreeOne: (lot: ParkingLot) => void;
}) {
  const free = Math.max(0, lot.capacity - lot.occupied);
  const pct = Math.round((lot.occupied / lot.capacity) * 100);
  const full = free === 0;
  const tight = !full && pct >= 75;

  const eurCost = lot.price_per_hour_eur * hours;
  const ptsCost = eurToPoints(eurCost);
  const notEnoughPoints = points < ptsCost;

  return (
    <Card interactive className={cn("flex flex-col", full && "opacity-75")}>
      <CardContent className="flex flex-1 flex-col gap-4 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-semibold text-ink-50">{lot.name}</h3>
            <p className="mt-1 flex items-center gap-1 text-xs text-ink-400">
              <MapPin className="h-3 w-3 shrink-0" />
              <span className="truncate">{lot.address}</span>
            </p>
          </div>
          <Badge tone={full ? "danger" : tight ? "warn" : "ok"} className="shrink-0">
            {full ? "Popunjen" : `${free} slobodno`}
          </Badge>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="tabular text-ink-300">
              {formatNumber(lot.occupied)} / {formatNumber(lot.capacity)}
            </span>
            <span className={cn("tabular font-medium", full ? "text-danger-300" : "text-ink-400")}>
              {pct}% zauzeto
            </span>
          </div>
          <ProgressBar
            value={pct}
            tone={pct >= 90 ? "danger" : tight ? "accent" : "ok"}
            label={`Zauzetost parkinga ${lot.name}`}
          />
        </div>

        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2.5 text-[13px]">
          <div className="flex items-center justify-between">
            <span className="text-ink-400">
              {formatEur(lot.price_per_hour_eur)}/h × {hours} h
            </span>
            <span className="font-semibold tabular text-ink-50">{formatEur(eurCost)}</span>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs">
            <span className="text-ink-500">ili u bodovima</span>
            <span className={cn("tabular", notEnoughPoints ? "text-ink-500" : "text-sun-300")}>
              {formatNumber(ptsCost)} bod.
            </span>
          </div>
        </div>

        <div className="mt-auto grid grid-cols-2 gap-2">
          <Button
            disabled={full || disabled}
            loading={pending === `${lot.id}:e`}
            onClick={() => onPay(lot, false)}
          >
            Plati {formatEur(eurCost)}
          </Button>
          <Button
            variant="secondary"
            disabled={full || disabled || notEnoughPoints}
            loading={pending === `${lot.id}:p`}
            title={notEnoughPoints ? `Trebaš ${formatNumber(ptsCost)} bodova` : undefined}
            onClick={() => onPay(lot, true)}
          >
            <Coins className="h-3.5 w-3.5 text-sun-300" />
            {formatNumber(ptsCost)}
          </Button>
        </div>

        {notEnoughPoints && !full && (
          <p className="-mt-1 text-[11px] text-ink-500">
            Za plaćanje bodovima nedostaje ti {formatNumber(ptsCost - points)} bodova.
          </p>
        )}

        <button
          type="button"
          onClick={() => onFreeOne(lot)}
          disabled={lot.occupied === 0 || pending === `${lot.id}:f`}
          className="inline-flex items-center gap-1.5 self-start text-[11px] text-ink-500 transition-colors hover:text-ink-200 disabled:opacity-40"
        >
          <Undo2 className="h-3 w-3" /> Oslobodi mjesto (demo)
        </button>
      </CardContent>
    </Card>
  );
}

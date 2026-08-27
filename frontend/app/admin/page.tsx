"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  CircleParking,
  Lightbulb,
  Megaphone,
  RefreshCw,
  Sparkles,
  TriangleAlert,
  Trophy,
  Users,
  Volleyball,
  Zap,
} from "lucide-react";

import {
  Badge,
  Banner,
  Button,
  Card,
  CardContent,
  EmptyState,
  Metric,
  PageHeader,
  ProgressBar,
  Ring,
  SkeletonCard,
} from "@/components/ui";
import { api } from "@/lib/api";
import { useRole } from "@/lib/role-context";
import { useResource } from "@/lib/use-resource";
import { SEVERITY_TONE } from "@/lib/tone";
import type { Issue } from "@/lib/types";
import { CATEGORY_LABEL, SEVERITY_LABEL, cn, formatNumber, relativeTime } from "@/lib/utils";

export default function AdminDashboard() {
  const { health } = useRole();
  const kpis = useResource(() => api.kpis(), []);
  const issues = useResource(() => api.listIssues(), []);
  const stats = useResource(() => api.stats(14), []);

  const topPriority = useMemo(
    () =>
      [...(issues.data ?? [])]
        .filter((i) => i.status !== "resolved")
        .sort((a, b) => b.priority_score - a.priority_score)
        .slice(0, 5),
    [issues.data],
  );

  const k = kpis.data;
  const aiLive = health?.ai === true;

  function reloadAll() {
    void kpis.reload();
    void issues.reload();
    void stats.reload();
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Smart Žnjan · Dashboard"
        description="KPI-evi u stvarnom vremenu — prijave, parking, energija i loyalty na jednom mjestu."
        actions={
          <>
            <Badge tone={aiLive ? "ai" : "neutral"}>
              {aiLive ? <Sparkles className="h-3 w-3" /> : <TriangleAlert className="h-3 w-3" />}
              {aiLive ? "Claude online" : "Offline heuristika"}
            </Badge>
            <Button variant="secondary" size="sm" loading={kpis.refreshing} onClick={reloadAll}>
              <RefreshCw className="h-3.5 w-3.5" /> Osvježi
            </Button>
          </>
        }
      />

      {kpis.error && <Banner tone="danger">{kpis.error}</Banner>}

      {/* KPI grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Metric
          label="Otvorene prijave"
          value={k?.open_issues ?? 0}
          sub={`${k?.resolved_today ?? 0} riješeno danas`}
          tone={(k?.open_issues ?? 0) > 10 ? "danger" : "neutral"}
          loading={kpis.loading}
          icon={<Megaphone className="h-4 w-4" />}
        />
        <Metric
          label="Parking zauzetost"
          value={`${k?.parking_occupancy_pct ?? 0}%`}
          sub="svi parkinzi"
          tone={(k?.parking_occupancy_pct ?? 0) > 80 ? "danger" : "accent"}
          loading={kpis.loading}
          icon={<CircleParking className="h-4 w-4" />}
        />
        <Metric
          label="Energija sada"
          value={`${(k?.energy_kw ?? 0).toFixed(1)} kW`}
          sub={`${k?.active_lights ?? 0} zona rasvjete`}
          loading={kpis.loading}
          icon={<Zap className="h-4 w-4" />}
        />
        <Metric
          label="Bodovi u opticaju"
          value={formatNumber(k?.total_points_circulating ?? 0)}
          sub={`${k?.citizens ?? 0} građana`}
          tone="accent"
          loading={kpis.loading}
          icon={<Trophy className="h-4 w-4" />}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Priority queue */}
        <Card className="lg:col-span-2">
          <CardContent className="pt-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink-50">
                <Megaphone className="h-4 w-4 text-sun-400" /> Najprioritetnije otvorene prijave
              </h2>
              <Link
                href="/staff"
                className="inline-flex items-center gap-1 text-xs font-medium text-sun-300 hover:text-sun-200"
              >
                Queue službe <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {issues.loading ? (
              <div className="mt-4 space-y-2">
                <div className="skeleton h-16 rounded-xl" />
                <div className="skeleton h-16 rounded-xl" />
                <div className="skeleton h-16 rounded-xl" />
              </div>
            ) : topPriority.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-6 w-6 text-ok-400" />}
                title="Nema otvorenih prijava"
                description="Sve je obrađeno — rijedak i lijep prizor."
              />
            ) : (
              <ul className="mt-3 space-y-2">
                {topPriority.map((issue) => (
                  <PriorityRow key={issue.id} issue={issue} />
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Module health */}
        <Card>
          <CardContent className="pt-5">
            <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink-50">
              <Activity className="h-4 w-4 text-sun-400" /> Pregled modula
            </h2>

            {kpis.loading ? (
              <div className="mt-4 space-y-3">
                <div className="skeleton h-9 rounded-lg" />
                <div className="skeleton h-9 rounded-lg" />
                <div className="skeleton h-9 rounded-lg" />
              </div>
            ) : (
              <div className="mt-4 space-y-3.5">
                <ModuleRow
                  icon={CircleParking}
                  label="Parking"
                  value={`${k?.parking_occupancy_pct ?? 0}% zauzeto`}
                  pct={k?.parking_occupancy_pct ?? 0}
                />
                <ModuleRow
                  icon={Megaphone}
                  label="Prijave"
                  value={`${k?.open_issues ?? 0} otvorenih`}
                  pct={Math.min(100, (k?.open_issues ?? 0) * 5)}
                />
                <ModuleRow
                  icon={Volleyball}
                  label="Tereni danas"
                  value={`${k?.today_court_reservations ?? 0} termina`}
                  pct={Math.min(100, (k?.today_court_reservations ?? 0) * 10)}
                />
                <ModuleRow
                  icon={Lightbulb}
                  label="Rasvjeta"
                  value={`${k?.active_lights ?? 0} zona`}
                  pct={Math.min(100, (k?.active_lights ?? 0) * 25)}
                />
                <ModuleRow
                  icon={Users}
                  label="Korisnici"
                  value={`${k?.total_users ?? 0} ukupno`}
                  pct={Math.min(100, (k?.total_users ?? 0) * 10)}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Category distribution */}
      <Card>
        <CardContent className="pt-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[15px] font-semibold text-ink-50">
              Kategorije prijava · zadnjih 14 dana
            </h2>
            <Link
              href="/admin/statistika"
              className="inline-flex items-center gap-1 text-xs font-medium text-sun-300 hover:text-sun-200"
            >
              Detaljna statistika <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {stats.loading ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <SkeletonCard lines={1} />
              <SkeletonCard lines={1} />
              <SkeletonCard lines={1} />
            </div>
          ) : (
            <div className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
              {(stats.data?.categories.items ?? []).slice(0, 6).map((item) => (
                <div key={item.category}>
                  <div className="mb-1 flex items-center justify-between text-[13px]">
                    <span className="text-ink-100">
                      {CATEGORY_LABEL[item.category] ?? item.category}
                    </span>
                    <span className="tabular text-ink-400">
                      <span className="font-semibold text-ink-100">{item.count}</span> · {item.pct}%
                    </span>
                  </div>
                  <ProgressBar value={item.pct} size="sm" tone="accent" />
                </div>
              ))}
              {(stats.data?.categories.items.length ?? 0) === 0 && (
                <p className="text-sm text-ink-400">Nema prijava u zadnjih 14 dana.</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/* ───────────────────────────────────────────────────────── Sub-components */

function PriorityRow({ issue }: { issue: Issue }) {
  return (
    <li className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 transition-colors hover:bg-white/[0.045]">
      <Ring value={issue.priority_score} size={42} stroke={3} label={`Prioritet ${issue.priority_score}`} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={SEVERITY_TONE[issue.severity]}>{SEVERITY_LABEL[issue.severity]}</Badge>
          <Badge tone="neutral">{CATEGORY_LABEL[issue.category] ?? issue.category}</Badge>
          <span className="ml-auto text-[10px] text-ink-500">{relativeTime(issue.created_at)}</span>
        </div>
        <p className="mt-1 truncate text-sm text-ink-100">{issue.ai_summary || issue.description}</p>
        <p className="truncate text-[11px] text-ink-500">{issue.suggested_department}</p>
      </div>
    </li>
  );
}

function ModuleRow({
  icon: Icon,
  label,
  value,
  pct,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  pct: number;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-[13px]">
        <span className="flex items-center gap-2 text-ink-100">
          <Icon className="h-4 w-4 text-ink-400" />
          {label}
        </span>
        <span className={cn("tabular text-ink-300")}>{value}</span>
      </div>
      <ProgressBar value={pct} size="sm" tone="neutral" />
    </div>
  );
}

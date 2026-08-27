"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  ImageIcon,
  MapPin,
  Megaphone,
  PencilLine,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Wrench,
  X,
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
  Metric,
  Modal,
  PageHeader,
  Pill,
  PillGroup,
  Ring,
  Select,
  SkeletonCard,
} from "@/components/ui";
import { useToast } from "@/components/toast";
import { api, errorMessage } from "@/lib/api";
import { useResource } from "@/lib/use-resource";
import { SEVERITY_TONE, STATUS_TONE } from "@/lib/tone";
import type { Issue, IssueSeverity, IssueStatus } from "@/lib/types";
import {
  CATEGORY_LABEL,
  SEVERITY_LABEL,
  STATUS_LABEL,
  cn,
  formatDateTime,
  relativeTime,
} from "@/lib/utils";

const CATEGORIES = Object.keys(CATEGORY_LABEL);
const SEVERITIES: IssueSeverity[] = ["low", "medium", "high", "critical"];
const STATUS_ICON: Record<IssueStatus, React.ComponentType<{ className?: string }>> = {
  open: Megaphone,
  in_progress: Wrench,
  resolved: CheckCircle2,
};

type Filter = IssueStatus | "all";
type SortKey = "priority" | "newest";
type OverrideDraft = { category: string; severity: IssueSeverity; note: string };

export default function StaffQueue() {
  const toast = useToast();
  const issues = useResource(() => api.listIssues(), []);

  const [filter, setFilter] = useState<Filter>("open");
  const [sort, setSort] = useState<SortKey>("priority");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<OverrideDraft>({ category: "ostalo", severity: "medium", note: "" });
  const [photo, setPhoto] = useState<string | null>(null);

  const counts = useMemo(() => {
    const c = { open: 0, in_progress: 0, resolved: 0, all: 0 };
    for (const i of issues.data ?? []) {
      c[i.status] += 1;
      c.all += 1;
    }
    return c;
  }, [issues.data]);

  const stats = useMemo(() => {
    const list = issues.data ?? [];
    const open = list.filter((i) => i.status !== "resolved");
    const critical = open.filter((i) => i.severity === "critical").length;
    const avgPriority = open.length
      ? Math.round(open.reduce((s, i) => s + i.priority_score, 0) / open.length)
      : 0;
    return { open: open.length, critical, avgPriority, resolved: counts.resolved };
  }, [issues.data, counts.resolved]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = (issues.data ?? []).filter((i) => filter === "all" || i.status === filter);
    if (q) {
      list = list.filter((i) =>
        [i.description, i.location_hint, i.category, i.suggested_department, i.ai_summary]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }
    return [...list].sort((a, b) =>
      sort === "priority"
        ? b.priority_score - a.priority_score ||
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        : new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }, [issues.data, filter, query, sort]);

  /** Swap one issue in place — avoids a full refetch after every action. */
  function replace(updated: Issue) {
    issues.setData((prev) => (prev ?? []).map((i) => (i.id === updated.id ? updated : i)));
  }

  async function transition(issue: Issue, status: IssueStatus) {
    setBusy(issue.id + status);
    try {
      replace(await api.updateIssueStatus(issue.id, status));
      toast.ok(
        status === "resolved" ? "Prijava riješena" : "Prijava preuzeta",
        issue.location_hint || issue.description.slice(0, 60),
      );
    } catch (e) {
      toast.error("Promjena statusa nije prošla", errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  async function reclassify(issue: Issue) {
    setBusy(issue.id + "rc");
    try {
      const updated = await api.reclassify(issue.id);
      replace(updated);
      toast.info(
        "Reklasificirano",
        `${CATEGORY_LABEL[updated.category] ?? updated.category} · ${SEVERITY_LABEL[updated.severity]} · prioritet ${updated.priority_score}`,
      );
    } catch (e) {
      toast.error("Reklasifikacija nije uspjela", errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  async function saveOverride(issue: Issue) {
    setBusy(issue.id + "ov");
    try {
      replace(await api.overrideIssue(issue.id, draft));
      setEditing(null);
      toast.ok("Ispravak spremljen", "AI će ga koristiti u sljedećoj klasifikaciji.");
    } catch (e) {
      toast.error("Ispravak nije spremljen", errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-7">
      <PageHeader
        title="Komunalne prijave — queue"
        description="Sortirano po AI prioritetu. Ispravci klasifikacije vraćaju se modelu kao primjeri."
        actions={
          <Button variant="secondary" size="sm" loading={issues.refreshing} onClick={() => void issues.reload()}>
            <RefreshCw className="h-3.5 w-3.5" /> Osvježi
          </Button>
        }
      />

      {issues.error && <Banner tone="danger">{issues.error}</Banner>}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Metric label="Aktivnih prijava" value={stats.open} loading={issues.loading} />
        <Metric
          label="Kritičnih"
          value={stats.critical}
          tone={stats.critical > 0 ? "danger" : "neutral"}
          loading={issues.loading}
        />
        <Metric label="Prosječan prioritet" value={stats.avgPriority} tone="accent" loading={issues.loading} />
        <Metric label="Riješeno" value={stats.resolved} tone="ok" loading={issues.loading} />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PillGroup>
          {(["open", "in_progress", "resolved", "all"] as Filter[]).map((s) => (
            <Pill
              key={s}
              active={filter === s}
              onClick={() => setFilter(s)}
              count={s === "all" ? counts.all : counts[s]}
            >
              {s === "all" ? "Sve" : STATUS_LABEL[s]}
            </Pill>
          ))}
        </PillGroup>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-500" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Traži po opisu, lokaciji…"
              aria-label="Pretraga prijava"
              className="h-9 w-56 pl-8 text-xs"
            />
          </div>
          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            aria-label="Sortiranje"
            className="h-9 w-40 text-xs"
          >
            <option value="priority">Po prioritetu</option>
            <option value="newest">Najnovije prvo</option>
          </Select>
        </div>
      </div>

      {/* Queue */}
      {issues.loading ? (
        <div className="grid gap-4 xl:grid-cols-2">
          <SkeletonCard lines={5} />
          <SkeletonCard lines={5} />
        </div>
      ) : visible.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CheckCircle2 className="h-6 w-6 text-ok-400" />}
            title={query ? "Nema rezultata pretrage" : "Queue je prazan"}
            description={
              query
                ? "Promijeni upit ili očisti pretragu."
                : "Nema prijava u ovom filteru — sve je obrađeno."
            }
            action={
              query ? (
                <Button variant="secondary" onClick={() => setQuery("")}>
                  Očisti pretragu
                </Button>
              ) : undefined
            }
          />
        </Card>
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-2">
          {visible.map((issue) => {
            const StatusIcon = STATUS_ICON[issue.status];
            const isEditing = editing === issue.id;

            return (
              <Card key={issue.id} className={cn(isEditing && "surface-selected")}>
                <CardContent className="space-y-4 pt-5">
                  {/* Head */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={SEVERITY_TONE[issue.severity]}>
                          {SEVERITY_LABEL[issue.severity]}
                        </Badge>
                        <Badge tone="accent">{CATEGORY_LABEL[issue.category] ?? issue.category}</Badge>
                        <Badge tone={STATUS_TONE[issue.status]}>
                          <StatusIcon className="h-3 w-3" /> {STATUS_LABEL[issue.status]}
                        </Badge>
                        {issue.ai_grounded ? (
                          <Badge tone="ai">Claude</Badge>
                        ) : (
                          <Badge tone="neutral">ručno</Badge>
                        )}
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-400">
                        {issue.location_hint && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {issue.location_hint}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1" title={formatDateTime(issue.created_at)}>
                          <Clock className="h-3 w-3" /> {relativeTime(issue.created_at)}
                        </span>
                      </div>
                    </div>
                    <Ring
                      value={issue.priority_score}
                      size={52}
                      label={`AI prioritet ${issue.priority_score} od 100`}
                    />
                  </div>

                  <p className="text-sm leading-relaxed text-ink-100">{issue.description}</p>

                  {issue.photo_data_url && (
                    <button
                      type="button"
                      onClick={() => setPhoto(issue.photo_data_url)}
                      className="group relative block w-full overflow-hidden rounded-xl border border-white/10"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={issue.photo_data_url}
                        alt="Fotografija prijave"
                        className="max-h-44 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                      />
                      <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-md bg-ink-950/80 px-2 py-1 text-[10px] text-ink-100 backdrop-blur">
                        <ImageIcon className="h-3 w-3" /> Povećaj
                      </span>
                    </button>
                  )}

                  {/* AI summary */}
                  <div className="rounded-xl border border-sun-400/20 bg-sun-400/[0.06] px-3.5 py-3 text-[13px] leading-relaxed">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-sun-300">
                      <Sparkles className="h-3 w-3" /> AI sažetak
                    </div>
                    <p className="mt-1.5 text-ink-100">{issue.ai_summary}</p>
                    <p className="mt-1.5 text-ink-400">
                      Usmjereno: <span className="text-ink-200">{issue.suggested_department}</span>
                    </p>
                  </div>

                  {/* Override editor */}
                  {isEditing && (
                    <div className="space-y-3 rounded-xl border border-sun-400/30 bg-sun-400/[0.05] p-4">
                      <p className="flex items-center gap-1.5 text-xs text-sun-200">
                        <PencilLine className="h-3.5 w-3.5" />
                        Ispravak ide u sljedeću Claude analizu kao stručni primjer.
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Field label="Kategorija">
                          {(p) => (
                            <Select
                              {...p}
                              value={draft.category}
                              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                            >
                              {CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                  {CATEGORY_LABEL[c]}
                                </option>
                              ))}
                            </Select>
                          )}
                        </Field>
                        <Field label="Ozbiljnost">
                          {(p) => (
                            <Select
                              {...p}
                              value={draft.severity}
                              onChange={(e) =>
                                setDraft({ ...draft, severity: e.target.value as IssueSeverity })
                              }
                            >
                              {SEVERITIES.map((s) => (
                                <option key={s} value={s}>
                                  {SEVERITY_LABEL[s]}
                                </option>
                              ))}
                            </Select>
                          )}
                        </Field>
                      </div>
                      <Field label="Napomena za AI (opcionalno)">
                        {(p) => (
                          <Input
                            {...p}
                            value={draft.note}
                            placeholder="Npr. curenje kod kontejnera je obično puknuta cijev, ne smeće."
                            onChange={(e) => setDraft({ ...draft, note: e.target.value })}
                          />
                        )}
                      </Field>
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>
                          <X className="h-3.5 w-3.5" /> Odustani
                        </Button>
                        <Button
                          size="sm"
                          loading={busy === issue.id + "ov"}
                          onClick={() => void saveOverride(issue)}
                        >
                          <Save className="h-3.5 w-3.5" /> Spremi ispravak
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex flex-wrap items-center justify-end gap-2 border-t border-white/[0.07] pt-3">
                    {!isEditing && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEditing(issue.id);
                          setDraft({ category: issue.category, severity: issue.severity, note: "" });
                        }}
                      >
                        <PencilLine className="h-3.5 w-3.5 text-sun-400" /> Ispravi AI
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      loading={busy === issue.id + "rc"}
                      onClick={() => void reclassify(issue)}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-sun-400" /> Reklasificiraj
                    </Button>
                    {issue.status === "open" && (
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={busy === issue.id + "in_progress"}
                        onClick={() => void transition(issue, "in_progress")}
                      >
                        <Wrench className="h-3.5 w-3.5" /> Preuzmi
                      </Button>
                    )}
                    {issue.status !== "resolved" && (
                      <Button
                        size="sm"
                        loading={busy === issue.id + "resolved"}
                        onClick={() => void transition(issue, "resolved")}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Riješi
                      </Button>
                    )}
                    {issue.status === "resolved" && (
                      <Badge tone="ok">
                        <CheckCircle2 className="h-3 w-3" /> Završeno
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(photo)} onClose={() => setPhoto(null)} title="Fotografija prijave">
        {photo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="Fotografija prijave" className="max-h-[70vh] w-full rounded-xl object-contain" />
        )}
      </Modal>
    </div>
  );
}

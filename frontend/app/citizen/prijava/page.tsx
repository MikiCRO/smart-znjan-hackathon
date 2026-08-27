"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  ImageUp,
  MapPin,
  Send,
  Sparkles,
  Trash2,
  Wand2,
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
  Modal,
  PageHeader,
  Pill,
  PillGroup,
  Ring,
  TextArea,
} from "@/components/ui";
import { useToast } from "@/components/toast";
import { api, errorMessage } from "@/lib/api";
import { useRole } from "@/lib/role-context";
import { useResource } from "@/lib/use-resource";
import type { Issue } from "@/lib/types";
import { SEVERITY_TONE, STATUS_TONE } from "@/lib/tone";
import { CATEGORY_LABEL, SEVERITY_LABEL, STATUS_LABEL, cn, relativeTime } from "@/lib/utils";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_DESC = 600;

const SAMPLE_REPORTS = [
  {
    label: "Smeće kod plaže",
    desc: "Prepuni kontejneri kod izlaza za plažu, smeće se prelijeva oko klupa već dva dana.",
    where: "Šetalište pape Ivana Pavla II, kod kioska",
  },
  {
    label: "Razbijena lampa",
    desc: "Tri lampe ne rade duž promenade, večeras je bilo skroz mračno od stepenica do parkinga.",
    where: "Promenada, sredina",
  },
  {
    label: "Pukla vodovodna cijev",
    desc: "Voda izbija iz pločnika pored košarkaškog terena, opasno i klizavo.",
    where: "Sportski centar Žnjan",
  },
];

export default function PrijavaPage() {
  const { user, refresh } = useRole();
  const toast = useToast();

  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [photo, setPhoto] = useState<string | null>(null);
  const [descError, setDescError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [last, setLast] = useState<Issue | null>(null);
  const [learnedFrom, setLearnedFrom] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);
  const mine = useResource(
    () => (user ? api.userIssues(user.id) : Promise.resolve([])),
    [user?.id],
  );

  const readFile = useCallback(
    (file: File | null | undefined) => {
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        toast.error("Neispravna datoteka", "Podržane su samo slike (JPG, PNG, WEBP).");
        return;
      }
      if (file.size > MAX_PHOTO_BYTES) {
        toast.error("Slika je prevelika", "Maksimalno 5 MB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => setPhoto(String(reader.result));
      reader.onerror = () => toast.error("Slika se nije učitala");
      reader.readAsDataURL(file);
    },
    [toast],
  );

  // Paste-to-attach — the fastest path when you already have a screenshot.
  useEffect(() => {
    function onPaste(e: ClipboardEvent) {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith("image/"));
      if (item) readFile(item.getAsFile());
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [readFile]);

  function clearPhoto() {
    setPhoto(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function submit() {
    if (!user) return;
    const text = description.trim();
    if (text.length < 10) {
      setDescError("Opiši problem s barem 10 znakova — AI treba kontekst.");
      return;
    }
    setDescError(null);
    setBusy(true);
    try {
      const created = await api.createIssue({
        user_id: user.id,
        description: text,
        location_hint: location.trim(),
        photo_data_url: photo,
      });
      setLast(created);

      try {
        const { count } = await api.correctionsCount();
        setLearnedFrom(count);
      } catch {
        /* the correction counter is a nice-to-have, never block on it */
      }

      toast.ok("Prijava poslana", `+${created.points_awarded} bodova · ${created.suggested_department}`);
      setDescription("");
      setLocation("");
      clearPhoto();
      await Promise.all([mine.reload(), refresh()]);
    } catch (e) {
      toast.error("Prijava nije poslana", errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Prijavi problem na Žnjanu"
        description="Slikaj ili opiši što si vidio. AI odredi kategoriju, ozbiljnost i nadležni odjel — ti dobiješ bodove."
      />

      <div className="grid gap-5 lg:grid-cols-5">
        {/* ── Form */}
        <Card className="lg:col-span-3">
          <CardContent className="space-y-5 pt-5">
            <div>
              <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[0.09em] text-ink-400">
                Brzi primjeri
              </span>
              <PillGroup>
                {SAMPLE_REPORTS.map((s) => (
                  <Pill
                    key={s.label}
                    onClick={() => {
                      setDescription(s.desc);
                      setLocation(s.where);
                      setDescError(null);
                    }}
                  >
                    {s.label}
                  </Pill>
                ))}
              </PillGroup>
            </div>

            <Field
              label="Opis problema"
              required
              error={descError}
              hint={`${description.length} / ${MAX_DESC} znakova`}
            >
              {(p) => (
                <TextArea
                  {...p}
                  rows={5}
                  maxLength={MAX_DESC}
                  value={description}
                  placeholder="Što ste vidjeli? Gdje točno? Koliko dugo traje?"
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (descError) setDescError(null);
                  }}
                />
              )}
            </Field>

            <Field
              label={
                <>
                  <MapPin className="h-3 w-3" /> Lokacija (orijentir)
                </>
              }
              hint="Pomaže ekipi da nađe problem iz prve."
            >
              {(p) => (
                <Input
                  {...p}
                  value={location}
                  placeholder="Npr. Šetalište, kod stepenica za plažu"
                  onChange={(e) => setLocation(e.target.value)}
                />
              )}
            </Field>

            <div>
              <span className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.09em] text-ink-400">
                <Camera className="h-3 w-3" /> Fotografija (opcionalno)
              </span>

              {photo ? (
                <div className="relative overflow-hidden rounded-xl border border-white/10">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo}
                    alt="Pregled priložene fotografije"
                    className="max-h-72 w-full cursor-zoom-in object-cover"
                    onClick={() => setLightbox(photo)}
                  />
                  <button
                    type="button"
                    onClick={clearPhoto}
                    aria-label="Ukloni sliku"
                    className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-lg border border-white/15 bg-ink-950/80 text-ink-100 backdrop-blur transition-colors hover:text-danger-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    readFile(e.dataTransfer.files?.[0]);
                  }}
                  className={cn(
                    "flex cursor-pointer flex-col items-center rounded-xl border border-dashed p-8 text-center transition-colors",
                    dragging
                      ? "border-sun-400/70 bg-sun-400/[0.08]"
                      : "border-white/15 bg-white/[0.02] hover:border-sun-400/40 hover:bg-white/[0.04]",
                  )}
                >
                  <ImageUp className="mb-2 h-6 w-6 text-sun-400/80" />
                  <span className="text-sm text-ink-100">Povuci sliku, zalijepi (Ctrl+V) ili klikni</span>
                  <span className="mt-1 text-xs text-ink-500">
                    JPG / PNG · do 5 MB · šalje se Claudeu na vision analizu
                  </span>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="sr-only"
                    onChange={(e) => readFile(e.target.files?.[0])}
                  />
                </label>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
              <p className="text-xs text-ink-400">
                <Sparkles className="mr-1 inline h-3 w-3 text-sun-400" />
                Bodovi po ozbiljnosti: 15 (nizak) → 50 (kritično).
              </p>
              <Button size="lg" loading={busy} disabled={!user} onClick={() => void submit()}>
                {busy ? "Claude analizira…" : <>
                  <Send className="h-4 w-4" /> Pošalji prijavu
                </>}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* ── AI result + history */}
        <div className="space-y-4 lg:col-span-2">
          {last ? (
            <AiResultCard issue={last} learnedFrom={learnedFrom} />
          ) : (
            <Card className="border-dashed">
              <CardContent className="pt-2">
                <EmptyState
                  icon={<Wand2 className="h-6 w-6 text-sun-400" />}
                  title="AI procjena se pojavi ovdje"
                  description="Nakon slanja vidiš kategoriju, ozbiljnost, prioritet 0–100 i odjel kojem je prijava proslijeđena."
                />
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="pt-5">
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] font-semibold text-ink-50">Tvoje prijave</h2>
                {mine.data && mine.data.length > 0 && (
                  <Badge tone="neutral">{mine.data.length}</Badge>
                )}
              </div>

              {mine.loading ? (
                <div className="mt-4 space-y-3">
                  <div className="skeleton h-14 rounded-lg" />
                  <div className="skeleton h-14 rounded-lg" />
                </div>
              ) : (mine.data ?? []).length === 0 ? (
                <p className="mt-3 text-sm text-ink-400">
                  Još nemaš prijava. Prva ti donosi barem 15 bodova.
                </p>
              ) : (
                <ul className="mt-3 max-h-[520px] space-y-3 overflow-y-auto pr-1">
                  {(mine.data ?? []).map((issue) => (
                    <li
                      key={issue.id}
                      className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={SEVERITY_TONE[issue.severity]}>
                          {SEVERITY_LABEL[issue.severity] ?? issue.severity}
                        </Badge>
                        <Badge tone="neutral">
                          {CATEGORY_LABEL[issue.category] ?? issue.category}
                        </Badge>
                        <Badge tone={STATUS_TONE[issue.status] ?? "neutral"}>
                          {STATUS_LABEL[issue.status] ?? issue.status}
                        </Badge>
                        <span className="ml-auto text-[11px] text-ink-500">
                          {relativeTime(issue.created_at)}
                        </span>
                      </div>
                      <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-ink-200">
                        {issue.description}
                      </p>
                      {issue.photo_data_url && (
                        <button
                          type="button"
                          onClick={() => setLightbox(issue.photo_data_url)}
                          className="mt-2 text-[11px] text-sun-300 hover:text-sun-200"
                        >
                          Prikaži fotografiju
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Modal open={Boolean(lightbox)} onClose={() => setLightbox(null)} title="Fotografija prijave">
        {lightbox && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={lightbox} alt="Fotografija prijave" className="max-h-[70vh] w-full rounded-xl object-contain" />
        )}
      </Modal>
    </div>
  );
}

/* ────────────────────────────────────────────────────────── AI result card */

function AiResultCard({ issue, learnedFrom }: { issue: Issue; learnedFrom: number }) {
  return (
    <Card>
      <CardContent className="space-y-4 pt-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-sun-400">
              <Sparkles className="h-3.5 w-3.5" /> AI procjena
            </div>
            <h2 className="mt-1.5 text-lg font-semibold text-ink-50">
              {SEVERITY_LABEL[issue.severity] ?? issue.severity} prioritet
            </h2>
          </div>
          <Ring value={issue.priority_score} size={56} label={`Prioritet ${issue.priority_score} od 100`} />
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge tone={SEVERITY_TONE[issue.severity]}>{SEVERITY_LABEL[issue.severity]}</Badge>
          <Badge tone="accent">{CATEGORY_LABEL[issue.category] ?? issue.category}</Badge>
          <Badge tone={issue.ai_grounded ? "ai" : "neutral"}>
            {issue.ai_grounded ? "Claude" : "Offline heuristika"}
          </Badge>
        </div>

        <p className="text-sm leading-relaxed text-ink-100">{issue.ai_summary}</p>

        <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-3 text-[13px]">
          <div className="text-ink-400">Proslijeđeno odjelu</div>
          <div className="mt-0.5 font-medium text-ink-50">{issue.suggested_department}</div>
        </div>

        <Banner tone="ok" icon={<CheckCircle2 className="h-4 w-4" />}>
          <strong>+{issue.points_awarded} bodova</strong> dodano na tvoj račun.
        </Banner>

        {learnedFrom > 0 && (
          <p className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-xs text-ink-300">
            <Sparkles className="mr-1 inline h-3 w-3 text-sun-400" />
            U procjenu je uključeno <strong className="text-sun-300">{learnedFrom}</strong>{" "}
            ispravaka gradskih stručnjaka.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

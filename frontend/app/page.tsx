"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import {
  Activity,
  ArrowRight,
  Camera,
  ChevronRight,
  CircleParking,
  Megaphone,
  Trophy,
  Volleyball,
  Wand2,
} from "lucide-react";

import { Button, Card, CardContent, ProgressBar } from "@/components/ui";
import { api } from "@/lib/api";
import { useRole } from "@/lib/role-context";
import { useResource } from "@/lib/use-resource";
import { cn, formatEur, formatNumber, formatPoints, hourLabel } from "@/lib/utils";

const MILESTONE_STEP = 250;

export default function Home() {
  const { user, role, loading: roleLoading } = useRole();
  const router = useRouter();

  const lots = useResource(() => api.listLots(), []);
  const insights = useResource(() => api.citizenInsights(14), []);

  // Staff / admin get their own cockpit — never park them on the citizen page.
  useEffect(() => {
    if (roleLoading) return;
    if (role === "staff") router.replace("/staff");
    if (role === "admin") router.replace("/admin");
  }, [role, roleLoading, router]);

  if (role !== "citizen") {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Card className="max-w-md text-center">
          <CardContent className="space-y-4 pt-6">
            <p className="text-sm text-ink-300">
              Naslovnica je građanski pogled. Otvaram tvoj radni prostor…
            </p>
            <Button onClick={() => router.replace(role === "admin" ? "/admin" : "/staff")}>
              Otvori {role === "admin" ? "admin dashboard" : "queue prijava"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const free = lots.data?.reduce((sum, l) => sum + Math.max(0, l.capacity - l.occupied), 0) ?? null;
  const capacity = lots.data?.reduce((sum, l) => sum + l.capacity, 0) ?? null;
  const quietHour = insights.data?.parking.quietest_hour ?? null;
  const busyHour = insights.data?.parking.busiest_hour ?? null;

  const points = user?.points ?? 0;
  const nextMilestone = (Math.floor(points / MILESTONE_STEP) + 1) * MILESTONE_STEP;

  return (
    <div className="space-y-12 sm:space-y-16">
      {/* ───────────────────────────────────────────────────────────── Hero */}
      <section className="relative isolate overflow-hidden rounded-3xl border border-white/10">
        <Image
          src="/znjan3.jpg"
          alt=""
          fill
          priority
          sizes="(max-width: 1240px) 100vw, 1240px"
          className="-z-10 object-cover object-center hero-settle"
        />
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,#050608_18%,rgba(5,6,8,0.88)_46%,rgba(5,6,8,0.35)_100%)]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink-950 via-transparent to-transparent" />

        <div className="max-w-[46rem] px-6 py-14 sm:px-10 sm:py-20">
          <h1 className="font-display text-[40px] leading-[0.98] tracking-[-0.04em] text-white text-balance sm:text-[64px]">
            Žnjan koji diše <span className="text-sun-400">s gradom</span>.
          </h1>

          <p className="mt-6 max-w-[52ch] text-[15px] leading-relaxed text-ink-200 sm:text-[17px]">
            Prijavi komunalni problem i Claude ga u sekundi klasificira, ocijeni prioritet i pošalje
            nadležnom odjelu. Parking i tereni su tu isto — a svaka akcija ti vraća bodove.
          </p>

          {/* Live line: the numbers read as a sentence, not as a metric wall. */}
          <p className="mt-8 max-w-[54ch] text-[13px] leading-[1.9] text-ink-300 sm:text-sm">
            Sada je slobodno{" "}
            <LiveValue value={free === null ? null : formatNumber(free)} />
            {capacity ? <span className="text-ink-500"> od {formatNumber(capacity)} mjesta</span> : null}
            {" · "}najmirnije oko <LiveValue value={quietHour === null ? null : hourLabel(quietHour)} />
            {" · "}gužva oko <LiveValue value={busyHour === null ? null : hourLabel(busyHour)} />
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button size="lg" onClick={() => router.push("/citizen/prijava")}>
              <Megaphone className="h-4 w-4" /> Prijavi problem
            </Button>
            <Button size="lg" variant="secondary" onClick={() => router.push("/citizen/parking")}>
              <CircleParking className="h-4 w-4" /> Nađi parking
            </Button>
          </div>
        </div>
      </section>

      {/* ─────────────────────────────────────────────────── Report + wallet */}
      <section className="grid gap-6 lg:grid-cols-[1.55fr_1fr]">
        {/* Primary path, told as a sequence rather than three identical cards. */}
        <div>
          <h2 className="font-display text-2xl tracking-[-0.02em] text-ink-50">
            Od fotografije do naloga u tri koraka
          </h2>
          <p className="mt-2 max-w-[58ch] text-sm leading-relaxed text-ink-400">
            Nema formulara s dvadeset polja. Opišeš što si vidio, ostalo odradi model — a kad
            komunalna služba ispravi procjenu, ispravak se vraća u sljedeću klasifikaciju.
          </p>

          <ol className="mt-7 space-y-px">
            <Step
              n="01"
              icon={<Camera className="h-4 w-4" />}
              title="Slikaj ili opiši"
              desc="Fotografija je opcionalna — dovoljna je jedna rečenica i orijentir."
            />
            <Step
              n="02"
              icon={<Wand2 className="h-4 w-4" />}
              title="Claude klasificira"
              desc="Kategorija, ozbiljnost, prioritet 0–100 i nadležni gradski odjel."
            />
            <Step
              n="03"
              icon={<Trophy className="h-4 w-4" />}
              title="Dobiješ bodove"
              desc="15 bodova za sitnicu, 50 za kritičan kvar. Trošiš ih na parking i terene."
              last
            />
          </ol>

          <Link
            href="/citizen/prijava"
            className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-sun-300 transition-colors hover:text-sun-200"
          >
            Otvori prijavu
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Wallet — the one place a number is allowed to be big. */}
        {user && (
          <Card className="self-start">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-sun-400/12 text-xl ring-1 ring-sun-400/25">
                  {user.avatar_emoji}
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] text-ink-400">Dobrodošli natrag</p>
                  <p className="truncate font-display text-[17px] text-ink-50">{user.name}</p>
                </div>
              </div>

              <p className="mt-7 font-display text-[44px] leading-none tracking-[-0.035em] text-sun-300">
                {formatNumber(points)}
                <span className="ml-2 align-middle text-[13px] font-medium tracking-normal text-ink-400">
                  bodova ≈ {formatEur(points / 100)}
                </span>
              </p>

              <ProgressBar
                className="mt-5"
                value={points}
                max={nextMilestone}
                label="Napredak do sljedeće razine"
              />
              <p className="mt-2.5 text-xs text-ink-400">
                Još {formatPoints(nextMilestone - points)} do razine {formatNumber(nextMilestone)}.
              </p>

              <Link
                href="/citizen/loyalty"
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-sun-300 hover:text-sun-200"
              >
                Loyalty coach <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </CardContent>
          </Card>
        )}
      </section>

      {/* ───────────────────────────────────────────────────────── Modules */}
      <section>
        <h2 className="font-display text-2xl tracking-[-0.02em] text-ink-50">Ostalo na Žnjanu</h2>
        <ul className="mt-5 divide-y divide-white/[0.07] border-y border-white/[0.07]">
          <ModuleRow
            href="/citizen/parking"
            icon={CircleParking}
            title="Parking"
            desc="Slobodna mjesta uživo, plaćanje novcem ili bodovima."
            meta={free !== null ? `${formatNumber(free)} slobodnih mjesta` : undefined}
          />
          <ModuleRow
            href="/citizen/tereni"
            icon={Volleyball}
            title="Sportski tereni"
            desc="Tenis, košarka, mali nogomet, odbojka i padel — slobodni termini po satu."
          />
          <ModuleRow
            href="/citizen/zauzetost"
            icon={Activity}
            title="Zauzetost i gužve"
            desc="Kad je parking najmirniji, koji su tereni najtraženiji, gdje se najviše prijavljuje."
            meta={quietHour !== null ? `najmirnije oko ${hourLabel(quietHour)}` : undefined}
          />
          <ModuleRow
            href="/citizen/loyalty"
            icon={Trophy}
            title="Loyalty"
            desc="Povijest bodova, preporuke i što trenutno možeš platiti bodovima."
            meta={user ? formatPoints(points) : undefined}
          />
        </ul>
      </section>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────── Sub-components */

function LiveValue({ value }: { value: string | null }) {
  if (value === null) {
    return <span className="inline-block h-[1em] w-14 translate-y-[0.15em] rounded skeleton" />;
  }
  return <strong className="font-semibold tabular text-ink-50">{value}</strong>;
}

function Step({
  n,
  icon,
  title,
  desc,
  last,
}: {
  n: string;
  icon: React.ReactNode;
  title: string;
  desc: string;
  last?: boolean;
}) {
  return (
    <li className="relative flex gap-5 pb-7 last:pb-0">
      {/* Connector: the sequence is the structure, so draw it. */}
      {!last && <span className="absolute left-[19px] top-11 bottom-1 w-px bg-white/10" aria-hidden />}
      <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-sun-300">
        {icon}
      </span>
      <div className="pt-1">
        <p className="text-[11px] font-semibold tabular tracking-[0.16em] text-ink-500">{n}</p>
        <h3 className="mt-1 text-[15px] font-semibold text-ink-50">{title}</h3>
        <p className="mt-1 max-w-[52ch] text-[13px] leading-relaxed text-ink-400">{desc}</p>
      </div>
    </li>
  );
}

function ModuleRow({
  href,
  icon: Icon,
  title,
  desc,
  meta,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  desc: string;
  meta?: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className={cn(
          "group flex items-center gap-4 py-5 transition-colors",
          "hover:bg-white/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sun-400",
        )}
      >
        <Icon className="h-5 w-5 shrink-0 text-ink-500 transition-colors group-hover:text-sun-400" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-3">
            <h3 className="text-[15px] font-semibold text-ink-50">{title}</h3>
            {meta && <span className="text-[11px] tabular text-sun-300/90">{meta}</span>}
          </div>
          <p className="mt-0.5 text-[13px] leading-relaxed text-ink-400">{desc}</p>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-ink-500 transition-transform group-hover:translate-x-0.5 group-hover:text-ink-300" />
      </Link>
    </li>
  );
}

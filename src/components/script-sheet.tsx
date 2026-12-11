"use client";

import { Suspense } from "react";
import { Users } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { CHARACTER_BY_ID, JINXES, TEAM_ORDER } from "@/lib/characters";
import { baseDistribution, MAX_PLAYERS, MIN_PLAYERS } from "@/lib/rules";
import { parseScriptUrl, type SharedScript } from "@/lib/script-link";
import { format, t } from "@/i18n";
import type { Messages } from "@/i18n/es";
import { cn } from "@/lib/utils";
import { Block, Row, ROW_ART, SectionLabel } from "@/components/list";
import { CharacterArt } from "@/components/grimoire/token-art";
import { teamColor } from "@/components/characters/team";
import { Logo } from "@/components/logo";
import { EditionLogo } from "@/components/edition-logo";
import { LanguageButton } from "@/components/language-menu";
import { useActiveLocale, useHydrated } from "@/lib/use-app-state";

const DISTRIBUTION_TEAMS = [
  "townsfolk",
  "outsider",
  "minion",
  "demon",
] as const;

/**
 * Hoja del guion para los jugadores, a la que lleva el QR de «Compartir
 * guion»: lo que necesitan saber para jugar sin el papel (reparto, personajes
 * con su habilidad y jinxes), en el idioma de su móvil.
 */
export function ScriptSheetPage() {
  const hydrated = useHydrated();
  const locale = useActiveLocale();
  if (!hydrated) return <div className="grimoire-canvas fixed inset-0" />;
  return (
    <Suspense>
      <ScriptSheet key={locale} />
    </Suspense>
  );
}

function ScriptSheet() {
  const shared = parseScriptUrl(
    useSearchParams(),
    (edition) => t().scripts[edition as keyof Messages["scripts"]],
  );
  const m = t();
  return (
    <div className="grimoire-canvas scrollable fixed inset-0 overflow-y-auto">
      <div className="mx-auto flex max-w-xl flex-col gap-6 px-4 pt-8 pb-10">
        {shared ? (
          <Sheet shared={shared} />
        ) : (
          <p className="pt-16 text-center text-neutral-500">
            {m.sheet.invalid}
          </p>
        )}
        <Footer />
      </div>
    </div>
  );
}

function Sheet({ shared }: { shared: SharedScript }) {
  const m = t();
  const characters = shared.ids.map((id) => CHARACTER_BY_ID[id]);
  const listed = new Set(shared.ids);
  const jinxes = JINXES.filter((j) => listed.has(j.a) && listed.has(j.b));
  return (
    <>
      <header className="flex flex-col items-center gap-2 text-center">
        {/* Ediciones oficiales: su logo, como la hoja impresa. Los
          personalizados, el logo de Grimlite y el nombre. */}
        {shared.edition ? (
          <h1>
            <EditionLogo
              edition={shared.edition}
              name={shared.name}
              className="w-56"
            />
          </h1>
        ) : (
          <>
            <Logo size={56} />
            <h1 className="token-label text-4xl text-balance text-neutral-900">
              {shared.name}
            </h1>
          </>
        )}
        {shared.players && (
          <p className="text-neutral-500">
            {format(m.sheet.players, { n: shared.players })}
          </p>
        )}
      </header>

      <Distribution players={shared.players} />

      {TEAM_ORDER.map((team) => {
        const items = characters.filter((c) => c.team === team);
        if (items.length === 0) return null;
        return (
          <section key={team}>
            <SectionLabel team={team} className="mb-1">
              {m.teams[team]}
            </SectionLabel>
            <ul className="flex flex-col">
              {items.map((c) => (
                <li key={c.id}>
                  <Row
                    art={<CharacterArt character={c} size={ROW_ART} />}
                    title={c.name}
                  >
                    {c.ability}
                  </Row>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {jinxes.length > 0 && (
        <section>
          <SectionLabel className="mb-2">{m.panel.jinxes}</SectionLabel>
          <div className="flex flex-col gap-2">
            {jinxes.map((j) => (
              <Block key={j.a + j.b} className="p-3 text-sm leading-snug">
                <span className="font-semibold">
                  {CHARACTER_BY_ID[j.a].name} + {CHARACTER_BY_ID[j.b].name}
                </span>
                <p className="mt-0.5 text-neutral-600">{j.reason}</p>
              </Block>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

/**
 * Cuántos hay de cada tipo: en grande los de esta partida. Solo si no se sabe
 * cuántos juegan, la tabla de todas las cantidades (como en la hoja oficial):
 * con las dos se repetía lo mismo. Los modificadores (Barón…) no se dicen:
 * son secretos.
 */
function Distribution({ players }: { players: number | null }) {
  const m = t();
  const current = players ? baseDistribution(players) : null;
  return (
    <section className="flex flex-col gap-3">
      <SectionLabel>{m.sheet.distribution}</SectionLabel>
      {current ? (
        <div className="grid grid-cols-4 gap-2">
          {DISTRIBUTION_TEAMS.map((team) => (
            <Block
              key={team}
              className="flex flex-col items-center gap-0.5 px-1 py-3 text-center"
            >
              <span className="text-3xl font-semibold tabular-nums">
                {current[team]}
              </span>
              <span
                className={cn(
                  "text-xs leading-tight font-semibold",
                  teamColor(team),
                )}
              >
                {current[team] === 1 ? m.teamSingular[team] : m.teams[team]}
              </span>
            </Block>
          ))}
        </div>
      ) : (
        <DistributionTable />
      )}
    </section>
  );
}

/** Tabla de 5 a 15 jugadores, como en la hoja oficial. */
function DistributionTable() {
  const m = t();
  const counts = Array.from(
    { length: MAX_PLAYERS - MIN_PLAYERS + 1 },
    (_, i) => MIN_PLAYERS + i,
  );
  return (
    <>
      {/* Sin etiquetas de fila para que quepa en el móvil: cada fila va del
        color de su tipo, como las cifras de arriba. */}
      <table className="w-full table-fixed text-center text-sm tabular-nums">
        <thead>
          <tr className="text-neutral-500">
            <th className="w-7 py-1 text-left">
              <Users className="size-4" aria-label={m.stats.players} />
            </th>
            {counts.map((n) => (
              <th key={n} className="py-1 font-semibold">
                {n}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DISTRIBUTION_TEAMS.map((team) => (
            <tr key={team} className={teamColor(team)}>
              <th className="py-1 text-left">
                <span className="sr-only">{m.teams[team]}</span>
                <span
                  aria-hidden
                  className="block size-2.5 rounded-full bg-current"
                />
              </th>
              {counts.map((n) => (
                <td key={n} className="py-1 font-semibold">
                  {baseDistribution(n)[team]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

/**
 * Idioma y el logo CCC (obligatorio para usar los recursos) con una sola
 * línea: el resto de créditos va en «Acerca de» de la app.
 */
function Footer() {
  const m = t().app;
  return (
    <footer className="flex flex-col items-center gap-4 pt-4 text-center">
      <LanguageButton />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/ccc-parchment.webp"
        alt="Community Created Content"
        width={240}
        height={90}
        className="w-32 opacity-80"
      />
      <p className="max-w-sm text-sm leading-relaxed text-neutral-400">
        {m.ccc}
      </p>
    </footer>
  );
}

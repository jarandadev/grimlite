"use client";

import { ArrowDownToLine, Dices, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CharacterArt } from "@/components/grimoire/token-art";
import { getCharacter, isCharacterReminder } from "@/lib/characters";
import {
  MAX_BLUFFS,
  bluffsOf,
  hasLunatic,
  openBluffPicker,
  randomBluffs,
  showBluffs,
  type BluffSet,
} from "@/lib/bluffs";
import { t } from "@/i18n";
import { uid, useGame } from "@/store/game";
import { Row, ROW_ART_LARGE, SectionLabel } from "@/components/list";
import { teamColor } from "@/components/characters/team";
import { CARD_ICONS } from "./cards-panel";

const ShowIcon = CARD_ICONS.bluffs;

/**
 * Faroles para enseñar al Demonio y, si hay Lunático, su propio juego.
 * Cada farol con su habilidad; tocarlo abre el selector. «Mostrar» los
 * enseña y «A la bandeja» los añade como recordatorios de personaje, para
 * marcar quién dice ser quién.
 */
export function BluffsPanel() {
  const game = useGame((s) => s.game);
  const lunatic = hasLunatic(game);
  if (!game) return null;
  return (
    <div className="flex h-full flex-col gap-6 overflow-y-auto px-4 pt-2 pb-5">
      <BluffRow set="demon" label={lunatic ? t().bluffs.demonLabel : null} />
      {lunatic && <BluffRow set="lunatic" label={t().bluffs.lunaticLabel} />}
    </div>
  );
}

function BluffRow({ set, label }: { set: BluffSet; label: string | null }) {
  const game = useGame((s) => s.game);
  const chosen = bluffsOf(game, set);
  // Los que aún no están como recordatorio de personaje (bandeja o grimorio).
  const missing = chosen.filter(
    (id) =>
      !game?.reminders.some(
        (r) => r.characterId === id && isCharacterReminder(r),
      ),
  );
  const m = t().bluffs;
  return (
    <section className="flex flex-col gap-3">
      {label && <SectionLabel>{label}</SectionLabel>}
      <ul className="flex flex-col gap-1">
        {Array.from({ length: MAX_BLUFFS }, (_, i) => {
          const c = getCharacter(chosen[i]);
          return (
            <li key={i}>
              <Row
                onClick={() => openBluffPicker(set)}
                art={
                  c ? (
                    <CharacterArt character={c} size={ROW_ART_LARGE} />
                  ) : (
                    <span
                      className="grid shrink-0 place-items-center rounded-full border-2 border-dashed border-neutral-300 text-neutral-400"
                      style={{ width: ROW_ART_LARGE, height: ROW_ART_LARGE }}
                    >
                      <Plus className="size-5" />
                    </span>
                  )
                }
                title={c?.name}
                titleClassName={c ? teamColor(c.team) : undefined}
              >
                {c ? (
                  c.ability
                ) : (
                  <span className="text-neutral-500">{m.choose}</span>
                )}
              </Row>
            </li>
          );
        })}
      </ul>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" size="lg" onClick={() => randomBluffs(set)}>
          <Dices /> {t().common.random}
        </Button>
        <Button
          variant="secondary"
          size="lg"
          disabled={missing.length === 0}
          onClick={() => bluffsToTray(missing)}
        >
          <ArrowDownToLine /> {m.toTray}
        </Button>
        <Button
          size="lg"
          className="col-span-2"
          disabled={chosen.length === 0}
          onClick={() => showBluffs(set)}
        >
          {/* El icono de la tarjeta «Faroles», como en Tarjetas y la noche. */}
          <ShowIcon /> {m.show}
        </Button>
      </div>
    </section>
  );
}

/** Añade los faroles a la bandeja como recordatorios de personaje. */
function bluffsToTray(ids: string[]) {
  useGame.getState().update((g) => ({
    ...g,
    reminders: [
      ...g.reminders,
      ...ids.map((id) => ({
        id: uid(),
        characterId: id,
        label: getCharacter(id)?.key ?? id,
        placed: false,
        x: 0,
        y: 0,
      })),
    ],
  }));
}

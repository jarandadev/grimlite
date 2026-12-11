"use client";

import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Modal, ModalBody, ModalHeader } from "@/components/modal";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/segmented";
import { ROW_ART, SectionLabel } from "@/components/list";
import { CHARACTER_BY_ID, TEAM_ORDER, type Character } from "@/lib/characters";
import { ReminderArt } from "@/components/grimoire/token-art";
import { getCharacter } from "@/lib/characters";
import {
  CHOICE_GRID,
  CHOICE_LIST,
  CharacterChoice,
  Holders,
} from "./character-choice";
import { t } from "@/i18n";
import { useUi } from "@/store/ui";
import { useIsMobile } from "@/lib/use-viewport";
import { useGame } from "@/store/game";
import { cn } from "@/lib/utils";

/** Selector de personaje (o de recordatorio) reutilizado en toda la app. */
export function CharacterPicker() {
  const picker = useUi((s) => s.picker);
  const close = useUi((s) => s.closePicker);
  return (
    <Modal
      open={picker !== null}
      onOpenChange={(open) => !open && close()}
      className="sm:max-w-2xl"
    >
      {picker && <PickerBody key={picker.title + picker.ids.join()} />}
    </Modal>
  );
}

function PickerBody() {
  const picker = useUi((s) => s.picker)!;
  const close = useUi((s) => s.closePicker);
  const [query, setQuery] = useState("");
  const [onlyInPlay, setOnlyInPlay] = useState(
    !!picker.inPlay && !!picker.startInPlay,
  );
  const multi = picker.multi;
  const [selected, setSelected] = useState<string[]>(multi?.selected ?? []);
  const full = multi ? selected.length >= multi.max : false;
  // En móvil, el teclado taparía medio selector: se busca solo si se toca.
  const mobile = useIsMobile();
  // El mismo interruptor «Habilidades» que al crear partida (se recuerda).
  const abilities = useGame((s) => s.settings.setupAbilities ?? false);

  const list = useMemo(() => {
    const ids =
      onlyInPlay && picker.inPlay
        ? picker.ids.filter((id) => picker.inPlay!.includes(id))
        : picker.ids;
    return ids.map((id) => CHARACTER_BY_ID[id]).filter(matches(query));
  }, [onlyInPlay, picker, query]);
  // Viajeros aparte, en un desplegable cerrado; buscando, abierto.
  const [showTravellers, setShowTravellers] = useState(false);
  const travellers = onlyInPlay
    ? []
    : (picker.travellers ?? []).map(getCharacter).filter(matches(query));
  // En «En juego», aparte y al final: los puestos como recordatorio.
  const claimed =
    onlyInPlay && !picker.reminders
      ? (picker.claimed ?? []).map(getCharacter).filter(matches(query))
      : [];
  // Quién lo lleva, con cualquier filtro: así se ve qué está ocupado.
  const caption = (id: string) => {
    const names = picker.holders?.[id];
    return names?.length ? (
      <Holders names={names} doubled={picker.doubled} />
    ) : undefined;
  };

  const pick = (value: string) => {
    if (multi) {
      const next = selected.includes(value)
        ? selected.filter((v) => v !== value)
        : full
          ? selected
          : [...selected, value];
      setSelected(next);
      multi.onChange(next);
      return;
    }
    picker.onPick?.(value);
    close();
  };

  return (
    <>
      <ModalHeader onClose={close}>
        {picker.title}
        {multi && (
          <span className="ml-2 font-normal text-neutral-400 tabular-nums">
            {selected.length}/{multi.max}
          </span>
        )}
      </ModalHeader>
      <div className="flex shrink-0 flex-wrap items-center gap-3 px-5 pb-3 sm:px-6">
        {/* Buscador y filtro en la misma fila, como en el panel. */}
        <div className="flex min-w-60 flex-[2] gap-2">
          <Input
            autoFocus={!mobile}
            className="min-w-0 flex-1"
            placeholder={t().common.search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {/* El mismo filtro que el panel de personajes. */}
          {picker.inPlay && (
            <Segmented
              value={onlyInPlay ? "inPlay" : "all"}
              onChange={(v) => setOnlyInPlay(v === "inPlay")}
              options={[
                { value: "all", label: t().panel.all },
                { value: "inPlay", label: t().panel.inPlay },
              ]}
            />
          )}
        </div>
        {!picker.reminders && (
          <Label className="gap-2 text-sm font-normal text-neutral-600">
            <Switch
              checked={abilities}
              onCheckedChange={(v) =>
                useGame.getState().setSettings({ setupAbilities: v })
              }
            />
            {t().setup.abilities}
          </Label>
        )}
      </div>
      <ModalBody>
        {TEAM_ORDER.map((team) => {
          const items = list.filter((c) => c.team === team);
          if (items.length === 0) return null;
          return (
            <section key={team} className="mb-4">
              <SectionLabel team={team} className="mb-2">
                {t().teams[team]}
              </SectionLabel>
              {picker.reminders ? (
                <div className="flex flex-col gap-2">
                  {items.map((c) => (
                    <ReminderRow key={c.id} character={c} onPick={pick} />
                  ))}
                </div>
              ) : (
                <div className={abilities ? CHOICE_LIST : CHOICE_GRID}>
                  {items.map((c) => (
                    <CharacterChoice
                      key={c.id}
                      character={c}
                      on={
                        multi
                          ? selected.includes(c.id)
                          : c.id === picker.current || undefined
                      }
                      withAbility={abilities}
                      caption={caption(c.id)}
                      disabled={multi && full && !selected.includes(c.id)}
                      onClick={() => pick(c.id)}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}
        {travellers.length > 0 && (
          <section className="mb-4">
            <button
              type="button"
              onClick={() => setShowTravellers((v) => !v)}
              className="flex w-full items-center justify-between rounded-xl py-2 pr-1 text-neutral-500"
            >
              <SectionLabel as="span" team="traveller">
                {t().panel.travellers}
              </SectionLabel>
              <ChevronDown
                className={`size-4 transition-transform ${showTravellers || query ? "rotate-180" : ""}`}
              />
            </button>
            {(showTravellers || query) && (
              <div
                className={cn("mt-2", abilities ? CHOICE_LIST : CHOICE_GRID)}
              >
                {travellers.map((c) => (
                  <CharacterChoice
                    key={c.id}
                    character={c}
                    on={c.id === picker.current || undefined}
                    withAbility={abilities}
                    caption={caption(c.id)}
                    onClick={() => pick(c.id)}
                  />
                ))}
              </div>
            )}
          </section>
        )}
        {claimed.length > 0 && (
          <section className="mb-4">
            <SectionLabel className="mb-2">{t().panel.claimed}</SectionLabel>
            <div className={abilities ? CHOICE_LIST : CHOICE_GRID}>
              {claimed.map((c) => (
                <CharacterChoice
                  key={c.id}
                  character={c}
                  // Como en el grimorio: disco blanco con el borde de su tipo.
                  art={
                    <ReminderArt
                      character={c}
                      label={c.name}
                      size={abilities ? ROW_ART : 64}
                    />
                  }
                  on={multi ? selected.includes(c.id) : undefined}
                  withAbility={abilities}
                  disabled={multi && full && !selected.includes(c.id)}
                  onClick={() => pick(c.id)}
                />
              ))}
            </div>
          </section>
        )}
      </ModalBody>
    </>
  );
}

function ReminderRow({
  character,
  onPick,
}: {
  character: Character;
  onPick: (v: string) => void;
}) {
  // Primero, la ficha del propio personaje como recordatorio (p. ej. para
  // anotar quién dice ser quién); después, sus recordatorios.
  const labels = [
    ...new Set([
      character.key,
      ...character.reminders,
      ...character.remindersGlobal,
    ]),
  ];
  return (
    <div className="flex items-center gap-3">
      <span className="w-28 shrink-0 truncate text-sm font-medium sm:w-40">
        {character.name}
      </span>
      <div className="flex flex-wrap gap-1.5">
        {labels.map((label) => (
          <button
            key={label}
            type="button"
            onClick={() => onPick(`${character.id}::${label}`)}
            className="rounded-full"
          >
            <ReminderArt character={character} label={label} size={64} />
          </button>
        ))}
      </div>
    </div>
  );
}

/** Filtro del buscador: por nombre o habilidad. */
function matches(query: string) {
  const q = normalize(query);
  return (c: Character | undefined): c is Character =>
    !!c &&
    (!q || normalize(c.name).includes(q) || normalize(c.ability).includes(q));
}

export function normalize(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

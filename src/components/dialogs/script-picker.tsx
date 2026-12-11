"use client";

import { useEffect, useRef, useState } from "react";
import { ClipboardPaste, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Chip, ChipList } from "@/components/chip";
import {
  SCRIPT_EDITIONS,
  charactersOfEdition,
  parseScriptJson,
} from "@/lib/characters";
import { format, t } from "@/i18n";
import { uid, useGame, type Script } from "@/store/game";

/** Guion oficial por su id. */
export function editionScript(edition: string): Script {
  return {
    id: edition,
    name: t().scripts[edition as "tb"],
    characterIds: charactersOfEdition(edition),
  };
}

/**
 * Lee un guion en JSON (del editor oficial o de cualquier web), con los
 * personajes que no se reconocen y se quedan fuera.
 */
export function readScript(
  text: string,
): { script: Script; unknown: string[] } | null {
  try {
    const { name, ids, unknown } = parseScriptJson(text);
    if (ids.length === 0) return null;
    return {
      script: {
        id: "",
        name: name || t().setup.importedScript,
        characterIds: ids,
      },
      unknown,
    };
  } catch {
    return null;
  }
}

/** Guarda un guion leído y lo devuelve con su id definitivo. */
export function storeScript(script: Script): Script {
  const { scripts, saveScript } = useGame.getState();
  const same = scripts.find((s) => s.name === script.name);
  const saved = { ...script, id: same?.id ?? `custom-${uid()}` };
  saveScript(saved);
  return saved;
}

/**
 * Guiones oficiales y personalizados guardados, todos al mismo nivel. Los
 * personalizados se añaden una vez y quedan para las siguientes partidas.
 */
export function ScriptPicker({
  value,
  onChange,
}: {
  value: Script;
  onChange: (script: Script) => void;
}) {
  const saved = useGame((s) => s.scripts);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(false);
  // Guion pegado con Ctrl+V que no se reconoce entero: se abre para verlo.
  const [pasted, setPasted] = useState<{ text: string; n: number } | null>(
    null,
  );
  const m = t().setup;
  const official = (SCRIPT_EDITIONS as readonly string[]).includes(value.id);
  // Un guion personalizado de antes de poder guardarlos sigue apareciendo.
  const customs =
    official || saved.some((s) => s.id === value.id)
      ? saved
      : [...saved, value];
  const isSaved = saved.some((s) => s.id === value.id);

  // Ctrl+V con un guion en el portapapeles, fuera de los campos de texto: se
  // guarda y se elige; si falta algún personaje, se abre la ventana con el aviso.
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if ((e.target as HTMLElement).closest?.("input, textarea")) return;
      const text = e.clipboardData?.getData("text").trim() ?? "";
      const read = text.startsWith("[") ? readScript(text) : null;
      if (!read) return;
      if (read.unknown.length === 0)
        onChangeRef.current(storeScript(read.script));
      else {
        setPasted((p) => ({ text, n: (p?.n ?? 0) + 1 }));
        setAdding(true);
      }
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, []);

  const choose = (id: string) => {
    if (id === value.id) return;
    const custom = customs.find((s) => s.id === id);
    onChange(custom ?? editionScript(id));
  };

  return (
    <>
      <ChipList>
        {SCRIPT_EDITIONS.map((e) => (
          <Chip key={e} selected={value.id === e} onClick={() => choose(e)}>
            {t().scripts[e]}
          </Chip>
        ))}
        {customs.map((s) => (
          <Chip
            key={s.id}
            selected={value.id === s.id}
            onClick={() => choose(s.id)}
            className="max-w-64"
          >
            {s.name}
          </Chip>
        ))}
      </ChipList>
      <div className="flex flex-wrap gap-1">
        <Button
          variant="ghost"
          className="text-neutral-600"
          onClick={() => setAdding(true)}
        >
          <Plus /> {m.addScript}
        </Button>
        {isSaved && (
          <Button
            variant="ghost"
            className="text-neutral-600"
            onClick={() => setEditing(true)}
          >
            <Pencil /> {m.editScript}
          </Button>
        )}
        {isSaved && (
          <Button
            variant="ghost"
            className="min-w-0 text-neutral-500"
            onClick={() => {
              useGame.getState().forgetScript(value.id);
              onChange(editionScript("tb"));
            }}
          >
            <Trash2 />
            <span className="truncate">
              {format(m.forgetScript, { name: value.name })}
            </span>
          </Button>
        )}
      </div>
      <ScriptEditor
        // Se monta de nuevo con cada guion pegado para empezar con su JSON.
        key={pasted?.n ?? 0}
        initialText={pasted?.text}
        open={adding}
        onClose={() => {
          setAdding(false);
          setPasted(null);
        }}
        onSave={(script) => {
          onChange(storeScript(script));
          setAdding(false);
          setPasted(null);
        }}
      />
      {isSaved && (
        <ScriptEditor
          // Se monta de nuevo con cada guion para empezar con su JSON.
          key={value.id}
          editing={value}
          open={editing}
          onClose={() => setEditing(false)}
          onSave={(script) => {
            const saved = { ...script, id: value.id };
            useGame.getState().saveScript(saved);
            onChange(saved);
            setEditing(false);
          }}
        />
      )}
    </>
  );
}

/** JSON de un guion guardado, con el formato del editor oficial. */
function scriptJson(script: Script) {
  return JSON.stringify(
    [{ id: "_meta", name: script.name }, ...script.characterIds],
    null,
    1,
  );
}

/**
 * Ventana para pegar o importar un guion nuevo o, con `editing`, para cambiar
 * el nombre o el JSON de uno guardado.
 */
function ScriptEditor({
  open,
  editing,
  initialText,
  onClose,
  onSave,
}: {
  open: boolean;
  editing?: Script;
  /** JSON con el que empieza (un guion pegado con Ctrl+V). */
  initialText?: string;
  onClose: () => void;
  onSave: (script: Script) => void;
}) {
  const initial = editing ? scriptJson(editing) : (initialText ?? "");
  const [text, setText] = useState(initial);
  // Nombre cambiado a mano; si no, el del JSON.
  const [name, setName] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const m = t().setup;
  const read = text.trim() ? readScript(text) : null;
  const parsed = read?.script ?? null;
  const script = parsed && { ...parsed, name: name?.trim() || parsed.name };
  const invalid = text.trim() !== "" && !parsed;

  const close = () => {
    setText(initial);
    setName(null);
    onClose();
  };

  const paste = async () => {
    try {
      setText(await navigator.clipboard.readText());
    } catch {
      // Sin permiso: se pega a mano en la caja.
    }
  };

  return (
    <Modal
      open={open}
      onOpenChange={(o) => !o && close()}
      className="sm:max-w-lg"
    >
      <ModalHeader onClose={close}>
        {editing ? m.editScriptTitle : m.addScript}
      </ModalHeader>
      <ModalBody className="flex flex-col gap-3">
        {parsed && (
          <Input
            aria-label={m.scriptName}
            placeholder={m.scriptName}
            value={name ?? parsed.name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={paste}>
            <ClipboardPaste /> {m.pasteScript}
          </Button>
          <Button variant="secondary" onClick={() => fileRef.current?.click()}>
            <Upload /> {m.importScript}
          </Button>
        </div>
        <Textarea
          rows={6}
          value={text}
          placeholder={m.pastePlaceholder}
          aria-label={m.pastePlaceholder}
          className="font-mono text-sm"
          onChange={(e) => setText(e.target.value)}
        />
        {script && (
          <p className="text-sm font-medium">
            {format(m.scriptSummary, {
              name: script.name,
              n: script.characterIds.length,
            })}
          </p>
        )}
        {read && read.unknown.length > 0 && (
          <p className="text-sm text-amber-700">
            {format(m.unknownCharacters, { names: read.unknown.join(", ") })}
          </p>
        )}
        {invalid && <p className="text-destructive text-sm">{m.importError}</p>}
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) f.text().then(setText);
            e.target.value = "";
          }}
        />
      </ModalBody>
      <ModalFooter className="sm:flex-row-reverse sm:justify-start">
        <Button
          size="lg"
          disabled={!script}
          onClick={() => {
            onSave(script!);
            setText(editing ? scriptJson(script!) : initial);
            setName(null);
          }}
        >
          {m.saveScript}
        </Button>
        <Button variant="ghost" size="lg" onClick={close}>
          {t().common.cancel}
        </Button>
      </ModalFooter>
    </Modal>
  );
}

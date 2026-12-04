"use client";

import { Textarea } from "@/components/ui/textarea";
import { t } from "@/i18n";
import { useGame } from "@/store/game";

export function NotesPanel() {
  const notes = useGame((s) => s.notes);
  const setNotes = useGame((s) => s.setNotes);
  const m = t().panel;
  return (
    <div className="flex h-full flex-col p-4">
      <Textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder={m.notesPlaceholder}
        className="min-h-0 flex-1 resize-none text-sm leading-relaxed"
      />
    </div>
  );
}

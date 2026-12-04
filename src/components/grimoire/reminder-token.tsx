"use client";

import { getCharacter } from "@/lib/characters";
import { REMINDER_SIZE, type Reminder } from "@/store/game";
import { ReminderArt } from "./token-art";

export function ReminderToken({
  reminder,
  size = REMINDER_SIZE,
}: {
  reminder: Reminder;
  size?: number;
}) {
  return (
    <ReminderArt
      character={getCharacter(reminder.characterId)}
      label={reminder.label}
      size={size}
    />
  );
}

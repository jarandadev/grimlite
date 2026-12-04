"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

/**
 * Elegir una de dos o tres opciones: el mismo control en toda la app (noches,
 * «Todos / En juego», tema). La opción elegida queda rellena.
 */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  className,
}: {
  value: T;
  options: { value: T; label: string; icon?: React.ReactNode }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <Tabs
      value={value}
      onValueChange={(v) => onChange(v as T)}
      className={cn("shrink-0", className)}
    >
      <TabsList className="w-full">
        {options.map((o) => (
          <TabsTrigger
            key={o.value}
            value={o.value}
            aria-label={o.label}
            className="gap-1.5 px-3"
          >
            {o.icon}
            <span className={cn(o.icon && "max-sm:sr-only")}>{o.label}</span>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}

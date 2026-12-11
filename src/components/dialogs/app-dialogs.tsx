"use client";

import { Star } from "lucide-react";
import { Modal, ModalBody, ModalHeader } from "@/components/modal";
import { buttonVariants } from "@/components/ui/button";
import { t } from "@/i18n";
import { Logo } from "@/components/logo";
import { useUi } from "@/store/ui";

const REPO_URL = "https://github.com/jarandadev/grimlite";

export function AboutDialog() {
  const open = useUi((s) => s.aboutOpen);
  const set = useUi((s) => s.set);
  const m = t();
  return (
    <Modal
      open={open}
      onOpenChange={(o) => set({ aboutOpen: o })}
      className="sm:max-w-md"
    >
      <ModalHeader onClose={() => set({ aboutOpen: false })}>
        {m.menu.about}
      </ModalHeader>
      <ModalBody className="flex flex-col items-center gap-8 pb-8 text-center">
        <div className="flex flex-col items-center gap-2 pt-4">
          <Logo size={96} />
          <h2 className="token-label mt-2 text-4xl text-neutral-900">
            {m.app.title}
          </h2>
          <p className="text-neutral-500">{m.app.slogan}</p>
        </div>
        <p className="max-w-xs text-base leading-relaxed text-neutral-700">
          {m.app.about}
        </p>
        {/* La estrella es lo único que se pide: acción principal, con la
          autoría debajo. Lo legal va aparte, más apagado. */}
        <div className="flex flex-col items-center gap-3">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ size: "lg" })}
          >
            <Star /> {m.app.star}
          </a>
          <p className="text-sm text-neutral-500">{m.app.credits}</p>
        </div>
        <div className="flex max-w-sm flex-col items-center gap-3 pt-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/ccc-parchment.webp"
            alt="Community Created Content"
            width={240}
            height={90}
            className="w-32 opacity-80"
          />
          <p className="text-sm leading-relaxed text-neutral-400">
            {m.app.ccc} {m.app.trademark} {m.app.sources}
          </p>
        </div>
      </ModalBody>
    </Modal>
  );
}

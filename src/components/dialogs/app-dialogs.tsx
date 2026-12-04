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
        <div className="flex max-w-sm flex-col gap-3 text-base leading-relaxed text-neutral-700">
          <p>{m.app.description}.</p>
          <p>{m.app.about}</p>
        </div>
        <div className="flex max-w-sm flex-col items-center gap-3">
          <p className="text-sm leading-relaxed text-neutral-500">
            {m.app.starHint}
          </p>
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "secondary", size: "lg" })}
          >
            <Star /> {m.app.star}
          </a>
        </div>
        {/* Créditos: el logo CCC a buen tamaño y el texto legal debajo. */}
        <div className="flex max-w-sm flex-col items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/ccc-parchment.webp"
            alt="Community Created Content"
            width={240}
            height={90}
            className="w-48"
          />
          <p className="text-sm leading-relaxed text-neutral-500">
            {m.app.credits} {m.app.ccc} {m.app.trademark} {m.app.sources}
          </p>
        </div>
      </ModalBody>
    </Modal>
  );
}

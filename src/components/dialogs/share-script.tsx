"use client";

import { useMemo, useState } from "react";
import { Check, Share2 } from "lucide-react";
import { encode } from "uqr";
import { Button } from "@/components/ui/button";
import { CardTitle, Fullscreen } from "@/components/characters/fullscreen";
import { EditionLogo } from "@/components/edition-logo";
import { useViewport } from "@/lib/use-viewport";
import { scriptUrl, type SharedScript } from "@/lib/script-link";
import { t } from "@/i18n";
import { useUi } from "@/store/ui";

/**
 * «Compartir guion» (☰ o el apartado Guion de «Nueva partida»): un QR a
 * pantalla completa que lleva a la hoja del guion (reparto, personajes y
 * jinxes) para jugar sin el papel y, debajo, el mismo enlace para mandarlo
 * por un grupo de mensajería.
 */
export function ShareScriptScreen() {
  const shared = useUi((s) => s.share);
  if (!shared) return null;
  return <ShareScript shared={shared} />;
}

function ShareScript({ shared }: { shared: SharedScript }) {
  const { width, height } = useViewport();
  const url = useMemo(
    () => scriptUrl(shared, window.location.origin),
    [shared],
  );
  const close = () => useUi.getState().set({ share: null });
  // Con el logo de la edición queda menos alto para el QR.
  const logo = shared.edition ? 176 : 0;
  const size = Math.min(width - 48, height - 280 - logo, 420);
  return (
    <Fullscreen onClose={close} closeLabel={t().common.close}>
      <div className="m-auto flex flex-col items-center gap-6 px-5 py-14">
        {shared.edition ? (
          <EditionLogo
            edition={shared.edition}
            name={shared.name}
            className="w-48"
          />
        ) : (
          <CardTitle>{shared.name}</CardTitle>
        )}
        <QrSvg text={url} size={size} />
        <ShareLink url={url} title={shared.name} />
      </div>
    </Fullscreen>
  );
}

/**
 * Comparte el enlace con el menú del sistema (WhatsApp, Telegram…); donde no
 * lo hay (escritorio), lo copia y lo dice en el mismo botón.
 */
function ShareLink({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const m = t().sheet;
  const share = async () => {
    if (navigator.share) {
      await navigator.share({ title, url }).catch(() => {});
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <Button size="lg" variant="secondary" onClick={share}>
      {copied ? <Check /> : <Share2 />} {copied ? m.copied : m.shareLink}
    </Button>
  );
}

/** QR negro sobre blanco, con su margen, dibujado como un único trazado. */
function QrSvg({ text, size }: { text: string; size: number }) {
  const qr = useMemo(() => encode(text, { ecc: "M", border: 2 }), [text]);
  const path = qr.data
    .flatMap((row, y) =>
      row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")),
    )
    .join("");
  return (
    <svg
      role="img"
      aria-label={text}
      viewBox={`0 0 ${qr.size} ${qr.size}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      className="rounded-2xl"
    >
      <rect width={qr.size} height={qr.size} fill="white" />
      <path d={path} fill="black" />
    </svg>
  );
}

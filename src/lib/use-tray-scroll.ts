"use client";

import { useLayoutEffect, useRef, useState } from "react";

// Muelle con algo de rebote: al lanzar contra un extremo se pasa un poco y
// vuelve, como en iOS.
const STIFFNESS = 170;
const DAMPING = 20;
const MAX_VELOCITY = 1500; // px/s
const PROJECTION = 0.2; // s de inercia antes de encajar
/** Escritorio: duración del deslizamiento de una flecha o de la rueda. */
const GLIDE_MS = 220;
/** Escritorio: desplazamiento de rueda que avanza una ficha. */
const WHEEL_STEP = 40;

/**
 * Desplazamiento horizontal propio (con `transform`) para la bandeja: goma al
 * tirar más allá de los extremos, inercia, encaje a fichas enteras (`step`) y
 * rebote. Indica si queda contenido a cada lado.
 */
export function useTrayScroll(step: number, { bounce = true } = {}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const pos = useRef(0);
  const frame = useRef(0);
  const wheelTimer = useRef(0);
  // Escritorio: a dónde va el deslizamiento en curso y la rueda acumulada.
  const glideTarget = useRef<number | null>(null);
  const wheelAcc = useRef(0);
  const gesture = useRef<{
    start: number;
    samples: { t: number; x: number }[];
  } | null>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const lowest = () => {
    const v = viewportRef.current;
    const c = contentRef.current;
    return v && c ? Math.min(0, v.clientWidth - c.offsetWidth) : 0;
  };

  const apply = (x: number) => {
    pos.current = x;
    const c = contentRef.current;
    if (c) c.style.transform = `translate3d(${x}px,0,0)`;
    const left = x < -1;
    const right = x > lowest() + 1;
    setEdges((e) =>
      e.left === left && e.right === right ? e : { left, right },
    );
  };

  const stop = () => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    glideTarget.current = null;
  };

  /** Resistencia creciente al pasar de los extremos. */
  const rubber = (x: number) => {
    const lo = lowest();
    const dim = viewportRef.current?.clientWidth || 300;
    const damp = (d: number) => (1 - 1 / ((d * 0.55) / dim + 1)) * dim;
    if (x > 0) return damp(x);
    if (x < lo) return lo - damp(lo - x);
    return x;
  };

  /** Lleva la bandeja a la ficha entera más cercana con un muelle. */
  const settle = (velocity: number) => {
    stop();
    const lo = lowest();
    const projected = pos.current + velocity * PROJECTION;
    const target = Math.max(
      lo,
      Math.min(0, Math.round(projected / step) * step),
    );
    let x = pos.current;
    let v = velocity;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      // Sin rebote (escritorio): amortiguación crítica, llega sin pasarse.
      const damping = bounce ? DAMPING : 2 * Math.sqrt(STIFFNESS);
      v += (-STIFFNESS * (x - target) - damping * v) * dt;
      x += v * dt;
      if (Math.abs(v) < 4 && Math.abs(x - target) < 0.5) {
        frame.current = 0;
        apply(target);
        return;
      }
      apply(x);
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  };

  const begin = () => {
    stop();
    gesture.current = { start: pos.current, samples: [] };
  };

  const move = (dx: number) => {
    const g = gesture.current;
    if (!g) return;
    const raw = g.start + dx;
    const t = performance.now();
    g.samples = [...g.samples.filter((s) => t - s.t < 80), { t, x: raw }];
    apply(rubber(raw));
  };

  const end = () => {
    const g = gesture.current;
    gesture.current = null;
    if (!g) return;
    const [a] = g.samples;
    const b = g.samples[g.samples.length - 1];
    let v = 0;
    if (a && b && b.t > a.t && performance.now() - b.t < 100)
      v = ((b.x - a.x) / (b.t - a.t)) * 1000;
    settle(Math.max(-MAX_VELOCITY, Math.min(MAX_VELOCITY, v)));
  };

  /** Rueda o trackpad: desplaza y encaja al parar. */
  const wheel = (delta: number) => {
    stop();
    apply(Math.max(lowest(), Math.min(0, pos.current - delta)));
    clearTimeout(wheelTimer.current);
    wheelTimer.current = window.setTimeout(() => settle(0), 140);
  };

  /**
   * Escritorio: avanza `n` fichas (negativo, hacia atrás) deslizándose sin
   * rebote. Varias seguidas se suman al destino en curso.
   */
  const stepBy = (n: number) => {
    const lo = lowest();
    const base = glideTarget.current ?? Math.round(pos.current / step) * step;
    const target = Math.max(lo, Math.min(0, base - n * step));
    cancelAnimationFrame(frame.current);
    glideTarget.current = target;
    const from = pos.current;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / GLIDE_MS);
      const eased = 1 - (1 - t) ** 3;
      apply(from + (target - from) * eased);
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else {
        frame.current = 0;
        glideTarget.current = null;
      }
    };
    frame.current = requestAnimationFrame(tick);
  };

  /**
   * Escritorio: la rueda (vertical u horizontal) avanza ficha a ficha. Se
   * acumula para que un trackpad, con desplazamientos pequeños, también
   * avance en vez de volver a encajar donde estaba.
   */
  const wheelStep = (delta: number) => {
    wheelAcc.current += delta;
    while (Math.abs(wheelAcc.current) >= WHEEL_STEP) {
      const dir = Math.sign(wheelAcc.current);
      stepBy(dir);
      wheelAcc.current -= dir * WHEEL_STEP;
    }
    clearTimeout(wheelTimer.current);
    wheelTimer.current = window.setTimeout(() => (wheelAcc.current = 0), 200);
  };

  // Si cambia el contenido o el tamaño, no dejarla fuera de los límites.
  useLayoutEffect(() => {
    if (frame.current || gesture.current) return;
    apply(Math.max(lowest(), Math.min(0, pos.current)));
  });

  useLayoutEffect(
    () => () => {
      cancelAnimationFrame(frame.current);
      clearTimeout(wheelTimer.current);
    },
    [],
  );

  return {
    viewportRef,
    contentRef,
    edges,
    begin,
    move,
    end,
    wheel,
    wheelStep,
    stepBy,
  };
}

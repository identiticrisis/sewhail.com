"use client";

import { useRef } from "react";

const VIEW = "10 106 45 62";

// Each leaf is its own layer, hinged where it meets the stem.
const LEAVES = [
  { hinge: "46.7% 33.9%", d: "M31 127c-10-1-11-10-7-15 7 2 11 7 7 15Z", vein: "M25 116l6 9" },
  { hinge: "55.6% 45.2%", d: "M35 134c0-9 6-15 14-14 0 8-5 15-14 14Z", vein: "M34 133 42 122m3 2-8 8" },
  { hinge: "44.4% 54.8%", d: "M30 140c-10 1-16-5-15-12 8-2 15 3 15 12Z", vein: "M34 141 25 130m-6 2 9 6" },
];

// How far each leaf swings when brushed past, before it settles.
const SWING = [15, -19, 22];

export function RoomPlant({ ink }: { ink: string }) {
  const leaves = useRef<HTMLDivElement>(null);
  const pen = { filter: `url(#${ink})`, stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;

  function rustle(strength: number) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    leaves.current?.querySelectorAll<SVGElement>(".room-leaf-layer").forEach((leaf, i) => {
      // Already moving: let it settle rather than snapping back to the start.
      if (leaf.getAnimations().some((a) => a.id === "rustle")) return;
      const a = SWING[i] * strength;
      // Added on top of the ambient sway, so the two never fight.
      leaf.animate(
        [0, a, -a * 0.7, a * 0.42, -a * 0.22, a * 0.08, 0].map((deg) => ({ transform: `rotate(${deg}deg)`, easing: "cubic-bezier(0.37, 0, 0.63, 1)" })),
        { id: "rustle", duration: 1500 + i * 180, delay: i * 45, composite: "add" },
      );
    });
  }

  return (
    <div className="room-plant">
      <div ref={leaves} className="room-leaves" aria-hidden="true">
        <svg viewBox={VIEW} fill="none"><g {...pen}><path d="M33 147q2-17-2-25" /></g></svg>
        {LEAVES.map((leaf, i) => (
          <svg key={i} className="room-leaf-layer" style={{ transformOrigin: leaf.hinge }} viewBox={VIEW} fill="none"><g {...pen}>
            <path className="room-leaf" d={leaf.d} />
            <path d={leaf.vein} strokeOpacity="0.5" />
          </g></svg>
        ))}
      </div>
      <svg className="room-pot-layer" viewBox={VIEW} fill="none" aria-hidden="true"><g {...pen}>
        <path className="room-pot" d="m23 147 22-1-4 17q-8 3-14 0Z" />
        <path className="room-pot" d="m22 145 24-1v5l-24 1Z" />
        <path d="m29 154 1 6m8-7-1 6" opacity="0.35" />
      </g></svg>
      <button
        type="button"
        className="room-plant-button"
        aria-label="Rustle the plant"
        onPointerEnter={(event) => { if (event.pointerType === "mouse") rustle(0.45); }}
        onClick={() => rustle(1)}
      />
    </div>
  );
}

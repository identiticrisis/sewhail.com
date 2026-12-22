"use client";

import { useEffect, useRef, useState } from "react";

const DESK = "75 87 175 115";

// A part is either a limb (a line `w` thick) or, without `w`, a filled shape.
type Part = { d: string; w?: number };
type Drawing = { parts: Part[]; head: [number, number]; marks: string };

// Four drawings of a gallop, facing right, paws on y = 32: gather, push, stretch, land.
const GALLOP: Drawing[] = [
  {
    head: [44, 13],
    marks: "M25 10.5l.6 3M29 10l.3 3",
    parts: [
      { d: "M18 17Q10 15 6 8", w: 2.4 },
      { d: "M21 19Q27 22 32 28", w: 3 },
      { d: "M36 19Q33 25 26 28.5", w: 2.8 },
      { d: "M20 18Q29 10 38 17", w: 9 },
      { d: "M20 20Q24 25 29 30", w: 3.4 },
      { d: "M37 19Q36 26 31 30", w: 3 },
    ],
  },
  {
    head: [46, 10],
    marks: "M25 12.5l.6 3M29 11.7l.4 3",
    parts: [
      { d: "M17 18Q9 19 3 14", w: 2.4 },
      { d: "M19 20Q18 25 13 31", w: 3 },
      { d: "M38 17Q44 20 48 24", w: 2.8 },
      { d: "M19 18.5Q29 14 39 15", w: 8.6 },
      { d: "M18 20Q14 25 9 31", w: 3.4 },
      { d: "M39 17Q46 18 51 22", w: 3 },
    ],
  },
  {
    head: [48, 11],
    marks: "M25 12.5l.6 3M29 12.5l.4 3",
    parts: [
      { d: "M16 15Q8 14 1 17", w: 2.4 },
      { d: "M18 17Q11 20 5 26", w: 3 },
      { d: "M39 17Q46 21 52 25", w: 2.8 },
      { d: "M18 16.5Q29 18 40 15.5", w: 8.2 },
      { d: "M17 17Q9 19 1 23", w: 3.4 },
      { d: "M40 17Q48 18 56 21", w: 3 },
    ],
  },
  {
    head: [46, 14],
    marks: "M25 11l.6 3M29 11.5l.4 3",
    parts: [
      { d: "M17 14Q10 10 4 11", w: 2.4 },
      { d: "M19 17Q17 23 22 27", w: 3 },
      { d: "M38 19Q42 25 46 30", w: 2.8 },
      { d: "M19 15.5Q29 13 39 18", w: 8.8 },
      { d: "M18 17Q12 22 15 27", w: 3.4 },
      { d: "M38 20Q40 26 41 31", w: 3 },
    ],
  },
];

const SITTING: Drawing = {
  head: [32, 9.5],
  marks: "M20 18l3 .8M19 22l3 .6",
  parts: [
    { d: "M19 30.5Q9 32.5 8 26.5", w: 2.6 },
    { d: "M15 31.5C13 22 20 14.5 28 13.5Q35 14 34.5 22L34 31.5Z" },
    { d: "M33 20L34 30.5", w: 3 },
  ],
};

const HEAD = "M-4.6 1L-4.4-6.6L-1.2-4.4H1.8L4.8-6.8L5.2 1Q5.4 5-.2 5.2Q-4.8 5-4.6 1Z";

// Ink underneath, colour on top: overlapping limbs merge into one outlined cat.
function DrawnCat({ parts, head, marks }: Drawing) {
  const all = [...parts, { d: HEAD, at: head }] as (Part & { at?: [number, number] })[];
  const place = (at?: [number, number]) => (at ? `translate(${at[0]} ${at[1]}) scale(1.14)` : undefined);
  return (
    <>
      {/* Invisible: gives the pencil filter room, as its box ignores line width. */}
      <path d="M-8-6H66V38H-8Z" />
      {all.map((p, i) => (
        <path key={i} className={p.w ? "cat-limb-ink" : "cat-shape-ink"} d={p.d} strokeWidth={(p.w ?? 0) + 2} transform={place(p.at)} />
      ))}
      {all.map((p, i) => (
        <path key={i} className={p.w ? "cat-limb" : "cat-shape"} d={p.d} strokeWidth={p.w} transform={place(p.at)} />
      ))}
      <path className="cat-marks" d={marks} />
      <g className="cat-face" transform={place(head)}>
        <circle cx="0.2" cy="-0.2" r="0.75" /><circle cx="3.3" cy="-0.2" r="0.75" />
      </g>
    </>
  );
}

type Pose = "asleep" | "alert" | "run" | "sit";

export function RoomCat({ ink }: { ink: string }) {
  const [pose, setPose] = useState<Pose>("asleep");
  const runner = useRef<SVGSVGElement>(null);
  const busy = useRef(false);
  const timers = useRef(new Set<number>());
  const nap = useRef(0);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);

  function later(ms: number, then: () => void) {
    const timer = window.setTimeout(() => { timers.current.delete(timer); then(); }, ms);
    timers.current.add(timer);
    return timer;
  }

  function sitThenSleep() {
    busy.current = false;
    setPose("sit");
    nap.current = later(3600, () => setPose("asleep"));
  }

  function startle() {
    const el = runner.current;
    if (busy.current || !el) return;
    window.clearTimeout(nap.current);
    // Without motion the cat simply sits up for a while.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return sitThenSleep();
    busy.current = true;
    setPose("alert");
    later(pose === "sit" ? 90 : 300, () => {
      setPose("run");
      const box = el.getBoundingClientRect();
      const cat = box.left + box.width * 0.46;
      const margin = box.width * 0.2;
      const right = window.innerWidth - cat + margin;
      const left = -(cat + margin);
      const pace = (distance: number) => Math.min(1700, Math.max(750, Math.abs(distance) / 0.55));
      const out = el.animate(
        [{ transform: "translateX(0)" }, { transform: `translateX(${right}px)` }],
        { duration: pace(right), easing: "cubic-bezier(0.45, 0.1, 0.8, 0.75)", fill: "forwards" },
      );
      out.onfinish = () => later(650, () => {
        const back = el.animate(
          [{ transform: `translateX(${left}px)` }, { transform: "translateX(0)" }],
          { duration: pace(left) * 1.15, easing: "cubic-bezier(0.25, 0.4, 0.55, 1)" },
        );
        out.cancel();
        back.onfinish = sitThenSleep;
      });
    });
  }

  const filter = `url(#${ink})`;
  const stroke = { stroke: "currentColor", strokeWidth: 1.3, strokeLinecap: "round", strokeLinejoin: "round" } as const;

  return (
    <div className="room-cat-spot" data-pose={pose}>
      <div className="room-cat-sleeping" aria-hidden="true">
        <svg className="cat-sleep-body" viewBox={DESK} fill="none"><g {...stroke} filter={filter}>
          <path className="room-cat" d="M133 193c-2-8 8-13 19-10 9 1 17 6 14 11-9 4-26 4-33-1Z" />
          <path d="M150 185l2 2m-7-3 2 2" />
        </g></svg>
        <svg className="cat-sleep-tail" viewBox={DESK} fill="none"><g {...stroke} filter={filter}>
          <path d="M136 187c-8 5-4 10 5 9 7 0 9-5 4-6-4-2-6 1-4 3" />
        </g></svg>
        <svg className="cat-sleep-head" viewBox={DESK} fill="none"><g {...stroke} filter={filter}>
          <path className="room-cat" d="m159 187 1-6 5 4 6-3 1 6q5 7-3 8-11 1-10-9Z" />
          <path className="cat-eyes-closed" d="m162 189 3 1m3-1 3-1" />
          <g className="cat-eyes-open" fill="currentColor" stroke="none"><circle cx="163.6" cy="189" r="0.8" /><circle cx="169.4" cy="188.4" r="0.8" /></g>
          <path d="m165 193h3" />
        </g></svg>
      </div>
      <svg ref={runner} className="room-cat-runner" viewBox={DESK} fill="none" aria-hidden="true">
        <g transform="translate(131 171.2) scale(0.78)">
          {GALLOP.map((drawing, i) => (
            <g key={i} className="cat-frame" filter={filter} style={{ animationDelay: `${i * 85 - 340}ms` }}><DrawnCat {...drawing} /></g>
          ))}
          <g className="cat-sitting" filter={filter}><DrawnCat {...SITTING} /></g>
        </g>
      </svg>
      <button type="button" className="room-cat-button" aria-label="Wake the cat" onClick={startle} />
    </div>
  );
}

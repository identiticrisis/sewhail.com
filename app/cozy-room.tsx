"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { RoomCat } from "./room-cat";
import { CanalView, Curtains, WindowFrame } from "./canal-view";
import {
  AMSTERDAM_WEATHER_URL,
  parseWeather,
  temperatureFeel,
  weatherCondition,
  weatherPreview,
  type Weather,
} from "@/lib/amsterdam-weather";

// Deterministic scatter so server and client render the same drops.
function scatter(count: number, seed: number) {
  let s = seed;
  const next = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  return Array.from({ length: count }, () => ({ x: next(), y: next(), t: next(), d: next() }));
}

const RAIN = scatter(26, 7);
const SNOW = scatter(22, 13);
const FROST_CORNERS = [
  { x: 61, y: 29, sx: 1, sy: 1 },
  { x: 194, y: 29, sx: -1, sy: 1 },
  { x: 61, y: 142, sx: 1, sy: -1 },
  { x: 194, y: 142, sx: -1, sy: -1 },
];

// After dark in Amsterdam the lamp starts on. The theme script sets the flag.
function subscribeEvening(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-evening"] });
  return () => observer.disconnect();
}
const isEvening = () => document.documentElement.dataset.evening === "true";

// One weather lookup is shared by every visit for ten minutes.
const WEATHER_CACHE = "amsterdam-weather";
const WEATHER_TTL = 600000;

function readCachedWeather(): Weather | null {
  try {
    const raw = localStorage.getItem(WEATHER_CACHE);
    if (!raw) return null;
    const { at, data } = JSON.parse(raw) as { at: number; data: unknown };
    return Date.now() - at < WEATHER_TTL ? parseWeather(data) : null;
  } catch {
    return null;
  }
}

function cacheWeather(data: unknown) {
  try {
    localStorage.setItem(WEATHER_CACHE, JSON.stringify({ at: Date.now(), data }));
  } catch {}
}

const timing = (duration: number, offset: number): CSSProperties => ({
  animationDuration: `${duration.toFixed(2)}s`,
  animationDelay: `${(-offset * duration).toFixed(2)}s`,
});


export function CozyRoom() {
  const [open, setOpen] = useState(false);
  // null until first touched, so the switch-off fade never plays on load.
  const [lit, setLit] = useState<boolean | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const evening = useSyncExternalStore(subscribeEvening, isEvening, () => false);
  const lampOn = lit ?? evening;
  const [weather, setWeather] = useState<Weather | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const id = useId();
  const clipId = `${id}-glass`;
  const skyId = `${id}-sky`;
  const sunId = `${id}-sun`;
  const inkId = `${id}-ink`;
  const deskInkId = `${id}-desk-ink`;
  const glowId = `${id}-glow`;
  const washId = `${id}-wash`;
  const fogId = `${id}-fog`;
  const captionId = `${id}-weather`;

  // First visit only: the outlines ink in top to bottom, then the washes come up.
  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      if (localStorage.getItem("room-inked")) return;
    } catch {
      return;
    }
    const box = root.getBoundingClientRect();
    const skip = ".room-weather-art, .room-curtain-open, .room-daylight, .room-lamplight, .room-air, .room-contact-shadows, .room-frost, .room-glass-reflection, .room-cat-runner";
    const lines = [...root.querySelectorAll<SVGGeometryElement>("svg path, svg circle, svg ellipse")]
      .filter((el) => !el.closest(skip) && getComputedStyle(el).stroke !== "none");
    root.dataset.inking = "true";
    const animations = lines.flatMap((el) => {
      const ctm = el.getScreenCTM();
      // Mirrored drawings (the right curtain) report a negative scale.
      const scale = ctm ? Math.hypot(ctm.a, ctm.b) : 1;
      const length = el.getTotalLength() * scale + 2;
      if (!Number.isFinite(length) || length <= 2) return [];
      const depth = (el.getBoundingClientRect().top - box.top) / Math.max(box.height, 1);
      el.style.strokeDasharray = `${length} ${length}`;
      const animation = el.animate(
        [{ strokeDashoffset: length }, { strokeDashoffset: 0 }],
        { duration: 700 + Math.min(length, 300), delay: 250 + depth * 650, easing: "cubic-bezier(0.37, 0, 0.63, 1)", fill: "backwards" },
      );
      animation.finished.then(() => { el.style.strokeDasharray = ""; }, () => {});
      return [animation];
    });
    const washes = window.setTimeout(() => {
      delete root.dataset.inking;
      try { localStorage.setItem("room-inked", "1"); } catch {}
    }, 1150);
    return () => {
      window.clearTimeout(washes);
      animations.forEach((animation) => animation.cancel());
      lines.forEach((el) => { el.style.strokeDasharray = ""; });
      delete root.dataset.inking;
    };
  }, []);

  // Fetch before the window opens so the sky is ready the moment it does.
  useEffect(() => {
    const preview = weatherPreview(window.location.search);
    let controller: AbortController | undefined;
    let active = true;
    async function refresh() {
      controller?.abort();
      const request = new AbortController();
      controller = request;
      const timeout = window.setTimeout(() => request.abort(), 12000);
      try {
        if (preview) {
          await Promise.resolve();
          if (active) setWeather(preview);
          return;
        }
        const cached = readCachedWeather();
        if (cached) {
          await Promise.resolve();
          if (active) { setWeather(cached); setFailed(false); }
          return;
        }
        const response = await fetch(AMSTERDAM_WEATHER_URL, { signal: request.signal });
        if (!response.ok) throw new Error("Weather unavailable");
        const data = await response.json();
        const next = parseWeather(data);
        cacheWeather(data);
        if (active) { setWeather(next); setFailed(false); }
      } catch {
        if (active) { setWeather(null); setFailed(true); }
      } finally {
        window.clearTimeout(timeout);
      }
    }
    void refresh();
    const interval = window.setInterval(refresh, 600000);
    return () => { active = false; controller?.abort(); window.clearInterval(interval); };
  }, [attempt]);

  const condition = weather ? weatherCondition(weather.code) : null;
  const kind = condition && condition.kind !== "unknown" ? condition.kind : undefined;
  const wet = kind === "rain" || kind === "storm";
  const snowy = kind === "snow";
  const cloudy = kind !== undefined && kind !== "clear";
  const sunny = weather?.isDay && (kind === "clear" || weather.code === 2);
  const feel = weather ? temperatureFeel(weather.temperature) : undefined;
  const frosty = feel === "freezing" || feel === "cold";
  const wind = weather ? weather.wind >= 20 ? "windy" : weather.wind >= 8 ? "breezy" : "calm" : undefined;
  const fair = kind === "clear" || kind === "cloudy";
  const night = weather ? !weather.isDay : false;
  const scene = {
    passersby: fair,
    ducks: kind !== undefined && kind !== "storm",
    gulls: fair && !night,
    smoke: frosty,
    leaves: wind !== undefined && wind !== "calm" && !snowy,
    night,
  };

  return (
    <div
      ref={rootRef}
      className="cozy-room"
      data-open={open}
      data-lit={lit === null ? (evening ? "auto" : undefined) : String(lit)}
      data-weather={kind}
      data-feel={feel}
      data-wind={wind}
      data-night={weather ? !weather.isDay : undefined}
    >
      <div className="room-stage">
        <div className="room-window">
          <div className="room-drawing">
            <svg viewBox="35 7 185 160" fill="none" aria-hidden="true">
              <defs>
                <clipPath id={clipId}><rect x="61" y="29" width="133" height="113" rx="2" /></clipPath>
                <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" className="room-sky-top" />
                  <stop offset="1" className="room-sky-bottom" />
                </linearGradient>
                <radialGradient id={sunId}>
                  <stop offset="0" className="room-sun-glow-core" />
                  <stop offset="1" className="room-sun-glow-edge" />
                </radialGradient>
                {/* Pencil on paper: a hand's wobble, then grain that breaks the line up. */}
                <filter id={inkId} x="-3%" y="-3%" width="106%" height="106%">
                  <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="3" result="warp" />
                  <feDisplacementMap in="SourceGraphic" in2="warp" scale="1.6" xChannelSelector="R" yChannelSelector="G" result="wobble" />
                  <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="5" result="grain" />
                  <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.75 1.22" result="tooth" />
                  <feComposite in="wobble" in2="tooth" operator="in" />
                </filter>
                {/* Mottles the sky like a watercolour wash on paper. */}
                <filter id={washId} x="0" y="0" width="100%" height="100%">
                  <feTurbulence type="fractalNoise" baseFrequency="0.035 0.08" numOctaves="3" seed="8" result="noise" />
                  <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.55 0.6" result="grain" />
                  <feComposite in="SourceGraphic" in2="grain" operator="in" />
                </filter>
                <filter id={fogId} x="-20%" y="-50%" width="140%" height="200%">
                  <feGaussianBlur stdDeviation="2.2" />
                </filter>
              </defs>
              <g stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
                <g filter={`url(#${inkId})`}>
                  <path d="M51 20h153v129H51Zm0 0 6 6m147-6-6 6M51 149l6-6m147 6-6-6" strokeOpacity="0.4" />
                  <path className="room-window-surround" d="M57 26q70-1 141 0v117q-70 1-141 0Z" />
                  <path d="M60 29h135v112H60Z" strokeOpacity="0.45" />
                </g>
                <g clipPath={`url(#${clipId})`}>
                  <rect className="room-sky" x="61" y="29" width="133" height="113" stroke="none" fill={`url(#${skyId})`} filter={`url(#${washId})`} />
                  <g className="room-weather-art">
                    {kind === "storm" && <rect className="room-lightning" x="61" y="29" width="133" height="113" stroke="none" />}
                    {sunny && <g className="room-sun">
                      <circle cx="166" cy="41" r="20" fill={`url(#${sunId})`} stroke="none" />
                      <circle className="room-sun-disc" cx="166" cy="41" r="6.5" />
                    </g>}
                    {weather && !weather.isDay && <g>
                      {!cloudy && <g className="room-stars" fill="currentColor" stroke="none">
                        <circle cx="89" cy="39" r="0.8" /><circle cx="127" cy="51" r="0.6" /><circle cx="145" cy="33" r="0.7" />
                        <circle cx="108" cy="61" r="0.5" /><circle cx="76" cy="55" r="0.6" /><circle cx="184" cy="66" r="0.5" />
                      </g>}
                      <path className="room-moon" d="M167 40c-10-1-16 12-7 18 5 4 12 1 14-3-9 3-15-8-7-15Z" />
                    </g>}
                    {cloudy && <g className="room-clouds">
                      {[
                        { y: 0, d: 46, o: 0.1, far: false },
                        { y: 14, d: 67, o: 0.55, far: true },
                        { y: -6, d: 83, o: 0.8, far: true },
                      ].map((c, i) => (
                        <g key={i} className={`room-cloud-track${c.far ? " room-cloud-far" : ""}`} style={timing(c.d, c.o)}>
                          <g className="room-cloud-bob" style={timing(9 + i * 2.7, c.o)}>
                            {[0, -133].map((dx) => (
                              <path key={dx} className="room-cloud" transform={`translate(${dx + i * 31} ${c.y})`} d="M76 61c-10-1-9-14 1-15 2-11 18-12 22-2 10-6 20 3 17 11 8-1 10 8 2 9-13 1-27-2-42-3Z" />
                            ))}
                          </g>
                        </g>
                      ))}
                    </g>}
                    <CanalView ink={inkId} scene={scene} />
                    {wet && <g className="room-rain">
                      {RAIN.map((p, i) => {
                        const x = 58 + p.x * 142;
                        const len = 5 + p.d * 5;
                        return <path key={i} d={`M${x.toFixed(1)} ${(26 + p.y * 30).toFixed(1)}l-1.6 ${len.toFixed(1)}`} style={timing(0.75 + p.d * 0.55, p.t)} strokeOpacity={0.45 + p.d * 0.5} />;
                      })}
                      <g className="room-puddle">
                        {[0, 1, 2].map((i) => <ellipse key={i} cx={84 + i * 41} cy={134 + i * 2.5} rx="3.5" ry="0.8" style={timing(2.1 + i * 0.5, i * 0.37)} />)}
                      </g>
                    </g>}
                    {snowy && <g className="room-snow">
                      {SNOW.map((p, i) => (
                        <g key={i} className="room-flake-fall" style={timing(7 + p.d * 6, p.t)}>
                          <circle className="room-flake" cx={(60 + p.x * 136).toFixed(1)} cy={(26 + p.y * 12).toFixed(1)} r={(0.7 + p.d * 0.9).toFixed(2)} style={timing(2.6 + p.x * 2.2, p.y)} />
                        </g>
                      ))}
                    </g>}
                    {kind === "fog" && <g className="room-fog" filter={`url(#${fogId})`} stroke="none">
                      <rect className="room-fog-band" x="40" y="86" width="150" height="9" rx="4.5" style={timing(23, 0.1)} />
                      <rect className="room-fog-band" x="70" y="104" width="150" height="11" rx="5.5" style={timing(31, 0.6)} />
                      <rect className="room-fog-band" x="45" y="123" width="160" height="10" rx="5" style={timing(27, 0.35)} />
                    </g>}
                    {wind === "windy" && <g className="room-wind" strokeOpacity="0.5">
                      <path d="M78 82h35q8 0 6-6" style={timing(5.3, 0.2)} />
                      <path d="M140 95h34q9 0 7-6" style={timing(6.7, 0.65)} />
                    </g>}
                  </g>
                </g>
                <g filter={`url(#${inkId})`}><WindowFrame /></g>
                {frosty && <g className="room-frost" stroke="none">
                  {FROST_CORNERS.map((c, i) => (
                    <g key={i} transform={`translate(${c.x} ${c.y}) scale(${c.sx} ${c.sy})`}>
                      <path d="M0 0h22c-6 2-12 3-15 7-3 4-4 9-7 15Z" className="room-frost-veil" />
                      <path d="M1 1l10 10m-4-4 5-1m-5 1 1 5m6-2 4-1m-4 1 1 4M3 1l2 6M1 3l6 2" className="room-frost-crystals" fill="none" />
                    </g>
                  ))}
                  <path className="room-frost-veil" d="M61 142v-6q6-3 11-1t10-2 12 1 9-2 13 2 11-1 10-2 12 2 9-1 11 1 13-2 12 1v10Z" />
                  <path className="room-frost-crystals" d="M70 141l-2-4m2 4 3-3m14 3-1-5m1 5 4-3m16 3-3-4m22 4 1-5m-1 5-4-3m19 3 2-4m15 4-1-5m1 5 3-3m14 3-2-4" fill="none" />
                </g>}
                <g className="room-glass-reflection" stroke="none" fill="currentColor">
                  <path d="m68 35 18 1-18 38Zm15 0h7l-22 49v-8Zm51 1h17l-17 37Z" />
                </g>
                <g filter={`url(#${inkId})`}>
                  <path className="room-sill" d="m51 147 153 1 6 5q-81 2-164 0Z" />
                  <path d="m46 153 1 3q81 2 162 0l1-3" strokeOpacity="0.55" />
                  {/* A small painted cornice; the curtains hang inside the frame below it. */}
                  <path className="room-sill" d="M49.5 20.5 46 14.5q81-1.6 163 0l-3.5 6Z" />
                  <path d="M48 17.6q80-1.4 159 0" strokeOpacity="0.45" />
                </g>
              </g>
            </svg>
            <Curtains ink={inkId} />
            <button type="button" className="room-window-button" aria-label={open ? "Close the window" : "Open the window to see the weather in Amsterdam"} aria-expanded={open} aria-controls={captionId} onClick={() => setOpen(!open)} />
          </div>
        </div>
        <div className="room-desk">
          {/* The floor the desk stands on, drawn across the whole page. */}
          <svg className="room-floor" viewBox="0 0 400 4" preserveAspectRatio="none" fill="none" aria-hidden="true">
            <path d="M0 2.2Q34 1.5 71 2T148 1.8 214 2.3 291 1.7 352 2.2 400 1.9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
          <svg viewBox="75 87 175 115" fill="none" aria-hidden="true">
            <defs>
              <filter id={deskInkId} x="-3%" y="-3%" width="106%" height="106%">
                <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="11" result="warp" />
                <feDisplacementMap in="SourceGraphic" in2="warp" scale="1.5" xChannelSelector="R" yChannelSelector="G" result="wobble" />
                <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="2" result="grain" />
                <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -0.75 1.22" result="tooth" />
                <feComposite in="wobble" in2="tooth" operator="in" />
              </filter>
              <filter id={glowId} x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3.5" />
              </filter>
            </defs>
            <g stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" filter={`url(#${deskInkId})`}>
              <g className="room-daylight" stroke="none" filter={`url(#${glowId})`}>
                <path d="M153 89h43l37 108H96Z" />
                <path d="m153 89 17 108m8-108 29 108M130 144h84" fill="none" stroke="var(--background)" strokeWidth="2" />
              </g>
              <ellipse cx="159" cy="197" rx="77" ry="3" fill="currentColor" fillOpacity="0.045" stroke="none" />
              <g className="room-contact-shadows" fill="currentColor" fillOpacity="0.1" stroke="none">
                <ellipse cx="95" cy="197" rx="6" ry="1.2" />
                <ellipse cx="230" cy="197" rx="6" ry="1.2" />
                <ellipse cx="119" cy="197" rx="16" ry="1.5" />
              </g>
              <g className="room-chair">
                <path className="room-chair-wood" d="M112 148q10-3 21 0l-1 34-19 1Z" />
                <path d="m116 152 13-1m-13 8 13-1m-12-5 1 24m8-25-1 25" strokeOpacity="0.55" />
                <path className="room-chair-wood" d="m112 179 18-1 5 5-21 2-6-3Z" />
                <path d="m114 185-4 12m20-13 4 13m-17-12-1 9m12-10 2 10m-17-3 19-1" />
              </g>
              <path className="room-table" d="m98 163 117-1q4 0 7 2l16 7q3 3-2 4-75 2-150 0-4-1 0-4Z" />
              <path d="m88 176 1 4q71 2 145-1l1-3M94 181l-2 16m9-16-2 16m126-17 2 17m5-17 2 17" />
              <path d="m168 170 15-1m5 0h7" opacity="0.35" />
              <g className="room-contact-shadows" fill="currentColor" fillOpacity="0.09" stroke="none">
                <ellipse cx="98" cy="168" rx="9" ry="1.4" />
                <ellipse cx="121" cy="168" rx="19" ry="1.4" />
                <ellipse cx="149" cy="164" rx="9" ry="1.3" />
                <ellipse cx="200" cy="167" rx="17" ry="1.3" />
              </g>
              <path className="room-book" d="m103 158 26-2q2 0 3 2l7 5-29 3Z" />
              <path className="room-cup" d="m105 160 5 6 28-3v4l-28 3-5-6Z" />
              <path d="m110 166 28-3m-27 5 23-2m-27-7 5 4m17-6 5 4" opacity="0.6" />
              <path className="room-book" d="m118 166 1 5 2-1 2 1-1-6Z" />
              <path className="room-cup" d="M155 153c9-3 11 7 0 7m-13-8 1 10q5 4 11 0l2-10" />
              <ellipse className="room-cup" cx="149" cy="152" rx="7" ry="2.5" />
              <g className="room-lamplight" stroke="none" filter={`url(#${glowId})`}><path d="m175 119 21-7 22 51q-32 7-67 2Z" /><ellipse cx="183" cy="164" rx="34" ry="3" /></g>
              <path d="M210 165q9 2 9 7 0 7 10 6" opacity="0.65" />
              <path className="room-lamp-base" d="M185 166q1-5 8-6h13q8 0 9 5-14 4-30 1Z" />
              <path d="m199 160 1-22 18-22-25-20m9 64 1-21 18-23-26-22" />
              <circle cx="219" cy="116" r="3.5" className="room-lamp-base" />
              <circle cx="219" cy="116" r="0.8" fill="currentColor" stroke="none" />
              <path className="room-lamp-shade" d="m182 98 10-5q2-1 3 2l6 18q-12 7-29 10l8-22q0-2 2-3Z" />
              <path d="M173 121q14-2 27-8m-14-13-5 13" opacity="0.65" />
              <g className="room-lamp-cord"><g className="room-cord-swing"><path d="M197 120q-1 7 0 12" /><path d="M197 132q3 2 0 5-3-2 0-5Z" /></g></g>
              <ellipse cx="153" cy="195" rx="31" ry="3.2" fill="currentColor" fillOpacity="0.04" strokeOpacity="0.2" />
            </g>
          </svg>
          {/* Everything that floats: its own layer, outside the pencil filter. */}
          <svg className="room-air" viewBox="75 87 175 115" fill="none" aria-hidden="true">
            <g className="room-steam" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
              <path className="room-steam-wisp" d="M146 147q-3-3 0-6t0-6" />
              <path className="room-steam-wisp" d="M152 147q3-3 0-6t0-6" />
            </g>
            {evening && lampOn && <g className="room-moth" transform="translate(186 128)">
              <g className="room-moth-x"><g className="room-moth-y"><g className="room-moth-wings">
                <path d="M0 0Q-3.4-3.4-3.8-.4-3 1.8 0 .6ZM0 0Q3.4-3.4 3.8-.4 3 1.8 0 .6Z" />
              </g></g></g>
            </g>}
          </svg>
          <div className="room-plant" aria-hidden="true">
            <svg className="room-leaves" viewBox="10 106 45 62" fill="none">
              <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" filter={`url(#${deskInkId})`}>
                <path d="M33 147q2-17-2-25m3 18-9-10m9 2 8-10" />
                <path className="room-leaf room-leaf-a" d="M31 127c-10-1-11-10-7-15 7 2 11 7 7 15Z" />
                <path className="room-leaf room-leaf-b" d="M35 134c0-9 6-15 14-14 0 8-5 15-14 14Z" />
                <path className="room-leaf room-leaf-c" d="M30 140c-10 1-16-5-15-12 8-2 15 3 15 12Z" />
                <path d="m25 116 6 9m14-1-8 8m-18 0 9 6" opacity="0.45" />
              </g>
            </svg>
            <svg viewBox="10 106 45 62" fill="none">
              <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" filter={`url(#${deskInkId})`}>
                <path className="room-pot" d="m23 147 22-1-4 17q-8 3-14 0Z" />
                <path className="room-pot" d="m22 145 24-1v5l-24 1Z" />
                <path d="m29 154 1 6m8-7-1 6" opacity="0.35" />
              </g>
            </svg>
          </div>
          <RoomCat ink={deskInkId} />
          <button type="button" className="room-lamp-button" aria-label="Reading lamp" aria-pressed={lampOn} onClick={() => setLit(!lampOn)} title={lampOn ? "Turn off the lamp" : "Turn on the lamp"} />
        </div>
        <div className="room-caption">
          {!open && <p className="room-hint" aria-hidden="true">open the window</p>}
          <div id={captionId} className="room-weather-caption" hidden={!open}>
            <p className="room-weather-summary" role="status" aria-live="polite">
              {failed ? "the sky is hiding right now." : weather && condition ? (
                <>
                  <span className="room-temperature">{Math.round(weather.temperature)}°</span>
                  {`, ${condition.label} and ${feel} in amsterdam right now`}
                  {wind === "windy" ? ", and windy" : ""}
                </>
              ) : "checking the sky…"}
            </p>
            {weather && !failed && <p className="room-weather-detail">
              {Math.round(weather.wind)} km/h wind · <time dateTime={weather.time}>{weather.time.slice(11, 16)}</time> local time ·{" "}
              <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" aria-label="Weather data from Open-Meteo">open-meteo</a>
            </p>}
            {failed && <button className="room-retry" type="button" onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>try again</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

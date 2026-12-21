"use client";

import { useEffect, useId, useState, type CSSProperties } from "react";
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

const timing = (duration: number, offset: number): CSSProperties => ({
  animationDuration: `${duration.toFixed(2)}s`,
  animationDelay: `${(-offset * duration).toFixed(2)}s`,
});

// A curtain is a row of folds. Opening pulls the inner fold first and the rest
// bunch up behind it toward the wall, the way fabric gathers on a rod.
const FOLD_WIDTHS = [13.6, 11.4, 14.8, 12.1, 14.2, 11.9];
const CURTAIN_EDGE = 124.6; // stops short of the middle so a sliver of sky shows
const FOLDS = (() => {
  const total = FOLD_WIDTHS.reduce((sum, w) => sum + w, 0);
  const k = (CURTAIN_EDGE - 49) / total;
  let x = 49;
  return FOLD_WIDTHS.map((w, i) => {
    const a = x;
    const b = x + w * k + 1.4;
    x += w * k;
    const m = (a + b) / 2;
    const hem = 140.5 + [1.2, 0, 2.1, 0.6, 1.6, 0.2][i];
    const lag = [130, 115, 95, 70, 40, 0][i];
    return {
      d: `M${a.toFixed(1)} 21C${(a - 0.9).toFixed(1)} 58 ${(a + 1.6).toFixed(1)} 102 ${(a + 0.5).toFixed(1)} ${hem}Q${m.toFixed(1)} ${(hem + 4.5).toFixed(1)} ${b.toFixed(1)} ${(hem - 0.8).toFixed(1)}C${(b + 1).toFixed(1)} 100 ${(b - 1.2).toFixed(1)} 60 ${b.toFixed(1)} 21Q${m.toFixed(1)} 18.4 ${a.toFixed(1)} 21Z`,
      valley: `M${(m + 1.4).toFixed(1)} 26C${(m - 0.8).toFixed(1)} 64 ${(m + 1.8).toFixed(1)} 104 ${(m + 0.3).toFixed(1)} ${(hem + 1.2).toFixed(1)}`,
      ring: a + 2,
      style: { "--gather": `${(49 + i * 2.7 - a).toFixed(1)}px`, "--lag": `${lag}ms` } as CSSProperties,
    };
  });
})();

function Curtain({ side, cloth }: { side: "left" | "right"; cloth: string }) {
  return (
    <g className={`room-curtain room-curtain-${side}`}>
      <g className="room-curtain-fabric"><g className="room-curtain-sway">
        {FOLDS.map((fold, i) => (
          <g key={i} className="room-fold" style={fold.style}>
            <path className="room-fold-cloth" d={fold.d} fill={`url(#${cloth})`} />
            <path className="room-fold-valley" d={fold.valley} fill="none" />
            <circle cx={fold.ring} cy="19.2" r="1.4" fill="none" strokeOpacity="0.7" />
          </g>
        ))}
      </g></g>
    </g>
  );
}

export function CozyRoom() {
  const [open, setOpen] = useState(false);
  const [lit, setLit] = useState(false);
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
  const clothId = `${id}-cloth`;
  const washId = `${id}-wash`;
  const fogId = `${id}-fog`;
  const captionId = `${id}-weather`;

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
        const response = await fetch(AMSTERDAM_WEATHER_URL, { signal: request.signal });
        if (!response.ok) throw new Error("Weather unavailable");
        const next = parseWeather(await response.json());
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

  return (
    <div
      className="cozy-room"
      data-open={open}
      data-lit={lit}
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
                {/* Each fold is lit like a soft cylinder: shadowed edge, light crown. */}
                <linearGradient id={clothId} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" className="room-cloth-deep" />
                  <stop offset="0.42" className="room-cloth-light" />
                  <stop offset="1" className="room-cloth-mid" />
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
                  <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.35" result="tooth" />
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
              <g stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" filter={`url(#${inkId})`}>
                <g>
                  <path d="M51 20h153v129H51Zm0 0 6 6m147-6-6 6M51 149l6-6m147 6-6-6" strokeOpacity="0.4" />
                  <path className="room-window-surround" d="M57 26q70-1 141 0v117q-70 1-141 0Z" />
                  <path d="M60 29h135v112H60Z" strokeOpacity="0.45" />
                </g>
                <g clipPath={`url(#${clipId})`}>
                  <rect className="room-sky" x="61" y="29" width="133" height="113" stroke="none" fill={`url(#${skyId})`} filter={`url(#${washId})`} />
                  <g className="room-weather-art">
                    {kind === "storm" && <rect className="room-lightning" x="61" y="29" width="133" height="113" stroke="none" />}
                    {sunny && <g className="room-sun">
                      <circle className="room-sun-glow" cx="164" cy="50" r="24" fill={`url(#${sunId})`} stroke="none" />
                      <circle className="room-sun-disc" cx="164" cy="50" r="8" />
                      <path className="room-sun-rays" d="m164 36 0-4m10 8 3-2m1 9h4m-8 10 2 3m-12 1v3m-10-6-3 2m-2-10h-4m7-9-2-3" fill="none" />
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
                    <g className="room-distant-houses" strokeOpacity="0.3">
                      <path d="M59 121V98l10-7 10 7v23m0 0V91l12-10 12 10v30m0 0V99h19v22m0 0V94l12-8 11 8v27m0 0V88h15v33m0 0V97l12-9 12 9v24m0 0v-19h17v19" />
                    </g>
                    <g className="room-houses">
                      <path d="M57 134v-23h7v-11l10-11 10 11v11h7v23Zm39 0v-23l14-10 14 10v23Zm32 0v-28h7v-7h6v-7h8v7h6v7h7v28Zm39 0v-24h5V99h17v11h9v24Z" />
                      <path className="room-house-windows" d="M68 114h5v6h-5Zm10 0h5v6h-5Zm-10 12h5v7h-5Zm10 0h5v7h-5Zm24-10h5v6h-5Zm10 0h5v6h-5Zm-10 12h5v6h-5Zm10 0h5v6h-5Zm24-18h5v6h-5Zm11 0h5v6h-5Zm-11 12h5v6h-5Zm11 0h5v6h-5Zm28-8h5v6h-5Zm10 0h5v6h-5Z" strokeOpacity="0.6" />
                      <path d="M69 103h10m23 8h16m17-5h20m18-6h17M58 134h140" strokeOpacity="0.65" />
                    </g>
                    <g className="room-tree" strokeOpacity="0.6">
                      <path d="M91 133v-12" />
                      <path className="room-tree-crown" d="M91 126c-8 0-8-9-3-10-2-6 7-8 8-2 6 0 7 10 1 12Z" />
                    </g>
                    <path d="M61 137q61-2 133 0m-122 4h18m13-1h27m13 1h12m13-1h20" strokeOpacity="0.35" />
                    {wet && <g className="room-rain">
                      {RAIN.map((p, i) => {
                        const x = 58 + p.x * 142;
                        const len = 5 + p.d * 5;
                        return <path key={i} d={`M${x.toFixed(1)} ${(26 + p.y * 30).toFixed(1)}l-1.6 ${len.toFixed(1)}`} style={timing(0.75 + p.d * 0.55, p.t)} strokeOpacity={0.45 + p.d * 0.5} />;
                      })}
                      <g className="room-puddle">
                        {[0, 1, 2].map((i) => <ellipse key={i} cx={84 + i * 41} cy={139.5} rx="4" ry="0.9" style={timing(2.1 + i * 0.5, i * 0.37)} />)}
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
                <g>
                  <g className="room-casement room-casement-left"><path d="m63 30 63 1 1 110-65-1Z" /><path d="m64 83 61 1m-7 7v10m-3-9h3" /></g>
                  <g className="room-casement room-casement-right"><path d="m129 31 63-1 1 110-65 1Z" /><path d="m130 84 61-1m-54 8v10m0-9h3" /></g>
                  <path className="room-sill" d="m51 147 153 1 6 5q-81 2-164 0Z" />
                  <path d="m46 153 1 3q81 2 162 0l1-3" strokeOpacity="0.55" />
                  <path d="M44 18q84-3 167 0" />
                </g>
                <circle cx="41" cy="18" r="2" fill="currentColor" stroke="none" />
                <circle cx="214" cy="18" r="2" fill="currentColor" stroke="none" />
                <Curtain side="left" cloth={clothId} />
                <g transform="matrix(-1 0 0 1 255 0)"><Curtain side="right" cloth={clothId} /></g>
              </g>
            </svg>
            <button type="button" className="room-window-button" aria-label={open ? "Close the window" : "Open the window to see the weather in Amsterdam"} aria-expanded={open} aria-controls={captionId} onClick={() => setOpen(!open)} />
          </div>
        </div>
        <div className="room-desk">
          <svg viewBox="75 87 175 115" fill="none" aria-hidden="true">
            <defs>
              <filter id={deskInkId} x="-3%" y="-3%" width="106%" height="106%">
                <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="11" result="warp" />
                <feDisplacementMap in="SourceGraphic" in2="warp" scale="1.5" xChannelSelector="R" yChannelSelector="G" result="wobble" />
                <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="1" seed="2" result="grain" />
                <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.1 1.35" result="tooth" />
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
              <g className="room-steam">
                <path className="room-steam-wisp" d="M146 147q-3-3 0-6t0-6" />
                <path className="room-steam-wisp" d="M152 147q3-3 0-6t0-6" />
              </g>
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
              <g className="room-cat-body"><path className="room-cat" d="M133 193c-2-8 8-13 19-10 9 1 17 6 14 11-9 4-26 4-33-1Z" /><path d="M136 187c-8 5-4 10 5 9 7 0 9-5 4-6-4-2-6 1-4 3m9-8 2 2m-7-3 2 2" /></g>
              <g className="room-cat-head">
                <path className="room-cat" d="m159 187 1-6 5 4 6-3 1 6q5 7-3 8-11 1-10-9Z" />
                <path d="m162 189 3 1m3-1 3-1m-6 5h3" />
              </g>
            </g>
          </svg>
          <div className="room-plant" aria-hidden="true">
            <svg viewBox="10 106 45 62" fill="none">
              <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" filter={`url(#${deskInkId})`}>
                <g className="room-leaves"><g className="room-leaves-flutter">
                  <path d="M33 147q2-17-2-25m3 18-9-10m9 2 8-10" />
                  <path className="room-leaf room-leaf-a" d="M31 127c-10-1-11-10-7-15 7 2 11 7 7 15Z" />
                  <path className="room-leaf room-leaf-b" d="M35 134c0-9 6-15 14-14 0 8-5 15-14 14Z" />
                  <path className="room-leaf room-leaf-c" d="M30 140c-10 1-16-5-15-12 8-2 15 3 15 12Z" />
                  <path d="m25 116 6 9m14-1-8 8m-18 0 9 6" opacity="0.45" />
                </g></g>
                <path className="room-pot" d="m23 147 22-1-4 17q-8 3-14 0Z" />
                <path className="room-pot" d="m22 145 24-1v5l-24 1Z" />
                <path d="m29 154 1 6m8-7-1 6" opacity="0.35" />
              </g>
            </svg>
          </div>
          <button type="button" className="room-lamp-button" aria-label="Reading lamp" aria-pressed={lit} onClick={() => setLit(!lit)} title={lit ? "Turn off the lamp" : "Turn on the lamp"} />
        </div>
        <div className="room-caption">
          {!open && <p className="room-hint" aria-hidden="true">open the window</p>}
          <div id={captionId} className="room-weather-caption" hidden={!open}>
            <p className="room-weather-summary" role="status" aria-live="polite">
              {failed ? "the sky is hiding right now." : weather && condition ? (
                <>
                  <span className="room-temperature">{Math.round(weather.temperature)}°</span>
                  {` ${condition.label} and ${feel} in amsterdam`}
                  {wind === "windy" ? ", windy too" : ""}
                </>
              ) : "checking the sky…"}
            </p>
            {weather && !failed && <p className="room-weather-detail">
              {Math.round(weather.wind)} km/h wind · <time dateTime={weather.time}>{weather.time.slice(11, 16)}</time> ·{" "}
              <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" aria-label="Weather data from Open-Meteo">open-meteo</a>
            </p>}
            {failed && <button className="room-retry" type="button" onClick={() => { setFailed(false); setAttempt(attempt + 1); }}>try again</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

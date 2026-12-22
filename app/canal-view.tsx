// The view from the window: a row of Amsterdam canal houses across the water.
// Drawn by hand in the window's own coordinates (the glass spans 61–194 × 29–142).

const QUAY = 118;

function pane(x: number, y: number, w = 5, h = 7) {
  return `M${x} ${y}h${w}v${h}h${-w}Z`;
}

function bars(x: number, y: number, w = 5, h = 7) {
  return `M${x + w / 2} ${y}v${h}M${x} ${y + h * 0.45}h${w}`;
}

type House = {
  body: string;
  tone: string;
  lean: number;
  pivot: number;
  windows: [number, number, number?, number?][];
  door: [number, number];
  extra?: string;
};

const HOUSES: House[] = [
  {
    // step gable
    body: "M58 118V74h3v-4h3v-4h3v-4h2v-4h4v4h2v4h3v4h3v4h3V118Z",
    tone: "room-house-brick",
    lean: -0.9,
    pivot: 71,
    windows: [[62, 78], [75, 78], [62, 88], [75, 88], [62, 98], [75, 98], [69, 63, 4, 5]],
    door: [68.5, 107],
  },
  {
    // neck gable with curled shoulders
    body: "M84 118V72q5-1 7-5V54q0-4 6-4t6 4v13q2 4 7 5V118Z",
    tone: "room-house-green",
    lean: 0.5,
    pivot: 97,
    windows: [[87.5, 76], [101.5, 76], [87.5, 86], [101.5, 86], [87.5, 96], [101.5, 96], [94.5, 56, 5, 7]],
    door: [94.5, 107],
    extra: "M91 67q-2-2 0-3m12 3q2-2 0-3M97 50v-2.5",
  },
  {
    // bell gable with an oculus
    body: "M110 118V74q4 0 6-6 2-8 8-13 6 5 8 13 2 6 6 6V118Z",
    tone: "room-house-ochre",
    lean: -0.4,
    pivot: 124,
    windows: [[114, 78], [129, 78], [114, 88], [129, 88], [114, 98], [129, 98]],
    door: [121.5, 107],
    extra: "M126.5 64a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z",
  },
  {
    // plain spout gable with a hoisting beam
    body: "M138 118V76l12.5-14L163 76V118Z",
    tone: "room-house-oxblood",
    lean: 1,
    pivot: 150.5,
    windows: [[141, 80], [155, 80], [141, 90], [155, 90], [141, 100], [155, 100], [148, 68, 5, 5]],
    door: [148, 107],
    extra: "M150.5 65.5v-3.5m0 1.5h4v2",
  },
  {
    // later house with a flat cornice
    body: "M163 118V68h-1v-3h36v3h-1V118Z",
    tone: "room-house-stone",
    lean: 0,
    pivot: 180,
    windows: [[166, 72], [177.5, 72], [189, 72], [166, 83], [177.5, 83], [189, 83], [166, 94], [189, 94]],
    door: [177.5, 106],
    extra: "M167 65v-6.5h5V65m-5.8-6.5h6.6",
  },
];

// `ink` is the pencil filter. It goes on the still drawing only: filtering
// anything that moves would re-run the filter every frame.
export type Scene = { passersby: boolean; ducks: boolean; gulls: boolean; smoke: boolean; leaves: boolean; night: boolean; glints: boolean };

export function CanalView({ ink, scene }: { ink: string; scene: Scene }) {
  return (
    <g className="room-canal">
      <g filter={`url(#${ink})`}>
      {HOUSES.map((house, i) => (
        <g key={i} transform={`rotate(${house.lean} ${house.pivot} ${QUAY})`}>
          <path className={`room-house ${house.tone}`} d={house.body} />
          <path
            className="room-house-window"
            d={house.windows.map(([x, y, w, h]) => pane(x, y, w, h)).join("")}
          />
          <path
            className="room-house-bars"
            d={house.windows.map(([x, y, w, h]) => bars(x, y, w, h)).join("")}
            fill="none"
          />
          <path className="room-house-door" d={`M${house.door[0]} ${QUAY}v-${QUAY - house.door[1] - 2}q3-3 6 0v${QUAY - house.door[1] - 2}`} />
          {house.extra && <path d={house.extra} fill="none" strokeOpacity="0.7" />}
        </g>
      ))}

      {/* Quay wall, a bike against the railing, then the canal. */}
      <path className="room-quay" d="M56 118h143v3.5H56Z" />
      <path className="room-bike" d="M113.5 116.5a2.6 2.6 0 1 1 0-.1Zm9 0a2.6 2.6 0 1 1 0-.1Zm-9 0 3.2-4.6h4.4l1.4 4.6m-5.8-4.6 2.2 4.6 3.6-4.6m-5.8 0-.6-1.6h-1.5m7.7 1.6.4-2h1.6" fill="none" />
      <path className="room-water" d="M56 121.5h143V146H56Z" />
      <g className="room-reflections" stroke="none">
        <path className="room-house-brick" d="M58.5 122h25v14q-12 3-25 0Z" />
        <path className="room-house-green" d="M84.5 122h25v17q-12 3-25 0Z" />
        <path className="room-house-ochre" d="M110.5 122h27v15q-13 3-27 0Z" />
        <path className="room-house-oxblood" d="M138.5 122h24v13q-12 3-24 0Z" />
        <path className="room-house-stone" d="M163.5 122h33v12q-16 3-33 0Z" />
      </g>
      </g>
      {scene.night && <Bedtimes />}
      {scene.smoke && (
        <g className="room-smoke" stroke="none">
          <circle cx="169.5" cy="57" r="1.7" /><circle cx="169.5" cy="57" r="2.1" /><circle cx="169.5" cy="57" r="1.5" />
        </g>
      )}
      {scene.gulls && <Gulls />}

      {/* An elm on the quay, its crown half over the last house. */}
      <g className="room-elm-sway">
        {/* Solid under the pencil grain, so the house does not show through. */}
        <path className="room-elm-ground" d="M171 101c-6-1-7-9-2-12-2-6 4-11 10-9 2-5 10-6 13-1 6-1 10 5 7 10 4 3 2 10-4 11-2 4-9 5-12 2-4 3-10 2-12-1Z" stroke="none" />
        <g filter={`url(#${ink})`}>
        <path className="room-elm-trunk" d="M185 118c0-6 1-11-1-17m1 6 5-6m-6 2-4-4" fill="none" />
        <path
          className="room-elm"
          d="M171 101c-6-1-7-9-2-12-2-6 4-11 10-9 2-5 10-6 13-1 6-1 10 5 7 10 4 3 2 10-4 11-2 4-9 5-12 2-4 3-10 2-12-1Z"
        />
        <path className="room-elm-leaves" d="M175 91.5l1.5-1.2m8-5.6 1.4-1m-12.4 12.8 1.4-1m10.6.4 1.4-1m4.6-8.8 1.2-1m-9.6 4.4 1.2-.8" fill="none" />
        </g>
      </g>
      {scene.leaves && (
        <g className="room-falling-leaves">
          <path d="M176 100q2-1.6 3 .2-1.6 1.4-3-.2Z" /><path d="M188 101q2-1.6 3 .2-1.6 1.4-3-.2Z" />
        </g>
      )}
      {/* Sun on the water by day, lit windows on it by night. */}
      {scene.glints && (
        <g className="room-glints" fill="none">
          {["M150 125.5h5", "M158 128h7", "M153 131h4", "M161 134h6", "M155 137.5h8", "M98 126h5", "M103 130h4", "M126 128.5h5", "M121 134h6"].map((d, i) => (
            <path key={d} d={d} style={{ animationDuration: `${2.3 + ((i * 7) % 5) * 0.55}s`, animationDelay: `${-i * 0.83}s` }} />
          ))}
        </g>
      )}
      {scene.passersby && <Passersby />}
      {scene.ducks && <Ducks />}
      <g className="room-ripples" fill="none">
        <path d="M62 126h9m12 3h7m11-2h10m14 4h6m10-3h11m12 4h8m-115 5h8m14-1h11m18 2h7m13-1h12m12 2h9" />
        <path className="room-ripples-slow" d="M67 132h6m19-4h5m20 7h8m22-5h6m17 4h7m-93 6h10m28-1h8m29 1h9" />
      </g>
    </g>
  );
}

// After dark people across the water put their lights out, and on again.
// Each pane covers a lit window in its house, so it leans with the house.
function Bedtimes() {
  return (
    <g className="room-bedtimes" stroke="none">
      <path d={pane(62, 88)} transform={`rotate(-0.9 71 ${QUAY})`} />
      <path d={pane(101.5, 76)} transform={`rotate(0.5 97 ${QUAY})`} />
      <path d={pane(114, 98)} transform={`rotate(-0.4 124 ${QUAY})`} />
      <path d={pane(155, 90)} transform={`rotate(1 150.5 ${QUAY})`} />
      <path d={pane(166, 83)} />
    </g>
  );
}

function Gulls() {
  return (
    <g className="room-gulls" fill="none" strokeWidth="0.9">
      {[[0, 0], [8, 3.5], [-7, 5]].map(([x, y], i) => (
        <g key={i} transform={`translate(${50 + x} ${58 + y})`}>
          <path d="M-3.4-1.4Q-1.6-2.4 0 0 1.6-2.4 3.4-1.4" />
        </g>
      ))}
    </g>
  );
}

function Ducks() {
  return (
    <g className="room-ducks">
      {[0, 11].map((x, i) => (
        <g key={x} transform={`translate(${-x} ${i * 1.6})`}>
          <g className="room-duck">
            <path className={i ? "room-duck-hen" : "room-duck-body"} d="M-4.4-1.9Q-2.6-1.4-1.4-2 .6-2.8 2.4-1.6L3 .4Q0 1.6-3 .4Z" strokeWidth="0.7" />
            <path className={i ? "room-duck-hen" : "room-duck-head"} d="M1.4-1.6Q1.2-4.8 3-4.9 4.6-4.8 4.4-3.4 4-2 3.2-1Z" strokeWidth="0.7" />
            <path className="room-duck-bill" d="M4.4-3.9l1.8.5-1.8.5Z" stroke="none" />
          </g>
          <path className="room-duck-wake" d="M-9 1.2h4.5M-7.4 2.6H1" fill="none" strokeWidth="0.6" />
        </g>
      ))}
    </g>
  );
}

// Now and then someone cycles along the quay, or a small boat drifts down the
// canal. Only in decent weather.
function Passersby() {
  return (
    <>
      <g className="room-cyclist">
        <g transform="translate(40 116.2)">
          <path d="M2.4 0a2.4 2.4 0 1 1 0-.1Zm8.6 0a2.4 2.4 0 1 1 0-.1Z" fill="none" strokeWidth="0.8" />
          <path d="M0 0l3-4h4.2L8.6 0M3 -4l2 4 2.2-4M7.6-5.6l-.6 1.6" fill="none" strokeWidth="0.8" />
          <path className="room-cyclist-coat" d="M4.6-4.2 6.4-9.6l2.6.6-1.6 5Z" strokeWidth="0.7" />
          <circle className="room-cyclist-head" cx="7.4" cy="-11.4" r="1.5" strokeWidth="0.7" />
          <path d="M8.6-8.6 10.4-6" fill="none" strokeWidth="0.7" />
        </g>
      </g>
      <g className="room-boat">
        <g transform="translate(200 131)">
          <path className="room-boat-hull" d="M0 0h17l-2.4 3H2Z" strokeWidth="0.8" />
          <path className="room-boat-cabin" d="M4 0v-2.8h6.5V0" strokeWidth="0.7" />
          <path d="M13.5 0v-4.2" fill="none" strokeWidth="0.7" />
          <path d="M-1 4.4h19" fill="none" strokeOpacity="0.4" strokeWidth="0.6" />
        </g>
      </g>
    </>
  );
}

// Dressed the Dutch way: light vitrage hung inside the painted frame, no pole,
// and a plain scalloped valletje along the top.
// Each piece is its own layer over the window, so the draught moves finished
// drawings and the pencil filter is not re-run every frame. The folds are a
// separate layer that trails the cloth. The right side mirrors the left.
export function Curtains({ ink }: { ink: string }) {
  const pen = { filter: `url(#${ink})`, stroke: "currentColor", strokeWidth: 1.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const view = { viewBox: "35 7 185 160", fill: "none" };
  return (
    <div className="room-curtains" aria-hidden="true">
      {["left", "right"].map((side) => (
        <div key={side} className="room-curtain-side" data-side={side}>
          <svg className="room-curtain-closed room-curtain-cloth" {...view}><g {...pen}>
            <path className="room-linen" d="M59 29H128C127.6 66 128.4 104 127.8 139.5q-4.3 1.8-8.6 0t-8.6 0-8.6 0-8.6 0-8.6 0-8.6 0-8.6 0-8.5 0C58.6 104 59.2 66 59 29Z" />
          </g></svg>
          <svg className="room-curtain-closed room-curtain-folds" {...view}><g {...pen}>
            <path className="room-linen-folds" d="M63.5 31q.8 54-.2 107M69 31q-1 58 .6 107M77 31q1.2 48 .3 108M82 31q-.8 60-.6 107M91.5 31q1 52-.6 108M97 31q-1.2 56 .8 107M105 31q.8 60 .4 108M112.5 31q-1 50 .2 107M118 31q1 56-.6 108M123.5 31q-.6 60 .4 107" />
          </g></svg>
          <svg className="room-curtain-open" {...view}><g {...pen}>
            <path className="room-linen" d="M59 29H72.5C73.4 62 71.8 100 75 139.5q-2.2 1.6-4.2 0t-4.1 0-4 0-4.2 0C58.8 104 59.2 66 59 29Z" />
            <path className="room-linen-folds" d="M61.6 31q.6 54-.2 107M64.6 31q-.6 58 .8 107M67.4 31q.6 56 1 107M70 31q-.4 58 2 107" />
          </g></svg>
        </div>
      ))}
      <svg className="room-valance" {...view}><g {...pen}>
        <path className="room-linen room-lace" d="M58.5 27H196.5V36q-4.31 4.2 -8.62 0q-4.31 4.2 -8.62 0q-4.31 4.2 -8.62 0q-4.31 4.2 -8.62 0q-4.31 4.2 -8.62 0q-4.31 4.2 -8.62 0q-4.31 4.2 -8.62 0q-4.31 4.2 -8.62 0q-4.31 4.2 -8.62 0q-4.31 4.2 -8.62 0q-4.31 4.2 -8.62 0q-4.31 4.2 -8.62 0q-4.31 4.2 -8.62 0q-4.31 4.2 -8.62 0q-4.31 4.2 -8.62 0q-4.31 4.2 -8.62 0Z" />
      </g></svg>
    </div>
  );
}

// A Dutch sash: white-painted frame, a transom with small panes above.
export function WindowFrame() {
  return (
    <g className="room-frame">
      <path className="room-frame-paint" d="M127 29h3v113h-3ZM61 51h133v3H61ZM83.5 29h2v22h-2ZM105.5 29h2v22h-2ZM149.5 29h2v22h-2ZM171.5 29h2v22h-2Z" />
    </g>
  );
}

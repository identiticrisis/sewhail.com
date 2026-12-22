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
  },
];

// `ink` is the pencil filter. It goes on the still drawing only: filtering
// anything that moves would re-run the filter every frame.
export function CanalView({ ink, passersby }: { ink: string; passersby: boolean }) {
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

      {/* An elm on the quay, its crown half over the last house. */}
      <path className="room-elm-trunk" d="M185 118c0-6 1-11-1-17m1 6 5-6m-6 2-4-4" fill="none" />
      <path
        className="room-elm"
        d="M171 101c-6-1-7-9-2-12-2-6 4-11 10-9 2-5 10-6 13-1 6-1 10 5 7 10 4 3 2 10-4 11-2 4-9 5-12 2-4 3-10 2-12-1Z"
      />
      <path className="room-elm-leaves" d="M175 91.5l1.5-1.2m8-5.6 1.4-1m-12.4 12.8 1.4-1m10.6.4 1.4-1m4.6-8.8 1.2-1m-9.6 4.4 1.2-.8" fill="none" />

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
      {passersby && <Passersby />}
      <g className="room-ripples" fill="none">
        <path d="M62 126h9m12 3h7m11-2h10m14 4h6m10-3h11m12 4h8m-115 5h8m14-1h11m18 2h7m13-1h12m12 2h9" />
        <path className="room-ripples-slow" d="M67 132h6m19-4h5m20 7h8m22-5h6m17 4h7m-93 6h10m28-1h8m29 1h9" />
      </g>
    </g>
  );
}

// Now and then someone cycles along the quay, or a small boat drifts down the
// canal. Only in decent weather, only while the curtains are open.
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

// Sheer linen. Two drawn states, drawn closed and tied back; opening dissolves
// one drawing into the other rather than squashing a shape.
// The rings stay on the rod, in the still part of the drawing.
export function CurtainRings() {
  const rings = "M52 21v-3m8 3v-3m8 3v-3m8 3v-3";
  return (
    <g strokeOpacity="0.6">
      <path d={rings} />
      <path d={rings} transform="matrix(-1 0 0 1 255 0)" />
    </g>
  );
}

// Each curtain is its own layer over the window, so the draught moves finished
// drawings and the pencil filter is not re-run every frame. The folds are a
// separate layer that trails the cloth. The right side mirrors the left.
export function Curtains({ ink }: { ink: string }) {
  const pen = { filter: `url(#${ink})`, stroke: "currentColor", strokeWidth: 1.35, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const view = { viewBox: "35 7 185 160", fill: "none" };
  return (
    <div className="room-curtains" aria-hidden="true">
      {["left", "right"].map((side) => (
        <div key={side} className="room-curtain-side" data-side={side}>
          <svg className="room-curtain-closed room-curtain-cloth" {...view}><g {...pen}>
            <path
              className="room-linen"
              d="M49 21Q87 19 126 21C125 60 127 100 125 143q-5 3-10 0-6 3-12 0-6 3-12 0-6 3-12 0-6 3-12 0-8 3-16 0C51 100 48 60 49 21Z"
            />
          </g></svg>
          <svg className="room-curtain-closed room-curtain-folds" {...view}><g {...pen}>
            <path className="room-linen-folds" d="M60 24q2 50-1 118M72 24q-2 60 1 118M86 23q3 50 0 119M99 23q-2 55 1 119M113 23q2 50-1 119" />
          </g></svg>
          <svg className="room-curtain-open" {...view}><g {...pen}>
            <path
              className="room-linen"
              d="M49 21Q58 19.5 67 21C66 50 62 80 60 92 63 104 68 126 68 143q-5 3-10 0-6 3-11 0C47 120 52 104 52 92 50 80 49 50 49 21Z"
            />
            <path className="room-linen-folds" d="M54 23C55 55 55 80 55 92 55 105 52 125 50 143M61 23C60 55 58 80 57 92 59 106 62 125 63 143" />
            <path className="room-tieback" d="M50.5 90.5q5 4 11 0" />
          </g></svg>
        </div>
      ))}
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

export function SillTulip() {
  return (
    <g className="room-tulip" transform="translate(11 0)">
      <path d="M71 141q-1-6 1-12" fill="none" strokeOpacity="0.8" />
      <path className="room-tulip-leaf" d="M71 139q-5-3-4-8 4 2 4 8Z" />
      <path className="room-tulip-head" d="M69 130q-.5-5 1.5-6.5 1 1.5 1.5 0 1 .2 1.5 0 1.5 2 1 6.5-2.5 2-5.5 0Z" />
      <path className="room-tulip-vase" d="M67.5 147q-1.5-4 1-6.5h5q2.5 2.5 1 6.5Z" />
    </g>
  );
}

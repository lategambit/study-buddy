import { type ComponentType, type ReactNode } from 'react'

// Lerngrafiken als Inline-SVG. Hauptfarbe ist currentColor (Akzentfarbe des Fachs),
// Nebenlinien nutzen className="text-muted".

type V = ComponentType
type IV = ComponentType<{ value: number }>
type Pt = readonly [number, number]

/* ---------- gemeinsame Bausteine ---------- */

function Svg({ label, h = 200, children }: { label: string; h?: number; children: ReactNode }) {
  return (
    <svg viewBox={`0 0 300 ${h}`} className="h-full w-full" fill="none" role="img" aria-label={label}>
      {children}
    </svg>
  )
}

interface TProps {
  x: number
  y: number
  children: ReactNode
  size?: number
  anchor?: 'start' | 'middle' | 'end'
  bold?: boolean
  muted?: boolean
  white?: boolean
  rotate?: number
  opacity?: number
}

function T({ x, y, children, size = 12, anchor = 'middle', bold, muted, white, rotate, opacity }: TProps) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      textAnchor={anchor}
      fontWeight={bold ? 700 : 400}
      fill={white ? '#fff' : 'currentColor'}
      className={muted ? 'text-muted' : undefined}
      transform={rotate === undefined ? undefined : `rotate(${rotate} ${x} ${y})`}
      opacity={opacity}
    >
      {children}
    </text>
  )
}

interface LProps {
  a: Pt
  b: Pt
  w?: number
  dash?: string
  muted?: boolean
}

function L({ a, b, w = 2, dash, muted }: LProps) {
  return (
    <line
      x1={a[0]}
      y1={a[1]}
      x2={b[0]}
      y2={b[1]}
      stroke="currentColor"
      strokeWidth={w}
      strokeDasharray={dash}
      strokeLinecap="round"
      className={muted ? 'text-muted' : undefined}
    />
  )
}

/** Pfeilspitze bei b, ausgerichtet von a nach b. */
function Head({ a, b, muted }: { a: Pt; b: Pt; muted?: boolean }) {
  const w = Math.atan2(b[1] - a[1], b[0] - a[0])
  const p = (d: number) => `${b[0] - 8 * Math.cos(w + d)},${b[1] - 8 * Math.sin(w + d)}`
  return <polygon points={`${b[0]},${b[1]} ${p(0.45)} ${p(-0.45)}`} fill="currentColor" className={muted ? 'text-muted' : undefined} />
}

function Arrow(props: LProps) {
  return (
    <>
      <L {...props} />
      <Head a={props.a} b={props.b} muted={props.muted} />
    </>
  )
}

function Dot({ p, r = 4 }: { p: Pt; r?: number }) {
  return <circle cx={p[0]} cy={p[1]} r={r} fill="currentColor" />
}

/** Punkt in Polarkoordinaten; Winkel in Grad, mathematisch positiv (gegen den Uhrzeigersinn). */
function polar(c: Pt, r: number, deg: number): Pt {
  const w = (deg * Math.PI) / 180
  return [c[0] + r * Math.cos(w), c[1] - r * Math.sin(w)]
}

/** Winkelbogen um c von from nach to (Grad, gegen den Uhrzeigersinn). */
function Arc({ c, r, from, to, w = 1.5 }: { c: Pt; r: number; from: number; to: number; w?: number }) {
  if (to - from >= 359.99) return <circle cx={c[0]} cy={c[1]} r={r} stroke="currentColor" strokeWidth={w} />
  const s = polar(c, r, from)
  const e = polar(c, r, to)
  return <path d={`M${s[0]} ${s[1]} A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 0 ${e[0]} ${e[1]}`} stroke="currentColor" strokeWidth={w} />
}

function graph(f: (x: number) => number, from: number, to: number): string {
  const n = 80
  let d = ''
  for (let i = 0; i <= n; i++) {
    const x = from + ((to - from) * i) / n
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(2)} ${f(x).toFixed(2)}`
  }
  return d
}

function Curve({ d, w = 2.5, dash, muted }: { d: string; w?: number; dash?: string; muted?: boolean }) {
  return <path d={d} stroke="currentColor" strokeWidth={w} strokeDasharray={dash} strokeLinejoin="round" className={muted ? 'text-muted' : undefined} />
}

function Axes({ o, xEnd, yEnd, xStart = o[0], yStart = o[1] }: { o: Pt; xEnd: number; yEnd: number; xStart?: number; yStart?: number }) {
  return (
    <>
      <Arrow a={[xStart, o[1]]} b={[xEnd, o[1]]} w={1.5} muted />
      <Arrow a={[o[0], yStart]} b={[o[0], yEnd]} w={1.5} muted />
    </>
  )
}

function Box({ x, y, w, h, tint }: { x: number; y: number; w: number; h: number; tint?: boolean }) {
  return <rect x={x} y={y} width={w} height={h} rx={8} stroke="currentColor" strokeWidth={2} fill={tint ? 'currentColor' : 'none'} fillOpacity={0.12} />
}

/** Atom: gefüllt mit weißem Buchstaben oder nur umrandet. */
function Atom({ p, s, r = 14, open }: { p: Pt; s: string; r?: number; open?: boolean }) {
  return (
    <>
      <circle cx={p[0]} cy={p[1]} r={r} stroke="currentColor" strokeWidth={2} fill={open ? 'none' : 'currentColor'} />
      <T x={p[0]} y={p[1] + 4.5} size={13} bold white={!open}>
        {s}
      </T>
    </>
  )
}

/** Strecke zwischen zwei Atomen, an den Rändern gekürzt und seitlich verschiebbar. */
function Bond({ a, b, ra, rb, off = 0, dash }: { a: Pt; b: Pt; ra: number; rb: number; off?: number; dash?: string }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  const ux = (b[0] - a[0]) / len
  const uy = (b[1] - a[1]) / len
  return (
    <L
      a={[a[0] + ux * ra - uy * off, a[1] + uy * ra + ux * off]}
      b={[b[0] - ux * rb - uy * off, b[1] - uy * rb + ux * off]}
      dash={dash}
    />
  )
}

const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : lo)
const de = (v: number) => (Math.abs(v) < 0.005 ? 0 : v).toFixed(2).replace('.', ',').replace('-', '−')

/* ---------- Lernen ---------- */

function ForgettingCurve() {
  const y = (r: number) => 170 - 140 * r
  const decay = (start: number, tau: number) => (x: number) => y(Math.exp(-(x - start) / tau))
  const parts = [
    { from: 36, to: 86, tau: 45 },
    { from: 86, to: 146, tau: 100 },
    { from: 146, to: 215, tau: 220 },
    { from: 215, to: 280, tau: 450 },
  ]
  return (
    <Svg label="Vergessenskurve: ohne Wiederholung fällt das Erinnern schnell, mit Wiederholungen immer flacher">
      <Axes o={[36, 170]} xEnd={290} yEnd={22} />
      <Curve d={graph(decay(36, 45), 86, 280)} dash="5 5" w={2} muted />
      {parts.map((p, i) => (
        <g key={p.from}>
          <Curve d={graph(decay(p.from, p.tau), p.from, p.to)} />
          {i > 0 && (
            <>
              <L a={[p.from, decay(parts[i - 1]!.from, parts[i - 1]!.tau)(p.from)]} b={[p.from, 30]} w={1.5} dash="2 3" />
              <Dot p={[p.from, 30]} />
              <T x={p.from} y={186} size={11} muted>{`W${i}`}</T>
            </>
          )}
        </g>
      ))}
      <T x={8} y={14} anchor="start" muted>Erinnern</T>
      <T x={290} y={186} anchor="end" muted>Zeit</T>
      <L a={[82, 10]} b={[98, 10]} w={2.5} />
      <T x={103} y={14} size={11} anchor="start">mit Wiederholung</T>
      <L a={[217, 10]} b={[233, 10]} dash="4 4" muted />
      <T x={238} y={14} size={11} anchor="start" muted>ohne</T>
    </Svg>
  )
}

function LeitnerBoxes() {
  const cx = [34, 92, 150, 208, 266]
  return (
    <Svg label="Leitner-System mit fünf Fächern: richtig beantwortet ein Fach weiter, falsch zurück in Fach 1" h={180}>
      <T x={150} y={28}>richtig: ein Fach weiter</T>
      {cx.map((x, i) => (
        <g key={x}>
          <Box x={x - 23} y={70} w={46} h={60} tint={i === 0} />
          <T x={x} y={92} size={11} muted>Fach</T>
          <T x={x} y={117} size={18} bold>{i + 1}</T>
        </g>
      ))}
      {cx.slice(0, 4).map((x) => (
        <g key={x}>
          <path d={`M${x + 10} 65 Q${x + 29} 36 ${x + 48} 65`} stroke="currentColor" strokeWidth={2} />
          <Head a={[x + 29, 36]} b={[x + 48, 65]} />
        </g>
      ))}
      {cx.slice(1).map((x) => (
        <L key={x} a={[x, 134]} b={[x, 150]} w={1.5} dash="4 3" muted />
      ))}
      <L a={[266, 150]} b={[34, 150]} w={1.5} dash="4 3" muted />
      <Arrow a={[34, 150]} b={[34, 133]} w={1.5} muted />
      <T x={150} y={170} muted>falsch: zurück in Fach 1</T>
    </Svg>
  )
}

/* ---------- Mathematik ---------- */

function ParabelScheitel() {
  // Ursprung (60|165), 30 px je Einheit, Scheitel bei (3|1), a = 0,6
  const f = (px: number) => 165 - 30 * (0.6 * ((px - 60) / 30 - 3) ** 2 + 1)
  const half = 30 * Math.sqrt(3.5 / 0.6)
  return (
    <Svg label="Nach oben geöffnete Parabel mit Scheitelpunkt S(d | e) und gestrichelter Symmetrieachse">
      <Axes o={[60, 165]} xStart={30} yStart={185} xEnd={275} yEnd={14} />
      <L a={[150, 14]} b={[150, 165]} w={1.5} dash="6 4" />
      <L a={[60, 135]} b={[150, 135]} w={1.5} dash="2 4" muted />
      <Curve d={graph(f, 150 - half, 150 + half)} />
      <Dot p={[150, 135]} r={4.5} />
      <T x={159} y={153} size={13} anchor="start" bold>S(d | e)</T>
      <T x={156} y={20} size={11} anchor="start" muted>Symmetrieachse</T>
      <T x={150} y={181}>d</T>
      <T x={50} y={139} anchor="end">e</T>
      <T x={278} y={181} muted>x</T>
      <T x={48} y={20} muted>y</T>
    </Svg>
  )
}

function ParabelNullstellen() {
  const f = (x: number) => 115 + 50 * (1 - ((x - 150) / 60) ** 2)
  return (
    <Svg label="Parabel schneidet die x-Achse in den zwei Nullstellen x₁ und x₂">
      <Axes o={[40, 115]} xStart={20} yStart={185} xEnd={280} yEnd={14} />
      <Curve d={graph(f, 52, 248)} />
      <Dot p={[90, 115]} r={4.5} />
      <Dot p={[210, 115]} r={4.5} />
      <T x={82} y={133} size={14} anchor="end" bold>x₁</T>
      <T x={218} y={133} size={14} anchor="start" bold>x₂</T>
      <T x={150} y={190} muted>Nullstellen: f(x) = 0</T>
      <T x={283} y={131} muted>x</T>
      <T x={28} y={20} muted>y</T>
    </Svg>
  )
}

function PythagorasSquares() {
  const u = 18
  const [x, y] = [114, 137]
  const C: Pt = [x, y]
  const A: Pt = [x + 4 * u, y]
  const B: Pt = [x, y - 3 * u]
  const poly = (...p: Pt[]) => p.map((q) => q.join(',')).join(' ')
  const squares = [
    poly(C, B, [x - 3 * u, y - 3 * u], [x - 3 * u, y]),
    poly(C, A, [A[0], y + 4 * u], [x, y + 4 * u]),
    poly(B, A, [A[0] + 3 * u, A[1] - 4 * u], [B[0] + 3 * u, B[1] - 4 * u]),
  ]
  return (
    <Svg label="Satz des Pythagoras: Quadrate a², b² und c² über den Seiten eines rechtwinkligen Dreiecks" h={220}>
      {squares.map((p) => (
        <polygon key={p} points={p} stroke="currentColor" strokeWidth={1.5} fill="currentColor" fillOpacity={0.12} />
      ))}
      <polygon points={poly(A, B, C)} stroke="currentColor" strokeWidth={2.5} strokeLinejoin="round" />
      <path d={`M${x + 11} ${y}V${y - 11}H${x}`} stroke="currentColor" strokeWidth={1.5} />
      <T x={x - 1.5 * u} y={y - 1.5 * u + 5} size={15} bold>a²</T>
      <T x={x + 2 * u} y={y + 2 * u + 5} size={15} bold>b²</T>
      <T x={x + 3.5 * u} y={y - 3.5 * u + 5} size={15} bold>c²</T>
      <T x={244} y={178} size={14}>a² + b² = c²</T>
    </Svg>
  )
}

function Sekante() {
  const f = (x: number) => 170 - (x - 40) ** 2 / 260
  const A: Pt = [100, f(100)]
  const B: Pt = [220, f(220)]
  const line = (x: number) => A[1] + ((B[1] - A[1]) / (B[0] - A[0])) * (x - A[0])
  return (
    <Svg label="Sekante durch die Punkte A und B einer Kurve mit Steigungsdreieck aus Δx und Δy">
      <Axes o={[40, 184]} xStart={25} yStart={195} xEnd={285} yEnd={10} />
      <Curve d={graph(f, 40, 240)} />
      <L a={[82, line(82)]} b={[236, line(236)]} w={1.5} />
      <L a={A} b={[B[0], A[1]]} w={1.5} dash="5 4" muted />
      <L a={[B[0], A[1]]} b={B} w={1.5} dash="5 4" muted />
      <Dot p={A} />
      <Dot p={B} />
      <T x={96} y={A[1] - 9} size={13} anchor="end" bold>A</T>
      <T x={214} y={B[1] - 5} size={13} anchor="end" bold>B</T>
      <T x={160} y={A[1] + 16} size={13}>Δx</T>
      <T x={228} y={106} size={13} anchor="start">Δy</T>
      <T x={150} y={82} anchor="end" muted>Sekante</T>
      <T x={249} y={19} size={13}>f</T>
      <T x={52} y={30} size={13} anchor="start">m = Δy / Δx</T>
    </Svg>
  )
}

function SohcahtoaDreieck() {
  const A: Pt = [35, 165]
  const B: Pt = [235, 40]
  const C: Pt = [235, 165]
  const alpha = (Math.atan2(125, 200) * 180) / Math.PI
  return (
    <Svg label="Rechtwinkliges Dreieck mit Winkel α, Gegenkathete, Ankathete und Hypotenuse">
      <polygon points={`${A} ${B} ${C}`} stroke="currentColor" strokeWidth={2.5} strokeLinejoin="round" fill="currentColor" fillOpacity={0.1} />
      <path d="M221 165V151H235" stroke="currentColor" strokeWidth={1.5} />
      <Arc c={A} r={34} from={0} to={alpha} />
      <T x={81} y={157} size={15} bold>α</T>
      <T x={129} y={94} size={13} rotate={-alpha}>Hypotenuse</T>
      <T x={135} y={185} size={13}>Ankathete</T>
      <T x={254} y={102} size={13} rotate={-90}>Gegenkathete</T>
    </Svg>
  )
}

function Einheitskreis() {
  const O: Pt = [150, 108]
  const P = polar(O, 75, 40)
  return (
    <Svg label="Einheitskreis mit Radius 1, Punkt P(cos α | sin α) und Loten auf beide Achsen" h={210}>
      <Axes o={O} xStart={55} yStart={198} xEnd={255} yEnd={12} />
      <circle cx={O[0]} cy={O[1]} r={75} stroke="currentColor" strokeWidth={2} />
      <L a={O} b={P} />
      <L a={P} b={[P[0], O[1]]} w={1.5} dash="5 4" />
      <L a={P} b={[O[0], P[1]]} w={1.5} dash="5 4" />
      <Arc c={O} r={21} from={0} to={40} />
      <Dot p={P} r={4.5} />
      <T x={179} y={102}>α</T>
      <T x={172} y={79}>1</T>
      <T x={180} y={124}>cos α</T>
      <T x={144} y={P[1] + 4} anchor="end">sin α</T>
      <T x={198} y={36} size={12} anchor="start" bold>P(cos α | sin α)</T>
      <T x={233} y={122} size={11} muted>1</T>
      <T x={142} y={29} size={11} muted>1</T>
    </Svg>
  )
}

function SinussatzDreieck() {
  const A: Pt = [40, 165]
  const B: Pt = [250, 165]
  const C: Pt = [170, 35]
  const dir = (p: Pt, q: Pt) => (Math.atan2(p[1] - q[1], q[0] - p[0]) * 180) / Math.PI
  const angles = [
    { p: A, from: dir(A, B), to: dir(A, C), name: 'α' },
    { p: B, from: dir(B, C), to: dir(B, A) < 0 ? dir(B, A) + 360 : dir(B, A), name: 'β' },
    { p: C, from: dir(C, A), to: dir(C, B), name: 'γ' },
  ]
  return (
    <Svg label="Allgemeines Dreieck: Seite a liegt gegenüber α, b gegenüber β, c gegenüber γ" h={212}>
      <polygon points={`${A} ${B} ${C}`} stroke="currentColor" strokeWidth={2.5} strokeLinejoin="round" />
      {angles.map((w) => {
        const t = polar(w.p, 36, (w.from + w.to) / 2)
        return (
          <g key={w.name}>
            <Arc c={w.p} r={23} from={w.from} to={w.to} />
            <T x={t[0]} y={t[1] + 4} size={13}>{w.name}</T>
          </g>
        )
      })}
      <T x={28} y={174} muted>A</T>
      <T x={262} y={174} muted>B</T>
      <T x={170} y={25} muted>C</T>
      <T x={222} y={99} size={15} bold>a</T>
      <T x={94} y={96} size={15} bold>b</T>
      <T x={145} y={182} size={15} bold>c</T>
      <T x={150} y={204}>a / sin α = b / sin β = c / sin γ</T>
    </Svg>
  )
}

/* ---------- Chemie ---------- */

function RedoxTransfer() {
  return (
    <Svg label="Redoxreaktion: Teilchen A gibt Elektronen an Teilchen B ab, A wird oxidiert, B reduziert" h={172}>
      <path d="M92 55 Q150 9 208 55" stroke="currentColor" strokeWidth={2} />
      <Head a={[150, 9]} b={[208, 55]} />
      <circle cx={150} cy={32} r={13} fill="currentColor" />
      <T x={150} y={36} size={13} bold white>e⁻</T>
      <Atom p={[70, 80]} s="A" r={28} open />
      <Atom p={[230, 80]} s="B" r={28} open />
      <T x={70} y={138} size={15} bold>Oxidation</T>
      <T x={230} y={138} size={15} bold>Reduktion</T>
      <T x={70} y={158} muted>gibt e⁻ ab</T>
      <T x={230} y={158} muted>nimmt e⁻ auf</T>
    </Svg>
  )
}

type BondKind = 'plain' | 'wedge' | 'dash'

function Molecule({ c, bonds, pairs = [], arc }: { c: Pt; bonds: [number, BondKind?][]; pairs?: number[]; arc?: [number, number] }) {
  return (
    <>
      {pairs.map((deg) => {
        const m = polar(c, 15, deg)
        return (
          <g key={deg} transform={`rotate(${-deg} ${m[0]} ${m[1]})`}>
            <ellipse cx={m[0]} cy={m[1]} rx={9} ry={5.5} stroke="currentColor" strokeWidth={1} className="text-muted" />
            <circle cx={m[0] + 2} cy={m[1] - 2} r={1.5} fill="currentColor" />
            <circle cx={m[0] + 2} cy={m[1] + 2} r={1.5} fill="currentColor" />
          </g>
        )
      })}
      {bonds.map(([deg, kind = 'plain']) => {
        const e = polar(c, 29, deg)
        const l = polar(e, 4.5, deg + 90)
        const r = polar(e, 4.5, deg - 90)
        return (
          <g key={deg}>
            {kind === 'wedge' ? (
              <polygon points={`${c} ${l} ${r}`} fill="currentColor" />
            ) : (
              <L a={c} b={e} dash={kind === 'dash' ? '2 4' : undefined} />
            )}
            <circle cx={e[0]} cy={e[1]} r={5.5} fill="currentColor" />
          </g>
        )
      })}
      {arc && <Arc c={c} r={13} from={arc[0]} to={arc[1]} />}
      <circle cx={c[0]} cy={c[1]} r={7} fill="currentColor" />
    </>
  )
}

function EpaGeometrien() {
  const name = (x: number, y: number, n: string, w: string) => (
    <>
      <T x={x} y={y} size={11} bold>{n}</T>
      <T x={x} y={y + 14} size={11} muted>{w}</T>
    </>
  )
  return (
    <Svg label="Molekülformen nach dem EPA-Modell: linear, trigonal-planar, tetraedrisch, pyramidal und gewinkelt mit Bindungswinkeln" h={218}>
      <Molecule c={[50, 48]} bonds={[[0], [180]]} arc={[0, 180]} />
      {name(50, 90, 'linear', '180°')}
      <Molecule c={[150, 48]} bonds={[[90], [210], [330]]} arc={[90, 210]} />
      {name(150, 90, 'trigonal-planar', '120°')}
      <Molecule c={[250, 48]} bonds={[[90], [199.5], [295, 'wedge'], [335, 'dash']]} arc={[90, 199.5]} />
      {name(250, 90, 'tetraedrisch', '109,5°')}
      <Molecule c={[90, 150]} bonds={[[216.5], [323.5, 'dash'], [268, 'wedge']]} pairs={[90]} arc={[216.5, 323.5]} />
      {name(90, 196, 'pyramidal', 'ca. 107°')}
      <Molecule c={[210, 150]} bonds={[[217.5], [322.5]]} pairs={[55, 125]} arc={[217.5, 322.5]} />
      {name(210, 196, 'gewinkelt', 'ca. 105°')}
    </Svg>
  )
}

function DipolVergleich() {
  const c: Pt = [75, 82]
  const o: Pt = [225, 72]
  const h1 = polar(o, 46, 270 - 52.25)
  const h2 = polar(o, 46, 270 + 52.25)
  return (
    <Svg label="CO₂ ist symmetrisch und hat keinen Gesamtdipol, das gewinkelte H₂O ist ein Dipol">
      <L a={[150, 20]} b={[150, 188]} w={1} muted />
      <T x={75} y={24} size={15} bold>CO₂</T>
      <T x={225} y={24} size={15} bold>H₂O</T>
      {[30, 120].map((x) => (
        <g key={x}>
          <Bond a={c} b={[x, 82]} ra={13} rb={14} off={3.5} />
          <Bond a={c} b={[x, 82]} ra={13} rb={14} off={-3.5} />
          <Atom p={[x, 82]} s="O" />
          <T x={x} y={60} size={13}>δ−</T>
        </g>
      ))}
      <Atom p={c} s="C" open />
      <T x={75} y={60} size={13}>δ+</T>
      {[h1, h2].map((h) => (
        <g key={h[0]}>
          <Bond a={o} b={h} ra={15} rb={11} />
          <Atom p={h} s="H" r={11} open />
          <T x={h[0]} y={h[1] + 27} size={13}>δ+</T>
        </g>
      ))}
      <Atom p={o} s="O" r={15} />
      <T x={225} y={49} size={13}>δ−</T>
      <T x={75} y={163}>symmetrisch</T>
      <T x={75} y={181} size={11} muted>kein Gesamtdipol</T>
      <T x={225} y={163}>gewinkelt</T>
      <T x={225} y={181} size={11} muted>Dipol</T>
    </Svg>
  )
}

function LondonDispersion() {
  // Beide Elektronenhüllen sind nach links verschoben: links δ−, rechts δ+
  return (
    <Svg label="London-Kräfte: kurzzeitig verschobene Elektronenhüllen erzeugen δ+ und δ−, die sich anziehen" h={180}>
      <T x={150} y={24}>Hülle kurz verschoben, Kern (+) bleibt</T>
      {[90, 222].map((x) => (
        <g key={x}>
          <circle cx={x - 12} cy={90} r={43} stroke="currentColor" strokeWidth={2} fill="currentColor" fillOpacity={0.14} />
          <Dot p={[x, 90]} r={9} />
          <T x={x} y={95} size={14} bold white>+</T>
          <T x={x - 36} y={95} size={15} bold>δ−</T>
          <T x={x + 20} y={95} size={14} bold>δ+</T>
        </g>
      ))}
      <L a={[125, 90]} b={[163, 90]} w={2} dash="4 5" />
      <T x={150} y={160} muted>schwache Anziehung</T>
    </Svg>
  )
}

function HBruecke() {
  const o1: Pt = [70, 82]
  const o2: Pt = [202, 82]
  const bridgeH = polar(o1, 46, 0)
  const otherH = polar(o1, 46, -104.5)
  const hs = [polar(o2, 46, 52.25), polar(o2, 46, -52.25)]
  return (
    <Svg label="Wasserstoffbrücke: ein H-Atom (δ+) eines Wassermoleküls zieht das O-Atom (δ−) eines zweiten an" h={172}>
      <Bond a={o1} b={bridgeH} ra={16} rb={11} />
      <Bond a={o1} b={otherH} ra={16} rb={11} />
      {hs.map((h) => (
        <g key={h[1]}>
          <Bond a={o2} b={h} ra={16} rb={11} />
          <Atom p={h} s="H" r={11} open />
        </g>
      ))}
      <Bond a={bridgeH} b={o2} ra={14} rb={20} dash="3 6" />
      <Atom p={o1} s="O" r={16} />
      <Atom p={o2} s="O" r={16} />
      <Atom p={bridgeH} s="H" r={11} open />
      <Atom p={otherH} s="H" r={11} open />
      <T x={bridgeH[0]} y={62} size={14} bold>δ+</T>
      <T x={188} y={56} size={14} bold>δ−</T>
      <T x={150} y={112}>H-Brücke</T>
      <T x={150} y={162} muted>zwischen zwei H₂O-Molekülen</T>
    </Svg>
  )
}

/* ---------- Schreiben ---------- */

function PeelBloecke() {
  const rows: [string, string, string][] = [
    ['P', 'Point', 'deine Aussage'],
    ['E', 'Evidence', 'Beleg'],
    ['E', 'Explanation', 'Erklärung'],
    ['L', 'Link', 'Bezug zur Frage'],
  ]
  return (
    <Svg label="PEEL-Aufbau in vier Blöcken: Point, Evidence, Explanation, Link">
      {rows.map(([k, name, text], i) => {
        const y = 8 + i * 48
        return (
          <g key={name}>
            <Box x={20} y={y} w={260} h={40} tint />
            <rect x={20} y={y} width={40} height={40} rx={8} fill="currentColor" />
            <T x={40} y={y + 26} size={18} bold white>{k}</T>
            <T x={74} y={y + 25} size={14} anchor="start" bold>{name}</T>
            <T x={268} y={y + 25} anchor="end" muted>{text}</T>
          </g>
        )
      })}
    </Svg>
  )
}

function ArgumentBausteine() {
  const rows: [string, string][] = [
    ['Behauptung', 'Was du sagst'],
    ['Grund', '„weil …“'],
    ['Beleg', '„zum Beispiel …“'],
  ]
  return (
    <Svg label="Bausteine eines Arguments: Behauptung, Grund mit weil, Beleg mit zum Beispiel">
      {rows.map(([name, text], i) => {
        const y = 8 + i * 68
        return (
          <g key={name}>
            <Box x={55} y={y} w={190} h={48} tint={i === 0} />
            <T x={150} y={y + 21} size={14} bold>{name}</T>
            <T x={150} y={y + 39} muted>{text}</T>
            {i < 2 && <Arrow a={[150, y + 50]} b={[150, y + 66]} />}
          </g>
        )
      })}
    </Svg>
  )
}

function EroerterungAufbau() {
  return (
    <Svg label="Aufbau einer Erörterung: Einleitung, Hauptteil mit drei Argumenten, Schluss" h={212}>
      <Box x={20} y={6} w={260} h={38} />
      <T x={150} y={30} size={14} bold>Einleitung</T>
      <Arrow a={[150, 46]} b={[150, 60]} />
      <Box x={20} y={62} w={260} h={88} tint />
      <T x={150} y={84} size={14} bold>Hauptteil</T>
      {[1, 2, 3].map((n) => (
        <g key={n}>
          <Box x={30 + (n - 1) * 83} y={98} w={74} h={38} />
          <T x={67 + (n - 1) * 83} y={114} size={11}>Argument</T>
          <T x={67 + (n - 1) * 83} y={129} size={12} bold>{n}</T>
        </g>
      ))}
      <Arrow a={[150, 152]} b={[150, 166]} />
      <Box x={20} y={168} w={260} h={38} />
      <T x={150} y={192} size={14} bold>Schluss</T>
    </Svg>
  )
}

/* ---------- interaktiv ---------- */

function UnitCircleLive({ value }: { value: number }) {
  const deg = clamp(value, 0, 360)
  const O: Pt = [95, 105]
  const r = 70
  const P = polar(O, r, deg)
  const w = (deg * Math.PI) / 180
  const shown = Math.round(deg)
  return (
    <Svg label={`Einheitskreis bei ${shown} Grad: Sinus ${de(Math.sin(w))}, Kosinus ${de(Math.cos(w))}`} h={210}>
      <Axes o={O} xStart={12} yStart={188} xEnd={182} yEnd={18} />
      <circle cx={O[0]} cy={O[1]} r={r} stroke="currentColor" strokeWidth={1.5} />
      <L a={O} b={P} w={1.5} />
      {deg > 0 && <Arc c={O} r={18} from={0} to={deg} w={2} />}
      <L a={O} b={[P[0], O[1]]} w={4.5} dash="1 7" />
      <L a={[P[0], O[1]]} b={P} w={4} />
      <Dot p={P} r={6} />
      <T x={200} y={62} size={16} anchor="start" bold>{`α = ${shown}°`}</T>
      <L a={[201, 98]} b={[217, 98]} w={4} />
      <T x={224} y={102} size={13} anchor="start">sin α</T>
      <T x={224} y={120} size={15} anchor="start" bold>{de(Math.sin(w))}</T>
      <L a={[201, 146]} b={[217, 146]} w={4.5} dash="1 7" />
      <T x={224} y={150} size={13} anchor="start">cos α</T>
      <T x={224} y={168} size={15} anchor="start" bold>{de(Math.cos(w))}</T>
    </Svg>
  )
}

function DipolMeter({ value }: { value: number }) {
  const v = clamp(value, 0, 2)
  const t = v / 2
  const pair = 150 + 32 * t
  const word = v < 0.4 ? 'kaum polar' : v < 0.9 ? 'schwach polar' : v < 1.4 ? 'polar' : 'stark polar'
  return (
    <Svg label={`Elektronegativitätsdifferenz ${de(v)}: Bindung ${word}`} h={188}>
      <L a={[108, 78]} b={[192, 78]} w={1.5} dash="3 4" muted />
      {[80, 220].map((x) => (
        <circle key={x} cx={x} cy={78} r={28} stroke="currentColor" strokeWidth={2} />
      ))}
      <Dot p={[pair, 71]} r={5} />
      <Dot p={[pair, 85]} r={5} />
      <T x={80} y={36} size={14 + 8 * t} bold opacity={0.15 + 0.85 * t}>δ+</T>
      <T x={220} y={36} size={14 + 8 * t} bold opacity={0.15 + 0.85 * t}>δ−</T>
      <rect x={60} y={124} width={180} height={8} rx={4} fill="currentColor" className="text-muted" opacity={0.3} />
      {t > 0 && <rect x={60} y={124} width={Math.max(8, 180 * t)} height={8} rx={4} fill="currentColor" />}
      <T x={150} y={157} size={16} bold>{word}</T>
      <T x={150} y={178} muted>{`ΔEN = ${de(v)}`}</T>
    </Svg>
  )
}

function ImfThermometer({ value }: { value: number }) {
  const i = Math.round(clamp(value, 0, 2))
  const levels = [
    { y: 122, word: 'niedrig', force: 'nur London-Kräfte' },
    { y: 82, word: 'mittel', force: 'Dipol-Dipol' },
    { y: 42, word: 'hoch', force: 'Wasserstoffbrücke' },
  ]
  const now = levels[i]!
  return (
    <Svg label={`Thermometer: ${now.force}, Siedepunkt ${now.word}`}>
      <path d="M34 148 V26 A10 10 0 0 1 54 26 V148 A20 20 0 1 1 34 148 Z" stroke="currentColor" strokeWidth={2} />
      <rect x={39} y={now.y} width={10} height={165 - now.y} fill="currentColor" />
      <circle cx={44} cy={164} r={14} fill="currentColor" />
      {levels.map((l, n) => (
        <g key={l.word}>
          <L a={[58, l.y]} b={[66, l.y]} muted={n !== i} />
          <T x={72} y={l.y + 4.5} size={13} anchor="start" bold={n === i} muted={n !== i}>{l.word}</T>
        </g>
      ))}
      <T x={212} y={68} muted>Siedepunkt</T>
      <T x={212} y={96} size={15} bold>{now.force}</T>
      <T x={212} y={124} size={11} muted>bei ähnlich großen</T>
      <T x={212} y={139} size={11} muted>Molekülen</T>
    </Svg>
  )
}

export const VISUALS: Record<string, V> = {
  'forgetting-curve': ForgettingCurve,
  'leitner-boxes': LeitnerBoxes,
  'parabel-scheitel': ParabelScheitel,
  'parabel-nullstellen': ParabelNullstellen,
  'pythagoras-squares': PythagorasSquares,
  'sekante': Sekante,
  'sohcahtoa-dreieck': SohcahtoaDreieck,
  'einheitskreis': Einheitskreis,
  'sinussatz-dreieck': SinussatzDreieck,
  'redox-transfer': RedoxTransfer,
  'epa-geometrien': EpaGeometrien,
  'dipol-vergleich': DipolVergleich,
  'london-dispersion': LondonDispersion,
  'h-bruecke': HBruecke,
  'peel-bloecke': PeelBloecke,
  'argument-bausteine': ArgumentBausteine,
  'eroerterung-aufbau': EroerterungAufbau,
}

export const INTERACTIVE_VISUALS: Record<string, IV> = {
  'unit-circle-live': UnitCircleLive,
  'dipol-meter': DipolMeter,
  'imf-thermometer': ImfThermometer,
}

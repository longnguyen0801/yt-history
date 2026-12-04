// Flags of the nine Indochina delegations as used in 1954, drawn in code for the seating diagram (owner request 4/12/2026, 0:26).
// Period designs: USA 48 stars (1912–59); USSR 1936–55 (gold star + hammer and sickle); DRV 1945–55 (fat-pointed yellow star);
// State of Vietnam 1948–55 (yellow, three red stripes); Kingdom of Laos 1952–75 (red, white three-headed elephant under a parasol,
// simplified); Kingdom of Cambodia 1948–70 (blue–red–blue, white Angkor Wat, simplified); PRC; UK (Union Flag); France.
// Shown muted (saturate ~0.6, the frame keeps no strong red), always with the caption "drawn for illustration". Never in the China section.
import React from "react";

const W = 90, H = 60;
const star = (cx: number, cy: number, R: number, r: number, rot = -90) => {
  const p: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = ((rot + i * 36) * Math.PI) / 180;
    const rr = i % 2 ? r : R;
    p.push(`${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`);
  }
  return p.join(" ");
};
const RED = "#C0392B", GOLD = "#F2C230", WHITE = "#F4F1EA";

const F: Record<string, React.FC> = {
  fr: () => (<><rect width={30} height={H} fill="#1F3D8C" /><rect x={30} width={30} height={H} fill={WHITE} /><rect x={60} width={30} height={H} fill={RED} /></>),
  uk: () => (
    <>
      <rect width={W} height={H} fill="#1F3366" />
      <path d={`M0 0 L${W} ${H} M${W} 0 L0 ${H}`} stroke={WHITE} strokeWidth={12} />
      <path d={`M0 0 L${W} ${H} M${W} 0 L0 ${H}`} stroke={RED} strokeWidth={4} />
      <path d={`M${W / 2} 0 V${H} M0 ${H / 2} H${W}`} stroke={WHITE} strokeWidth={18} />
      <path d={`M${W / 2} 0 V${H} M0 ${H / 2} H${W}`} stroke={RED} strokeWidth={10} />
    </>
  ),
  us: () => (
    <>
      {Array.from({ length: 13 }, (_, i) => <rect key={i} y={(i * H) / 13} width={W} height={H / 13 + 0.3} fill={i % 2 ? WHITE : RED} />)}
      <rect width={38} height={(7 * H) / 13} fill="#26336B" />
      {Array.from({ length: 48 }, (_, i) => <circle key={i} cx={3 + (i % 8) * 4.6} cy={3 + Math.floor(i / 8) * 5.3} r={1.1} fill={WHITE} />)}
    </>
  ),
  su: () => (
    <>
      <rect width={W} height={H} fill={RED} />
      <polygon points={star(16, 9, 4.2, 1.8)} fill="none" stroke={GOLD} strokeWidth={1} />
      {/* hammer and sickle, simplified */}
      <path d="M10 26 A9 9 0 1 0 24 16" fill="none" stroke={GOLD} strokeWidth={2.4} />
      <path d="M11 17 L22 30" stroke={GOLD} strokeWidth={2.6} />
      <rect x={8} y={14} width={7} height={3.2} transform="rotate(48 11.5 15.6)" fill={GOLD} />
    </>
  ),
  prc: () => (
    <>
      <rect width={W} height={H} fill={RED} />
      <polygon points={star(15, 15, 9, 3.6)} fill={GOLD} />
      <polygon points={star(30, 6, 3, 1.2, -60)} fill={GOLD} />
      <polygon points={star(36, 12, 3, 1.2, -75)} fill={GOLD} />
      <polygon points={star(36, 20, 3, 1.2, -95)} fill={GOLD} />
      <polygon points={star(30, 26, 3, 1.2, -110)} fill={GOLD} />
    </>
  ),
  drv: () => (<><rect width={W} height={H} fill={RED} /><polygon points={star(W / 2, H / 2 + 1, 21, 9.5)} fill={GOLD} /></>),
  sov: () => (
    <>
      <rect width={W} height={H} fill="#F2C230" />
      {[0, 1, 2].map((i) => <rect key={i} y={H / 3 + 2 + i * 7.4} width={W} height={4.4} fill={RED} />)}
    </>
  ),
  la: () => (
    <>
      <rect width={W} height={H} fill={RED} />
      <g fill={WHITE}>
        {/* parasol */}
        <rect x={44} y={6} width={2} height={14} />
        {[0, 1, 2, 3].map((i) => <rect key={i} x={40 - i * 0.6} y={8 + i * 3.2} width={10 + i * 1.2} height={1.6} rx={0.8} />)}
        {/* three-headed elephant on a stepped pedestal */}
        <rect x={30} y={26} width={30} height={13} rx={5} />
        {[0, 1, 2].map((i) => <rect key={i} x={30 + i * 9} y={22} width={9} height={8} rx={3} />)}
        <rect x={28} y={30} width={4} height={12} rx={2} />
        <rect x={33} y={37} width={4} height={8} /><rect x={43} y={37} width={4} height={8} /><rect x={53} y={37} width={4} height={8} />
        {[0, 1, 2, 3, 4].map((i) => <rect key={i} x={25 + i * 2} y={45 + i * 2} width={40 - i * 4} height={2} />)}
      </g>
    </>
  ),
  kh: () => (
    <>
      <rect width={W} height={H / 4} fill="#1F3D8C" />
      <rect y={H / 4} width={W} height={H / 2} fill={RED} />
      <rect y={(3 * H) / 4} width={W} height={H / 4} fill="#1F3D8C" />
      <g fill={WHITE}>
        <rect x={27} y={36} width={36} height={6} />
        <polygon points="45,19 49,36 41,36" />
        <polygon points="35,25 38,36 32,36" /><polygon points="55,25 58,36 52,36" />
        <polygon points="29,29 31,36 27,36" /><polygon points="61,29 63,36 59,36" />
      </g>
    </>
  ),
};

/** a 1954 flag centred at (x, y), `h` px tall, muted */
export const Flag1954: React.FC<{ id: string; x: number; y: number; h?: number; opacity?: number }> = ({ id, x, y, h = 56, opacity = 1 }) => {
  const C = F[id];
  if (!C) return null;
  const k = h / H;
  return (
    <g transform={`translate(${x - (W * k) / 2} ${y - h / 2}) scale(${k})`} opacity={opacity} style={{ filter: "saturate(0.6) brightness(0.95)" }}>
      <clipPath id={`fc-${id}`}><rect width={W} height={H} rx={3} /></clipPath>
      <g clipPath={`url(#fc-${id})`}><C /></g>
      <rect width={W} height={H} rx={3} fill="none" stroke="#1E1B18" strokeOpacity={0.6} strokeWidth={1.5} />
    </g>
  );
};

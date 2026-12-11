'use client';

import type { ReactElement } from 'react';
import type { TankShape } from '@/lib/tools/tank';

const INK = '#e7eef6';
const DIM = '#93a0b0';
const HIDDEN = '#7f8b9a';
const FONT = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

type DrawProps = { ratio: number; showFill: boolean };

function Ext({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={DIM} strokeWidth="1" />;
}

function HDim({ x1, x2, y, label }: { x1: number; x2: number; y: number; label: string }) {
  const left = Math.min(x1, x2);
  const right = Math.max(x1, x2);
  return (
    <g>
      <line x1={left} y1={y} x2={right} y2={y} stroke={DIM} strokeWidth="1.2" markerStart="url(#tank-arrow)" markerEnd="url(#tank-arrow)" />
      <text x={(left + right) / 2} y={y - 8} textAnchor="middle" fill={INK} fontSize="15" fontFamily={FONT} fontWeight="700">{label}</text>
    </g>
  );
}

function VDim({ x, y1, y2, label, side }: { x: number; y1: number; y2: number; label: string; side: 'left' | 'right' }) {
  const top = Math.min(y1, y2);
  const bot = Math.max(y1, y2);
  const anchor = side === 'left' ? 'end' : 'start';
  const tx = side === 'left' ? x - 8 : x + 8;
  const marked = bot - top >= 22;
  return (
    <g>
      <line x1={x} y1={top} x2={x} y2={bot} stroke={DIM} strokeWidth="1.2" markerStart={marked ? 'url(#tank-arrow)' : undefined} markerEnd={marked ? 'url(#tank-arrow)' : undefined} />
      <text x={tx} y={(top + bot) / 2 + 5} textAnchor={anchor} fill={INK} fontSize="15" fontFamily={FONT} fontWeight="700">{label}</text>
    </g>
  );
}

function ADim({ x1, y1, x2, y2, offset, label }: { x1: number; y1: number; x2: number; y2: number; offset: number; label: string }) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * offset;
  const ny = (dx / len) * offset;
  const ax1 = x1 + nx;
  const ay1 = y1 + ny;
  const ax2 = x2 + nx;
  const ay2 = y2 + ny;
  const sign = offset >= 0 ? 1 : -1;
  const lx = (ax1 + ax2) / 2 + (-dy / len) * 14 * sign;
  const ly = (ay1 + ay2) / 2 + (dx / len) * 14 * sign;
  return (
    <g>
      <Ext x1={x1} y1={y1} x2={ax1} y2={ay1} />
      <Ext x1={x2} y1={y2} x2={ax2} y2={ay2} />
      <line x1={ax1} y1={ay1} x2={ax2} y2={ay2} stroke={DIM} strokeWidth="1.2" markerStart="url(#tank-arrow)" markerEnd="url(#tank-arrow)" />
      <text x={lx} y={ly + 5} textAnchor="middle" fill={INK} fontSize="15" fontFamily={FONT} fontWeight="700">{label}</text>
    </g>
  );
}

function Water({ clip, x, y, width, height }: { clip: string; x: number; y: number; width: number; height: number }) {
  if (height <= 0.5) return null;
  return (
    <g clipPath={`url(#${clip})`}>
      <rect x={x} y={y} width={width} height={height + 4} fill="url(#tank-water)" />
      <line x1={x} x2={x + width} y1={y} y2={y} stroke="#e7f6ff" strokeWidth="1.6" />
    </g>
  );
}

function HorizontalCylinder({ ratio, showFill }: DrawProps) {
  const r = 74;
  const cy = 220;
  const x0 = 176;
  const x1 = 438;
  const top = cy - r;
  const bot = cy + r;
  const sy = bot - ratio * 2 * r;
  return (
    <g>
      <clipPath id="tank-cylh">
        <circle cx={x0} cy={cy} r={r} />
        <circle cx={x1} cy={cy} r={r} />
        <rect x={x0} y={top} width={x1 - x0} height={2 * r} />
      </clipPath>
      <ellipse cx={(x0 + x1) / 2} cy={bot + 28} rx="170" ry="12" fill="#000" opacity="0.28" />
      <circle cx={x1} cy={cy} r={r} fill="url(#tank-shell-far)" />
      <rect x={x0} y={top} width={x1 - x0} height={2 * r} fill="url(#tank-shell)" />
      <circle cx={x0} cy={cy} r={r} fill="url(#tank-shell-face)" />
      {showFill ? <Water clip="tank-cylh" x={x0 - r - 2} y={sy} width={x1 - x0 + 2 * r + 8} height={bot - sy} /> : null}
      <path d={`M ${x1} ${top} A ${r} ${r} 0 0 0 ${x1} ${bot}`} fill="none" stroke={HIDDEN} strokeWidth="1.3" strokeDasharray="4 3" />
      <path d={`M ${x1} ${top} A ${r} ${r} 0 0 1 ${x1} ${bot}`} fill="none" stroke={INK} strokeWidth="1.7" />
      <line x1={x0} y1={top} x2={x1} y2={top} stroke={INK} strokeWidth="1.7" />
      <line x1={x0} y1={bot} x2={x1} y2={bot} stroke={INK} strokeWidth="1.7" />
      <circle cx={x0} cy={cy} r={r} fill="none" stroke={INK} strokeWidth="1.7" />
      <path d={`M ${x0 + 18} ${top + 16} Q ${(x0 + x1) / 2} ${top + 8} ${x1 - 16} ${top + 14}`} fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="2.2" />
      <Ext x1={x0} y1={top} x2={x0 - r - 6} y2={top} />
      <Ext x1={x0} y1={bot} x2={x0 - r - 6} y2={bot} />
      <VDim x={x0 - r - 20} y1={top} y2={bot} label="d" side="left" />
      <Ext x1={x0} y1={top} x2={x0} y2={top - 26} />
      <Ext x1={x1} y1={top} x2={x1} y2={top - 26} />
      <HDim x1={x0} x2={x1} y={top - 32} label="l" />
      {showFill ? (
        <>
          <Ext x1={x1 + r} y1={sy} x2={x1 + r + 16} y2={sy} />
          <Ext x1={x1 + r} y1={bot} x2={x1 + r + 16} y2={bot} />
          <VDim x={x1 + r + 30} y1={sy} y2={bot} label="f" side="right" />
        </>
      ) : null}
    </g>
  );
}

function VerticalCylinder({ ratio, showFill }: DrawProps) {
  const cx = 318;
  const rx = 96;
  const ry = 28;
  const top = 128;
  const bot = 318;
  const sy = bot - ratio * (bot - top);
  return (
    <g>
      <clipPath id="tank-cylv">
        <ellipse cx={cx} cy={top} rx={rx} ry={ry} />
        <ellipse cx={cx} cy={bot} rx={rx} ry={ry} />
        <rect x={cx - rx} y={top} width={rx * 2} height={bot - top} />
      </clipPath>
      <ellipse cx={cx} cy={bot + ry + 18} rx={rx + 24} ry="12" fill="#000" opacity="0.28" />
      <ellipse cx={cx} cy={bot} rx={rx} ry={ry} fill="url(#tank-shell-far)" />
      <rect x={cx - rx} y={top} width={rx * 2} height={bot - top} fill="url(#tank-shell)" />
      <ellipse cx={cx} cy={top} rx={rx} ry={ry} fill="url(#tank-shell-face)" />
      {showFill ? <Water clip="tank-cylv" x={cx - rx - 2} y={sy} width={rx * 2 + 4} height={bot + ry - sy} /> : null}
      {showFill && ratio < 0.98 ? <ellipse cx={cx} cy={sy} rx={rx - 1} ry={ry - 1} fill="#8fd4ff" fillOpacity="0.35" stroke="#e7f6ff" strokeWidth="1.3" /> : null}
      <path d={`M ${cx - rx} ${bot} A ${rx} ${ry} 0 0 1 ${cx + rx} ${bot}`} fill="none" stroke={HIDDEN} strokeWidth="1.3" strokeDasharray="4 3" />
      <path d={`M ${cx - rx} ${bot} A ${rx} ${ry} 0 0 0 ${cx + rx} ${bot}`} fill="none" stroke={INK} strokeWidth="1.7" />
      <line x1={cx - rx} y1={top} x2={cx - rx} y2={bot} stroke={INK} strokeWidth="1.7" />
      <line x1={cx + rx} y1={top} x2={cx + rx} y2={bot} stroke={INK} strokeWidth="1.7" />
      <ellipse cx={cx} cy={top} rx={rx} ry={ry} fill="none" stroke={INK} strokeWidth="1.7" />
      <Ext x1={cx - rx} y1={top - ry} x2={cx - rx} y2={top - ry - 22} />
      <Ext x1={cx + rx} y1={top - ry} x2={cx + rx} y2={top - ry - 22} />
      <HDim x1={cx - rx} x2={cx + rx} y={top - ry - 28} label="d" />
      <Ext x1={cx + rx} y1={top} x2={cx + rx + 26} y2={top} />
      <Ext x1={cx + rx} y1={bot} x2={cx + rx + 26} y2={bot} />
      <VDim x={cx + rx + 40} y1={top} y2={bot} label="h" side="right" />
      {showFill ? (
        <>
          <Ext x1={cx - rx} y1={sy} x2={cx - rx - 22} y2={sy} />
          <Ext x1={cx - rx} y1={bot} x2={cx - rx - 22} y2={bot} />
          <VDim x={cx - rx - 36} y1={sy} y2={bot} label="f" side="left" />
        </>
      ) : null}
    </g>
  );
}

function RectangularTank({ ratio, showFill }: DrawProps) {
  const x = 176;
  const y = 132;
  const w = 214;
  const h = 156;
  const ox = 92;
  const oy = -54;
  const sy = y + h - ratio * h;
  const front = `${x},${y} ${x + w},${y} ${x + w},${y + h} ${x},${y + h}`;
  return (
    <g>
      <clipPath id="tank-rect-front"><polygon points={front} /></clipPath>
      <ellipse cx={x + w / 2 + ox / 2} cy={y + h + 36} rx="180" ry="12" fill="#000" opacity="0.28" />
      <polygon points={`${x + ox},${y + oy} ${x + w + ox},${y + oy} ${x + w + ox},${y + h + oy} ${x + ox},${y + h + oy}`} fill="url(#tank-shell-far)" stroke={HIDDEN} strokeWidth="1.2" strokeDasharray="4 3" />
      <polygon points={`${x + w},${y} ${x + w + ox},${y + oy} ${x + w + ox},${y + h + oy} ${x + w},${y + h}`} fill="url(#tank-shell)" stroke={INK} strokeWidth="1.6" />
      <polygon points={`${x},${y} ${x + ox},${y + oy} ${x + w + ox},${y + oy} ${x + w},${y}`} fill="url(#tank-shell-face)" stroke={INK} strokeWidth="1.6" />
      <polygon points={front} fill="url(#tank-shell)" stroke={INK} strokeWidth="1.7" />
      {showFill ? (
        <>
          <polygon points={`${x + w},${sy} ${x + w + ox},${sy + oy} ${x + w + ox},${y + h + oy} ${x + w},${y + h}`} fill="url(#tank-water)" />
          <g clipPath="url(#tank-rect-front)">
            <rect x={x} y={sy} width={w} height={y + h - sy} fill="url(#tank-water)" />
          </g>
          {ratio < 0.995 ? <polygon points={`${x},${sy} ${x + ox},${sy + oy} ${x + w + ox},${sy + oy} ${x + w},${sy}`} fill="#8fd4ff" fillOpacity="0.38" stroke="#e7f6ff" strokeWidth="1.2" /> : null}
        </>
      ) : null}
      <line x1={x + ox} y1={y + oy} x2={x + ox} y2={y + h + oy} stroke={HIDDEN} strokeWidth="1.2" strokeDasharray="4 3" />
      <line x1={x + ox} y1={y + h + oy} x2={x} y2={y + h} stroke={HIDDEN} strokeWidth="1.2" strokeDasharray="4 3" />
      <HDim x1={x} x2={x + w} y={y + h + 36} label="w" />
      <Ext x1={x} y1={y + h} x2={x} y2={y + h + 28} />
      <Ext x1={x + w} y1={y + h} x2={x + w} y2={y + h + 28} />
      <ADim x1={x + w} y1={y + h} x2={x + w + ox} y2={y + h + oy} offset={26} label="l" />
      <Ext x1={x + w + ox} y1={y + oy} x2={x + w + ox + 24} y2={y + oy} />
      <Ext x1={x + w + ox} y1={y + h + oy} x2={x + w + ox + 24} y2={y + h + oy} />
      <VDim x={x + w + ox + 40} y1={y + oy} y2={y + h + oy} label="h" side="right" />
      {showFill ? (
        <>
          <Ext x1={x} y1={sy} x2={x - 22} y2={sy} />
          <Ext x1={x} y1={y + h} x2={x - 22} y2={y + h} />
          <VDim x={x - 36} y1={sy} y2={y + h} label="f" side="left" />
        </>
      ) : null}
    </g>
  );
}

function stadiumVertical(cx: number, topCy: number, r: number, straight: number) {
  const botCy = topCy + straight;
  return `M ${cx - r} ${topCy} A ${r} ${r} 0 0 1 ${cx + r} ${topCy} L ${cx + r} ${botCy} A ${r} ${r} 0 0 1 ${cx - r} ${botCy} Z`;
}

function stadiumHorizontal(leftCx: number, cy: number, r: number, straight: number) {
  const rightCx = leftCx + straight;
  return `M ${leftCx} ${cy - r} A ${r} ${r} 0 0 0 ${leftCx} ${cy + r} L ${rightCx} ${cy + r} A ${r} ${r} 0 0 0 ${rightCx} ${cy - r} Z`;
}

function VerticalOval({ ratio, showFill }: DrawProps) {
  const cx = 228;
  const r = 52;
  const straight = 104;
  const topCy = 148;
  const botCy = topCy + straight;
  const dx = 78;
  const dy = -70;
  const top = topCy - r;
  const bot = botCy + r;
  const sy = bot - ratio * (bot - top);
  const d = stadiumVertical(cx, topCy, r, straight);
  const right = cx + r + dx + 36;
  return (
    <g>
      <clipPath id="tank-ovalv"><path d={d} /></clipPath>
      <ellipse cx={cx + 30} cy={bot + 28} rx="140" ry="12" fill="#000" opacity="0.28" />
      <g transform={`translate(${dx} ${dy})`}>
        <path d={d} fill="url(#tank-shell-far)" stroke={HIDDEN} strokeWidth="1.25" />
      </g>
      <line x1={cx} y1={top} x2={cx + dx} y2={top + dy} stroke={INK} strokeWidth="1.45" />
      <line x1={cx + r} y1={topCy} x2={cx + r + dx} y2={topCy + dy} stroke={INK} strokeWidth="1.45" />
      <line x1={cx + r} y1={botCy} x2={cx + r + dx} y2={botCy + dy} stroke={INK} strokeWidth="1.45" />
      <path d={d} fill="url(#tank-shell)" stroke={INK} strokeWidth="1.7" />
      {showFill ? <Water clip="tank-ovalv" x={cx - r - 4} y={sy} width={r * 2 + 8} height={bot - sy} /> : null}
      <HDim x1={cx - r} x2={cx + r} y={bot + 34} label="w" />
      <Ext x1={cx - r} y1={bot} x2={cx - r} y2={bot + 26} />
      <Ext x1={cx + r} y1={bot} x2={cx + r} y2={bot + 26} />
      <Ext x1={cx + r} y1={top} x2={right - 8} y2={top} />
      <Ext x1={cx + r} y1={bot} x2={right - 8} y2={bot} />
      <VDim x={right + 8} y1={top} y2={bot} label="h" side="right" />
      <Ext x1={cx + r} y1={topCy} x2={right - 36} y2={topCy} />
      <Ext x1={cx + r} y1={botCy} x2={right - 36} y2={botCy} />
      <VDim x={right - 22} y1={topCy} y2={botCy} label="a" side="right" />
      <ADim x1={cx} y1={top} x2={cx + dx} y2={top + dy} offset={-22} label="l" />
      {showFill ? (
        <>
          <Ext x1={cx - r} y1={sy} x2={cx - r - 20} y2={sy} />
          <Ext x1={cx - r} y1={bot} x2={cx - r - 20} y2={bot} />
          <VDim x={cx - r - 36} y1={sy} y2={bot} label="f" side="left" />
        </>
      ) : null}
    </g>
  );
}

function HorizontalOval({ ratio, showFill }: DrawProps) {
  const left = 168;
  const cy = 214;
  const r = 52;
  const straight = 96;
  const right = left + straight;
  const dx = 150;
  const dy = -36;
  const top = cy - r;
  const bot = cy + r;
  const sy = bot - ratio * (bot - top);
  const d = stadiumHorizontal(left, cy, r, straight);
  return (
    <g>
      <clipPath id="tank-ovalh"><path d={d} /></clipPath>
      <ellipse cx={(left + right) / 2 + 40} cy={bot + 34} rx="170" ry="12" fill="#000" opacity="0.28" />
      <g transform={`translate(${dx} ${dy})`}>
        <path d={d} fill="url(#tank-shell-far)" stroke={HIDDEN} strokeWidth="1.25" />
      </g>
      <line x1={left} y1={top} x2={left + dx} y2={top + dy} stroke={INK} strokeWidth="1.4" />
      <line x1={right} y1={top} x2={right + dx} y2={top + dy} stroke={INK} strokeWidth="1.4" />
      <line x1={right} y1={bot} x2={right + dx} y2={bot + dy} stroke={INK} strokeWidth="1.4" />
      <path d={d} fill="url(#tank-shell)" stroke={INK} strokeWidth="1.7" />
      {showFill ? <Water clip="tank-ovalh" x={left - r - 4} y={sy} width={right - left + 2 * r + 8} height={bot - sy} /> : null}
      <Ext x1={left} y1={top} x2={left - r - 16} y2={top} />
      <Ext x1={left} y1={bot} x2={left - r - 16} y2={bot} />
      <VDim x={left - r - 32} y1={top} y2={bot} label="h" side="left" />
      <HDim x1={left - r} x2={right + r} y={bot + 34} label="w" />
      <Ext x1={left - r} y1={bot} x2={left - r} y2={bot + 26} />
      <Ext x1={right + r} y1={bot} x2={right + r} y2={bot + 26} />
      <ADim x1={(left + right) / 2} y1={top} x2={(left + right) / 2 + dx} y2={top + dy} offset={-26} label="l" />
      {showFill ? (
        <>
          <Ext x1={right + r} y1={sy} x2={right + r + 18} y2={sy} />
          <Ext x1={right + r} y1={bot} x2={right + r + 18} y2={bot} />
          <VDim x={right + r + 34} y1={sy} y2={bot} label="f" side="right" />
        </>
      ) : null}
    </g>
  );
}

function headPath(xL: number, xR: number, cy: number, r: number, depth: number) {
  return `M ${xL} ${cy - r} A ${depth} ${r} 0 0 0 ${xL} ${cy + r} L ${xR} ${cy + r} A ${depth} ${r} 0 0 0 ${xR} ${cy - r} Z`;
}

function HeadedTank({ ratio, showFill, depth }: DrawProps & { depth: number }) {
  const r = 70;
  const cy = 214;
  const xL = 250;
  const xR = 430;
  const top = cy - r;
  const bot = cy + r;
  const sy = bot - ratio * 2 * r;
  const d = headPath(xL, xR, cy, r, depth);
  return (
    <g>
      <clipPath id="tank-head"><path d={d} /></clipPath>
      <ellipse cx={(xL + xR) / 2} cy={bot + 30} rx="180" ry="12" fill="#000" opacity="0.28" />
      <path d={d} fill="url(#tank-shell)" />
      <ellipse cx={xL} cy={cy} rx="16" ry={r - 1} fill="url(#tank-shell-face)" stroke={INK} strokeWidth="1.3" />
      <ellipse cx={xR} cy={cy} rx="16" ry={r - 1} fill="none" stroke={HIDDEN} strokeWidth="1.2" strokeDasharray="3 3" />
      {showFill ? <Water clip="tank-head" x={xL - depth - 4} y={sy} width={xR - xL + depth * 2 + 8} height={bot - sy} /> : null}
      <path d={d} fill="none" stroke={INK} strokeWidth="1.7" />
      <path d={`M ${xL + 8} ${top + 18} Q ${(xL + xR) / 2} ${top + 8} ${xR - 8} ${top + 16}`} fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="2.2" />
      <Ext x1={xL} y1={top} x2={xL - depth - 14} y2={top} />
      <Ext x1={xL} y1={bot} x2={xL - depth - 14} y2={bot} />
      <VDim x={xL - depth - 30} y1={top} y2={bot} label="d" side="left" />
      <Ext x1={xL} y1={top} x2={xL} y2={top - 26} />
      <Ext x1={xR} y1={top} x2={xR} y2={top - 26} />
      <HDim x1={xL} x2={xR} y={top - 32} label="a" />
      {showFill ? (
        <>
          <Ext x1={xR + depth} y1={sy} x2={xR + depth + 16} y2={sy} />
          <Ext x1={xR + depth} y1={bot} x2={xR + depth + 16} y2={bot} />
          <VDim x={xR + depth + 32} y1={sy} y2={bot} label="f" side="right" />
        </>
      ) : null}
    </g>
  );
}

function VerticalCapsule({ ratio, showFill }: DrawProps) {
  const cx = 318;
  const r = 68;
  const straight = 112;
  const topSpring = 150;
  const botSpring = topSpring + straight;
  const top = topSpring - r;
  const bot = botSpring + r;
  const sy = bot - ratio * (bot - top);
  const d = `M ${cx - r} ${topSpring} A ${r} ${r} 0 0 1 ${cx + r} ${topSpring} L ${cx + r} ${botSpring} A ${r} ${r} 0 0 1 ${cx - r} ${botSpring} Z`;
  const surfaceInWall = sy > topSpring + 4 && sy < botSpring - 4;
  return (
    <g>
      <clipPath id="tank-capv"><path d={d} /></clipPath>
      <ellipse cx={cx} cy={bot + 22} rx={r + 30} ry="12" fill="#000" opacity="0.28" />
      <path d={d} fill="url(#tank-shell)" />
      {showFill ? <Water clip="tank-capv" x={cx - r - 4} y={sy} width={r * 2 + 8} height={bot - sy} /> : null}
      {showFill && surfaceInWall ? <ellipse cx={cx} cy={sy} rx={r - 2} ry="14" fill="#8fd4ff" fillOpacity="0.28" stroke="#e7f6ff" strokeWidth="1.1" /> : null}
      <path d={d} fill="none" stroke={INK} strokeWidth="1.7" />
      <ellipse cx={cx} cy={topSpring} rx={r} ry="16" fill="none" stroke={INK} strokeWidth="1.35" />
      <HDim x1={cx - r} x2={cx + r} y={topSpring - r - 28} label="d" />
      <Ext x1={cx - r} y1={top} x2={cx - r} y2={top - 20} />
      <Ext x1={cx + r} y1={top} x2={cx + r} y2={top - 20} />
      <Ext x1={cx + r} y1={topSpring} x2={cx + r + 28} y2={topSpring} />
      <Ext x1={cx + r} y1={botSpring} x2={cx + r + 28} y2={botSpring} />
      <VDim x={cx + r + 44} y1={topSpring} y2={botSpring} label="a" side="right" />
      {showFill ? (
        <>
          <Ext x1={cx - r} y1={sy} x2={cx - r - 22} y2={sy} />
          <Ext x1={cx - r} y1={bot} x2={cx - r - 22} y2={bot} />
          <VDim x={cx - r - 38} y1={sy} y2={bot} label="f" side="left" />
        </>
      ) : null}
    </g>
  );
}

function EllipseTank({ ratio, showFill }: DrawProps) {
  const x0 = 196;
  const x1 = 448;
  const cy = 214;
  const rx = 72;
  const ry = 58;
  const top = cy - ry;
  const bot = cy + ry;
  const sy = bot - ratio * (bot - top);
  return (
    <g>
      <clipPath id="tank-ell">
        <ellipse cx={x0} cy={cy} rx={rx} ry={ry} />
        <ellipse cx={x1} cy={cy} rx={rx} ry={ry} />
        <rect x={x0} y={top} width={x1 - x0} height={bot - top} />
      </clipPath>
      <ellipse cx={(x0 + x1) / 2} cy={bot + 28} rx="180" ry="12" fill="#000" opacity="0.28" />
      <ellipse cx={x1} cy={cy} rx={rx} ry={ry} fill="url(#tank-shell-far)" />
      <rect x={x0} y={top} width={x1 - x0} height={bot - top} fill="url(#tank-shell)" />
      <ellipse cx={x0} cy={cy} rx={rx} ry={ry} fill="url(#tank-shell-face)" />
      {showFill ? <Water clip="tank-ell" x={x0 - rx - 2} y={sy} width={x1 - x0 + rx * 2 + 6} height={bot - sy} /> : null}
      <path d={`M ${x1} ${top} A ${rx} ${ry} 0 0 0 ${x1} ${bot}`} fill="none" stroke={HIDDEN} strokeWidth="1.3" strokeDasharray="4 3" />
      <path d={`M ${x1} ${top} A ${rx} ${ry} 0 0 1 ${x1} ${bot}`} fill="none" stroke={INK} strokeWidth="1.7" />
      <line x1={x0} y1={top} x2={x1} y2={top} stroke={INK} strokeWidth="1.7" />
      <line x1={x0} y1={bot} x2={x1} y2={bot} stroke={INK} strokeWidth="1.7" />
      <ellipse cx={x0} cy={cy} rx={rx} ry={ry} fill="none" stroke={INK} strokeWidth="1.7" />
      <Ext x1={x0} y1={top} x2={x0 - rx - 8} y2={top} />
      <Ext x1={x0} y1={bot} x2={x0 - rx - 8} y2={bot} />
      <VDim x={x0 - rx - 24} y1={top} y2={bot} label="h" side="left" />
      <HDim x1={x0 - rx} x2={x0 + rx} y={bot + 30} label="w" />
      <Ext x1={x0 - rx} y1={bot} x2={x0 - rx} y2={bot + 22} />
      <Ext x1={x0 + rx} y1={bot} x2={x0 + rx} y2={bot + 22} />
      <Ext x1={x0} y1={top} x2={x0} y2={top - 24} />
      <Ext x1={x1} y1={top} x2={x1} y2={top - 24} />
      <HDim x1={x0} x2={x1} y={top - 30} label="l" />
      {showFill ? (
        <>
          <Ext x1={x1 + rx} y1={sy} x2={x1 + rx + 14} y2={sy} />
          <Ext x1={x1 + rx} y1={bot} x2={x1 + rx + 14} y2={bot} />
          <VDim x={x1 + rx + 30} y1={sy} y2={bot} label="f" side="right" />
        </>
      ) : null}
    </g>
  );
}

const SHAPES: Record<TankShape, (props: DrawProps) => ReactElement> = {
  cyl_h: HorizontalCylinder,
  cyl_v: VerticalCylinder,
  rect: RectangularTank,
  oval_h: HorizontalOval,
  oval_v: VerticalOval,
  cap_h: props => <HeadedTank {...props} depth={70} />,
  cap_v: VerticalCapsule,
  ell_h: props => <HeadedTank {...props} depth={36} />,
  dish_h: props => <HeadedTank {...props} depth={20} />,
  ellipse: EllipseTank,
};

const NAMES: Record<TankShape, string> = {
  cyl_h: 'Horizontal cylinder',
  cyl_v: 'Vertical cylinder',
  rect: 'Rectangular tank',
  oval_h: 'Horizontal oval tank',
  oval_v: 'Vertical oval tank',
  cap_h: 'Horizontal capsule',
  cap_v: 'Vertical capsule',
  ell_h: 'Horizontal tank with 2:1 elliptical heads',
  dish_h: 'Horizontal tank with dish ends',
  ellipse: 'Horizontal elliptical tank',
};

export default function TankDiagram({ shape, fill }: { shape: TankShape; fill: number | null }) {
  const ratio = fill == null ? 0 : Math.max(0, Math.min(1, fill));
  const showFill = fill != null && fill > 0;
  const Shape = SHAPES[shape];
  const level = fill == null ? 'no liquid shown' : `${Math.round(ratio * 100)} percent of the vertical dimension`;
  return (
    <svg viewBox="0 0 720 430" role="img" aria-label={`${NAMES[shape]} with dimension arrows. Liquid level: ${level}.`} data-testid="tank-diagram" data-shape={shape} data-fill={fill == null ? '' : ratio.toFixed(3)}>
      <defs>
        <marker id="tank-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
          <path d="M0.5 1 L9 5 L0.5 9 Z" fill="#9aabba" />
        </marker>
        <linearGradient id="tank-shell" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#465266" />
          <stop offset="48%" stopColor="#2a3340" />
          <stop offset="100%" stopColor="#1a212b" />
        </linearGradient>
        <linearGradient id="tank-shell-face" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#526074" />
          <stop offset="100%" stopColor="#2c3644" />
        </linearGradient>
        <linearGradient id="tank-shell-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#323b48" />
          <stop offset="100%" stopColor="#1a2028" />
        </linearGradient>
        <linearGradient id="tank-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b7e4ff" stopOpacity="0.55" />
          <stop offset="18%" stopColor="#4aa8ef" stopOpacity="0.62" />
          <stop offset="100%" stopColor="#145ea8" stopOpacity="0.82" />
        </linearGradient>
      </defs>
      <Shape ratio={ratio} showFill={showFill} />
    </svg>
  );
}

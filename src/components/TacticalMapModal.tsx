import { Crosshair, Eye, EyeOff, MapPin, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import type { HudSnapshot } from '../game/engine.ts';
import type { RoomState } from '../shared/gameData.ts';
import {
  MAP_HALF_D,
  MAP_HALF_W,
  WAREHOUSE_BOXES,
  WAREHOUSE_RAMPS,
  type BoxCollider,
} from '../shared/warehouseMap.ts';

interface TacticalMapModalProps {
  hud: HudSnapshot;
  room: RoomState | null;
  waypoint: { x: number; z: number } | null;
  onSetWaypoint: (wp: { x: number; z: number } | null) => void;
  onClose: () => void;
}

const GRID_COLS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const GRID_ROWS = ['1', '2', '3', '4', '5', '6'];

function boxColorHex(box: BoxCollider): string {
  if (typeof box.color === 'number') {
    return `#${box.color.toString(16).padStart(6, '0')}`;
  }
  switch (box.kind) {
    case 'wall':
      return '#1e293b';
    case 'mezzanine':
      return '#1f323a';
    case 'shelf':
      return '#475569';
    case 'office':
      return '#334155';
    case 'crate':
      return '#7c5329';
    case 'barrier':
      return '#64748b';
    case 'pillar':
      return '#94a3b8';
    case 'railing':
      return '#d97706';
    case 'container':
      return '#2b5b84';
    default:
      return '#475569';
  }
}

export function TacticalMapModal({
  hud,
  room,
  waypoint,
  onSetWaypoint,
  onClose,
}: TacticalMapModalProps) {
  const [showLoot, setShowLoot] = useState(true);
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleMapClick = useCallback(
    (e: MouseEvent<SVGSVGElement>) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      // Map pointer coordinates into SVG viewBox (-32..32, -24..24) with preserveAspectRatio="xMidYMid meet"
      const vbW = MAP_HALF_W * 2;
      const vbH = MAP_HALF_D * 2;
      const scale = Math.min(rect.width / vbW, rect.height / vbH);
      const renderedW = vbW * scale;
      const renderedH = vbH * scale;
      const offsetX = rect.left + (rect.width - renderedW) / 2;
      const offsetY = rect.top + (rect.height - renderedH) / 2;

      const normX = (e.clientX - offsetX) / renderedW;
      const normY = (e.clientY - offsetY) / renderedH;
      if (normX < 0 || normX > 1 || normY < 0 || normY > 1) return;

      const wx = Math.max(-MAP_HALF_W + 0.5, Math.min(MAP_HALF_W - 0.5, normX * vbW - MAP_HALF_W));
      const wz = Math.max(-MAP_HALF_D + 0.5, Math.min(MAP_HALF_D - 0.5, normY * vbH - MAP_HALF_D));

      if (waypoint && Math.hypot(waypoint.x - wx, waypoint.z - wz) < 1.8) {
        onSetWaypoint(null);
      } else {
        onSetWaypoint({ x: Math.round(wx * 10) / 10, z: Math.round(wz * 10) / 10 });
      }
    },
    [waypoint, onSetWaypoint],
  );

  const mins = String(Math.floor((room?.timeRemaining ?? 0) / 60)).padStart(2, '0');
  const secs = String((room?.timeRemaining ?? 0) % 60).padStart(2, '0');
  const yawDeg = (-hud.playerPos.yaw * 180) / Math.PI;
  const wpDistance = waypoint
    ? Math.round(Math.hypot(waypoint.x - hud.playerPos.x, waypoint.z - hud.playerPos.z))
    : null;

  return (
    <div
      data-ui="true"
      className="fixed inset-0 z-50 flex flex-col bg-[#071011]/94 backdrop-blur-sm text-white select-none"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Top Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-400/20 bg-[#0b1819]/95 px-3 py-2 sm:px-5"
        dir="rtl"
      >
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded border border-amber-400/40 bg-amber-500/15 text-amber-300">
            <Crosshair className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-xs sm:text-sm font-extrabold text-amber-300 leading-tight">
              الخريطة التكتيكية — المستودع الصناعي
            </h2>
            <p className="text-[10px] text-slate-400 font-mono-num" dir="ltr">
              64m × 48m · BLU {room?.blueScore ?? 0} : {room?.redScore ?? 0} RED · {mins}:{secs}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLoot((s) => !s)}
            className={`flex items-center gap-1.5 rounded border px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
              showLoot
                ? 'border-emerald-400/60 bg-emerald-500/15 text-emerald-300'
                : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            {showLoot ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
            <span>الغنائم</span>
          </button>

          {waypoint && (
            <button
              type="button"
              onClick={() => onSetWaypoint(null)}
              className="flex items-center gap-1.5 rounded border border-amber-400/50 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-300 hover:bg-amber-500/25 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>مسح العلامة ({wpDistance}m)</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded border border-white/20 bg-white/5 text-slate-200 hover:border-red-400 hover:text-red-300 cursor-pointer"
            aria-label="إغلاق الخريطة"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Tactical SVG Map */}
      <div className="relative flex-1 flex items-center justify-center p-2 sm:p-4 overflow-hidden">
        <div className="relative w-full h-full max-w-[1040px] max-h-[760px] flex items-center justify-center rounded-lg border border-emerald-400/25 bg-[#0e1c1b] shadow-2xl overflow-hidden">
          <svg
            ref={svgRef}
            viewBox={`${-MAP_HALF_W} ${-MAP_HALF_D} ${MAP_HALF_W * 2} ${MAP_HALF_D * 2}`}
            preserveAspectRatio="xMidYMid meet"
            onClick={handleMapClick}
            className="w-full h-full cursor-crosshair"
          >
            <defs>
              <radialGradient id="mapRadarBg" cx="50%" cy="50%" r="70%">
                <stop offset="0%" stopColor="#162d2a" />
                <stop offset="100%" stopColor="#0d1a19" />
              </radialGradient>
              <linearGradient id="fovConeGrad" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#facc15" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#facc15" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Arena Floor */}
            <rect
              x={-MAP_HALF_W}
              y={-MAP_HALF_D}
              width={MAP_HALF_W * 2}
              height={MAP_HALF_D * 2}
              fill="url(#mapRadarBg)"
            />

            {/* Sector Grid Lines (8x6 = 8m x 8m sectors) */}
            {Array.from({ length: 7 }, (_, i) => {
              const x = -MAP_HALF_W + (i + 1) * 8;
              return (
                <line
                  key={`vx-${i}`}
                  x1={x}
                  y1={-MAP_HALF_D}
                  x2={x}
                  y2={MAP_HALF_D}
                  stroke="#34d399"
                  strokeOpacity={0.14}
                  strokeWidth={0.12}
                />
              );
            })}
            {Array.from({ length: 5 }, (_, i) => {
              const z = -MAP_HALF_D + (i + 1) * 8;
              return (
                <line
                  key={`hz-${i}`}
                  x1={-MAP_HALF_W}
                  y1={z}
                  x2={MAP_HALF_W}
                  y2={z}
                  stroke="#34d399"
                  strokeOpacity={0.14}
                  strokeWidth={0.12}
                />
              );
            })}

            {/* Sector Coordinates */}
            {GRID_COLS.map((label, i) => (
              <text
                key={`col-${label}`}
                x={-MAP_HALF_W + i * 8 + 4}
                y={-MAP_HALF_D + 1.4}
                fill="#94a3b8"
                fontSize={1.2}
                fontWeight="700"
                textAnchor="middle"
                opacity={0.7}
              >
                {label}
              </text>
            ))}
            {GRID_ROWS.map((label, i) => (
              <text
                key={`row-${label}`}
                x={-MAP_HALF_W + 1.1}
                y={-MAP_HALF_D + i * 8 + 4.4}
                fill="#94a3b8"
                fontSize={1.2}
                fontWeight="700"
                textAnchor="middle"
                opacity={0.7}
              >
                {label}
              </text>
            ))}

            {/* Mezzanine Decks & Ramps (Rendered Beneath Ground Structures) */}
            {WAREHOUSE_BOXES.filter((b) => b.kind === 'mezzanine').map((b) => (
              <rect
                key={b.id}
                x={b.x - b.w / 2}
                y={b.z - b.d / 2}
                width={b.w}
                height={b.d}
                fill={boxColorHex(b)}
                fillOpacity={0.82}
                stroke="#38bdf8"
                strokeOpacity={0.35}
                strokeWidth={0.18}
              />
            ))}

            {WAREHOUSE_RAMPS.map((r) => {
              const cx = (r.x1 + r.x2) / 2;
              const cz = (r.z1 + r.z2) / 2;
              const dir = r.highAtMax ? 1 : -1;
              return (
                <g key={r.id}>
                  <rect
                    x={r.x1}
                    y={r.z1}
                    width={r.x2 - r.x1}
                    height={r.z2 - r.z1}
                    fill="#2b3d46"
                    stroke="#64748b"
                    strokeWidth={0.14}
                  />
                  <path
                    d={`M ${cx - 1.2 * dir} ${cz - 0.8} L ${cx + 0.8 * dir} ${cz} L ${cx - 1.2 * dir} ${cz + 0.8}`}
                    fill="none"
                    stroke="#fbbf24"
                    strokeOpacity={0.65}
                    strokeWidth={0.28}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              );
            })}

            {/* Arena Structures (Containers, Racks, Offices, Crates, Barriers, Barrels, Pillars, Walls) */}
            {WAREHOUSE_BOXES.filter((b) => b.kind !== 'mezzanine').map((b) => {
              if (b.kind === 'barrel') {
                return (
                  <circle
                    key={b.id}
                    cx={b.x}
                    cy={b.z}
                    r={b.w / 2}
                    fill={boxColorHex(b)}
                    stroke="#0f172a"
                    strokeWidth={0.12}
                  />
                );
              }
              if (b.kind === 'railing') {
                return (
                  <rect
                    key={b.id}
                    x={b.x - b.w / 2}
                    y={b.z - b.d / 2}
                    width={b.w}
                    height={b.d}
                    fill="#f59e0b"
                    fillOpacity={0.55}
                  />
                );
              }
              return (
                <rect
                  key={b.id}
                  x={b.x - b.w / 2}
                  y={b.z - b.d / 2}
                  width={b.w}
                  height={b.d}
                  rx={b.kind === 'container' ? 0.25 : 0.1}
                  fill={boxColorHex(b)}
                  fillOpacity={b.kind === 'wall' ? 0.95 : 0.88}
                  stroke={b.kind === 'container' ? '#e2e8f0' : '#0f172a'}
                  strokeOpacity={b.kind === 'container' ? 0.35 : 0.75}
                  strokeWidth={0.15}
                />
              );
            })}

            {/* Zone Callouts */}
            <g pointerEvents="none" opacity={0.62}>
              <text x={0} y={-19.2} fill="#bae6fd" fontSize={1.35} fontWeight="800" textAnchor="middle">
                المنصة الشمالية
              </text>
              <text x={0} y={19.8} fill="#bae6fd" fontSize={1.35} fontWeight="800" textAnchor="middle">
                المنصة الجنوبية
              </text>
              <text x={-25.5} y={-16} fill="#cbd5e1" fontSize={1.1} fontWeight="700" textAnchor="middle">
                المكتب الغربي
              </text>
              <text x={25.5} y={16.5} fill="#cbd5e1" fontSize={1.1} fontWeight="700" textAnchor="middle">
                المخزن الشرقي
              </text>
              <text x={0} y={0.5} fill="#fde68a" fontSize={1.25} fontWeight="800" textAnchor="middle">
                وسط المستودع
              </text>
            </g>

            {/* Loot Dots */}
            {showLoot &&
              hud.lootDots.map((d, i) => (
                <circle
                  key={`loot-${i}`}
                  cx={d.x}
                  cy={d.z}
                  r={0.34}
                  fill={d.color}
                  fillOpacity={0.92}
                  stroke="#020617"
                  strokeWidth={0.08}
                />
              ))}

            {/* Waypoint Route Line & Pin */}
            {waypoint && (
              <g pointerEvents="none">
                <line
                  x1={hud.playerPos.x}
                  y1={hud.playerPos.z}
                  x2={waypoint.x}
                  y2={waypoint.z}
                  stroke="#facc15"
                  strokeWidth={0.22}
                  strokeDasharray="0.7 0.45"
                  strokeOpacity={0.85}
                />
                <circle
                  cx={waypoint.x}
                  cy={waypoint.z}
                  r={1.15}
                  fill="#facc15"
                  fillOpacity={0.22}
                  stroke="#facc15"
                  strokeWidth={0.18}
                />
                <circle cx={waypoint.x} cy={waypoint.z} r={0.42} fill="#facc15" stroke="#0f172a" strokeWidth={0.12} />
                <text
                  x={waypoint.x}
                  y={waypoint.z - 1.45}
                  fill="#fef08a"
                  fontSize={1.2}
                  fontWeight="800"
                  textAnchor="middle"
                >
                  {wpDistance}m
                </text>
              </g>
            )}

            {/* Other Players */}
            {hud.otherPlayers.map((op) =>
              op.alive ? (
                <g key={op.id} pointerEvents="none">
                  <circle
                    cx={op.x}
                    cy={op.z}
                    r={0.78}
                    fill={op.team === 'red' ? '#ef4444' : '#38bdf8'}
                    stroke="#ffffff"
                    strokeWidth={0.18}
                  />
                  <text
                    x={op.x}
                    y={op.z - 1.15}
                    fill={op.team === 'red' ? '#fecaca' : '#bae6fd'}
                    fontSize={1.0}
                    fontWeight="700"
                    textAnchor="middle"
                  >
                    {op.name}
                  </text>
                </g>
              ) : null,
            )}

            {/* Local Player FOV Cone & Arrow */}
            <g
              transform={`translate(${hud.playerPos.x}, ${hud.playerPos.z}) rotate(${yawDeg})`}
              pointerEvents="none"
            >
              <path d="M 0 0 L -4.2 -9.5 A 10.4 10.4 0 0 1 4.2 -9.5 Z" fill="url(#fovConeGrad)" />
              <polygon
                points="0,-1.15 0.78,0.85 0,0.42 -0.78,0.85"
                fill="#facc15"
                stroke="#0f172a"
                strokeWidth={0.16}
              />
            </g>
          </svg>
        </div>
      </div>

      {/* Bottom Tactical Legend */}
      <div
        className="flex flex-wrap items-center justify-center gap-4 border-t border-emerald-400/20 bg-[#0b1819]/95 px-4 py-2 text-[11px] text-slate-300"
        dir="rtl"
      >
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400 border border-slate-950" />
          <span>موقعك واتجاه النظر</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-400 border border-white" />
          <span>الفريق الأزرق</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500 border border-white" />
          <span>الفريق الأحمر</span>
        </div>
        <div className="flex items-center gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-amber-400" />
          <span>اضغط في أي مكان لوضع أو إزالة علامة التحديد</span>
        </div>
      </div>
    </div>
  );
}

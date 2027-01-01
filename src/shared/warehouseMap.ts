import type { LootItem, GearLevel } from './gameData.ts';

export const MAP_HALF_W = 32; // Total width = 64m (-32..+32)
export const MAP_HALF_D = 24; // Total depth = 48m (-24..+24)
export const MAP_HEIGHT = 13.5;

export interface BoxCollider {
  id: string;
  x: number;
  y: number; // bottom Y
  z: number;
  w: number; // size X
  h: number; // size Y
  d: number; // size Z
  kind: 'wall' | 'pillar' | 'container' | 'shelf' | 'crate' | 'barrel' | 'barrier' | 'mezzanine' | 'office' | 'railing';
  color?: number;
  walkableTop?: boolean;
  blocksBullets?: boolean;
}

export interface RampZone {
  id: string;
  x1: number;
  x2: number;
  z1: number;
  z2: number;
  axis: 'x' | 'z';
  yLow: number;
  yHigh: number;
  highAtMax: boolean; // if true, height = yHigh at x2 (or z2)
}

export interface SpawnPoint {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export const PLAYER_SPAWNS: SpawnPoint[] = [
  { x: -24, y: 0, z: -15, yaw: -Math.PI * 0.72 },
  { x: 24, y: 0, z: 15, yaw: Math.PI * 0.28 },
  { x: -24, y: 0, z: 15, yaw: -Math.PI * 0.28 },
  { x: 24, y: 0, z: -15, yaw: Math.PI * 0.72 },
  { x: 0, y: 4.2, z: -19.5, yaw: Math.PI },
];

export const SHOOTING_TARGETS: Array<{ id: string; x: number; y: number; z: number; yaw: number }> = [
  { id: 't1', x: -29.8, y: 0, z: -6, yaw: Math.PI / 2 },
  { id: 't2', x: -29.8, y: 0, z: 0, yaw: Math.PI / 2 },
  { id: 't3', x: -29.8, y: 0, z: 6, yaw: Math.PI / 2 },
  { id: 't4', x: 29.8, y: 0, z: -4, yaw: -Math.PI / 2 },
  { id: 't5', x: 29.8, y: 0, z: 4, yaw: -Math.PI / 2 },
];

export const WAREHOUSE_BOXES: BoxCollider[] = [
  // Outer walls
  { id: 'w-north', x: 0, y: 0, z: -MAP_HALF_D - 0.5, w: MAP_HALF_W * 2 + 2, h: MAP_HEIGHT, d: 1, kind: 'wall' },
  { id: 'w-south', x: 0, y: 0, z: MAP_HALF_D + 0.5, w: MAP_HALF_W * 2 + 2, h: MAP_HEIGHT, d: 1, kind: 'wall' },
  { id: 'w-west', x: -MAP_HALF_W - 0.5, y: 0, z: 0, w: 1, h: MAP_HEIGHT, d: MAP_HALF_D * 2 + 2, kind: 'wall' },
  { id: 'w-east', x: MAP_HALF_W + 0.5, y: 0, z: 0, w: 1, h: MAP_HEIGHT, d: MAP_HALF_D * 2 + 2, kind: 'wall' },

  // Steel support pillars (4x2 grid)
  { id: 'p-1', x: -16, y: 0, z: -10, w: 0.9, h: MAP_HEIGHT, d: 0.9, kind: 'pillar' },
  { id: 'p-2', x: 0, y: 0, z: -10, w: 0.9, h: MAP_HEIGHT, d: 0.9, kind: 'pillar' },
  { id: 'p-3', x: 16, y: 0, z: -10, w: 0.9, h: MAP_HEIGHT, d: 0.9, kind: 'pillar' },
  { id: 'p-4', x: -16, y: 0, z: 10, w: 0.9, h: MAP_HEIGHT, d: 0.9, kind: 'pillar' },
  { id: 'p-5', x: 0, y: 0, z: 10, w: 0.9, h: MAP_HEIGHT, d: 0.9, kind: 'pillar' },
  { id: 'p-6', x: 16, y: 0, z: 10, w: 0.9, h: MAP_HEIGHT, d: 0.9, kind: 'pillar' },

  // North elevated mezzanine deck (y=3.8..4.2)
  { id: 'mez-n', x: 0, y: 3.8, z: -19.5, w: 40, h: 0.4, d: 8, kind: 'mezzanine', walkableTop: true },
  // Railings along north mezzanine front edge (with gap in center & near ramps)
  { id: 'rail-n1', x: -11, y: 4.2, z: -15.65, w: 14, h: 1.05, d: 0.16, kind: 'railing', blocksBullets: false },
  { id: 'rail-n2', x: 11, y: 4.2, z: -15.65, w: 14, h: 1.05, d: 0.16, kind: 'railing', blocksBullets: false },

  // South elevated mezzanine deck
  { id: 'mez-s', x: 0, y: 3.8, z: 19.5, w: 40, h: 0.4, d: 8, kind: 'mezzanine', walkableTop: true },
  { id: 'rail-s1', x: -11, y: 4.2, z: 15.65, w: 14, h: 1.05, d: 0.16, kind: 'railing', blocksBullets: false },
  { id: 'rail-s2', x: 11, y: 4.2, z: 15.65, w: 14, h: 1.05, d: 0.16, kind: 'railing', blocksBullets: false },

  // Shipping containers (big tactical landmarks)
  { id: 'cont-c1', x: -5.5, y: 0, z: -3.2, w: 7.4, h: 2.9, d: 2.8, kind: 'container', color: 0x1e4e79, walkableTop: true },
  { id: 'cont-c2', x: 6.2, y: 0, z: 3.4, w: 7.4, h: 2.9, d: 2.8, kind: 'container', color: 0x9b3a2b, walkableTop: true },
  { id: 'cont-w1', x: -20.5, y: 0, z: -1.5, w: 3.0, h: 2.9, d: 8.0, kind: 'container', color: 0x3b6e4c, walkableTop: true },
  { id: 'cont-e1', x: 20.5, y: 0, z: 1.5, w: 3.0, h: 2.9, d: 8.0, kind: 'container', color: 0xb4691e, walkableTop: true },

  // Giant warehouse shelving racks
  { id: 'rack-nw', x: -12, y: 0, z: -11, w: 6.0, h: 4.8, d: 1.8, kind: 'shelf' },
  { id: 'rack-ne', x: 12, y: 0, z: -11, w: 6.0, h: 4.8, d: 1.8, kind: 'shelf' },
  { id: 'rack-sw', x: -12, y: 0, z: 11, w: 6.0, h: 4.8, d: 1.8, kind: 'shelf' },
  { id: 'rack-se', x: 12, y: 0, z: 11, w: 6.0, h: 4.8, d: 1.8, kind: 'shelf' },

  // Side room partitions (West security office & East storage room)
  { id: 'off-nw-wall', x: -25.5, y: 0, z: -11, w: 11, h: 3.6, d: 0.4, kind: 'office' },
  { id: 'off-nw-door1', x: -20, y: 0, z: -14.5, w: 0.4, h: 3.6, d: 3.4, kind: 'office' },
  { id: 'off-nw-door2', x: -20, y: 0, z: -21.5, w: 0.4, h: 3.6, d: 4.8, kind: 'office' },

  { id: 'off-se-wall', x: 25.5, y: 0, z: 11, w: 11, h: 3.6, d: 0.4, kind: 'office' },
  { id: 'off-se-door1', x: 20, y: 0, z: 14.5, w: 0.4, h: 3.6, d: 3.4, kind: 'office' },
  { id: 'off-se-door2', x: 20, y: 0, z: 21.5, w: 0.4, h: 3.6, d: 4.8, kind: 'office' },

  // Tactical wooden crate stacks (walkable small cover)
  { id: 'cr-1', x: 0, y: 0, z: 0, w: 2.0, h: 1.4, d: 2.0, kind: 'crate', walkableTop: true },
  { id: 'cr-2', x: 1.8, y: 0, z: -1.1, w: 1.3, h: 1.1, d: 1.3, kind: 'crate', walkableTop: true },
  { id: 'cr-3', x: -1.6, y: 0, z: 1.2, w: 1.4, h: 1.0, d: 1.4, kind: 'crate', walkableTop: true },
  { id: 'cr-4', x: -10.5, y: 0, z: 3.5, w: 1.7, h: 1.3, d: 1.7, kind: 'crate', walkableTop: true },
  { id: 'cr-5', x: -11.9, y: 0, z: 4.6, w: 1.3, h: 2.0, d: 1.3, kind: 'crate', walkableTop: true },
  { id: 'cr-6', x: 10.5, y: 0, z: -4.2, w: 1.7, h: 1.3, d: 1.7, kind: 'crate', walkableTop: true },
  { id: 'cr-7', x: 12.1, y: 0, z: -3.2, w: 1.2, h: 1.9, d: 1.2, kind: 'crate', walkableTop: true },
  { id: 'cr-8', x: 0, y: 4.2, z: -19.5, w: 2.2, h: 1.2, d: 1.4, kind: 'crate', walkableTop: true },
  { id: 'cr-9', x: 0, y: 4.2, z: 19.5, w: 2.2, h: 1.2, d: 1.4, kind: 'crate', walkableTop: true },
  { id: 'cr-10', x: -15, y: 4.2, z: -18.5, w: 1.4, h: 1.2, d: 1.4, kind: 'crate', walkableTop: true },
  { id: 'cr-11', x: 15, y: 4.2, z: 18.5, w: 1.4, h: 1.2, d: 1.4, kind: 'crate', walkableTop: true },

  // Concrete Jersey barriers for mid-lane firefights
  { id: 'bar-1', x: -4.5, y: 0, z: 6.5, w: 3.4, h: 1.15, d: 0.75, kind: 'barrier' },
  { id: 'bar-2', x: 4.5, y: 0, z: -6.5, w: 3.4, h: 1.15, d: 0.75, kind: 'barrier' },
  { id: 'bar-3', x: -16, y: 0, z: 5.5, w: 0.75, h: 1.15, d: 3.2, kind: 'barrier' },
  { id: 'bar-4', x: 16, y: 0, z: -5.5, w: 0.75, h: 1.15, d: 3.2, kind: 'barrier' },
  { id: 'bar-5', x: -24.5, y: 0, z: 8, w: 3.0, h: 1.15, d: 0.75, kind: 'barrier' },
  { id: 'bar-6', x: 24.5, y: 0, z: -8, w: 3.0, h: 1.15, d: 0.75, kind: 'barrier' },

  // Industrial barrel clusters (cylinders modeled as square colliders)
  { id: 'brl-1', x: -14, y: 0, z: -3.5, w: 0.85, h: 1.2, d: 0.85, kind: 'barrel', color: 0xb91c1c },
  { id: 'brl-2', x: -14.8, y: 0, z: -2.8, w: 0.85, h: 1.2, d: 0.85, kind: 'barrel', color: 0x1d4ed8 },
  { id: 'brl-3', x: 14, y: 0, z: 4.0, w: 0.85, h: 1.2, d: 0.85, kind: 'barrel', color: 0xb91c1c },
  { id: 'brl-4', x: 14.9, y: 0, z: 3.2, w: 0.85, h: 1.2, d: 0.85, kind: 'barrel', color: 0xd97706 },
  { id: 'brl-5', x: 2.8, y: 0, z: -13.5, w: 0.85, h: 1.2, d: 0.85, kind: 'barrel', color: 0x15803d },
  { id: 'brl-6', x: -2.8, y: 0, z: 13.5, w: 0.85, h: 1.2, d: 0.85, kind: 'barrel', color: 0x1d4ed8 },
  { id: 'brl-7', x: -26, y: 0, z: 1.5, w: 0.85, h: 1.2, d: 0.85, kind: 'barrel', color: 0xb91c1c },
  { id: 'brl-8', x: 26, y: 0, z: -1.5, w: 0.85, h: 1.2, d: 0.85, kind: 'barrel', color: 0xd97706 },
];

export const WAREHOUSE_RAMPS: RampZone[] = [
  // West ramp up to North Mezzanine
  { id: 'ramp-nw', x1: -28.5, x2: -20, z1: -21, z2: -17.5, axis: 'x', yLow: 0, yHigh: 4.2, highAtMax: true },
  // East ramp up to North Mezzanine
  { id: 'ramp-ne', x1: 20, x2: 28.5, z1: -21, z2: -17.5, axis: 'x', yLow: 0, yHigh: 4.2, highAtMax: false },
  // West ramp up to South Mezzanine
  { id: 'ramp-sw', x1: -28.5, x2: -20, z1: 17.5, z2: 21, axis: 'x', yLow: 0, yHigh: 4.2, highAtMax: true },
  // East ramp up to South Mezzanine
  { id: 'ramp-se', x1: 20, x2: 28.5, z1: 17.5, z2: 21, axis: 'x', yLow: 0, yHigh: 4.2, highAtMax: false },
];

export function getFloorHeightAt(x: number, z: number, currentY: number): number {
  let highest = 0;

  // Check ramps first for smooth elevation
  for (const r of WAREHOUSE_RAMPS) {
    if (x >= r.x1 - 0.15 && x <= r.x2 + 0.15 && z >= r.z1 - 0.15 && z <= r.z2 + 0.15) {
      const tRaw = r.axis === 'x' ? (x - r.x1) / (r.x2 - r.x1) : (z - r.z1) / (r.z2 - r.z1);
      const t = Math.max(0, Math.min(1, r.highAtMax ? tRaw : 1 - tRaw));
      const ry = r.yLow + (r.yHigh - r.yLow) * t;
      if (ry <= currentY + 1.05 && ry > highest) {
        highest = ry;
      }
    }
  }

  // Check walkable tops of boxes/mezzanines
  for (const b of WAREHOUSE_BOXES) {
    if (!b.walkableTop) continue;
    const hw = b.w / 2 + 0.25;
    const hd = b.d / 2 + 0.25;
    const top = b.y + b.h;
    if (x >= b.x - hw && x <= b.x + hw && z >= b.z - hd && z <= b.z + hd) {
      if (top <= currentY + 0.85 && top > highest) {
        highest = top;
      }
    }
  }

  return highest;
}

export interface LootSpawnSpot {
  x: number;
  y: number;
  z: number;
}

export const LOOT_SPOTS: LootSpawnSpot[] = [
  // Center arena
  { x: 0, y: 0, z: 3.5 },
  { x: -3.2, y: 0, z: -0.2 },
  { x: 3.2, y: 0, z: -0.2 },
  { x: 0, y: 0, z: -4.2 },
  // Near containers
  { x: -9.5, y: 0, z: -2.0 },
  { x: -6.0, y: 0, z: -6.2 },
  { x: 9.5, y: 0, z: 2.0 },
  { x: 6.0, y: 0, z: 6.2 },
  { x: -17.0, y: 0, z: -1.5 },
  { x: 17.0, y: 0, z: 1.5 },
  // Side lanes
  { x: -24.5, y: 0, z: -4.5 },
  { x: -24.5, y: 0, z: 4.5 },
  { x: 24.5, y: 0, z: -4.5 },
  { x: 24.5, y: 0, z: 4.5 },
  // Side rooms
  { x: -25.5, y: 0, z: -15.5 },
  { x: -27.5, y: 0, z: -12.8 },
  { x: 25.5, y: 0, z: 15.5 },
  { x: 27.5, y: 0, z: 12.8 },
  // Near shelves
  { x: -12, y: 0, z: -8.5 },
  { x: 12, y: 0, z: -8.5 },
  { x: -12, y: 0, z: 8.5 },
  { x: 12, y: 0, z: 8.5 },
  // Elevated mezzanines (high-value loot!)
  { x: -6, y: 4.2, z: -19.5 },
  { x: 6, y: 4.2, z: -19.5 },
  { x: -14, y: 4.2, z: -19.5 },
  { x: 14, y: 4.2, z: -19.5 },
  { x: -6, y: 4.2, z: 19.5 },
  { x: 6, y: 4.2, z: 19.5 },
  { x: -14, y: 4.2, z: 19.5 },
  { x: 14, y: 4.2, z: 19.5 },
];

export function generateInitialLoot(): LootItem[] {
  const catalog: Array<Omit<LootItem, 'id' | 'x' | 'y' | 'z'>> = [
    // Weapons
    { kind: 'weapon', itemId: 'awm', amount: 1, name: 'AWM', nameAr: 'AWM — بندقية قنص', rarity: 'legendary' },
    { kind: 'weapon', itemId: 'akm', amount: 1, name: 'AKM', nameAr: 'AKM — بندقية هجومية', rarity: 'epic' },
    { kind: 'weapon', itemId: 'm4a1', amount: 1, name: 'M4A1', nameAr: 'M4A1 — بندقية هجومية', rarity: 'rare' },
    { kind: 'weapon', itemId: 'm870', amount: 1, name: 'M870', nameAr: 'M870 — شوتجن', rarity: 'rare' },
    { kind: 'weapon', itemId: 'mp5', amount: 1, name: 'MP5', nameAr: 'MP5 — رشاش خفيف', rarity: 'uncommon' },
    { kind: 'weapon', itemId: 'deagle', amount: 1, name: 'Desert Eagle', nameAr: 'Desert Eagle — مسدس ثقيل', rarity: 'epic' },
    { kind: 'weapon', itemId: 'glock17', amount: 1, name: 'Glock 17', nameAr: 'Glock 17 — مسدس', rarity: 'common' },
    // Scopes
    { kind: 'scope', itemId: 'sniper', amount: 1, name: 'Sniper Scope 8x', nameAr: 'Sniper Scope — منظار قنص', rarity: 'legendary' },
    { kind: 'scope', itemId: 'x4', amount: 1, name: '4x Scope', nameAr: '4x — منظار متوسط', rarity: 'epic' },
    { kind: 'scope', itemId: 'x2', amount: 1, name: '2x Scope', nameAr: '2x — منظار تقريب', rarity: 'rare' },
    { kind: 'scope', itemId: 'holographic', amount: 1, name: 'Holographic', nameAr: 'Holographic — هولوجرافيك', rarity: 'uncommon' },
    { kind: 'scope', itemId: 'red_dot', amount: 1, name: 'Red Dot', nameAr: 'Red Dot — نقطة حمراء', rarity: 'uncommon' },
    // Armor, Helmet, Backpack (Levels 1-3)
    { kind: 'helmet', itemId: 'lv3', level: 3 as GearLevel, amount: 1, name: 'Helmet Lv.3', nameAr: 'خوذة مستوى 3', rarity: 'legendary' },
    { kind: 'helmet', itemId: 'lv2', level: 2 as GearLevel, amount: 1, name: 'Helmet Lv.2', nameAr: 'خوذة مستوى 2', rarity: 'rare' },
    { kind: 'armor', itemId: 'lv3', level: 3 as GearLevel, amount: 1, name: 'Armor Lv.3', nameAr: 'درع مستوى 3', rarity: 'legendary' },
    { kind: 'armor', itemId: 'lv2', level: 2 as GearLevel, amount: 1, name: 'Armor Lv.2', nameAr: 'درع مستوى 2', rarity: 'rare' },
    { kind: 'backpack', itemId: 'lv3', level: 3 as GearLevel, amount: 1, name: 'Backpack Lv.3', nameAr: 'حقيبة ظهر مستوى 3', rarity: 'epic' },
    { kind: 'backpack', itemId: 'lv2', level: 2 as GearLevel, amount: 1, name: 'Backpack Lv.2', nameAr: 'حقيبة ظهر مستوى 2', rarity: 'rare' },
    // Grenades
    { kind: 'grenade', itemId: 'frag', amount: 1, name: 'Frag Grenade', nameAr: 'قنبلة متفجرة', rarity: 'rare' },
    { kind: 'grenade', itemId: 'smoke', amount: 1, name: 'Smoke Grenade', nameAr: 'قنبلة دخانية', rarity: 'uncommon' },
    { kind: 'grenade', itemId: 'flash', amount: 1, name: 'Flash Grenade', nameAr: 'قنبلة ضوئية', rarity: 'rare' },
    // Heals
    { kind: 'heal', itemId: 'medkit', amount: 1, name: 'Medkit', nameAr: 'حقيبة إسعاف Medkit', rarity: 'epic' },
    { kind: 'heal', itemId: 'bandage', amount: 2, name: 'Bandage x2', nameAr: 'ضمادة Bandage ×2', rarity: 'common' },
    // Ammo
    { kind: 'ammo', itemId: '5.56', amount: 60, name: '5.56mm Ammo', nameAr: 'ذخيرة 5.56 ×60', rarity: 'uncommon' },
    { kind: 'ammo', itemId: '7.62', amount: 45, name: '7.62mm Ammo', nameAr: 'ذخيرة 7.62 ×45', rarity: 'rare' },
    { kind: 'ammo', itemId: '9mm', amount: 60, name: '9mm Ammo', nameAr: 'ذخيرة 9mm ×60', rarity: 'common' },
    { kind: 'ammo', itemId: '12ga', amount: 16, name: '12ga Shells', nameAr: 'ذخيرة شوتجن ×16', rarity: 'uncommon' },
    { kind: 'ammo', itemId: '.300', amount: 10, name: '.300 Magnum', nameAr: 'ذخيرة قنص .300 ×10', rarity: 'epic' },
    { kind: 'ammo', itemId: '5.56', amount: 60, name: '5.56mm Ammo', nameAr: 'ذخيرة 5.56 ×60', rarity: 'uncommon' },
    { kind: 'heal', itemId: 'bandage', amount: 2, name: 'Bandage x2', nameAr: 'ضمادة Bandage ×2', rarity: 'common' },
  ];

  return LOOT_SPOTS.map((spot, idx) => {
    const entry = catalog[idx % catalog.length];
    return {
      ...entry,
      id: `loot-${idx + 1}`,
      x: spot.x,
      y: spot.y,
      z: spot.z,
    };
  });
}

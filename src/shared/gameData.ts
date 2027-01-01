export type CharacterId = 'Tariq' | 'Rashed' | 'Karim';
export type WeaponCategory = 'ar' | 'smg' | 'shotgun' | 'sniper' | 'pistol';
export type WeaponId = 'm4a1' | 'akm' | 'mp5' | 'm870' | 'awm' | 'glock17' | 'deagle';
export type ScopeId = 'iron' | 'red_dot' | 'holographic' | 'x2' | 'x4' | 'sniper';
export type GrenadeId = 'frag' | 'smoke' | 'flash';
export type HealId = 'medkit' | 'bandage';
export type Rarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type CameraMode = 'fps' | 'tps';
export type Stance = 'stand' | 'crouch' | 'prone';
export type GearLevel = 0 | 1 | 2 | 3;
export type TeamId = 'blue' | 'red';

export interface RarityDef {
  id: Rarity;
  labelAr: string;
  labelEn: string;
  color: string;
  hex: number;
  bgTint: string;
}

export const RARITIES: Record<Rarity, RarityDef> = {
  common: {
    id: 'common',
    labelAr: 'شائع',
    labelEn: 'Common',
    color: '#e5e7eb',
    hex: 0xe5e7eb,
    bgTint: 'rgba(229, 231, 235, 0.14)',
  },
  uncommon: {
    id: 'uncommon',
    labelAr: 'غير شائع',
    labelEn: 'Uncommon',
    color: '#22c55e',
    hex: 0x22c55e,
    bgTint: 'rgba(34, 197, 94, 0.16)',
  },
  rare: {
    id: 'rare',
    labelAr: 'نادر',
    labelEn: 'Rare',
    color: '#3b82f6',
    hex: 0x3b82f6,
    bgTint: 'rgba(59, 130, 246, 0.18)',
  },
  epic: {
    id: 'epic',
    labelAr: 'ملحمي',
    labelEn: 'Epic',
    color: '#a855f7',
    hex: 0xa855f7,
    bgTint: 'rgba(168, 85, 247, 0.2)',
  },
  legendary: {
    id: 'legendary',
    labelAr: 'أسطوري',
    labelEn: 'Legendary',
    color: '#f59e0b',
    hex: 0xf59e0b,
    bgTint: 'rgba(245, 158, 11, 0.22)',
  },
};

export interface OutfitColors {
  primary: string;
  secondary: string;
  accent: string;
}

export interface CharacterDef {
  id: CharacterId;
  nameAr: string;
  roleAr: string;
  presets: Array<{ nameAr: string; colors: OutfitColors }>;
  skinTone: string;
}

export const ACTIVE_CHARACTER_IDS: CharacterId[] = ['Tariq'];

export const CHARACTERS: Record<CharacterId, CharacterDef> = {
  Tariq: {
    id: 'Tariq',
    nameAr: 'الجندي الافتراضي — Soldier',
    roleAr: 'الشخصية الافتراضية القابلة للتخصيص',
    skinTone: '#d9b59d',
    presets: [
      { nameAr: 'الزي التكتيكي الافتراضي', colors: { primary: '#3b3d40', secondary: '#2d4668', accent: '#1f2937' } },
    ],
  },
  Rashed: {
    id: 'Rashed',
    nameAr: 'راشد — Rashed',
    roleAr: 'قناص خبير ثابت التصويب',
    skinTone: '#d4ae94',
    presets: [
      { nameAr: 'فحمي كلاسيكي', colors: { primary: '#383b42', secondary: '#2b4466', accent: '#27272a' } },
      { nameAr: 'زيتوني ميداني', colors: { primary: '#4b5240', secondary: '#1c1f22', accent: '#363b30' } },
      { nameAr: 'رمادي قتالي', colors: { primary: '#4b5563', secondary: '#1f2937', accent: '#f59e0b' } },
      { nameAr: 'تمويه غابة', colors: { primary: '#4e523a', secondary: '#363829', accent: '#1f2937' } },
    ],
  },
  Karim: {
    id: 'Karim',
    nameAr: 'كريم — Karim',
    roleAr: 'اقتحام سريع الحركة',
    skinTone: '#bd8a67',
    presets: [
      { nameAr: 'رمادي كاجوال', colors: { primary: '#495260', secondary: '#2d4668', accent: '#75c43c' } },
      { nameAr: 'تمويه تكتيكي', colors: { primary: '#4e523a', secondary: '#363829', accent: '#75c43c' } },
      { nameAr: 'أزرق فولاذي', colors: { primary: '#243b53', secondary: '#102a43', accent: '#38bdf8' } },
      { nameAr: 'زيتوني قتالي', colors: { primary: '#4b5240', secondary: '#1c1f22', accent: '#75c43c' } },
    ],
  },
};

export interface WeaponDef {
  id: WeaponId;
  name: string;
  nameAr: string;
  category: WeaponCategory;
  rarity: Rarity;
  damage: number;
  headshotMult: number;
  fireRate: number; // shots per second
  magSize: number;
  reloadTime: number; // seconds
  recoilPitch: number;
  recoilYaw: number;
  spread: number;
  adsSpread: number;
  range: number;
  pellets: number;
  auto: boolean;
  moveSpeedMult: number;
  ammoType: '5.56' | '7.62' | '9mm' | '12ga' | '.300';
  allowedScopes: ScopeId[];
  slotType: 'primary' | 'pistol';
  weight: number;
  color: number;
  accentColor: number;
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  m4a1: {
    id: 'm4a1',
    name: 'M4A1',
    nameAr: 'M4A1 — بندقية هجومية',
    category: 'ar',
    rarity: 'rare',
    damage: 28,
    headshotMult: 2.0,
    fireRate: 10.5,
    magSize: 30,
    reloadTime: 2.1,
    recoilPitch: 0.017,
    recoilYaw: 0.008,
    spread: 0.022,
    adsSpread: 0.004,
    range: 120,
    pellets: 1,
    auto: true,
    moveSpeedMult: 0.96,
    ammoType: '5.56',
    allowedScopes: ['iron', 'red_dot', 'holographic', 'x2', 'x4'],
    slotType: 'primary',
    weight: 18,
    color: 0x2a2f36,
    accentColor: 0x4b5563,
  },
  akm: {
    id: 'akm',
    name: 'AKM',
    nameAr: 'AKM — بندقية هجومية ثقيلة',
    category: 'ar',
    rarity: 'epic',
    damage: 38,
    headshotMult: 2.1,
    fireRate: 8.2,
    magSize: 30,
    reloadTime: 2.4,
    recoilPitch: 0.029,
    recoilYaw: 0.014,
    spread: 0.028,
    adsSpread: 0.006,
    range: 120,
    pellets: 1,
    auto: true,
    moveSpeedMult: 0.94,
    ammoType: '7.62',
    allowedScopes: ['iron', 'red_dot', 'holographic', 'x2', 'x4'],
    slotType: 'primary',
    weight: 20,
    color: 0x272a2e,
    accentColor: 0x7c4a28,
  },
  mp5: {
    id: 'mp5',
    name: 'MP5',
    nameAr: 'MP5 — رشاش خفيف',
    category: 'smg',
    rarity: 'uncommon',
    damage: 20,
    headshotMult: 1.8,
    fireRate: 13.5,
    magSize: 32,
    reloadTime: 1.75,
    recoilPitch: 0.012,
    recoilYaw: 0.009,
    spread: 0.026,
    adsSpread: 0.008,
    range: 75,
    pellets: 1,
    auto: true,
    moveSpeedMult: 1.03,
    ammoType: '9mm',
    allowedScopes: ['iron', 'red_dot', 'holographic', 'x2'],
    slotType: 'primary',
    weight: 12,
    color: 0x1f242b,
    accentColor: 0x3b444f,
  },
  m870: {
    id: 'm870',
    name: 'M870',
    nameAr: 'M870 — شوتجن',
    category: 'shotgun',
    rarity: 'rare',
    damage: 15,
    headshotMult: 1.6,
    fireRate: 1.35,
    magSize: 6,
    reloadTime: 2.6,
    recoilPitch: 0.065,
    recoilYaw: 0.025,
    spread: 0.075,
    adsSpread: 0.052,
    range: 34,
    pellets: 8,
    auto: false,
    moveSpeedMult: 0.96,
    ammoType: '12ga',
    allowedScopes: ['iron', 'red_dot', 'holographic'],
    slotType: 'primary',
    weight: 16,
    color: 0x26292e,
    accentColor: 0x6b4423,
  },
  awm: {
    id: 'awm',
    name: 'AWM',
    nameAr: 'AWM — بندقية قنص',
    category: 'sniper',
    rarity: 'legendary',
    damage: 98,
    headshotMult: 2.5,
    fireRate: 0.72,
    magSize: 5,
    reloadTime: 3.1,
    recoilPitch: 0.085,
    recoilYaw: 0.015,
    spread: 0.05,
    adsSpread: 0.0008,
    range: 220,
    pellets: 1,
    auto: false,
    moveSpeedMult: 0.89,
    ammoType: '.300',
    allowedScopes: ['iron', 'red_dot', 'x2', 'x4', 'sniper'],
    slotType: 'primary',
    weight: 26,
    color: 0x4b5b3c,
    accentColor: 0x1c2026,
  },
  glock17: {
    id: 'glock17',
    name: 'Glock 17',
    nameAr: 'Glock 17 — مسدس',
    category: 'pistol',
    rarity: 'common',
    damage: 21,
    headshotMult: 1.9,
    fireRate: 6.5,
    magSize: 17,
    reloadTime: 1.35,
    recoilPitch: 0.018,
    recoilYaw: 0.009,
    spread: 0.024,
    adsSpread: 0.008,
    range: 60,
    pellets: 1,
    auto: false,
    moveSpeedMult: 1.06,
    ammoType: '9mm',
    allowedScopes: ['iron', 'red_dot'],
    slotType: 'pistol',
    weight: 6,
    color: 0x22262c,
    accentColor: 0x3b424c,
  },
  deagle: {
    id: 'deagle',
    name: 'Desert Eagle',
    nameAr: 'Desert Eagle — مسدس ثقيل',
    category: 'pistol',
    rarity: 'epic',
    damage: 48,
    headshotMult: 2.2,
    fireRate: 3.0,
    magSize: 7,
    reloadTime: 1.8,
    recoilPitch: 0.048,
    recoilYaw: 0.016,
    spread: 0.03,
    adsSpread: 0.007,
    range: 80,
    pellets: 1,
    auto: false,
    moveSpeedMult: 1.02,
    ammoType: '7.62',
    allowedScopes: ['iron', 'red_dot'],
    slotType: 'pistol',
    weight: 9,
    color: 0x9ca3af,
    accentColor: 0x1f2937,
  },
};

export interface ScopeDef {
  id: ScopeId;
  name: string;
  nameAr: string;
  zoom: number;
  fov: number;
  rarity: Rarity;
  weight: number;
}

export const SCOPES: Record<ScopeId, ScopeDef> = {
  iron: { id: 'iron', name: 'Iron Sight', nameAr: 'منظار حديدي', zoom: 1.15, fov: 64, rarity: 'common', weight: 0 },
  red_dot: { id: 'red_dot', name: 'Red Dot', nameAr: 'Red Dot — نقطة حمراء', zoom: 1.35, fov: 56, rarity: 'uncommon', weight: 2 },
  holographic: { id: 'holographic', name: 'Holographic', nameAr: 'Holographic — هولوجرافيك', zoom: 1.5, fov: 50, rarity: 'uncommon', weight: 2 },
  x2: { id: 'x2', name: '2x Scope', nameAr: '2x — منظار تقريب', zoom: 2.0, fov: 40, rarity: 'rare', weight: 3 },
  x4: { id: 'x4', name: '4x Scope', nameAr: '4x — منظار متوسط', zoom: 4.0, fov: 26, rarity: 'epic', weight: 5 },
  sniper: { id: 'sniper', name: 'Sniper Scope', nameAr: 'Sniper Scope — منظار قنص 8x', zoom: 8.0, fov: 16, rarity: 'legendary', weight: 7 },
};

export const GRENADES: Record<GrenadeId, { id: GrenadeId; name: string; nameAr: string; rarity: Rarity; fuse: number; radius: number; weight: number }> = {
  frag: { id: 'frag', name: 'Frag Grenade', nameAr: 'قنبلة متفجرة', rarity: 'rare', fuse: 2.5, radius: 9.5, weight: 8 },
  smoke: { id: 'smoke', name: 'Smoke Grenade', nameAr: 'قنبلة دخانية', rarity: 'uncommon', fuse: 1.6, radius: 7.5, weight: 6 },
  flash: { id: 'flash', name: 'Flash Grenade', nameAr: 'قنبلة ضوئية', rarity: 'rare', fuse: 1.4, radius: 13.0, weight: 6 },
};

export const HEALS: Record<HealId, { id: HealId; name: string; nameAr: string; rarity: Rarity; healAmount: number; castTime: number; weight: number }> = {
  medkit: { id: 'medkit', name: 'Medkit', nameAr: 'حقيبة إسعاف Medkit', rarity: 'epic', healAmount: 75, castTime: 4.0, weight: 10 },
  bandage: { id: 'bandage', name: 'Bandage', nameAr: 'ضمادة Bandage', rarity: 'common', healAmount: 25, castTime: 2.0, weight: 3 },
};

export const BACKPACK_LEVELS: Record<GearLevel, { capacity: number; nameAr: string; rarity: Rarity }> = {
  0: { capacity: 100, nameAr: 'بدون حقيبة', rarity: 'common' },
  1: { capacity: 160, nameAr: 'Backpack Lv.1', rarity: 'uncommon' },
  2: { capacity: 230, nameAr: 'Backpack Lv.2', rarity: 'rare' },
  3: { capacity: 320, nameAr: 'Backpack Lv.3', rarity: 'epic' },
};

export const HELMET_LEVELS: Record<GearLevel, { reduction: number; maxDurability: number; nameAr: string; rarity: Rarity }> = {
  0: { reduction: 0, maxDurability: 0, nameAr: 'بدون خوذة', rarity: 'common' },
  1: { reduction: 0.25, maxDurability: 60, nameAr: 'Helmet Lv.1', rarity: 'uncommon' },
  2: { reduction: 0.4, maxDurability: 100, nameAr: 'Helmet Lv.2', rarity: 'rare' },
  3: { reduction: 0.55, maxDurability: 150, nameAr: 'Helmet Lv.3', rarity: 'legendary' },
};

export const ARMOR_LEVELS: Record<GearLevel, { reduction: number; maxArmor: number; nameAr: string; rarity: Rarity }> = {
  0: { reduction: 0, maxArmor: 0, nameAr: 'بدون درع', rarity: 'common' },
  1: { reduction: 0.25, maxArmor: 50, nameAr: 'Armor Lv.1', rarity: 'uncommon' },
  2: { reduction: 0.4, maxArmor: 85, nameAr: 'Armor Lv.2', rarity: 'rare' },
  3: { reduction: 0.55, maxArmor: 120, nameAr: 'Armor Lv.3', rarity: 'legendary' },
};

export type LootKind = 'weapon' | 'ammo' | 'helmet' | 'armor' | 'backpack' | 'scope' | 'grenade' | 'heal';

export interface LootItem {
  id: string;
  kind: LootKind;
  itemId: string; // weaponId, scopeId, grenadeId, healId, ammoType, or 'lv1'/'lv2'/'lv3'
  level?: GearLevel;
  amount: number;
  name: string;
  nameAr: string;
  rarity: Rarity;
  x: number;
  y: number;
  z: number;
}

export interface PlayerSummary {
  id: string;
  playerCode?: string;
  name: string;
  character: CharacterId;
  outfit: OutfitColors;
  team: TeamId;
  ready: boolean;
  isHost: boolean;
  alive: boolean;
  hp: number;
  maxHp: number;
  armor: number;
  maxArmor: number;
  helmetLevel: GearLevel;
  armorLevel: GearLevel;
  backpackLevel: GearLevel;
  kills: number;
  deaths: number;
  damage: number;
  headshots: number;
  wins: number;
  pos: { x: number; y: number; z: number };
  yaw: number;
  pitch: number;
  stance: Stance;
  moving: boolean;
  sprinting: boolean;
  ads: boolean;
  weaponId: WeaponId;
  weaponSkinId?: string | null;
  secondaryWeaponId?: WeaponId | null;
  secondaryWeaponSkinId?: string | null;
  helmetSkinId?: string | null;
  backpackSkinId?: string | null;
  outfitSkinId?: string | null;
  scopeId: ScopeId;
  lastHitAt?: number;
}

export interface RoomState {
  code: string;
  name?: string;
  cameraMode?: CameraMode;
  hasPassword?: boolean;
  phase: 'lobby' | 'playing' | 'results';
  hostId: string;
  maxPlayers: number;
  timeRemaining: number;
  winnerId: string | null;
  winnerName: string | null;
  winnerTeam?: TeamId | null;
  blueScore: number;
  redScore: number;
  players: PlayerSummary[];
  matchNumber: number;
}

export interface FriendEntry {
  playerCode: string;
  name: string;
  character: CharacterId;
  outfit: OutfitColors;
  online: boolean;
  roomCode?: string | null;
}

export interface FriendRequestEntry {
  fromCode: string;
  fromName: string;
  fromCharacter: CharacterId;
  fromOutfit: OutfitColors;
  ts: number;
}

export interface SquadInviteEntry {
  fromCode: string;
  fromName: string;
  roomCode: string;
  ts: number;
}

export interface KillFeedItem {
  id: string;
  killerName: string;
  victimName: string;
  weaponName: string;
  headshot: boolean;
  ts: number;
}

export interface MobileButtonLayout {
  scale: number;
  opacity: number;
  offsetX: number;
  offsetY: number;
}

export type MobileButtonKey =
  | 'joystick'
  | 'fireLeft'
  | 'fire'
  | 'ads'
  | 'jump'
  | 'crouch'
  | 'prone'
  | 'reload'
  | 'grenade'
  | 'heal'
  | 'bag'
  | 'weaponSlot'
  | 'minimap';

export interface GameSettings {
  graphicsQuality: 'low' | 'medium' | 'high';
  shadowsEnabled: boolean;
  masterVolume: number;
  sfxVolume: number;
  muted: boolean;
  sensitivity: number;
  adsSensitivity: number;
  scopeSens: Record<ScopeId, number>;
  defaultCamera: CameraMode;
  controlMode: 'auto' | 'pc' | 'mobile';
  invertY: boolean;
  invertX?: boolean;
  crosshairColor?: string;
  crosshairStyle?: 'cross' | 'open' | 'circle' | 'dot';
  mobileButtons: Record<MobileButtonKey, MobileButtonLayout>;
}

export const DEFAULT_SETTINGS: GameSettings = {
  graphicsQuality: 'high',
  shadowsEnabled: true,
  masterVolume: 0.8,
  sfxVolume: 0.9,
  muted: false,
  sensitivity: 1.0,
  adsSensitivity: 0.72,
  scopeSens: {
    iron: 0.9,
    red_dot: 0.78,
    holographic: 0.74,
    x2: 0.56,
    x4: 0.38,
    sniper: 0.24,
  },
  defaultCamera: 'tps',
  controlMode: 'auto',
  invertY: false,
  invertX: false,
  crosshairColor: '#ffffff',
  crosshairStyle: 'cross',
  mobileButtons: {
    joystick: { scale: 1.0, opacity: 0.85, offsetX: 0, offsetY: 0 },
    fireLeft: { scale: 1.0, opacity: 0.82, offsetX: 0, offsetY: 0 },
    fire: { scale: 1.0, opacity: 0.85, offsetX: 0, offsetY: 0 },
    ads: { scale: 1.0, opacity: 0.85, offsetX: 0, offsetY: 0 },
    jump: { scale: 1.0, opacity: 0.82, offsetX: 0, offsetY: 0 },
    crouch: { scale: 1.0, opacity: 0.82, offsetX: 0, offsetY: 0 },
    prone: { scale: 1.0, opacity: 0.8, offsetX: 0, offsetY: 0 },
    reload: { scale: 1.0, opacity: 0.82, offsetX: 0, offsetY: 0 },
    grenade: { scale: 1.0, opacity: 0.85, offsetX: 0, offsetY: 0 },
    heal: { scale: 1.0, opacity: 0.85, offsetX: 0, offsetY: 0 },
    bag: { scale: 1.0, opacity: 0.88, offsetX: 0, offsetY: 0 },
    weaponSlot: { scale: 1.0, opacity: 0.92, offsetX: 0, offsetY: 0 },
    minimap: { scale: 1.0, opacity: 0.95, offsetX: 0, offsetY: 0 },
  },
};

export interface PlayerProfile {
  name: string;
  character: CharacterId;
  outfit: OutfitColors;
  matches: number;
  wins: number;
  kills: number;
  deaths: number;
  headshots: number;
  damage: number;
  favoriteWeapon: WeaponId;
  equippedSkins?: Partial<Record<WeaponId, string>>;
  equippedHelmetSkin?: string;
  equippedBackpackSkin?: string;
  equippedOutfitSkin?: string;
}

export const DEFAULT_PROFILE: PlayerProfile = {
  name: 'Player-' + Math.floor(100 + Math.random() * 899),
  character: 'Tariq',
  outfit: { ...CHARACTERS.Tariq.presets[0].colors },
  matches: 0,
  wins: 0,
  kills: 0,
  deaths: 0,
  headshots: 0,
  damage: 0,
  favoriteWeapon: 'm4a1',
  equippedSkins: {
    m870: 'm870_default',
    awm: 'awm_default',
    mp5: 'mp5_default',
  },
  equippedHelmetSkin: 'helmet_default',
  equippedBackpackSkin: 'backpack_black',
  equippedOutfitSkin: 'char_tariq_base',
};

export interface WeaponSlotState {
  weaponId: WeaponId;
  mag: number;
  scope: ScopeId;
}

export interface InventoryState {
  primary: WeaponSlotState | null;
  secondary: WeaponSlotState | null;
  pistol: WeaponSlotState | null;
  activeSlot: 'primary' | 'secondary' | 'pistol';
  ammo: Record<'5.56' | '7.62' | '9mm' | '12ga' | '.300', number>;
  scopes: Record<ScopeId, number>;
  grenades: Record<GrenadeId, number>;
  activeGrenade: GrenadeId;
  heals: Record<HealId, number>;
  helmetLevel: GearLevel;
  armorLevel: GearLevel;
  backpackLevel: GearLevel;
}

export function createStartingInventory(): InventoryState {
  return {
    primary: { weaponId: 'm4a1', mag: 30, scope: 'red_dot' },
    secondary: null,
    pistol: { weaponId: 'glock17', mag: 17, scope: 'iron' },
    activeSlot: 'primary',
    ammo: {
      '5.56': 90,
      '7.62': 30,
      '9mm': 45,
      '12ga': 12,
      '.300': 10,
    },
    scopes: {
      iron: 0,
      red_dot: 1,
      holographic: 0,
      x2: 0,
      x4: 0,
      sniper: 0,
    },
    grenades: {
      frag: 1,
      smoke: 1,
      flash: 1,
    },
    activeGrenade: 'frag',
    heals: {
      medkit: 1,
      bandage: 3,
    },
    helmetLevel: 1,
    armorLevel: 1,
    backpackLevel: 1,
  };
}

export function computeInventoryWeight(inv: InventoryState): number {
  let w = 0;
  if (inv.primary) w += WEAPONS[inv.primary.weaponId].weight + SCOPES[inv.primary.scope].weight;
  if (inv.secondary) w += WEAPONS[inv.secondary.weaponId].weight + SCOPES[inv.secondary.scope].weight;
  if (inv.pistol) w += WEAPONS[inv.pistol.weaponId].weight + SCOPES[inv.pistol.scope].weight;
  w += Math.round(inv.ammo['5.56'] * 0.15 + inv.ammo['7.62'] * 0.2 + inv.ammo['9mm'] * 0.1 + inv.ammo['12ga'] * 0.35 + inv.ammo['.300'] * 0.4);
  for (const s of Object.keys(inv.scopes) as ScopeId[]) w += inv.scopes[s] * SCOPES[s].weight;
  for (const g of Object.keys(inv.grenades) as GrenadeId[]) w += inv.grenades[g] * GRENADES[g].weight;
  for (const h of Object.keys(inv.heals) as HealId[]) w += inv.heals[h] * HEALS[h].weight;
  return w;
}

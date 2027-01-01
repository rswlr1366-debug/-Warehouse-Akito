import type { Rarity } from './gameData.ts';

/** User-supplied transparent studio Armor Vest images for Lv.1 / Lv.2 / Lv.3 */
export const ARMOR_VEST_IMAGES: Record<1 | 2 | 3, string> = {
  1: '/assets/aistudio/image_c2d168b9_715baf87.png',
  2: '/assets/aistudio/image_8cfcd7ad_7dd1fcac.png',
  3: '/assets/aistudio/image_70dfa6d4_62a085e0.png',
};

export interface HelmetSkinPalette {
  shell: number;
  trim: number;
  rail: number;
  patch: number;
  roughness: number;
  metalness: number;
  useCamo?: boolean;
  emissive?: number;
  emissiveIntensity?: number;
  icicles?: boolean;
  textureUrl?: string;
}

export interface HelmetSkinDef {
  id: string;
  name: string;
  nameAr: string;
  rarity: Rarity;
  image: string;
  isDefault?: boolean;
  currency: 'coins' | 'uc';
  price: number;
  descriptionAr: string;
  palette: HelmetSkinPalette;
}

export interface BackpackSkinPalette {
  body: number;
  trim: number;
  strap: number;
  roughness: number;
  metalness: number;
  useCamo?: boolean;
  fireIceFx?: boolean;
  frontTextureUrl: string;
}

export interface BackpackSkinDef {
  id: string;
  name: string;
  nameAr: string;
  rarity: Rarity;
  image: string;
  isDefault?: boolean;
  currency: 'coins' | 'uc';
  price: number;
  descriptionAr: string;
  palette: BackpackSkinPalette;
}

export const HELMET_SKINS: HelmetSkinDef[] = [
  {
    id: 'helmet_default',
    name: 'FAST Tactical',
    nameAr: 'خوذة FAST — قياسية',
    rarity: 'common',
    image: '/assets/aistudio/image_e850f67e_788cd135.png',
    isDefault: true,
    currency: 'coins',
    price: 0,
    descriptionAr: 'الخوذة القتالية القياسية متعددة المستويات.',
    palette: {
      shell: 0x3b4135,
      trim: 0x1f221d,
      rail: 0x1a1e24,
      patch: 0x5c5b49,
      roughness: 0.46,
      metalness: 0.32,
    },
  },
  {
    id: 'helmet_white',
    name: 'Arctic White',
    nameAr: 'خوذة — الأبيض القطبي',
    rarity: 'rare',
    image: '/assets/aistudio/image_da299b07_98ba18e0.png',
    currency: 'coins',
    price: 2400,
    descriptionAr: 'خوذة FAST بيضاء مطفية مع سكك جانبية وحزام ذقن فاتح للمهام الثلجية.',
    palette: {
      shell: 0xe2e4e0,
      trim: 0xbec2bc,
      rail: 0xd0d4ce,
      patch: 0xcfcfc9,
      roughness: 0.52,
      metalness: 0.18,
    },
  },
  {
    id: 'helmet_camo',
    name: 'MultiCam Field',
    nameAr: 'خوذة — تمويه MultiCam',
    rarity: 'epic',
    image: '/assets/aistudio/image_e850f67e_788cd135.png',
    currency: 'coins',
    price: 4200,
    descriptionAr: 'خوذة مموهة بنقش MultiCam الصحراوي مع سكك ورباط بني تكتيكي.',
    palette: {
      shell: 0x9c9678,
      trim: 0x4f4a37,
      rail: 0x6b6047,
      patch: 0x59523b,
      roughness: 0.62,
      metalness: 0.14,
      useCamo: true,
    },
  },
  {
    id: 'helmet_ice',
    name: 'Glacier Ice',
    nameAr: 'خوذة — الجليد القطبي',
    rarity: 'legendary',
    image: '/assets/aistudio/image_a4fa30e0_1d385a94.png',
    currency: 'uc',
    price: 1850,
    descriptionAr: 'خوذة أسطورية متصدعة بالجليد المتجمد مع شقوق سماوية مضيئة ورؤوس ثلجية.',
    palette: {
      shell: 0x7cb8d8,
      trim: 0x4f83a3,
      rail: 0x67a1c4,
      patch: 0x89c4e1,
      roughness: 0.22,
      metalness: 0.45,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.38,
      icicles: true,
      textureUrl: '/assets/aistudio/image_a4fa30e0_1d385a94.png',
    },
  },
];

export const BACKPACK_SKINS: BackpackSkinDef[] = [
  {
    id: 'backpack_black',
    name: 'Black Ops MOLLE',
    nameAr: 'حقيبة — العمليات السوداء',
    rarity: 'common',
    image: '/assets/aistudio/image_e1501776_b087011a.png',
    isDefault: true,
    currency: 'coins',
    price: 0,
    descriptionAr: 'حقيبة ظهر تكتيكية سوداء مطفية بنظام MOLLE وأبازيم سريعة.',
    palette: {
      body: 0x1e2124,
      trim: 0x2f343a,
      strap: 0x15181b,
      roughness: 0.72,
      metalness: 0.14,
      frontTextureUrl: '/assets/aistudio/image_e1501776_b087011a.png',
    },
  },
  {
    id: 'backpack_white',
    name: 'Arctic White Pack',
    nameAr: 'حقيبة — الأبيض القطبي',
    rarity: 'rare',
    image: '/assets/aistudio/image_fdb54ab6_6810a577.png',
    currency: 'coins',
    price: 2500,
    descriptionAr: 'حقيبة MOLLE بيضاء ناصعة للتمويه القطبي والقتال سريع الحركة.',
    palette: {
      body: 0xd9dbd7,
      trim: 0xbec2bc,
      strap: 0x9aa098,
      roughness: 0.78,
      metalness: 0.08,
      frontTextureUrl: '/assets/aistudio/image_fdb54ab6_6810a577.png',
    },
  },
  {
    id: 'backpack_camo',
    name: 'MultiCam Pack',
    nameAr: 'حقيبة — تمويه MultiCam',
    rarity: 'epic',
    image: '/assets/aistudio/image_69fc9e00_c39e4c2a.png',
    currency: 'coins',
    price: 4500,
    descriptionAr: 'حقيبة قتال ميدانية مموهة بالكامل بنقش MultiCam المتين.',
    palette: {
      body: 0x8d886c,
      trim: 0x5c5842,
      strap: 0x4b4633,
      roughness: 0.78,
      metalness: 0.08,
      useCamo: true,
      frontTextureUrl: '/assets/aistudio/image_69fc9e00_c39e4c2a.png',
    },
  },
  {
    id: 'backpack_fire_ice',
    name: 'Fire & Ice Pack',
    nameAr: 'حقيبة — النار والجليد',
    rarity: 'legendary',
    image: '/assets/aistudio/image_9294aead_a0f0ddc4.png',
    currency: 'uc',
    price: 2300,
    descriptionAr: 'حقيبة أسطورية تنقسم بين حمم النار المشتعلة على اليسار وصقيع الجليد المتجمد على اليمين.',
    palette: {
      body: 0x262930,
      trim: 0x38bdf8,
      strap: 0x1e1918,
      roughness: 0.42,
      metalness: 0.35,
      fireIceFx: true,
      frontTextureUrl: '/assets/aistudio/image_9294aead_a0f0ddc4.png',
    },
  },
];

export const HELMET_SKIN_MAP: Record<string, HelmetSkinDef> = Object.fromEntries(
  HELMET_SKINS.map((s) => [s.id, s]),
);

export const BACKPACK_SKIN_MAP: Record<string, BackpackSkinDef> = Object.fromEntries(
  BACKPACK_SKINS.map((s) => [s.id, s]),
);

export const DEFAULT_HELMET_SKIN_ID = 'helmet_default';
export const DEFAULT_BACKPACK_SKIN_ID = 'backpack_black';

export function getHelmetSkin(skinId?: string | null): HelmetSkinDef {
  if (skinId && HELMET_SKIN_MAP[skinId]) return HELMET_SKIN_MAP[skinId];
  return HELMET_SKIN_MAP[DEFAULT_HELMET_SKIN_ID];
}

export function getBackpackSkin(skinId?: string | null): BackpackSkinDef {
  if (skinId && BACKPACK_SKIN_MAP[skinId]) return BACKPACK_SKIN_MAP[skinId];
  return BACKPACK_SKIN_MAP[DEFAULT_BACKPACK_SKIN_ID];
}

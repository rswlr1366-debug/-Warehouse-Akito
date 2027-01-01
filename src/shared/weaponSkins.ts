import type { Rarity, WeaponId } from './gameData.ts';

export interface WeaponSkinPalette {
  body: number;
  accent: number;
  metal: number;
  emissive?: number;
  emissiveIntensity?: number;
  roughness?: number;
  metalness?: number;
  muzzleGlow?: number;
}

export interface WeaponSkinDef {
  id: string;
  weaponId: WeaponId;
  name: string;
  nameAr: string;
  rarity: Rarity;
  image: string;
  isDefault?: boolean;
  /** True when the image already has a transparent RGBA background (PNG). False for flat-gray WebP needing border key-out in 3D. */
  hasAlpha: boolean;
  currency: 'coins' | 'uc';
  price: number;
  descriptionAr: string;
  palette: WeaponSkinPalette;
  /** Vertical alignment fine-tune for the 3D artwork plane relative to gun grip */
  modelScale: { len: number; height: number; yOffset: number; zOffset: number; thickness: number };
}

/**
 * Batch 1 Weapon Skins (M870, AWM, MP5) — exact user-supplied artwork.
 * Future weapon batches can simply be appended to this array.
 */
export const WEAPON_SKINS: WeaponSkinDef[] = [
  // === M870 SHOTGUN ===
  {
    id: 'm870_default',
    weaponId: 'm870',
    name: 'M870 Classic',
    nameAr: 'M870 — كلاسيك تكتيكي',
    rarity: 'common',
    image: '/assets/aistudio/image_495427bc_184a95fa.png',
    isDefault: true,
    hasAlpha: true,
    currency: 'coins',
    price: 0,
    descriptionAr: 'التصميم التكتيكي الأسود المطفي القياسي مع ذخيرة 12G حمراء ومنظار هولوجرافيك.',
    palette: { body: 0x20242a, accent: 0x7c2020, metal: 0x181c22, roughness: 0.42, metalness: 0.68 },
    modelScale: { len: 0.96, height: 0.54, yOffset: 0.015, zOffset: -0.09, thickness: 0.044 },
  },
  {
    id: 'm870_rose',
    weaponId: 'm870',
    name: 'M870 Crimson Rose',
    nameAr: 'M870 — الوردة القرمزية',
    rarity: 'epic',
    image: '/assets/aistudio/_______1__338576ad.webp',
    hasAlpha: false,
    currency: 'coins',
    price: 1350,
    descriptionAr: 'مظهر قرمزي ملكي منقوش بالورود الحمراء وزخارف الذهب العتيق مع منظار متطابق.',
    palette: { body: 0x6b141a, accent: 0xd4a441, metal: 0x2a1414, emissive: 0x5c1118, emissiveIntensity: 0.2, roughness: 0.32, metalness: 0.72 },
    modelScale: { len: 0.96, height: 0.54, yOffset: 0.015, zOffset: -0.09, thickness: 0.044 },
  },
  {
    id: 'm870_viper',
    weaponId: 'm870',
    name: 'M870 Venom Viper',
    nameAr: 'M870 — أفعى السم',
    rarity: 'legendary',
    image: '/assets/aistudio/image_25b9e930_d95d1280.png',
    hasAlpha: true,
    currency: 'uc',
    price: 190,
    descriptionAr: 'حراشف زمردية متوهجة مع مجسم رأس أفعى على السبطانة وطلقات خضراء مضيئة.',
    palette: { body: 0x102819, accent: 0x22c55e, metal: 0x0b1610, emissive: 0x16a34a, emissiveIntensity: 0.55, muzzleGlow: 0x4ade80, roughness: 0.34, metalness: 0.65 },
    modelScale: { len: 0.96, height: 0.54, yOffset: 0.015, zOffset: -0.09, thickness: 0.044 },
  },

  // === AWM SNIPER ===
  {
    id: 'awm_default',
    weaponId: 'awm',
    name: 'AWM Classic',
    nameAr: 'AWM — كلاسيك أسود',
    rarity: 'common',
    image: '/assets/aistudio/image_1627f8e1_1e11f99a.png',
    isDefault: true,
    hasAlpha: true,
    currency: 'coins',
    price: 0,
    descriptionAr: 'قناص AWM القياسي باللون الأسود المطفي مع ثنائي القوائم ومنظار بعيد المدى.',
    palette: { body: 0x1e2228, accent: 0x374151, metal: 0x15181d, roughness: 0.4, metalness: 0.72 },
    modelScale: { len: 1.24, height: 0.7, yOffset: 0.03, zOffset: -0.22, thickness: 0.044 },
  },
  {
    id: 'awm_cyber',
    weaponId: 'awm',
    name: 'AWM Cyber Pulse',
    nameAr: 'AWM — نبض السايبر',
    rarity: 'legendary',
    image: '/assets/aistudio/image_73cfd826_0f0b751f.png',
    hasAlpha: true,
    currency: 'uc',
    price: 240,
    descriptionAr: 'تصميم رقمي متوهج بأشعة النيون السماوي والوردي وشاشة تصويب هولوجرافية.',
    palette: { body: 0x121b2b, accent: 0x06b6d4, metal: 0x1e1330, emissive: 0x22d3ee, emissiveIntensity: 0.75, muzzleGlow: 0x38bdf8, roughness: 0.28, metalness: 0.8 },
    modelScale: { len: 1.24, height: 0.7, yOffset: 0.03, zOffset: -0.22, thickness: 0.044 },
  },
  {
    id: 'awm_sakura',
    weaponId: 'awm',
    name: 'AWM Sakura Blossom',
    nameAr: 'AWM — أزهار الساكورا',
    rarity: 'legendary',
    image: '/assets/aistudio/image_4bfe1665_5542ecb6.png',
    hasAlpha: true,
    currency: 'uc',
    price: 210,
    descriptionAr: 'هيكل عاجي أبيض وذهب وردي مزين بأغصان وبتلات أزهار الساكورا المتناثرة.',
    palette: { body: 0xebe6e3, accent: 0xc28a72, metal: 0xb07c64, emissive: 0xf9a8d4, emissiveIntensity: 0.28, muzzleGlow: 0xf472b6, roughness: 0.3, metalness: 0.52 },
    modelScale: { len: 1.24, height: 0.7, yOffset: 0.03, zOffset: -0.22, thickness: 0.044 },
  },

  // === MP5 / MPX SMG ===
  {
    id: 'mp5_default',
    weaponId: 'mp5',
    name: 'MP5 Classic',
    nameAr: 'MP5 — كلاسيك تكتيكي',
    rarity: 'common',
    image: '/assets/aistudio/image_36b037c1_3f950c70.png',
    isDefault: true,
    hasAlpha: true,
    currency: 'coins',
    price: 0,
    descriptionAr: 'الرشاش التكتيكي القياسي باللون الأسود المطفي مع منظار نقطة حمراء ومخزن شفاف.',
    palette: { body: 0x1e2228, accent: 0x3b424c, metal: 0x16191e, roughness: 0.42, metalness: 0.7 },
    modelScale: { len: 0.82, height: 0.46, yOffset: 0.015, zOffset: -0.06, thickness: 0.042 },
  },
  {
    id: 'mp5_pearl',
    weaponId: 'mp5',
    name: 'MP5 Royal Pearl',
    nameAr: 'MP5 — اللؤلؤ الملكي',
    rarity: 'epic',
    image: '/assets/aistudio/image_62f7566b_55f33a99.png',
    hasAlpha: true,
    currency: 'coins',
    price: 1450,
    descriptionAr: 'تصميم أبيض لؤلؤي فاخر مزخرف بالدانتيل الفضي والورود البيضاء وسلاسل اللؤلؤ.',
    palette: { body: 0xf0ece6, accent: 0xcbd5e1, metal: 0x94a3b8, emissive: 0xffffff, emissiveIntensity: 0.14, roughness: 0.28, metalness: 0.45 },
    modelScale: { len: 0.82, height: 0.46, yOffset: 0.015, zOffset: -0.06, thickness: 0.042 },
  },
  {
    id: 'mp5_dragon',
    weaponId: 'mp5',
    name: 'MP5 Celestial Dragon',
    nameAr: 'MP5 — التنين السماوي',
    rarity: 'legendary',
    image: '/assets/aistudio/image_5f579370_b17e80f4.png',
    hasAlpha: true,
    currency: 'uc',
    price: 230,
    descriptionAr: 'مجسم تنين كوني أزرق وذهبي يلتف حول السلاح مع نقوش مجرية ولهب فوهة متوهج.',
    palette: { body: 0x191d3a, accent: 0xd4a441, metal: 0x312e81, emissive: 0x6366f1, emissiveIntensity: 0.55, muzzleGlow: 0xf97316, roughness: 0.3, metalness: 0.72 },
    modelScale: { len: 0.82, height: 0.46, yOffset: 0.015, zOffset: -0.06, thickness: 0.042 },
  },
  {
    id: 'mp5_lightning',
    weaponId: 'mp5',
    name: 'MP5 Storm Lightning',
    nameAr: 'MP5 — برق العاصفة',
    rarity: 'legendary',
    image: '/assets/aistudio/image_e9b2c7b7_a8f7c5c5.png',
    hasAlpha: true,
    currency: 'uc',
    price: 260,
    descriptionAr: 'هيكل داكن تخترقه صواعق كهربائية زرقاء متوهجة مع منظار نقطة حمراء تكتيكي.',
    palette: { body: 0x121b2b, accent: 0x38bdf8, metal: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.78, muzzleGlow: 0x7dd3fc, roughness: 0.28, metalness: 0.78 },
    modelScale: { len: 0.82, height: 0.46, yOffset: 0.015, zOffset: -0.06, thickness: 0.042 },
  },

  // === M4A1 ASSAULT RIFLE (Batch 2) ===
  {
    id: 'm4a1_default',
    weaponId: 'm4a1',
    name: 'M4A1 Classic',
    nameAr: 'M4A1 — كلاسيك تكتيكي',
    rarity: 'common',
    image: '/assets/aistudio/image_d97fd13b_7677a817.png',
    isDefault: true,
    hasAlpha: true,
    currency: 'coins',
    price: 0,
    descriptionAr: 'بندقية M4A1 القياسية باللون الأسود المطفي مع سكة بيكاتيني ومنظار هولوجرافيك.',
    palette: { body: 0x1f2329, accent: 0x3b424c, metal: 0x16191f, roughness: 0.4, metalness: 0.72 },
    modelScale: { len: 0.94, height: 0.53, yOffset: 0.024, zOffset: -0.09, thickness: 0.044 },
  },
  {
    id: 'm4a1_sakura',
    weaponId: 'm4a1',
    name: 'M4A1 Sakura Blossom',
    nameAr: 'M4A1 — أزهار الساكورا',
    rarity: 'epic',
    image: '/assets/aistudio/image_c5259792_bc405cdb.png',
    hasAlpha: true,
    currency: 'coins',
    price: 1550,
    descriptionAr: 'هيكل عاجي أبيض وذهب وردي مزين بأغصان وبتلات الساكورا المتناثرة ومنظار متطابق.',
    palette: { body: 0xece6e3, accent: 0xc28a72, metal: 0xad765f, emissive: 0xf9a8d4, emissiveIntensity: 0.25, muzzleGlow: 0xf472b6, roughness: 0.3, metalness: 0.5 },
    modelScale: { len: 0.94, height: 0.53, yOffset: 0.024, zOffset: -0.09, thickness: 0.044 },
  },
  {
    id: 'm4a1_phoenix',
    weaponId: 'm4a1',
    name: 'M4A1 Phoenix Flame',
    nameAr: 'M4A1 — لهب العنقاء',
    rarity: 'legendary',
    image: '/assets/aistudio/image_a4e5c89c_a3abc4f9.png',
    hasAlpha: true,
    currency: 'uc',
    price: 250,
    descriptionAr: 'طائر العنقاء الذهبي المشتعل منقوش على هيكل فحمي مع لهب حي يحيط بالسبطانة والمخزن.',
    palette: { body: 0x1c1714, accent: 0xea580c, metal: 0x2c1b12, emissive: 0xf97316, emissiveIntensity: 0.72, muzzleGlow: 0xfbbf24, roughness: 0.3, metalness: 0.76 },
    modelScale: { len: 0.94, height: 0.53, yOffset: 0.024, zOffset: -0.09, thickness: 0.044 },
  },
  {
    id: 'm4a1_triblade',
    weaponId: 'm4a1',
    name: 'M4A1 Frost & Fire',
    nameAr: 'M4A1 — الجليد واللهب',
    rarity: 'legendary',
    image: '/assets/aistudio/image_114f8a2c_c0b48fba.png',
    hasAlpha: true,
    currency: 'uc',
    price: 320,
    descriptionAr: 'إصدار أسطوري يجمع بين صقيع الجليد واللهب الذهبي وأزهار الساكورا في تصميم واحد نادر.',
    palette: { body: 0x4b5563, accent: 0x38bdf8, metal: 0x1e293b, emissive: 0xf59e0b, emissiveIntensity: 0.55, muzzleGlow: 0x38bdf8, roughness: 0.28, metalness: 0.72 },
    modelScale: { len: 0.94, height: 0.53, yOffset: 0.024, zOffset: -0.09, thickness: 0.044 },
  },
  {
    id: 'm4a1_glacier',
    weaponId: 'm4a1',
    name: 'M4A1 Glacier Frost',
    nameAr: 'M4A1 — الجليد القطبي',
    rarity: 'legendary',
    image: '/assets/aistudio/image_4e203b9f_a37253cc.png',
    hasAlpha: true,
    currency: 'uc',
    price: 270,
    descriptionAr: 'مكسوة بالجليد المتصدع المتوهج بشقوق سماوية متجمدة ورؤوس ثلجية بارزة.',
    palette: { body: 0x5c8aa6, accent: 0x7dd3fc, metal: 0x2d4b5e, emissive: 0x38bdf8, emissiveIntensity: 0.62, muzzleGlow: 0x7dd3fc, roughness: 0.22, metalness: 0.65 },
    modelScale: { len: 0.94, height: 0.53, yOffset: 0.024, zOffset: -0.09, thickness: 0.044 },
  },
  {
    id: 'm4a1_dragon',
    weaponId: 'm4a1',
    name: 'M4A1 Jade Dragon',
    nameAr: 'M4A1 — تنين اليشم',
    rarity: 'legendary',
    image: '/assets/aistudio/image_4e16e76d_a34c4dfd.png',
    hasAlpha: true,
    currency: 'uc',
    price: 260,
    descriptionAr: 'تنين زمردي وبرونزي يلتف حول السبطانة والمخزن وسط بلورات اليشم المتوهجة.',
    palette: { body: 0x16423c, accent: 0xd4a441, metal: 0x112a26, emissive: 0x10b981, emissiveIntensity: 0.6, muzzleGlow: 0x34d399, roughness: 0.28, metalness: 0.74 },
    modelScale: { len: 0.94, height: 0.53, yOffset: 0.024, zOffset: -0.09, thickness: 0.044 },
  },

  // === GLOCK 17 PISTOL (Batch 2) ===
  {
    id: 'glock17_rex',
    weaponId: 'glock17',
    name: 'Glock 17 Magma Rex',
    nameAr: 'Glock 17 — ديناصور الحمم',
    rarity: 'epic',
    image: '/assets/aistudio/image_187e0341_d27d4b23.png',
    hasAlpha: true,
    currency: 'coins',
    price: 980,
    descriptionAr: 'مسدس منحوت بجمجمة وحراشف ديناصور متحجرة مع شقوق حمم بركانية متوهجة.',
    palette: { body: 0x3a3028, accent: 0xf97316, metal: 0x26201b, emissive: 0xea580c, emissiveIntensity: 0.45, muzzleGlow: 0xfb923c, roughness: 0.58, metalness: 0.42 },
    modelScale: { len: 0.29, height: 0.195, yOffset: 0.015, zOffset: -0.055, thickness: 0.03 },
  },
  {
    id: 'glock17_dragon',
    weaponId: 'glock17',
    name: 'Glock 17 Cyber Dragon',
    nameAr: 'Glock 17 — تنين السايبر',
    rarity: 'legendary',
    image: '/assets/aistudio/image_556faabb_42e6b557.png',
    hasAlpha: true,
    currency: 'uc',
    price: 180,
    descriptionAr: 'مسدس كربوني أسود وذهبي بنقش تنين بارز ودوائر طاقة زرقاء متوهجة.',
    palette: { body: 0x1b2028, accent: 0xd4a441, metal: 0x11151b, emissive: 0x0ea5e9, emissiveIntensity: 0.65, muzzleGlow: 0x38bdf8, roughness: 0.28, metalness: 0.8 },
    modelScale: { len: 0.29, height: 0.195, yOffset: 0.015, zOffset: -0.055, thickness: 0.03 },
  },
  {
    id: 'glock17_scarecrow',
    weaponId: 'glock17',
    name: 'Glock 17 Scarecrow',
    nameAr: 'Glock 17 — الفزّاعة',
    rarity: 'epic',
    image: '/assets/aistudio/image_589251cc_c0483270.png',
    hasAlpha: true,
    currency: 'coins',
    price: 1050,
    descriptionAr: 'تصميم خشبي عتيق ملفوف بالخيش والحبال مع وجه يقطين مضيء على المزلقة.',
    palette: { body: 0x4a3525, accent: 0xc2956b, metal: 0x2a2320, emissive: 0xf97316, emissiveIntensity: 0.4, muzzleGlow: 0xf97316, roughness: 0.68, metalness: 0.35 },
    modelScale: { len: 0.29, height: 0.195, yOffset: 0.015, zOffset: -0.055, thickness: 0.03 },
  },

  // === AKM ASSAULT RIFLE (Batch 2) ===
  {
    id: 'akm_default',
    weaponId: 'akm',
    name: 'AKM Classic',
    nameAr: 'AKM — كلاسيك خشبي',
    rarity: 'common',
    image: '/assets/aistudio/image_e711c4e8_e466f378.png',
    isDefault: true,
    hasAlpha: true,
    currency: 'coins',
    price: 0,
    descriptionAr: 'بندقية AKM الأصلية بفولاذ داكن وأجزاء خشب حقيقي مصقول.',
    palette: { body: 0x22252a, accent: 0x7a4a24, metal: 0x16191e, roughness: 0.46, metalness: 0.68 },
    modelScale: { len: 0.98, height: 0.52, yOffset: 0.02, zOffset: -0.09, thickness: 0.044 },
  },
  {
    id: 'akm_inferno',
    weaponId: 'akm',
    name: 'AKM Molten Inferno',
    nameAr: 'AKM — الجحيم المشتعل',
    rarity: 'legendary',
    image: '/assets/aistudio/image_d0781919_3c2c1bee.png',
    hasAlpha: true,
    currency: 'uc',
    price: 290,
    descriptionAr: 'AKM ذهبية منقوشة تشتعل بألسنة لهب برتقالية متوهجة على كامل الهيكل.',
    palette: { body: 0x2b1910, accent: 0xf59e0b, metal: 0x1f1410, emissive: 0xf97316, emissiveIntensity: 0.8, muzzleGlow: 0xfbbf24, roughness: 0.28, metalness: 0.78 },
    modelScale: { len: 0.98, height: 0.52, yOffset: 0.02, zOffset: -0.09, thickness: 0.044 },
  },

  // === M4A1 CRIMSON FLAME (Batch 2) ===
  {
    id: 'm4a1_crimson_flame',
    weaponId: 'm4a1',
    name: 'M4A1 Crimson Flame',
    nameAr: 'M4A1 — اللهب القرمزي',
    rarity: 'legendary',
    image: '/assets/aistudio/image_b1ad9d28_1611d33e.png',
    hasAlpha: true,
    currency: 'uc',
    price: 310,
    descriptionAr: 'بندقية M4A1 قرمزية قانية مغمورة بلهب برتقالي متصاعد وتفاصيل سوداء نارية.',
    palette: { body: 0x451212, accent: 0xf97316, metal: 0x1c1212, emissive: 0xea580c, emissiveIntensity: 0.82, muzzleGlow: 0xfb923c, roughness: 0.28, metalness: 0.76 },
    modelScale: { len: 0.94, height: 0.53, yOffset: 0.024, zOffset: -0.09, thickness: 0.044 },
  },
];

export const WEAPON_SKIN_MAP: Record<string, WeaponSkinDef> = Object.fromEntries(
  WEAPON_SKINS.map((s) => [s.id, s]),
);

export const DEFAULT_EQUIPPED_SKINS: Partial<Record<WeaponId, string>> = {
  m4a1: 'm4a1_default',
  akm: 'akm_default',
  m870: 'm870_default',
  awm: 'awm_default',
  mp5: 'mp5_default',
};

export function getSkinsForWeapon(weaponId: WeaponId): WeaponSkinDef[] {
  return WEAPON_SKINS.filter((s) => s.weaponId === weaponId);
}

export function getWeaponSkin(weaponId: WeaponId, skinId?: string | null): WeaponSkinDef | null {
  if (skinId && WEAPON_SKIN_MAP[skinId] && WEAPON_SKIN_MAP[skinId].weaponId === weaponId) {
    return WEAPON_SKIN_MAP[skinId];
  }
  const defId = DEFAULT_EQUIPPED_SKINS[weaponId];
  if (defId && WEAPON_SKIN_MAP[defId]) {
    return WEAPON_SKIN_MAP[defId];
  }
  return null;
}

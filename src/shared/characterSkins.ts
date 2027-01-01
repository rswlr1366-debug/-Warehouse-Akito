import type { CharacterId, OutfitColors, Rarity } from './gameData.ts';

export type HairStyle = 'short_fade' | 'beard_slick' | 'beanie' | 'double_stripe';
export type OutfitStyle =
  | 'casual_tee'
  | 'woodland_camo'
  | 'olive_specops'
  | 'iraq_military'
  | 'iraq_jersey'
  | 'iron_knight'
  | 'frost_armor'
  | 'inferno_armor'
  | 'akito_tactical'
  | 'ivory_tuxedo'
  | 'royal_cardmaster'
  | 'scarecrow'
  | 'cosmic_void';

export interface CharacterOutfitSkin {
  id: string;
  name: string;
  nameAr: string;
  character: CharacterId;
  rarity: Rarity;
  image: string;
  isDefault?: boolean;
  /** Excluded from the Shop per user request (reserved for later events/batches) */
  shopExcluded?: boolean;
  currency: 'coins' | 'uc';
  price: number;
  descriptionAr: string;
  colors: OutfitColors;
  hairStyle: HairStyle;
  outfitStyle: OutfitStyle;
  skinTone: string;
}

/**
 * Batch 1 Character & Outfit Skins using the exact transparent RGBA PNGs supplied by the user.
 * Old characters (Adam, Soldier, Operator) and old outfits are fully removed.
 *
 * Excluded from Shop per user instruction:
 * - outfit_frost_armor (البدلة الثلجية)
 * - outfit_inferno_armor (البدلة النارية)
 * - outfit_iraq_military (البدلة العسكرية العراقية عليها علم عراقي)
 */
export const CHARACTER_OUTFITS: CharacterOutfitSkin[] = [
  // === FREE STARTER CHARACTER BASE OUTFITS (3 distinct faces) ===
  {
    id: 'char_tariq_base',
    name: 'Tariq Classic',
    nameAr: 'طارق — الزي الأساسي',
    character: 'Tariq',
    rarity: 'common',
    image: '/assets/aistudio/image_4ef7d1da_9f5060c1.png',
    isDefault: true,
    currency: 'coins',
    price: 0,
    descriptionAr: 'مقاتل شاب بتيشيرت فحمي وبنطال جينز أزرق وحذاء رياضي داكن.',
    colors: { primary: '#3b3d40', secondary: '#2d4668', accent: '#1f2937' },
    hairStyle: 'short_fade',
    outfitStyle: 'casual_tee',
    skinTone: '#d9b59d',
  },
  {
    id: 'char_rashed_base',
    name: 'Rashed Classic',
    nameAr: 'راشد — الزي الأساسي',
    character: 'Rashed',
    rarity: 'common',
    image: '/assets/aistudio/image_17d228cf_41e98319.png',
    isDefault: true,
    currency: 'coins',
    price: 0,
    descriptionAr: 'مقاتل ذو لحية وشعر مصفف بتيشيرت فحمي وبنطال جينز أزرق.',
    colors: { primary: '#383b42', secondary: '#2b4466', accent: '#27272a' },
    hairStyle: 'beard_slick',
    outfitStyle: 'casual_tee',
    skinTone: '#d4ae94',
  },
  {
    id: 'char_karim_base',
    name: 'Karim Classic',
    nameAr: 'كريم — الزي الأساسي',
    character: 'Karim',
    rarity: 'common',
    image: '/assets/aistudio/image_6074f6fc_570ff20c.png',
    isDefault: true,
    currency: 'coins',
    price: 0,
    descriptionAr: 'مقاتل سريع الحركة بقبعة صوفية خضراء وزرقاء وتيشيرت رمادي مائل للأزرق.',
    colors: { primary: '#495260', secondary: '#2d4668', accent: '#75c43c' },
    hairStyle: 'beanie',
    outfitStyle: 'casual_tee',
    skinTone: '#bd8a67',
  },

  // === SHOP OUTFITS (purchasable with Coins / AK) ===
  {
    id: 'outfit_olive_specops',
    name: 'Olive Spec-Ops',
    nameAr: 'بدلة العمليات الزيتونية',
    character: 'Tariq',
    rarity: 'rare',
    image: '/assets/aistudio/image_bdd91343_24e0ed35.png',
    currency: 'coins',
    price: 3200,
    descriptionAr: 'قميص قتالي زيتوني مع درع صدر أسود، لاسلكي، وحامل مسدس جانبي وبساطير تكتيكية.',
    colors: { primary: '#4b5240', secondary: '#1c1f22', accent: '#363b30' },
    hairStyle: 'short_fade',
    outfitStyle: 'olive_specops',
    skinTone: '#d9b59d',
  },
  {
    id: 'outfit_woodland_camo',
    name: 'Woodland Camo Kit',
    nameAr: 'بدلة التمويه التكتيكي',
    character: 'Karim',
    rarity: 'epic',
    image: '/assets/aistudio/image_1d1444e8_f6f75331.png',
    currency: 'coins',
    price: 3900,
    descriptionAr: 'زي عسكري مموه كامل مع سترة MOLLE ومخازن وجهاز اتصال وواقيات ركبة سوداء.',
    colors: { primary: '#4e523a', secondary: '#363829', accent: '#75c43c' },
    hairStyle: 'beanie',
    outfitStyle: 'woodland_camo',
    skinTone: '#bd8a67',
  },
  {
    id: 'outfit_iraq_jersey',
    name: 'Iraq National White Kit',
    nameAr: 'طقم المنتخب العراقي الأبيض',
    character: 'Tariq',
    rarity: 'epic',
    image: '/assets/aistudio/image_99338053_13b00fd4.png',
    currency: 'uc',
    price: 1450,
    descriptionAr: 'قميص رياضي أبيض بشعار العراق وخطوط سوداء على الأكمام مع شورت وجوارب بيضاء.',
    colors: { primary: '#e8eaed', secondary: '#d8dce2', accent: '#1f2328' },
    hairStyle: 'double_stripe',
    outfitStyle: 'iraq_jersey',
    skinTone: '#d7b298',
  },
  {
    id: 'outfit_iron_knight',
    name: 'Iron Vanguard Knight',
    nameAr: 'درع الفارس الحديدي',
    character: 'Tariq',
    rarity: 'legendary',
    image: '/assets/aistudio/image_82cfb7ba_e86eecb6.png',
    currency: 'uc',
    price: 2100,
    descriptionAr: 'درع فولاذي ثقيل مع أكتاف مصفحة وحلقات درع معدنية وأحزمة جلدية وعباءة خلفية.',
    colors: { primary: '#575d64', secondary: '#4d3320', accent: '#2c3035' },
    hairStyle: 'short_fade',
    outfitStyle: 'iron_knight',
    skinTone: '#d9b59d',
  },

  // === EXCLUDED FROM SHOP (reserved for later events per user instruction) ===
  {
    id: 'outfit_iraq_military',
    name: 'Iraqi Forces Tactical',
    nameAr: 'البدلة العسكرية العراقية',
    character: 'Tariq',
    rarity: 'legendary',
    image: '/assets/aistudio/image_20b76a9a_289503a7.png',
    shopExcluded: true,
    currency: 'uc',
    price: 0,
    descriptionAr: 'بدلة قتالية مموهة مزودة بعلم العراق على الصدر والكتف وجهاز اتصال وحامل مسدس.',
    colors: { primary: '#4c5239', secondary: '#353a28', accent: '#dc2626' },
    hairStyle: 'double_stripe',
    outfitStyle: 'iraq_military',
    skinTone: '#d7b298',
  },
  {
    id: 'outfit_frost_armor',
    name: 'Glacier Frost Armor',
    nameAr: 'بدلة الصقيع الجليدية',
    character: 'Tariq',
    rarity: 'legendary',
    image: '/assets/aistudio/image_67be8c1d_57cb1169.png',
    shopExcluded: true,
    currency: 'uc',
    price: 0,
    descriptionAr: 'درع جليدي أبيض متوهج بنواة صقيع سماوية وياقة فرو وبلورات ثلجية على الأكتاف.',
    colors: { primary: '#d4e2ea', secondary: '#6c8aa0', accent: '#38bdf8' },
    hairStyle: 'short_fade',
    outfitStyle: 'frost_armor',
    skinTone: '#d9b59d',
  },
  {
    id: 'outfit_inferno_armor',
    name: 'Molten Inferno Armor',
    nameAr: 'بدلة الحمم النارية',
    character: 'Tariq',
    rarity: 'legendary',
    image: '/assets/aistudio/image_b96a792f_c01f54bc.png',
    shopExcluded: true,
    currency: 'uc',
    price: 0,
    descriptionAr: 'درع بركاني متصدع بحمم نارية متوهجة وأشواك قتالية على الأكتاف والسواعد.',
    colors: { primary: '#3b2420', secondary: '#241a18', accent: '#f97316' },
    hairStyle: 'double_stripe',
    outfitStyle: 'inferno_armor',
    skinTone: '#d7b298',
  },

  // === BATCH 2 OUTFITS (user-supplied transparent RGBA cutouts) ===
  {
    id: 'outfit_akito_tactical',
    name: 'AKITO Tactical Jacket',
    nameAr: 'بدلة AKITO التكتيكية',
    character: 'Karim',
    rarity: 'legendary',
    image: '/assets/aistudio/image_f193f09a_36c50aae.png',
    shopExcluded: true,
    currency: 'uc',
    price: 0,
    descriptionAr: 'جاكيت تكتيكي أسود وأزرق ملكي بلمسات خضراء مضيئة ودرع صدر يحمل شعار AKITO — الجائزة الكبرى في AKITO PASS.',
    colors: { primary: '#171b22', secondary: '#1d4ed8', accent: '#75c43c' },
    hairStyle: 'beanie',
    outfitStyle: 'akito_tactical',
    skinTone: '#bd8a67',
  },
  {
    id: 'outfit_ivory_tuxedo',
    name: 'Ivory Royal Tuxedo',
    nameAr: 'بدلة السهرة العاجية',
    character: 'Rashed',
    rarity: 'epic',
    image: '/assets/aistudio/image_f18c8a9_a0d56ec3.png',
    currency: 'uc',
    price: 1750,
    descriptionAr: 'سموكنج عاجي فاخر بربطة عنق سوداء ووردة بيضاء وتطريز ذهبي على الأكمام.',
    colors: { primary: '#eceae2', secondary: '#15171c', accent: '#d4a441' },
    hairStyle: 'beard_slick',
    outfitStyle: 'ivory_tuxedo',
    skinTone: '#d4ae94',
  },
  {
    id: 'outfit_royal_cardmaster',
    name: 'Royal Cardmaster Coat',
    nameAr: 'معطف ملك الأوراق',
    character: 'Tariq',
    rarity: 'legendary',
    image: '/assets/aistudio/image_27e1b073_80feb830.png',
    currency: 'uc',
    price: 2450,
    descriptionAr: 'معطف مخملي كحلي وصديرية زمردية بأكتاف ذهبية وساعة جيب وتفاصيل ورق اللعب الملكي.',
    colors: { primary: '#17233b', secondary: '#145340', accent: '#d4a441' },
    hairStyle: 'short_fade',
    outfitStyle: 'royal_cardmaster',
    skinTone: '#d9b59d',
  },
  {
    id: 'outfit_scarecrow',
    name: 'Scarecrow Warden',
    nameAr: 'بدلة الفزّاعة الملعونة',
    character: 'Karim',
    rarity: 'legendary',
    image: '/assets/aistudio/image_40b1609_19a2fdcb.png',
    currency: 'uc',
    price: 2600,
    descriptionAr: 'معطف جلد مسنن بأطراف قش وحبال وسلاسل معدنية مع تعاويذ زرقاء سماوية متوهجة.',
    colors: { primary: '#2d231c', secondary: '#1d1815', accent: '#22d3ee' },
    hairStyle: 'beanie',
    outfitStyle: 'scarecrow',
    skinTone: '#bd8a67',
  },
  {
    id: 'outfit_cosmic_void',
    name: 'Cosmic Singularity',
    nameAr: 'بدلة الثقب الكوني',
    character: 'Rashed',
    rarity: 'legendary',
    image: '/assets/aistudio/image_fe8375c_4ee881a6.png',
    currency: 'uc',
    price: 2850,
    descriptionAr: 'معطف كوني داكن متوهج بالثقب الأسود الذهبي والبنفسجي وكوكبات النجوم اللامعة.',
    colors: { primary: '#121024', secondary: '#090912', accent: '#f59e0b' },
    hairStyle: 'beard_slick',
    outfitStyle: 'cosmic_void',
    skinTone: '#d4ae94',
  },
];

export const CHARACTER_OUTFIT_MAP: Record<string, CharacterOutfitSkin> = Object.fromEntries(
  CHARACTER_OUTFITS.map((o) => [o.id, o]),
);

export const DEFAULT_CHARACTER_OUTFITS: Record<CharacterId, string> = {
  Tariq: 'char_tariq_base',
  Rashed: 'char_rashed_base',
  Karim: 'char_karim_base',
};

export const CHARACTER_AVATAR_MAP: Record<CharacterId, string> = {
  Tariq: '/assets/aistudio/image_4ef7d1da_9f5060c1.png',
  Rashed: '/assets/aistudio/image_17d228cf_41e98319.png',
  Karim: '/assets/aistudio/image_6074f6fc_570ff20c.png',
};

export function getCharacterOutfit(skinId?: string | null, fallbackChar?: CharacterId): CharacterOutfitSkin {
  if (skinId && CHARACTER_OUTFIT_MAP[skinId]) return CHARACTER_OUTFIT_MAP[skinId];
  const char = fallbackChar ?? 'Tariq';
  return CHARACTER_OUTFIT_MAP[DEFAULT_CHARACTER_OUTFITS[char]];
}

export function normalizeCharacterId(raw: unknown): CharacterId {
  if (raw === 'Tariq' || raw === 'Rashed' || raw === 'Karim') return raw;
  // Clean migration from old retired character IDs
  if (raw === 'Adam') return 'Karim';
  if (raw === 'Soldier') return 'Rashed';
  return 'Tariq';
}

export function getCharacterAvatar(char?: CharacterId | null, outfitSkinId?: string | null): string {
  if (outfitSkinId && CHARACTER_OUTFIT_MAP[outfitSkinId]) {
    return CHARACTER_OUTFIT_MAP[outfitSkinId].image;
  }
  return CHARACTER_AVATAR_MAP[char ? normalizeCharacterId(char) : 'Tariq'];
}

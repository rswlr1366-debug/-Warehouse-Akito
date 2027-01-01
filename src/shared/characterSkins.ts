import type { CharacterId, OutfitColors, Rarity } from './gameData.ts';

export type HairStyle = 'short_fade' | 'beard_slick' | 'beanie' | 'double_stripe';
export type OutfitStyle = 'casual_tee';

export interface CharacterOutfitSkin {
  id: string;
  name: string;
  nameAr: string;
  character: CharacterId;
  rarity: Rarity;
  image: string;
  isDefault?: boolean;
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
 * Only the Default 3D Soldier outfit is active; all extra outfits have been removed
 * while keeping the registry structure extensible for future character/outfit additions.
 */
export const CHARACTER_OUTFITS: CharacterOutfitSkin[] = [
  {
    id: 'char_tariq_base',
    name: 'Default Soldier',
    nameAr: 'الجندي الافتراضي — البدلة الأساسية',
    character: 'Tariq',
    rarity: 'common',
    image: '/assets/aistudio/image_4ef7d1da_9f5060c1.png',
    isDefault: true,
    currency: 'coins',
    price: 0,
    descriptionAr: 'الزي التكتيكي الافتراضي للشخصية الأساسية ثلاثية الأبعاد (قابل للتوسعة مستقبلاً).',
    colors: { primary: '#3b3d40', secondary: '#2d4668', accent: '#1f2937' },
    hairStyle: 'short_fade',
    outfitStyle: 'casual_tee',
    skinTone: '#d9b59d',
  },
];

export const CHARACTER_OUTFIT_MAP: Record<string, CharacterOutfitSkin> = Object.fromEntries(
  CHARACTER_OUTFITS.map((o) => [o.id, o]),
);

export const DEFAULT_CHARACTER_OUTFITS: Record<CharacterId, string> = {
  Tariq: 'char_tariq_base',
  Rashed: 'char_tariq_base',
  Karim: 'char_tariq_base',
};

export const CHARACTER_AVATAR_MAP: Record<CharacterId, string> = {
  Tariq: '/assets/aistudio/image_4ef7d1da_9f5060c1.png',
  Rashed: '/assets/aistudio/image_4ef7d1da_9f5060c1.png',
  Karim: '/assets/aistudio/image_4ef7d1da_9f5060c1.png',
};

export function getCharacterOutfit(skinId?: string | null, _fallbackChar?: CharacterId): CharacterOutfitSkin {
  if (skinId && CHARACTER_OUTFIT_MAP[skinId]) return CHARACTER_OUTFIT_MAP[skinId];
  return CHARACTER_OUTFITS[0];
}

export function normalizeCharacterId(_raw: unknown): CharacterId {
  return 'Tariq';
}

export function getCharacterAvatar(_char?: CharacterId | null, outfitSkinId?: string | null): string {
  if (outfitSkinId && CHARACTER_OUTFIT_MAP[outfitSkinId]) {
    return CHARACTER_OUTFIT_MAP[outfitSkinId].image;
  }
  return CHARACTER_AVATAR_MAP.Tariq;
}

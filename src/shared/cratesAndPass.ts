import type { CharacterId, Rarity, ScopeId, WeaponId } from './gameData.ts';
import { CHARACTER_OUTFIT_MAP } from './characterSkins.ts';
import { WEAPON_SKIN_MAP } from './weaponSkins.ts';
import { BACKPACK_SKIN_MAP, HELMET_SKIN_MAP } from './gearSkins.ts';

// ============================================================
// 1. CRATES & HARD-BUT-FAIR SPIN SYSTEM
// ============================================================

export type CrateRewardKind = 'outfit' | 'weapon_skin' | 'helmet_skin' | 'backpack_skin' | 'coins' | 'uc';

export interface CrateRewardItem {
  id: string;
  kind: CrateRewardKind;
  nameAr: string;
  nameEn: string;
  rarity: Rarity;
  image: string;
  isCutout?: boolean;
  /** Relative drop weight (higher = more common) */
  weight: number;
  amount?: number;
  weaponId?: WeaponId;
  character?: CharacterId;
  skinId?: string;
}

export interface CrateDef {
  id: string;
  nameAr: string;
  nameEn: string;
  subtitleAr: string;
  accentColor: string;
  bgGradient: string;
  singleCost: number;
  tenCost: number;
  currency: 'uc' | 'coins';
  heroImage: string;
  /** Guaranteed legendary reward at pity milestones */
  milestones: Array<{ pulls: number; rewardId: string; labelAr: string }>;
  rewards: CrateRewardItem[];
}

export interface SpinResultItem {
  reward: CrateRewardItem;
  isDuplicate: boolean;
  refundCoins: number;
  isBonus?: boolean;
}

const COIN_ICON = '/assets/aistudio/image_e711c4e8_e466f378.png';
const AK_ICON = '/assets/aistudio/image_d0781919_3c2c1bee.png';

function outfitReward(id: string, weight: number): CrateRewardItem {
  const o = CHARACTER_OUTFIT_MAP[id];
  return {
    id: o.id,
    kind: 'outfit',
    nameAr: o.nameAr,
    nameEn: o.name,
    rarity: o.rarity,
    image: o.image,
    isCutout: true,
    weight,
    character: o.character,
    skinId: o.id,
  };
}

function weaponReward(id: string, weight: number): CrateRewardItem {
  const w = WEAPON_SKIN_MAP[id];
  return {
    id: w.id,
    kind: 'weapon_skin',
    nameAr: w.nameAr,
    nameEn: w.name,
    rarity: w.rarity,
    image: w.image,
    isCutout: true,
    weight,
    weaponId: w.weaponId,
    skinId: w.id,
  };
}

function helmetReward(id: string, weight: number): CrateRewardItem {
  const h = HELMET_SKIN_MAP[id];
  return {
    id: h.id,
    kind: 'helmet_skin',
    nameAr: h.nameAr,
    nameEn: h.name,
    rarity: h.rarity,
    image: h.image,
    isCutout: true,
    weight,
    skinId: h.id,
  };
}

function backpackReward(id: string, weight: number): CrateRewardItem {
  const b = BACKPACK_SKIN_MAP[id];
  return {
    id: b.id,
    kind: 'backpack_skin',
    nameAr: b.nameAr,
    nameEn: b.name,
    rarity: b.rarity,
    image: b.image,
    isCutout: true,
    weight,
    skinId: b.id,
  };
}

function currencyReward(kind: 'coins' | 'uc', amount: number, weight: number, rarity: Rarity = 'common'): CrateRewardItem {
  return {
    id: `${kind}_${amount}`,
    kind,
    nameAr: kind === 'coins' ? `${amount.toLocaleString()} عملة ذهبية` : `${amount.toLocaleString()} AK`,
    nameEn: kind === 'coins' ? `${amount} Coins` : `${amount} AK`,
    rarity,
    image: kind === 'coins' ? COIN_ICON : AK_ICON,
    isCutout: true,
    weight,
    amount,
  };
}

/**
 * 4 Themed Crates matching Weapons + Outfits + Gear (NO unavailable placeholders, NO outfit_iraq_military).
 * Odds are challenging yet fair:
 * - Legendary ~ 2.0–2.4% total
 * - Epic ~ 12%
 * - Rare ~ 28%
 * - Common / Currency ~ 58%
 * Plus hard pity milestones at 30 / 60 / 100 pulls!
 */
export const CRATES: CrateDef[] = [
  {
    id: 'crate_inferno',
    nameAr: 'صندوق الجحيم الناري',
    nameEn: 'INFERNO CRATE',
    subtitleAr: 'بدلة الحمم + لهب AKM و M4A1 القرمزي',
    accentColor: '#f97316',
    bgGradient: 'linear-gradient(145deg, rgba(154,52,18,0.68) 0%, rgba(45,16,12,0.92) 55%, rgba(16,12,12,0.98) 100%)',
    singleCost: 60,
    tenCost: 540,
    currency: 'uc',
    heroImage: CHARACTER_OUTFIT_MAP.outfit_inferno_armor.image,
    milestones: [
      { pulls: 30, rewardId: 'akm_inferno', labelAr: 'AKM الجحيم' },
      { pulls: 60, rewardId: 'm4a1_crimson_flame', labelAr: 'M4A1 القرمزي' },
      { pulls: 100, rewardId: 'outfit_inferno_armor', labelAr: 'بدلة الحمم' },
    ],
    rewards: [
      outfitReward('outfit_inferno_armor', 0.7),
      weaponReward('m4a1_crimson_flame', 0.7),
      weaponReward('akm_inferno', 0.8),
      weaponReward('m4a1_phoenix', 1.2),
      backpackReward('backpack_fire_ice', 1.4),
      weaponReward('glock17_rex', 6),
      weaponReward('m4a1_sakura', 6),
      outfitReward('outfit_olive_specops', 12),
      currencyReward('uc', 120, 4, 'rare'),
      currencyReward('uc', 40, 11, 'rare'),
      currencyReward('coins', 900, 14, 'uncommon'),
      currencyReward('coins', 350, 42.2, 'common'),
    ],
  },
  {
    id: 'crate_frost_storm',
    nameAr: 'صندوق الصقيع والبرق',
    nameEn: 'FROST & STORM CRATE',
    subtitleAr: 'بدلة الصقيع + M4A1 الجليدي و MP5 برق العاصفة',
    accentColor: '#38bdf8',
    bgGradient: 'linear-gradient(145deg, rgba(14,116,144,0.68) 0%, rgba(12,35,58,0.92) 55%, rgba(10,16,26,0.98) 100%)',
    singleCost: 60,
    tenCost: 540,
    currency: 'uc',
    heroImage: CHARACTER_OUTFIT_MAP.outfit_frost_armor.image,
    milestones: [
      { pulls: 30, rewardId: 'mp5_lightning', labelAr: 'MP5 برق العاصفة' },
      { pulls: 60, rewardId: 'm4a1_glacier', labelAr: 'M4A1 الجليد' },
      { pulls: 100, rewardId: 'outfit_frost_armor', labelAr: 'بدلة الصقيع' },
    ],
    rewards: [
      outfitReward('outfit_frost_armor', 0.7),
      weaponReward('m4a1_glacier', 0.7),
      weaponReward('m4a1_triblade', 0.6),
      weaponReward('mp5_lightning', 0.9),
      helmetReward('helmet_ice', 1.3),
      weaponReward('glock17_dragon', 2.4),
      helmetReward('helmet_white', 12),
      backpackReward('backpack_white', 12),
      currencyReward('uc', 120, 4, 'rare'),
      currencyReward('uc', 40, 10, 'rare'),
      currencyReward('coins', 900, 14, 'uncommon'),
      currencyReward('coins', 350, 41.4, 'common'),
    ],
  },
  {
    id: 'crate_scarecrow_tactical',
    nameAr: 'صندوق الفزّاعة والتمويه',
    nameEn: 'SCARECROW & OPS CRATE',
    subtitleAr: 'بدلة الفزّاعة + مسدس الفزّاعة وطقم التمويه',
    accentColor: '#22d3ee',
    bgGradient: 'linear-gradient(145deg, rgba(17,94,89,0.68) 0%, rgba(28,25,23,0.92) 55%, rgba(12,12,14,0.98) 100%)',
    singleCost: 55,
    tenCost: 495,
    currency: 'uc',
    heroImage: CHARACTER_OUTFIT_MAP.outfit_scarecrow.image,
    milestones: [
      { pulls: 30, rewardId: 'glock17_scarecrow', labelAr: 'مسدس الفزّاعة' },
      { pulls: 60, rewardId: 'm870_viper', labelAr: 'M870 أفعى السم' },
      { pulls: 100, rewardId: 'outfit_scarecrow', labelAr: 'بدلة الفزّاعة' },
    ],
    rewards: [
      outfitReward('outfit_scarecrow', 0.8),
      weaponReward('m870_viper', 1.1),
      weaponReward('m4a1_dragon', 1.0),
      weaponReward('glock17_scarecrow', 5.5),
      outfitReward('outfit_woodland_camo', 5.5),
      helmetReward('helmet_camo', 6.5),
      backpackReward('backpack_camo', 6.5),
      outfitReward('outfit_olive_specops', 11),
      currencyReward('uc', 100, 4.5, 'rare'),
      currencyReward('uc', 35, 11, 'rare'),
      currencyReward('coins', 800, 14.6, 'uncommon'),
      currencyReward('coins', 300, 32, 'common'),
    ],
  },
  {
    id: 'crate_cosmic_royal',
    nameAr: 'صندوق الكون والملوك',
    nameEn: 'COSMIC & ROYAL CRATE',
    subtitleAr: 'الثقب الكوني + ملك الأوراق + أسلحة الوردة والسايبر',
    accentColor: '#a855f7',
    bgGradient: 'linear-gradient(145deg, rgba(107,33,168,0.72) 0%, rgba(30,27,75,0.92) 55%, rgba(10,10,20,0.98) 100%)',
    singleCost: 65,
    tenCost: 585,
    currency: 'uc',
    heroImage: CHARACTER_OUTFIT_MAP.outfit_cosmic_void.image,
    milestones: [
      { pulls: 30, rewardId: 'm870_rose', labelAr: 'M870 الوردة' },
      { pulls: 60, rewardId: 'outfit_royal_cardmaster', labelAr: 'ملك الأوراق' },
      { pulls: 100, rewardId: 'outfit_cosmic_void', labelAr: 'الثقب الكوني' },
    ],
    rewards: [
      outfitReward('outfit_cosmic_void', 0.65),
      outfitReward('outfit_royal_cardmaster', 0.75),
      outfitReward('outfit_iron_knight', 0.9),
      weaponReward('awm_cyber', 0.9),
      weaponReward('awm_sakura', 1.0),
      outfitReward('outfit_ivory_tuxedo', 4.8),
      weaponReward('m870_rose', 6.0),
      weaponReward('mp5_pearl', 6.0),
      currencyReward('uc', 150, 3.5, 'rare'),
      currencyReward('uc', 45, 10, 'rare'),
      currencyReward('coins', 1000, 14.5, 'uncommon'),
      currencyReward('coins', 400, 51, 'common'),
    ],
  },
];

const DUPLICATE_REFUND_BY_RARITY: Record<Rarity, number> = {
  common: 80,
  uncommon: 180,
  rare: 350,
  epic: 750,
  legendary: 1500,
};

function weightedPick(rewards: CrateRewardItem[]): CrateRewardItem {
  const total = rewards.reduce((s, r) => s + r.weight, 0);
  let roll = Math.random() * total;
  for (const r of rewards) {
    roll -= r.weight;
    if (roll <= 0) return r;
  }
  return rewards[rewards.length - 1];
}

export function rollCrate(
  crate: CrateDef,
  count: 1 | 10,
  alreadyOwned: string[],
  currentPulls: number,
): SpinResultItem[] {
  const ownedSet = new Set(alreadyOwned);
  const results: SpinResultItem[] = [];
  const totalDraws = count === 10 ? 11 : 1; // 10+1 bonus!

  for (let i = 0; i < totalDraws; i++) {
    const pullNum = currentPulls + i + 1;
    const isBonus = count === 10 && i === 10;

    // Check pity milestone guarantee
    const milestone = crate.milestones.find((m) => m.pulls === pullNum);
    let picked = milestone ? crate.rewards.find((r) => r.id === milestone.rewardId) : undefined;

    // On the bonus 11th draw, guarantee at least Rare/Epic if nothing Epic+ was rolled
    if (!picked && isBonus) {
      const hasEpicPlus = results.some((x) => x.reward.rarity === 'epic' || x.reward.rarity === 'legendary');
      if (!hasEpicPlus) {
        const pool = crate.rewards.filter((r) => r.rarity === 'epic' || r.rarity === 'rare');
        picked = pool.length > 0 ? weightedPick(pool) : weightedPick(crate.rewards);
      }
    }

    if (!picked) {
      picked = weightedPick(crate.rewards);
    }

    const isItem = picked.kind !== 'coins' && picked.kind !== 'uc';
    const isDuplicate = isItem && ownedSet.has(picked.id);
    if (isItem && !isDuplicate) ownedSet.add(picked.id);

    results.push({
      reward: picked,
      isDuplicate,
      refundCoins: isDuplicate ? DUPLICATE_REFUND_BY_RARITY[picked.rarity] : 0,
      isBonus,
    });
  }
  return results;
}

// ============================================================
// 2. AKITO PASS (Levels 1..50, Free + Premium Track)
// ============================================================

export const AKITO_PASS_PREMIUM_COST = 600; // AK
export const AKITO_PASS_LEVEL_COST = 100; // AK per level up to Lv.50
export const AKITO_PASS_XP_PER_LEVEL = 250;

export interface PassRewardDef {
  level: number;
  kind: CrateRewardKind;
  itemId: string;
  labelAr: string;
  amount: number;
  image: string;
  rarity: Rarity;
  weaponId?: WeaponId;
  character?: CharacterId;
}

export interface PassLevelRow {
  level: number;
  free: PassRewardDef;
  premium: PassRewardDef;
}

export const AKITO_PASS_LEVELS: PassLevelRow[] = Array.from({ length: 50 }, (_, idx) => {
  const lv = idx + 1;

  let free: PassRewardDef = {
    level: lv,
    kind: 'coins',
    itemId: `free_coins_${lv}`,
    labelAr: `${(250 + Math.floor(lv / 5) * 100)} عملة`,
    amount: 250 + Math.floor(lv / 5) * 100,
    image: COIN_ICON,
    rarity: lv % 10 === 0 ? 'rare' : 'common',
  };
  if (lv === 10) {
    free = {
      level: lv,
      kind: 'helmet_skin',
      itemId: 'helmet_white',
      labelAr: 'خوذة الأبيض القطبي',
      amount: 1,
      image: HELMET_SKIN_MAP.helmet_white.image,
      rarity: 'rare',
    };
  } else if (lv === 25) {
    free = {
      level: lv,
      kind: 'backpack_skin',
      itemId: 'backpack_white',
      labelAr: 'حقيبة الأبيض القطبي',
      amount: 1,
      image: BACKPACK_SKIN_MAP.backpack_white.image,
      rarity: 'rare',
    };
  } else if (lv === 40) {
    free = {
      level: lv,
      kind: 'uc',
      itemId: 'free_uc_40',
      labelAr: '120 AK',
      amount: 120,
      image: AK_ICON,
      rarity: 'epic',
    };
  } else if (lv === 50) {
    free = {
      level: lv,
      kind: 'weapon_skin',
      itemId: 'm4a1_sakura',
      labelAr: 'M4A1 الساكورا',
      amount: 1,
      image: WEAPON_SKIN_MAP.m4a1_sakura.image,
      rarity: 'epic',
      weaponId: 'm4a1',
    };
  }

  let premium: PassRewardDef = {
    level: lv,
    kind: lv % 4 === 0 ? 'uc' : 'coins',
    itemId: lv % 4 === 0 ? `prem_uc_${lv}` : `prem_coins_${lv}`,
    labelAr: lv % 4 === 0 ? '50 AK' : '500 عملة',
    amount: lv % 4 === 0 ? 50 : 500,
    image: lv % 4 === 0 ? AK_ICON : COIN_ICON,
    rarity: lv % 4 === 0 ? 'rare' : 'uncommon',
  };
  if (lv === 1) {
    premium = {
      level: lv,
      kind: 'outfit',
      itemId: 'outfit_olive_specops',
      labelAr: 'العمليات الزيتونية',
      amount: 1,
      image: CHARACTER_OUTFIT_MAP.outfit_olive_specops.image,
      rarity: 'rare',
      character: 'Tariq',
    };
  } else if (lv === 15) {
    premium = {
      level: lv,
      kind: 'weapon_skin',
      itemId: 'mp5_lightning',
      labelAr: 'MP5 برق العاصفة',
      amount: 1,
      image: WEAPON_SKIN_MAP.mp5_lightning.image,
      rarity: 'legendary',
      weaponId: 'mp5',
    };
  } else if (lv === 30) {
    premium = {
      level: lv,
      kind: 'outfit',
      itemId: 'outfit_ivory_tuxedo',
      labelAr: 'بدلة السهرة العاجية',
      amount: 1,
      image: CHARACTER_OUTFIT_MAP.outfit_ivory_tuxedo.image,
      rarity: 'epic',
      character: 'Rashed',
    };
  } else if (lv === 40) {
    premium = {
      level: lv,
      kind: 'weapon_skin',
      itemId: 'akm_inferno',
      labelAr: 'AKM الجحيم',
      amount: 1,
      image: WEAPON_SKIN_MAP.akm_inferno.image,
      rarity: 'legendary',
      weaponId: 'akm',
    };
  } else if (lv === 50) {
    premium = {
      level: lv,
      kind: 'outfit',
      itemId: 'outfit_akito_tactical',
      labelAr: 'بدلة AKITO التكتيكية',
      amount: 1,
      image: CHARACTER_OUTFIT_MAP.outfit_akito_tactical.image,
      rarity: 'legendary',
      character: 'Karim',
    };
  }

  return { level: lv, free, premium };
});

// ============================================================
// 3. RANKING / RATING POINTS (RP) SYSTEM
// ============================================================

export interface RankRewardDef {
  id: string;
  labelAr: string;
  kind: CrateRewardKind;
  amount: number;
  image: string;
  itemId?: string;
  rarity: Rarity;
}

export interface RankTierDef {
  id: string;
  nameAr: string;
  nameEn: string;
  minRp: number;
  maxRp: number;
  color: string;
  accentHex: string;
  bgGradient: string;
  emblemLabel: string;
  seasonRewards: RankRewardDef[];
  finalRewards: RankRewardDef[];
}

/**
 * Streamlined 5-tier competitive ranking system (no bloat!).
 * Rating points (RP) climb strictly through matches, wins, kills, headshots, and damage.
 */
export const RANK_TIERS: RankTierDef[] = [
  {
    id: 'bronze',
    nameAr: 'برونزي',
    nameEn: 'BRONZE',
    minRp: 0,
    maxRp: 999,
    color: '#cd8b52',
    accentHex: '#92400e',
    bgGradient: 'linear-gradient(135deg,#52341c,#23170d)',
    emblemLabel: 'B',
    seasonRewards: [
      { id: 'rank_bronze_coins', labelAr: '500 عملة ذهبية', kind: 'coins', amount: 500, image: COIN_ICON, rarity: 'common' },
    ],
    finalRewards: [
      { id: 'rank_bronze_ak', labelAr: '50 AK', kind: 'uc', amount: 50, image: AK_ICON, rarity: 'uncommon' },
    ],
  },
  {
    id: 'silver',
    nameAr: 'فضي',
    nameEn: 'SILVER',
    minRp: 1000,
    maxRp: 1599,
    color: '#cbd5e1',
    accentHex: '#475569',
    bgGradient: 'linear-gradient(135deg,#5b6778,#1f2630)',
    emblemLabel: 'S',
    seasonRewards: [
      { id: 'rank_silver_coins', labelAr: '1,000 عملة ذهبية', kind: 'coins', amount: 1000, image: COIN_ICON, rarity: 'uncommon' },
      { id: 'rank_silver_helmet', labelAr: 'خوذة الأبيض القطبي', kind: 'helmet_skin', amount: 1, itemId: 'helmet_white', image: HELMET_SKIN_MAP.helmet_white.image, rarity: 'rare' },
    ],
    finalRewards: [
      { id: 'rank_silver_ak', labelAr: '100 AK', kind: 'uc', amount: 100, image: AK_ICON, rarity: 'rare' },
    ],
  },
  {
    id: 'gold',
    nameAr: 'ذهبي',
    nameEn: 'GOLD',
    minRp: 1600,
    maxRp: 2299,
    color: '#facc15',
    accentHex: '#b45309',
    bgGradient: 'linear-gradient(135deg,#8f6214,#2f2007)',
    emblemLabel: 'G',
    seasonRewards: [
      { id: 'rank_gold_coins', labelAr: '2,000 عملة ذهبية', kind: 'coins', amount: 2000, image: COIN_ICON, rarity: 'rare' },
      { id: 'rank_gold_bp', labelAr: 'حقيبة الأبيض القطبي', kind: 'backpack_skin', amount: 1, itemId: 'backpack_white', image: BACKPACK_SKIN_MAP.backpack_white.image, rarity: 'rare' },
    ],
    finalRewards: [
      { id: 'rank_gold_ak', labelAr: '200 AK', kind: 'uc', amount: 200, image: AK_ICON, rarity: 'epic' },
    ],
  },
  {
    id: 'diamond',
    nameAr: 'ماسي',
    nameEn: 'DIAMOND',
    minRp: 2300,
    maxRp: 3099,
    color: '#38bdf8',
    accentHex: '#0369a1',
    bgGradient: 'linear-gradient(135deg,#1d4ed8,#0f2042)',
    emblemLabel: 'D',
    seasonRewards: [
      { id: 'rank_diamond_coins', labelAr: '3,500 عملة ذهبية', kind: 'coins', amount: 3500, image: COIN_ICON, rarity: 'epic' },
      { id: 'rank_diamond_wpn', labelAr: 'M4A1 الساكورا', kind: 'weapon_skin', amount: 1, itemId: 'm4a1_sakura', image: WEAPON_SKIN_MAP.m4a1_sakura.image, rarity: 'epic' },
    ],
    finalRewards: [
      { id: 'rank_diamond_ak', labelAr: '350 AK', kind: 'uc', amount: 350, image: AK_ICON, rarity: 'epic' },
    ],
  },
  {
    id: 'conqueror',
    nameAr: 'الغازي',
    nameEn: 'CONQUEROR',
    minRp: 3100,
    maxRp: 99999,
    color: '#fde047',
    accentHex: '#ca8a04',
    bgGradient: 'linear-gradient(135deg,#b45309,#451a03)',
    emblemLabel: 'C',
    seasonRewards: [
      { id: 'rank_conq_outfit', labelAr: 'معطف ملك الأوراق', kind: 'outfit', amount: 1, itemId: 'outfit_royal_cardmaster', image: CHARACTER_OUTFIT_MAP.outfit_royal_cardmaster.image, rarity: 'legendary' },
      { id: 'rank_conq_coins', labelAr: '6,000 عملة ذهبية', kind: 'coins', amount: 6000, image: COIN_ICON, rarity: 'legendary' },
    ],
    finalRewards: [
      { id: 'rank_conq_ak', labelAr: '600 AK', kind: 'uc', amount: 600, image: AK_ICON, rarity: 'legendary' },
      { id: 'rank_conq_wpn', labelAr: 'AWM السايبر', kind: 'weapon_skin', amount: 1, itemId: 'awm_cyber', image: WEAPON_SKIN_MAP.awm_cyber.image, rarity: 'legendary' },
    ],
  },
];

export interface RankInfo {
  tier: RankTierDef;
  rp: number;
  progressPct: number;
  nextTier: RankTierDef | null;
}

export function computeRankInfo(rp: number): RankInfo {
  const safeRp = Math.max(0, Math.floor(rp));
  let idx = 0;
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (safeRp >= RANK_TIERS[i].minRp) idx = i;
  }
  const tier = RANK_TIERS[idx];
  const nextTier = idx < RANK_TIERS.length - 1 ? RANK_TIERS[idx + 1] : null;
  const span = Math.max(1, tier.maxRp - tier.minRp + 1);
  const progressPct = nextTier ? Math.min(100, Math.round(((safeRp - tier.minRp) / span) * 100)) : 100;
  return { tier, rp: safeRp, progressPct, nextTier };
}

export function computeMatchRankDelta(params: {
  won: boolean;
  kills: number;
  deaths: number;
  headshots: number;
  damage: number;
  currentRp: number;
}): number {
  const base = params.won ? 32 : -12;
  const killBonus = Math.min(40, params.kills * 6);
  const hsBonus = Math.min(15, params.headshots * 4);
  const dmgBonus = Math.min(18, Math.floor(params.damage / 100) * 3);
  const deathPenalty = Math.min(15, params.deaths * 2);
  // Higher tiers gain slightly less / lose slightly more
  const tierScale = params.currentRp >= 3100 ? 0.78 : params.currentRp >= 2300 ? 0.88 : 1.0;
  let raw = base + killBonus + hsBonus + dmgBonus - deathPenalty;
  if (raw > 0) raw = Math.round(raw * tierScale);
  else raw = Math.round(raw * (2 - tierScale));
  return Math.max(-32, Math.min(72, raw));
}

// ============================================================
// 4. LOADOUT PRESETS (1..5 available base weapons & scopes)
// ============================================================

export interface LoadoutPreset {
  id: number;
  name: string;
  primaryWeapon: WeaponId;
  primaryScope: ScopeId;
  secondaryWeapon: WeaponId;
  secondaryScope: ScopeId;
  muzzle: 'none' | 'suppressor' | 'compensator' | 'flash_hider';
  grip: 'none' | 'vertical' | 'angled';
  mag: 'standard' | 'extended' | 'quickdraw';
}

export const AVAILABLE_PRIMARY_WEAPONS: WeaponId[] = ['m4a1', 'akm', 'awm', 'm870', 'mp5'];
export const AVAILABLE_SIDEARM_WEAPONS: WeaponId[] = ['glock17', 'deagle'];

export function createDefaultLoadoutPresets(): LoadoutPreset[] {
  return [
    { id: 1, name: 'اقتحام M4A1', primaryWeapon: 'm4a1', primaryScope: 'red_dot', secondaryWeapon: 'glock17', secondaryScope: 'iron', muzzle: 'compensator', grip: 'vertical', mag: 'extended' },
    { id: 2, name: 'هجوم AKM', primaryWeapon: 'akm', primaryScope: 'holographic', secondaryWeapon: 'deagle', secondaryScope: 'iron', muzzle: 'compensator', grip: 'angled', mag: 'extended' },
    { id: 3, name: 'قنص AWM', primaryWeapon: 'awm', primaryScope: 'sniper', secondaryWeapon: 'deagle', secondaryScope: 'iron', muzzle: 'suppressor', grip: 'none', mag: 'extended' },
    { id: 4, name: 'قريب M870', primaryWeapon: 'm870', primaryScope: 'red_dot', secondaryWeapon: 'glock17', secondaryScope: 'iron', muzzle: 'none', grip: 'none', mag: 'quickdraw' },
    { id: 5, name: 'سرعة MP5', primaryWeapon: 'mp5', primaryScope: 'holographic', secondaryWeapon: 'glock17', secondaryScope: 'iron', muzzle: 'suppressor', grip: 'vertical', mag: 'quickdraw' },
  ];
}

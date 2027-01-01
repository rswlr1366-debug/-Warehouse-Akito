import type { CharacterId, OutfitColors, Rarity, WeaponId } from './gameData.ts';
import { ARMOR_VEST_IMAGES, BACKPACK_SKIN_MAP, HELMET_SKIN_MAP } from './gearSkins.ts';
import { CHARACTER_OUTFIT_MAP } from './characterSkins.ts';
import { WEAPON_SKIN_MAP } from './weaponSkins.ts';

export const SHOP_IMAGES = {
  m4a1: WEAPON_SKIN_MAP.m4a1_default.image,
  akm: WEAPON_SKIN_MAP.akm_default.image,
  awm: WEAPON_SKIN_MAP.awm_default.image,
  m870: WEAPON_SKIN_MAP.m870_default.image,
  mp5: WEAPON_SKIN_MAP.mp5_default.image,
  helmetLv3: HELMET_SKIN_MAP.helmet_camo.image,
  armorLv1: ARMOR_VEST_IMAGES[1],
  armorLv2: ARMOR_VEST_IMAGES[2],
  armorLv3: ARMOR_VEST_IMAGES[3],
  gear: BACKPACK_SKIN_MAP.backpack_black.image,
  tariq: CHARACTER_OUTFIT_MAP.char_tariq_base.image,
  rashed: CHARACTER_OUTFIT_MAP.char_tariq_base.image,
  karim: CHARACTER_OUTFIT_MAP.char_tariq_base.image,
} as const;

export type ShopCategory = 'weapon' | 'skin' | 'gear';
export type WeaponSubtype = 'rifle' | 'sniper' | 'shotgun' | 'smg' | 'pistol';
export type GearSubtype = 'outfit' | 'helmet' | 'backpack';

export interface ShopItem {
  id: string;
  name: string;
  nameAr: string;
  category: ShopCategory;
  weaponSubtype?: WeaponSubtype;
  gearType?: GearSubtype;
  rarity: Rarity;
  currency: 'coins' | 'uc';
  price: number;
  image: string;
  isCutout?: boolean;
  featured?: boolean;
  descriptionAr: string;
  weaponId?: WeaponId;
  skinId?: string;
  helmetSkinId?: string;
  backpackSkinId?: string;
  outfitSkinId?: string;
  character?: CharacterId;
  outfit?: OutfitColors;
}

/**
 * Rebuilt Shop Catalog (high rarity-scaled pricing, PUBG-style).
 * Strictly excluded per user request (reserved for later):
 * - m4a1_glacier (امفور الثلجي)
 * - m4a1_phoenix (الناري)
 * - m4a1_triblade (الجليد واللهب)
 * - mp5_pearl (سلاح العروسة)
 * - glock17_scarecrow (سلاح الفزاعة)
 * - m870_rose (الوردة للشوتكن)
 */
export const SHOP_ITEMS: ShopItem[] = [
  // === WEAPONS (الأسلحة) ===
  {
    id: 'm4a1_dragon',
    name: 'M4A1 Jade Dragon',
    nameAr: 'M4A1 — تنين اليشم',
    category: 'weapon',
    weaponSubtype: 'rifle',
    rarity: 'legendary',
    currency: 'uc',
    price: 2100,
    image: WEAPON_SKIN_MAP.m4a1_dragon.image,
    isCutout: true,
    featured: true,
    descriptionAr: 'تنين زمردي وبرونزي يلتف حول السبطانة والمخزن وسط بلورات اليشم.',
    weaponId: 'm4a1',
    skinId: 'm4a1_dragon',
  },
  {
    id: 'm4a1_sakura',
    name: 'M4A1 Sakura Blossom',
    nameAr: 'M4A1 — أزهار الساكورا',
    category: 'weapon',
    weaponSubtype: 'rifle',
    rarity: 'epic',
    currency: 'coins',
    price: 4800,
    image: WEAPON_SKIN_MAP.m4a1_sakura.image,
    isCutout: true,
    descriptionAr: 'هيكل عاجي أبيض وذهب وردي مزين بأغصان وبتلات الساكورا المتناثرة.',
    weaponId: 'm4a1',
    skinId: 'm4a1_sakura',
  },
  {
    id: 'akm_inferno',
    name: 'AKM Molten Inferno',
    nameAr: 'AKM — الجحيم المشتعل',
    category: 'weapon',
    weaponSubtype: 'rifle',
    rarity: 'legendary',
    currency: 'uc',
    price: 2550,
    image: WEAPON_SKIN_MAP.akm_inferno.image,
    isCutout: true,
    featured: true,
    descriptionAr: 'AKM ذهبية منقوشة تشتعل بألسنة لهب برتقالية متوهجة.',
    weaponId: 'akm',
    skinId: 'akm_inferno',
  },
  {
    id: 'm4a1_crimson_flame',
    name: 'M4A1 Crimson Flame',
    nameAr: 'M4A1 — اللهب القرمزي',
    category: 'weapon',
    weaponSubtype: 'rifle',
    rarity: 'legendary',
    currency: 'uc',
    price: 2700,
    image: WEAPON_SKIN_MAP.m4a1_crimson_flame.image,
    isCutout: true,
    featured: true,
    descriptionAr: 'بندقية M4A1 قرمزية قانية مغمورة بلهب برتقالي متصاعد.',
    weaponId: 'm4a1',
    skinId: 'm4a1_crimson_flame',
  },
  {
    id: 'mp5_lightning',
    name: 'MP5 Storm Lightning',
    nameAr: 'MP5 — برق العاصفة',
    category: 'weapon',
    weaponSubtype: 'smg',
    rarity: 'legendary',
    currency: 'uc',
    price: 2250,
    image: WEAPON_SKIN_MAP.mp5_lightning.image,
    isCutout: true,
    featured: true,
    descriptionAr: 'رشاش MP5 تخترقه صواعق كهربائية زرقاء متوهجة مع منظار نقطة حمراء.',
    weaponId: 'mp5',
    skinId: 'mp5_lightning',
  },
  {
    id: 'awm_cyber',
    name: 'AWM Cyber Pulse',
    nameAr: 'AWM — نبض السايبر',
    category: 'weapon',
    weaponSubtype: 'sniper',
    rarity: 'legendary',
    currency: 'uc',
    price: 2400,
    image: WEAPON_SKIN_MAP.awm_cyber.image,
    isCutout: true,
    featured: true,
    descriptionAr: 'قناص رقمي متوهج بأشعة النيون السماوي والوردي وشاشة تصويب هولوجرافية.',
    weaponId: 'awm',
    skinId: 'awm_cyber',
  },
  {
    id: 'awm_sakura',
    name: 'AWM Sakura Blossom',
    nameAr: 'AWM — أزهار الساكورا',
    category: 'weapon',
    weaponSubtype: 'sniper',
    rarity: 'legendary',
    currency: 'uc',
    price: 2200,
    image: WEAPON_SKIN_MAP.awm_sakura.image,
    isCutout: true,
    descriptionAr: 'هيكل عاجي وذهب وردي مزين بأغصان وبتلات أزهار الساكورا المتناثرة.',
    weaponId: 'awm',
    skinId: 'awm_sakura',
  },
  {
    id: 'm870_viper',
    name: 'M870 Venom Viper',
    nameAr: 'M870 — أفعى السم',
    category: 'weapon',
    weaponSubtype: 'shotgun',
    rarity: 'legendary',
    currency: 'uc',
    price: 1950,
    image: WEAPON_SKIN_MAP.m870_viper.image,
    isCutout: true,
    descriptionAr: 'حراشف زمردية متوهجة مع رأس أفعى على السبطانة وطلقات خضراء مضيئة.',
    weaponId: 'm870',
    skinId: 'm870_viper',
  },
  {
    id: 'mp5_dragon',
    name: 'MP5 Celestial Dragon',
    nameAr: 'MP5 — التنين السماوي',
    category: 'weapon',
    weaponSubtype: 'smg',
    rarity: 'legendary',
    currency: 'uc',
    price: 2150,
    image: WEAPON_SKIN_MAP.mp5_dragon.image,
    isCutout: true,
    descriptionAr: 'مجسم تنين كوني أزرق وذهبي يلتف حول السلاح مع نقوش مجرية ولهب فوهة.',
    weaponId: 'mp5',
    skinId: 'mp5_dragon',
  },
  {
    id: 'glock17_dragon',
    name: 'Glock 17 Cyber Dragon',
    nameAr: 'Glock 17 — تنين السايبر',
    category: 'weapon',
    weaponSubtype: 'pistol',
    rarity: 'legendary',
    currency: 'uc',
    price: 1650,
    image: WEAPON_SKIN_MAP.glock17_dragon.image,
    isCutout: true,
    descriptionAr: 'مسدس كربوني أسود وذهبي بنقش تنين بارز ودوائر طاقة زرقاء متوهجة.',
    weaponId: 'glock17',
    skinId: 'glock17_dragon',
  },
  {
    id: 'glock17_rex',
    name: 'Glock 17 Magma Rex',
    nameAr: 'Glock 17 — ديناصور الحمم',
    category: 'weapon',
    weaponSubtype: 'pistol',
    rarity: 'epic',
    currency: 'coins',
    price: 3800,
    image: WEAPON_SKIN_MAP.glock17_rex.image,
    isCutout: true,
    descriptionAr: 'مسدس منحوت بجمجمة وحراشف ديناصور متحجرة مع شقوق حمم متوهجة.',
    weaponId: 'glock17',
    skinId: 'glock17_rex',
  },

  // === APPEARANCE: HELMETS (الخوذات) ===
  {
    id: 'helmet_ice',
    name: 'Glacier Ice Helmet',
    nameAr: 'خوذة — الجليد القطبي',
    category: 'gear',
    gearType: 'helmet',
    rarity: 'legendary',
    currency: 'uc',
    price: 1850,
    image: HELMET_SKIN_MAP.helmet_ice.image,
    isCutout: true,
    featured: true,
    descriptionAr: 'خوذة أسطورية متصدعة بالجليد المتجمد مع شقوق سماوية مضيئة ورؤوس ثلجية.',
    helmetSkinId: 'helmet_ice',
  },
  {
    id: 'helmet_camo',
    name: 'MultiCam Helmet',
    nameAr: 'خوذة — تمويه MultiCam',
    category: 'gear',
    gearType: 'helmet',
    rarity: 'epic',
    currency: 'coins',
    price: 4200,
    image: HELMET_SKIN_MAP.helmet_camo.image,
    isCutout: true,
    descriptionAr: 'خوذة FAST مموهة بنقش MultiCam الصحراوي مع سكك جانبية.',
    helmetSkinId: 'helmet_camo',
  },
  {
    id: 'helmet_white',
    name: 'Arctic White Helmet',
    nameAr: 'خوذة — الأبيض القطبي',
    category: 'gear',
    gearType: 'helmet',
    rarity: 'rare',
    currency: 'coins',
    price: 2400,
    image: HELMET_SKIN_MAP.helmet_white.image,
    isCutout: true,
    descriptionAr: 'خوذة FAST بيضاء مطفية للمهام الثلجية والتمويه الفاتح.',
    helmetSkinId: 'helmet_white',
  },

  // === APPEARANCE: BACKPACKS (الحقائب) ===
  {
    id: 'backpack_fire_ice',
    name: 'Fire & Ice Pack',
    nameAr: 'حقيبة — النار والجليد',
    category: 'gear',
    gearType: 'backpack',
    rarity: 'legendary',
    currency: 'uc',
    price: 2300,
    image: BACKPACK_SKIN_MAP.backpack_fire_ice.image,
    isCutout: true,
    featured: true,
    descriptionAr: 'حقيبة أسطورية تنقسم بين حمم النار المشتعلة وصقيع الجليد المتجمد.',
    backpackSkinId: 'backpack_fire_ice',
  },
  {
    id: 'backpack_camo',
    name: 'MultiCam Pack',
    nameAr: 'حقيبة — تمويه MultiCam',
    category: 'gear',
    gearType: 'backpack',
    rarity: 'epic',
    currency: 'coins',
    price: 4500,
    image: BACKPACK_SKIN_MAP.backpack_camo.image,
    isCutout: true,
    descriptionAr: 'حقيبة قتال MOLLE مموهة بالكامل بنقش MultiCam المتين.',
    backpackSkinId: 'backpack_camo',
  },
  {
    id: 'backpack_white',
    name: 'Arctic White Pack',
    nameAr: 'حقيبة — الأبيض القطبي',
    category: 'gear',
    gearType: 'backpack',
    rarity: 'rare',
    currency: 'coins',
    price: 2500,
    image: BACKPACK_SKIN_MAP.backpack_white.image,
    isCutout: true,
    descriptionAr: 'حقيبة ظهر بيضاء ناصعة بتجهيز MOLLE متكامل.',
    backpackSkinId: 'backpack_white',
  },
];

export interface MissionDef {
  id: string;
  titleAr: string;
  descAr: string;
  target: number;
  statKey: 'matches' | 'kills' | 'wins' | 'headshots' | 'damage';
  rewardCoins: number;
  rewardUc?: number;
  alwaysClaimable?: boolean;
  image: string;
}

export const MISSIONS: MissionDef[] = [
  {
    id: 'm_test_50k_ak',
    titleAr: 'مكافأة تجريبية — 50,000 AK',
    descAr: 'مهمة اختبار فورية تمنحك 50,000 AK لتجربة المتجر والصناديق وتذكرة AKITO PASS.',
    target: 1,
    statKey: 'matches',
    rewardCoins: 0,
    rewardUc: 50000,
    alwaysClaimable: true,
    image: '/assets/aistudio/image_d0781919_3c2c1bee.png',
  },
  {
    id: 'm_test_50k_coins',
    titleAr: 'مكافأة تجريبية — 50,000 عملة ذهبية',
    descAr: 'مهمة اختبار فورية تمنحك 50,000 عملة ذهبية لشراء الأسلحة والتجهيزات وتجربة اللعبة.',
    target: 1,
    statKey: 'matches',
    rewardCoins: 50000,
    alwaysClaimable: true,
    image: '/assets/aistudio/image_e711c4e8_e466f378.png',
  },
  {
    id: 'm_first_match',
    titleAr: 'المواجهة الأولى',
    descAr: 'العب مباراة واحدة داخل المستودع الصناعي.',
    target: 1,
    statKey: 'matches',
    rewardCoins: 300,
    image: HELMET_SKIN_MAP.helmet_camo.image,
  },
  {
    id: 'm_five_kills',
    titleAr: 'قناص المستودع',
    descAr: 'حقق 5 إصابات قاتلة في المباريات.',
    target: 5,
    statKey: 'kills',
    rewardCoins: 500,
    image: SHOP_IMAGES.m4a1,
  },
  {
    id: 'm_headshots',
    titleAr: 'دقة الرأس',
    descAr: 'حقق إصابتين قاتلتين في الرأس (Headshots).',
    target: 2,
    statKey: 'headshots',
    rewardCoins: 650,
    image: WEAPON_SKIN_MAP.awm_cyber.image,
  },
  {
    id: 'm_damage_500',
    titleAr: 'إمطار الرصاص',
    descAr: 'ألحق 500 نقطة ضرر إجمالية بالخصوم.',
    target: 500,
    statKey: 'damage',
    rewardCoins: 450,
    image: WEAPON_SKIN_MAP.mp5_dragon.image,
  },
  {
    id: 'm_first_win',
    titleAr: 'بطل الساحة',
    descAr: 'فُز بالمركز الأول في مباراة واحدة.',
    target: 1,
    statKey: 'wins',
    rewardCoins: 1000,
    image: WEAPON_SKIN_MAP.m870_viper.image,
  },
];

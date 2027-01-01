import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  ARMOR_LEVELS,
  BACKPACK_LEVELS,
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  GRENADES,
  HEALS,
  HELMET_LEVELS,
  SCOPES,
  WEAPONS,
  computeInventoryWeight,
  createStartingInventory,
  type CharacterId,
  type FriendEntry,
  type FriendRequestEntry,
  type GameSettings,
  type GearLevel,
  type GrenadeId,
  type HealId,
  type InventoryState,
  type KillFeedItem,
  type LootItem,
  type OutfitColors,
  type PlayerProfile,
  type PlayerSummary,
  type RoomState,
  type ScopeId,
  type SquadInviteEntry,
  type Stance,
  type TeamId,
  type WeaponId,
} from './shared/gameData.ts';
import type { User } from 'firebase/auth';
import { WarehouseEngine, type HudSnapshot } from './game/engine.ts';
import { GameNetClient } from './game/net.ts';
import {
  claimMissionReward,
  getCachedDriveToken,
  initFirebaseAuth,
  listClaimedMissions,
  loadOrCreateUserAccount,
  logoutFirebase,
  purchaseShopItem,
  recordMatchStats,
  saveUserAppearance,
  signInWithGoogle,
  updateUserEconomy,
} from './services/firebase.ts';
import type { MissionDef, ShopItem } from './shared/shopCatalog.ts';
import {
  CHARACTER_OUTFIT_MAP,
  DEFAULT_CHARACTER_OUTFITS,
  normalizeCharacterId,
} from './shared/characterSkins.ts';
import { DEFAULT_BACKPACK_SKIN_ID, DEFAULT_HELMET_SKIN_ID } from './shared/gearSkins.ts';
import { DEFAULT_EQUIPPED_SKINS } from './shared/weaponSkins.ts';
import {
  AKITO_PASS_LEVELS,
  AKITO_PASS_LEVEL_COST,
  AKITO_PASS_PREMIUM_COST,
  AKITO_PASS_XP_PER_LEVEL,
  computeMatchRankDelta,
  createDefaultLoadoutPresets,
  rollCrate,
  type CrateDef,
  type CrateRewardItem,
  type LoadoutPreset,
  type RankRewardDef,
  type SpinResultItem,
} from './shared/cratesAndPass.ts';
import { MainMenu } from './components/MainMenu.tsx';
import { LobbyModal } from './components/LobbyModal.tsx';
import { CharacterPanel } from './components/CharacterPanel.tsx';
import { InventoryPanel } from './components/InventoryPanel.tsx';
import { SettingsPanel } from './components/SettingsPanel.tsx';
import { ProfilePanel } from './components/ProfilePanel.tsx';
import { ShopPanel, type ShopPreviewPayload } from './components/ShopPanel.tsx';
import { MissionsPanel } from './components/MissionsPanel.tsx';
import { DriveVaultPanel } from './components/DriveVaultPanel.tsx';
import { FriendsPanel } from './components/FriendsPanel.tsx';
import { CratesPanel } from './components/CratesPanel.tsx';
import { AkitoPassPanel } from './components/AkitoPassPanel.tsx';
import { LoadoutPanel } from './components/LoadoutPanel.tsx';
import { RankPanel } from './components/RankPanel.tsx';
import { GameHUD } from './components/GameHUD.tsx';
import { MobileControls } from './components/MobileControls.tsx';
import { ResultsScreen } from './components/ResultsScreen.tsx';
import { TacticalMapModal } from './components/TacticalMapModal.tsx';

const SETTINGS_KEY = 'wc_settings_v1';
const PROFILE_KEY = 'wc_profile_v1';
const PLAYER_CODE_KEY = 'wc_player_code_v1';
const FRIENDS_KEY = 'wc_friends_v1';
const LOCAL_ECON_KEY = 'wc_local_economy_v1';
const PROGRESS_KEY = 'wc_progress_v1';
const CLAIMED_MISSIONS_KEY = 'wc_claimed_missions_v1';

function loadClaimedMissionsLocal(): string[] {
  try {
    const raw = localStorage.getItem(CLAIMED_MISSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveClaimedMissionsLocal(ids: string[]): void {
  try {
    localStorage.setItem(CLAIMED_MISSIONS_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

interface LocalProgress {
  rankPoints: number;
  claimedRankRewards: string[];
  passXp: number;
  passPremium: boolean;
  passClaimedFree: number[];
  passClaimedPremium: number[];
  cratePulls: Record<string, number>;
  loadoutPresets: LoadoutPreset[];
  activeLoadoutId: number;
}

function loadLocalProgress(): LocalProgress {
  const fallback: LocalProgress = {
    rankPoints: 1000,
    claimedRankRewards: [],
    passXp: 0,
    passPremium: false,
    passClaimedFree: [],
    passClaimedPremium: [],
    cratePulls: {},
    loadoutPresets: createDefaultLoadoutPresets(),
    activeLoadoutId: 1,
  };
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return fallback;
    const p = JSON.parse(raw) as Partial<LocalProgress>;
    return {
      rankPoints: typeof p.rankPoints === 'number' && Number.isFinite(p.rankPoints) ? Math.max(0, Math.floor(p.rankPoints)) : fallback.rankPoints,
      claimedRankRewards: Array.isArray(p.claimedRankRewards) ? p.claimedRankRewards.filter((x): x is string => typeof x === 'string') : [],
      passXp: typeof p.passXp === 'number' && Number.isFinite(p.passXp) ? Math.max(0, Math.floor(p.passXp)) : fallback.passXp,
      passPremium: Boolean(p.passPremium),
      passClaimedFree: Array.isArray(p.passClaimedFree) ? p.passClaimedFree.filter((x): x is number => typeof x === 'number') : [],
      passClaimedPremium: Array.isArray(p.passClaimedPremium) ? p.passClaimedPremium.filter((x): x is number => typeof x === 'number') : [],
      cratePulls: p.cratePulls && typeof p.cratePulls === 'object' ? p.cratePulls : {},
      loadoutPresets: Array.isArray(p.loadoutPresets) && p.loadoutPresets.length >= 5 ? p.loadoutPresets : fallback.loadoutPresets,
      activeLoadoutId: typeof p.activeLoadoutId === 'number' ? p.activeLoadoutId : 1,
    };
  } catch {
    return fallback;
  }
}

function saveLocalProgress(progress: LocalProgress): void {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // ignore
  }
}

interface LocalEconomy {
  coins: number;
  uc: number;
  ownedItems: string[];
}

function loadLocalEconomy(): LocalEconomy {
  const fallback: LocalEconomy = { coins: 2500, uc: 350, ownedItems: [] };
  try {
    const raw = localStorage.getItem(LOCAL_ECON_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<LocalEconomy>;
    return {
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : fallback.coins,
      uc: typeof parsed.uc === 'number' && Number.isFinite(parsed.uc) ? Math.max(0, Math.floor(parsed.uc)) : fallback.uc,
      ownedItems: Array.isArray(parsed.ownedItems)
        ? parsed.ownedItems.filter((x): x is string => typeof x === 'string')
        : [],
    };
  } catch {
    return fallback;
  }
}

function saveLocalEconomy(econ: LocalEconomy): void {
  try {
    localStorage.setItem(LOCAL_ECON_KEY, JSON.stringify(econ));
  } catch {
    // ignore
  }
}

function getOrCreatePlayerCode(): string {
  try {
    const existing = localStorage.getItem(PLAYER_CODE_KEY);
    if (existing && existing.length >= 4) return existing;
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    localStorage.setItem(PLAYER_CODE_KEY, code);
    return code;
  } catch {
    return 'WC' + Math.floor(1000 + Math.random() * 8999);
  }
}

function loadFriends(): FriendEntry[] {
  try {
    const raw = localStorage.getItem(FRIENDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FriendEntry[]) : [];
  } catch {
    return [];
  }
}

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GameSettings>;
    const mergedMobileButtons = { ...DEFAULT_SETTINGS.mobileButtons };
    if (parsed.mobileButtons && typeof parsed.mobileButtons === 'object') {
      (Object.keys(DEFAULT_SETTINGS.mobileButtons) as Array<keyof GameSettings['mobileButtons']>).forEach((k) => {
        const entry = parsed.mobileButtons?.[k];
        if (entry && typeof entry === 'object') {
          mergedMobileButtons[k] = { ...DEFAULT_SETTINGS.mobileButtons[k], ...entry };
        }
      });
    }
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      scopeSens: { ...DEFAULT_SETTINGS.scopeSens, ...(parsed.scopeSens ?? {}) },
      mobileButtons: mergedMobileButtons,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    const char = normalizeCharacterId(parsed.character);
    const rawOutfit = parsed.equippedOutfitSkin;
    const validOutfit = rawOutfit && CHARACTER_OUTFIT_MAP[rawOutfit]
      ? rawOutfit
      : DEFAULT_CHARACTER_OUTFITS[char];
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      character: char,
      equippedOutfitSkin: validOutfit,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

const INITIAL_HUD: HudSnapshot = {
  fps: 60,
  stance: 'stand',
  cameraMode: 'tps',
  ads: false,
  activeScope: 'red_dot',
  activeWeapon: 'm4a1',
  reloading: false,
  reloadProgress: 0,
  sprinting: false,
  nearbyLoot: null,
  nearbyLootList: [],
  flashAlpha: 0,
  hitMarker: { active: false, headshot: false, killed: false },
  damageFlash: 0,
  playerPos: { x: 0, y: 0, z: 0, yaw: 0 },
  otherPlayers: [],
  lootDots: [],
  pointerLocked: false,
  inSmoke: false,
};

type OverlayPanel =
  | 'none'
  | 'character'
  | 'inventory'
  | 'settings'
  | 'profile'
  | 'shop'
  | 'missions'
  | 'drive'
  | 'friends'
  | 'crates'
  | 'pass'
  | 'loadout'
  | 'rank';

export default function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<WarehouseEngine | null>(null);
  const netRef = useRef<GameNetClient | null>(null);

  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const [profile, setProfile] = useState<PlayerProfile>(loadProfile);
  const [myCode, setMyCode] = useState<string>(getOrCreatePlayerCode);
  const [friends, setFriends] = useState<FriendEntry[]>(loadFriends);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestEntry[]>([]);
  const [squadInvite, setSquadInvite] = useState<SquadInviteEntry | null>(null);
  const [friendStatusMsg, setFriendStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [connected, setConnected] = useState(false);
  const [selfId, setSelfId] = useState<string | null>(null);
  const [room, setRoom] = useState<RoomState | null>(null);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<OverlayPanel>('none');
  const [showMap, setShowMap] = useState(false);
  const [waypoint, setWaypoint] = useState<{ x: number; z: number } | null>(null);
  const [previewOverride, setPreviewOverride] = useState<{ weaponId: WeaponId; skinId: string } | null>(null);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    if (room?.phase !== 'playing') {
      setShowMap(false);
      setWaypoint(null);
    }
  }, [room?.phase]);

  // Firebase Auth, Firestore economy, and in-memory Google Drive token
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(null);
  const [coins, setCoins] = useState<number>(() => loadLocalEconomy().coins);
  const [uc, setUc] = useState<number>(() => loadLocalEconomy().uc);
  const [level, setLevel] = useState(1);
  const [xp, setXp] = useState(0);
  const [ownedItems, setOwnedItems] = useState<string[]>(() => loadLocalEconomy().ownedItems);
  const [claimedMissionIds, setClaimedMissionIds] = useState<string[]>(loadClaimedMissionsLocal);

  // Crates, AKITO PASS, Rank/RP, and Loadout Presets (persisted locally + economy synced)
  const [progress, setProgress] = useState<LocalProgress>(loadLocalProgress);
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const passLevel = Math.min(50, Math.floor(progress.passXp / AKITO_PASS_XP_PER_LEVEL) + 1);

  // Match local gameplay state
  const [inv, setInv] = useState<InventoryState>(createStartingInventory);
  const [hp, setHp] = useState(100);
  const [maxHp] = useState(100);
  const [armor, setArmor] = useState(ARMOR_LEVELS[1].maxArmor);
  const [maxArmor, setMaxArmor] = useState(ARMOR_LEVELS[1].maxArmor);
  const [alive, setAlive] = useState(true);
  const [killFeed, setKillFeed] = useState<KillFeedItem[]>([]);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [resultsData, setResultsData] = useState<{
    winnerId: string | null;
    winnerName: string | null;
    winnerTeam?: TeamId | null;
    blueScore?: number;
    redScore?: number;
    players: PlayerSummary[];
    rankDelta?: number;
    newRankPoints?: number;
    passXpEarned?: number;
  } | null>(null);
  const [healState, setHealState] = useState<{ active: HealId; start: number; duration: number } | null>(null);
  const [healProgress, setHealProgress] = useState(0);

  // Refs for fresh closures inside engine callbacks (CRITICAL: prevents engine teardown on heal!)
  const invRef = useRef(inv);
  invRef.current = inv;
  const roomRef = useRef(room);
  roomRef.current = room;
  const selfIdRef = useRef(selfId);
  selfIdRef.current = selfId;
  const profileRef = useRef(profile);
  profileRef.current = profile;
  const myCodeRef = useRef(myCode);
  myCodeRef.current = myCode;
  const friendsRef = useRef(friends);
  friendsRef.current = friends;
  const healStateRef = useRef(healState);
  healStateRef.current = healState;
  const panelRef = useRef(activePanel);
  panelRef.current = activePanel;
  const firebaseUserRef = useRef(firebaseUser);
  firebaseUserRef.current = firebaseUser;
  const coinsRef = useRef(coins);
  coinsRef.current = coins;
  const ucRef = useRef(uc);
  ucRef.current = uc;
  const ownedItemsRef = useRef(ownedItems);
  ownedItemsRef.current = ownedItems;
  const xpRef = useRef(xp);
  xpRef.current = xp;
  const levelRef = useRef(level);
  levelRef.current = level;

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
    coarse: typeof window !== 'undefined' ? window.matchMedia('(pointer: coarse)').matches : false,
  }));
  const [dismissRotateHint, setDismissRotateHint] = useState(false);

  useEffect(() => {
    const update = () => {
      setViewport({
        w: window.innerWidth,
        h: window.innerHeight,
        coarse: window.matchMedia('(pointer: coarse)').matches,
      });
    };
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  const isPortraitMobile = viewport.coarse && viewport.h > viewport.w;

  const isMobileMode = useMemo(() => {
    if (settings.controlMode === 'mobile') return true;
    if (settings.controlMode === 'pc') return false;
    return viewport.coarse || viewport.w < 820 || viewport.h < 500;
  }, [settings.controlMode, viewport]);

  // Persist settings & profile
  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
    engineRef.current?.updateSettings(settings);
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    } catch {
      // ignore
    }
    const helmetSkinId = profile.equippedHelmetSkin ?? DEFAULT_HELMET_SKIN_ID;
    const backpackSkinId = profile.equippedBackpackSkin ?? DEFAULT_BACKPACK_SKIN_ID;
    const outfitSkinId = profile.equippedOutfitSkin ?? DEFAULT_CHARACTER_OUTFITS[profile.character];
    engineRef.current?.setLocalAppearance(profile.character, profile.outfit, outfitSkinId);
    engineRef.current?.setEquippedGearSkins(helmetSkinId, backpackSkinId);
    const activeSlotObj = invRef.current[invRef.current.activeSlot] ?? invRef.current.primary ?? invRef.current.pistol;
    const activeSkinId = activeSlotObj
      ? ({ ...DEFAULT_EQUIPPED_SKINS, ...(profile.equippedSkins ?? {}) }[activeSlotObj.weaponId] ?? null)
      : null;
    netRef.current?.send({
      type: 'identity:register',
      playerCode: myCodeRef.current,
      name: profile.name,
      character: profile.character,
      outfit: profile.outfit,
      outfitSkinId,
      weaponSkinId: activeSkinId,
      helmetSkinId,
      backpackSkinId,
    });
    if (roomRef.current) {
      netRef.current?.send({
        type: 'player:profile',
        name: profile.name,
        character: profile.character,
        outfit: profile.outfit,
        outfitSkinId,
        weaponSkinId: activeSkinId,
        helmetSkinId,
        backpackSkinId,
      });
    }
  }, [profile]);

  // Persist friends list
  useEffect(() => {
    try {
      localStorage.setItem(FRIENDS_KEY, JSON.stringify(friends));
    } catch {
      // ignore
    }
  }, [friends]);

  // Persist rank/pass/crates/loadouts progress
  useEffect(() => {
    saveLocalProgress(progress);
  }, [progress]);

  // Refresh friend online status when Friends panel is open
  useEffect(() => {
    if (activePanel !== 'friends' || !connected) return;
    const poll = () => {
      const codes = friendsRef.current.map((f) => f.playerCode);
      if (codes.length > 0) {
        netRef.current?.send({ type: 'friends:status', codes });
      }
    };
    poll();
    const id = window.setInterval(poll, 4500);
    return () => clearInterval(id);
  }, [activePanel, connected]);

  const hydrateAccount = useCallback(async (user: User) => {
    try {
      const acct = await loadOrCreateUserAccount(user, profileRef.current);
      setCoins(acct.coins);
      setUc(acct.uc);
      setLevel(acct.level);
      setXp(acct.xp);
      setOwnedItems(acct.ownedItems ?? []);
      setProfile((prev) => {
        const rawSkins = (acct.equippedSkins ?? {}) as Record<string, string>;
        const hydratedHelmet = typeof rawSkins.__helmet === 'string' && rawSkins.__helmet.length > 0
          ? rawSkins.__helmet
          : (prev.equippedHelmetSkin ?? DEFAULT_HELMET_SKIN_ID);
        const hydratedBackpack = typeof rawSkins.__backpack === 'string' && rawSkins.__backpack.length > 0
          ? rawSkins.__backpack
          : (prev.equippedBackpackSkin ?? DEFAULT_BACKPACK_SKIN_ID);
        const migratedChar = normalizeCharacterId(acct.character);
        const rawHydratedOutfit = typeof rawSkins.__outfit === 'string' && CHARACTER_OUTFIT_MAP[rawSkins.__outfit]
          ? rawSkins.__outfit
          : (prev.equippedOutfitSkin && CHARACTER_OUTFIT_MAP[prev.equippedOutfitSkin]
            ? prev.equippedOutfitSkin
            : DEFAULT_CHARACTER_OUTFITS[migratedChar]);
        const weaponOnlySkins: Partial<Record<WeaponId, string>> = {};
        for (const [k, v] of Object.entries(rawSkins)) {
          if (k === '__helmet' || k === '__backpack' || k === '__outfit') continue;
          if (typeof v === 'string' && v.length > 0) {
            weaponOnlySkins[k as WeaponId] = v;
          }
        }
        return {
          ...prev,
          name: acct.displayName,
          character: migratedChar,
          outfit: {
            primary: acct.primaryColor,
            secondary: acct.secondaryColor,
            accent: acct.accentColor,
          },
          equippedSkins: acct.equippedSkins
            ? { ...DEFAULT_EQUIPPED_SKINS, ...weaponOnlySkins }
            : { ...DEFAULT_EQUIPPED_SKINS, ...(prev.equippedSkins ?? {}) },
          equippedHelmetSkin: hydratedHelmet,
          equippedBackpackSkin: hydratedBackpack,
          equippedOutfitSkin: rawHydratedOutfit,
          matches: acct.matches,
          wins: acct.wins,
          kills: acct.kills,
          deaths: acct.deaths,
          headshots: acct.headshots,
          damage: acct.damage,
        };
      });
      const claimed = await listClaimedMissions(user.uid).catch(() => []);
      const merged = Array.from(new Set([...loadClaimedMissionsLocal(), ...claimed]));
      setClaimedMissionIds(merged);
      saveClaimedMissionsLocal(merged);
    } catch (err) {
      console.error('Failed to hydrate account:', err);
    }
  }, []);

  useEffect(() => {
    const unsub = initFirebaseAuth((user, token) => {
      setFirebaseUser(user);
      if (token) setDriveToken(token);
      if (user) {
        void hydrateAccount(user);
      } else {
        setDriveToken(null);
      }
    });
    return unsub;
  }, [hydrateAccount]);

  const handleSignIn = useCallback(async () => {
    try {
      const { user, accessToken } = await signInWithGoogle();
      setFirebaseUser(user);
      setDriveToken(accessToken ?? getCachedDriveToken());
      setRoomError(null);
      await hydrateAccount(user);
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'تعذر تسجيل الدخول بحساب Google.');
    }
  }, [hydrateAccount]);

  const handleSignOut = useCallback(async () => {
    try {
      await logoutFirebase();
      setFirebaseUser(null);
      setDriveToken(null);
    } catch (err) {
      console.error(err);
    }
  }, []);

  const handleBuyItem = useCallback(async (item: ShopItem) => {
    if (ownedItems.includes(item.id)) return;
    const user = firebaseUserRef.current;
    if (user) {
      const res = await purchaseShopItem(user.uid, item.id, item.currency, item.price, coins, uc, ownedItems);
      setCoins(res.coins);
      setUc(res.uc);
      setOwnedItems(res.ownedItems);
      return;
    }
    // Guest / signed-out fallback persisted in localStorage so Shop purchases always work
    if (item.currency === 'coins') {
      if (coins < item.price) throw new Error('الرصيد غير كافٍ لإتمام الشراء');
      const nextCoins = coins - item.price;
      const nextOwned = [...ownedItems, item.id];
      setCoins(nextCoins);
      setOwnedItems(nextOwned);
      saveLocalEconomy({ coins: nextCoins, uc, ownedItems: nextOwned });
    } else {
      if (uc < item.price) throw new Error('رصيد AK غير كافٍ لإتمام الشراء');
      const nextUc = uc - item.price;
      const nextOwned = [...ownedItems, item.id];
      setUc(nextUc);
      setOwnedItems(nextOwned);
      saveLocalEconomy({ coins, uc: nextUc, ownedItems: nextOwned });
    }
  }, [coins, uc, ownedItems]);

  const handleClaimMission = useCallback(async (mission: MissionDef) => {
    if (claimedMissionIds.includes(mission.id)) return;
    const user = firebaseUserRef.current;
    const rewardCoins = mission.rewardCoins ?? 0;
    const rewardUc = mission.rewardUc ?? 0;

    if (user && !mission.alwaysClaimable && rewardUc <= 0) {
      const curProf = profileRef.current;
      const res = await claimMissionReward(user.uid, mission.id, rewardCoins, coinsRef.current, xpRef.current, levelRef.current, {
        matches: curProf.matches,
        wins: curProf.wins,
        kills: curProf.kills,
        deaths: curProf.deaths,
        headshots: curProf.headshots,
        damage: curProf.damage,
      });
      coinsRef.current = res.coins;
      xpRef.current = res.xp;
      levelRef.current = res.level;
      setCoins(res.coins);
      setXp(res.xp);
      setLevel(res.level);
      saveLocalEconomy({ coins: res.coins, uc: ucRef.current, ownedItems: ownedItemsRef.current });
    } else {
      const nextCoins = Math.min(10000000, coinsRef.current + rewardCoins);
      const nextUc = Math.min(1000000, ucRef.current + rewardUc);
      coinsRef.current = nextCoins;
      ucRef.current = nextUc;
      setCoins(nextCoins);
      setUc(nextUc);
      saveLocalEconomy({ coins: nextCoins, uc: nextUc, ownedItems: ownedItemsRef.current });
      if (user) {
        void updateUserEconomy(user.uid, nextCoins, nextUc, ownedItemsRef.current).catch(() => {});
      }
    }

    setClaimedMissionIds((prev) => {
      const next = prev.includes(mission.id) ? prev : [...prev, mission.id];
      saveClaimedMissionsLocal(next);
      return next;
    });
  }, [claimedMissionIds]);

  const persistAppearance = useCallback((
    nextName: string,
    nextChar: CharacterId,
    nextOutfit: OutfitColors,
    nextSkins?: Partial<Record<WeaponId, string>>,
    nextHelmetSkin?: string,
    nextBackpackSkin?: string,
    nextOutfitSkin?: string,
  ) => {
    const user = firebaseUserRef.current;
    if (!user) return;
    const skinsToSave = nextSkins ?? { ...DEFAULT_EQUIPPED_SKINS, ...(profileRef.current.equippedSkins ?? {}) };
    const cleanSkins: Record<string, string> = {};
    for (const [k, v] of Object.entries(skinsToSave)) {
      if (k === '__helmet' || k === '__backpack' || k === '__outfit') continue;
      if (typeof v === 'string' && v.length > 0) cleanSkins[k] = v;
    }
    cleanSkins.__helmet = nextHelmetSkin ?? profileRef.current.equippedHelmetSkin ?? DEFAULT_HELMET_SKIN_ID;
    cleanSkins.__backpack = nextBackpackSkin ?? profileRef.current.equippedBackpackSkin ?? DEFAULT_BACKPACK_SKIN_ID;
    cleanSkins.__outfit = nextOutfitSkin ?? profileRef.current.equippedOutfitSkin ?? DEFAULT_CHARACTER_OUTFITS[nextChar];
    void saveUserAppearance(user.uid, nextName, nextChar, nextOutfit, cleanSkins).catch(() => {});
  }, []);

  const equippedSkins = useMemo<Partial<Record<WeaponId, string>>>(
    () => ({ ...DEFAULT_EQUIPPED_SKINS, ...(profile.equippedSkins ?? {}) }),
    [profile.equippedSkins],
  );
  const equippedHelmetSkin = profile.equippedHelmetSkin ?? DEFAULT_HELMET_SKIN_ID;
  const equippedBackpackSkin = profile.equippedBackpackSkin ?? DEFAULT_BACKPACK_SKIN_ID;
  const equippedOutfitSkin = profile.equippedOutfitSkin && CHARACTER_OUTFIT_MAP[profile.equippedOutfitSkin]
    ? profile.equippedOutfitSkin
    : DEFAULT_CHARACTER_OUTFITS[profile.character];

  const handleEquipWeaponSkin = useCallback((weaponId: WeaponId, skinId: string) => {
    setPreviewOverride(null);
    const curProf = profileRef.current;
    const nextSkins: Partial<Record<WeaponId, string>> = {
      ...DEFAULT_EQUIPPED_SKINS,
      ...(curProf.equippedSkins ?? {}),
      [weaponId]: skinId,
    };
    engineRef.current?.setEquippedSkins(nextSkins);
    setProfile((prev) => ({ ...prev, equippedSkins: nextSkins }));
    persistAppearance(curProf.name, curProf.character, curProf.outfit, nextSkins);
    if (roomRef.current?.phase !== 'playing') {
      setInv((prev) => ({
        ...prev,
        primary: {
          weaponId,
          mag: WEAPONS[weaponId].magSize,
          scope: prev.primary?.weaponId === weaponId ? prev.primary.scope : 'iron',
        },
        activeSlot: 'primary',
      }));
    }
  }, [persistAppearance]);

  const handleEquipHelmetSkin = useCallback((skinId: string) => {
    const curProf = profileRef.current;
    engineRef.current?.setEquippedGearSkins(skinId, curProf.equippedBackpackSkin ?? DEFAULT_BACKPACK_SKIN_ID);
    setProfile((prev) => ({ ...prev, equippedHelmetSkin: skinId }));
    persistAppearance(curProf.name, curProf.character, curProf.outfit, undefined, skinId, curProf.equippedBackpackSkin);
  }, [persistAppearance]);

  const handleEquipBackpackSkin = useCallback((skinId: string) => {
    const curProf = profileRef.current;
    engineRef.current?.setEquippedGearSkins(curProf.equippedHelmetSkin ?? DEFAULT_HELMET_SKIN_ID, skinId);
    setProfile((prev) => ({ ...prev, equippedBackpackSkin: skinId }));
    persistAppearance(curProf.name, curProf.character, curProf.outfit, undefined, curProf.equippedHelmetSkin, skinId);
  }, [persistAppearance]);

  const handleShopPreview = useCallback((preview: ShopPreviewPayload | null) => {
    engineRef.current?.setShopPreview(preview);
  }, []);

  const handlePreviewWeapon = useCallback((weaponId: WeaponId, skinId?: string) => {
    if (roomRef.current?.phase !== 'playing') {
      const effectiveSkin = skinId ?? equippedSkins[weaponId] ?? `${weaponId}_default`;
      setPreviewOverride({ weaponId, skinId: effectiveSkin });
    }
  }, [equippedSkins]);

  const handleSpinCrate = useCallback((crate: CrateDef, count: 1 | 10): SpinResultItem[] | null => {
    const cost = count === 1 ? crate.singleCost : crate.tenCost;
    const curCoins = coinsRef.current;
    const curUc = ucRef.current;
    const curOwned = ownedItemsRef.current;
    if (crate.currency === 'uc' ? curUc < cost : curCoins < cost) return null;

    const currentPulls = progressRef.current.cratePulls[crate.id] ?? 0;
    const spun = rollCrate(crate, count, curOwned, currentPulls);

    let nextCoins = crate.currency === 'coins' ? curCoins - cost : curCoins;
    let nextUc = crate.currency === 'uc' ? curUc - cost : curUc;
    const ownedSet = new Set(curOwned);

    for (const res of spun) {
      if (res.reward.kind === 'coins') {
        nextCoins += res.reward.amount ?? 0;
      } else if (res.reward.kind === 'uc') {
        nextUc += res.reward.amount ?? 0;
      } else if (res.isDuplicate) {
        nextCoins += res.refundCoins;
      } else if (ownedSet.size < 64) {
        ownedSet.add(res.reward.id);
      }
    }

    const nextOwned = Array.from(ownedSet);
    const drawCount = count === 10 ? 11 : 1;
    coinsRef.current = nextCoins;
    ucRef.current = nextUc;
    ownedItemsRef.current = nextOwned;
    setCoins(nextCoins);
    setUc(nextUc);
    setOwnedItems(nextOwned);
    saveLocalEconomy({ coins: nextCoins, uc: nextUc, ownedItems: nextOwned });
    if (firebaseUserRef.current) {
      void updateUserEconomy(firebaseUserRef.current.uid, nextCoins, nextUc, nextOwned).catch(() => {});
    }
    setProgress((prev) => ({
      ...prev,
      cratePulls: {
        ...prev.cratePulls,
        [crate.id]: (prev.cratePulls[crate.id] ?? 0) + drawCount,
      },
    }));
    return spun;
  }, []);

  const handleUnlockPass = useCallback((): boolean => {
    if (progressRef.current.passPremium) return true;
    const curUc = ucRef.current;
    if (curUc < AKITO_PASS_PREMIUM_COST) return false;
    const nextUc = curUc - AKITO_PASS_PREMIUM_COST;
    ucRef.current = nextUc;
    setUc(nextUc);
    saveLocalEconomy({ coins: coinsRef.current, uc: nextUc, ownedItems: ownedItemsRef.current });
    if (firebaseUserRef.current) {
      void updateUserEconomy(firebaseUserRef.current.uid, coinsRef.current, nextUc, ownedItemsRef.current).catch(() => {});
    }
    setProgress((prev) => ({ ...prev, passPremium: true }));
    return true;
  }, []);

  const handleBuyPassLevels = useCallback((levelsToBuy: number): boolean => {
    const curProg = progressRef.current;
    const curLv = Math.min(50, Math.floor(curProg.passXp / AKITO_PASS_XP_PER_LEVEL) + 1);
    const count = Math.min(Math.max(0, 50 - curLv), Math.max(0, Math.floor(levelsToBuy)));
    if (count <= 0) return false;
    const cost = count * AKITO_PASS_LEVEL_COST;
    if (ucRef.current < cost) return false;
    const nextUc = ucRef.current - cost;
    ucRef.current = nextUc;
    setUc(nextUc);
    saveLocalEconomy({ coins: coinsRef.current, uc: nextUc, ownedItems: ownedItemsRef.current });
    if (firebaseUserRef.current) {
      void updateUserEconomy(firebaseUserRef.current.uid, coinsRef.current, nextUc, ownedItemsRef.current).catch(() => {});
    }
    const maxPassXp = 49 * AKITO_PASS_XP_PER_LEVEL;
    setProgress((prev) => ({
      ...prev,
      passXp: Math.min(maxPassXp, prev.passXp + count * AKITO_PASS_XP_PER_LEVEL),
    }));
    return true;
  }, []);

  const grantPassReward = useCallback((reward: { kind: CrateRewardItem['kind']; itemId: string; amount: number }) => {
    if (reward.kind === 'coins') {
      const nextCoins = Math.min(10000000, coinsRef.current + reward.amount);
      coinsRef.current = nextCoins;
      setCoins(nextCoins);
      saveLocalEconomy({ coins: nextCoins, uc: ucRef.current, ownedItems: ownedItemsRef.current });
      if (firebaseUserRef.current) {
        void updateUserEconomy(firebaseUserRef.current.uid, nextCoins, ucRef.current, ownedItemsRef.current).catch(() => {});
      }
    } else if (reward.kind === 'uc') {
      const nextUc = Math.min(1000000, ucRef.current + reward.amount);
      ucRef.current = nextUc;
      setUc(nextUc);
      saveLocalEconomy({ coins: coinsRef.current, uc: nextUc, ownedItems: ownedItemsRef.current });
      if (firebaseUserRef.current) {
        void updateUserEconomy(firebaseUserRef.current.uid, coinsRef.current, nextUc, ownedItemsRef.current).catch(() => {});
      }
    } else if (!ownedItemsRef.current.includes(reward.itemId) && ownedItemsRef.current.length < 64) {
      const nextOwned = [...ownedItemsRef.current, reward.itemId];
      ownedItemsRef.current = nextOwned;
      setOwnedItems(nextOwned);
      saveLocalEconomy({ coins: coinsRef.current, uc: ucRef.current, ownedItems: nextOwned });
      if (firebaseUserRef.current) {
        void updateUserEconomy(firebaseUserRef.current.uid, coinsRef.current, ucRef.current, nextOwned).catch(() => {});
      }
    }
  }, []);

  const handleClaimPassReward = useCallback((lv: number, track: 'free' | 'premium') => {
    const row = AKITO_PASS_LEVELS.find((r) => r.level === lv);
    if (!row) return;
    const curProg = progressRef.current;
    const curLv = Math.min(50, Math.floor(curProg.passXp / AKITO_PASS_XP_PER_LEVEL) + 1);
    if (lv > curLv) return;
    if (track === 'premium' && !curProg.passPremium) return;
    if (track === 'free' && curProg.passClaimedFree.includes(lv)) return;
    if (track === 'premium' && curProg.passClaimedPremium.includes(lv)) return;

    grantPassReward(track === 'free' ? row.free : row.premium);
    setProgress((prev) => ({
      ...prev,
      passClaimedFree: track === 'free' ? [...prev.passClaimedFree, lv] : prev.passClaimedFree,
      passClaimedPremium: track === 'premium' ? [...prev.passClaimedPremium, lv] : prev.passClaimedPremium,
    }));
  }, [grantPassReward]);

  const handleClaimAllPass = useCallback((): number => {
    const curProg = progressRef.current;
    const curLv = Math.min(50, Math.floor(curProg.passXp / AKITO_PASS_XP_PER_LEVEL) + 1);
    const nextFree = new Set(curProg.passClaimedFree);
    const nextPrem = new Set(curProg.passClaimedPremium);
    let claimed = 0;

    for (const row of AKITO_PASS_LEVELS) {
      if (row.level > curLv) break;
      if (!nextFree.has(row.level)) {
        nextFree.add(row.level);
        grantPassReward(row.free);
        claimed++;
      }
      if (curProg.passPremium && !nextPrem.has(row.level)) {
        nextPrem.add(row.level);
        grantPassReward(row.premium);
        claimed++;
      }
    }

    if (claimed > 0) {
      setProgress((prev) => ({
        ...prev,
        passClaimedFree: Array.from(nextFree),
        passClaimedPremium: Array.from(nextPrem),
      }));
    }
    return claimed;
  }, [grantPassReward]);

  const handleClaimRankReward = useCallback((reward: RankRewardDef) => {
    if (progressRef.current.claimedRankRewards.includes(reward.id)) return;
    grantPassReward({ kind: reward.kind, itemId: reward.itemId ?? reward.id, amount: reward.amount });
    setProgress((prev) => ({
      ...prev,
      claimedRankRewards: prev.claimedRankRewards.includes(reward.id)
        ? prev.claimedRankRewards
        : [...prev.claimedRankRewards, reward.id],
    }));
  }, [grantPassReward]);

  const handlePreviewCrateItem = useCallback((item: {
    kind: CrateRewardItem['kind'];
    id: string;
    weaponId?: WeaponId;
    character?: CharacterId;
  }) => {
    if (item.kind === 'outfit') {
      const def = CHARACTER_OUTFIT_MAP[item.id];
      engineRef.current?.setShopPreview({
        kind: 'character',
        outfitSkinId: item.id,
        character: item.character ?? def?.character,
        outfit: def?.colors,
      });
    } else if (item.kind === 'weapon_skin' && item.weaponId) {
      engineRef.current?.setShopPreview({
        kind: 'weapon',
        weaponId: item.weaponId,
        skinId: item.id,
      });
    } else if (item.kind === 'helmet_skin') {
      engineRef.current?.setShopPreview({
        kind: 'character',
        helmetSkinId: item.id,
        focusBack: false,
      });
    } else if (item.kind === 'backpack_skin') {
      engineRef.current?.setShopPreview({
        kind: 'character',
        backpackSkinId: item.id,
        focusBack: true,
      });
    }
  }, []);

  // Sync active weapon, slung secondary weapon, weapon skins, & gear to 3D engine
  useEffect(() => {
    const slot = inv[inv.activeSlot] ?? inv.primary ?? inv.pistol;
    const wId: WeaponId = previewOverride && room?.phase !== 'playing'
      ? previewOverride.weaponId
      : slot ? slot.weaponId : 'glock17';
    const sId: ScopeId = slot ? slot.scope : 'iron';
    const backSlot = inv.activeSlot === 'primary' ? inv.secondary : inv.primary;
    const activeSkins = previewOverride && room?.phase !== 'playing'
      ? { ...equippedSkins, [previewOverride.weaponId]: previewOverride.skinId }
      : equippedSkins;
    engineRef.current?.setLocalLoadout(
      wId,
      sId,
      inv.helmetLevel,
      inv.armorLevel,
      inv.backpackLevel,
      backSlot ? backSlot.weaponId : null,
      activeSkins,
    );
  }, [inv.activeSlot, inv.primary, inv.secondary, inv.pistol, inv.helmetLevel, inv.armorLevel, inv.backpackLevel, equippedSkins, previewOverride, room?.phase]);

  // Healing progress timer
  useEffect(() => {
    if (!healState) {
      setHealProgress(0);
      return;
    }
    const timer = window.setInterval(() => {
      const elapsed = (Date.now() - healState.start) / 1000;
      const pct = Math.min(1, elapsed / healState.duration);
      setHealProgress(pct);
      if (pct >= 1) {
        clearInterval(timer);
        const hid = healState.active;
        setHealState(null);
        setHealProgress(0);
        setInv((prev) => ({
          ...prev,
          heals: { ...prev.heals, [hid]: Math.max(0, prev.heals[hid] - 1) },
        }));
        engineRef.current?.audio.playHeal();
        netRef.current?.send({ type: 'heal:apply', healId: hid });
      }
    }, 60);
    return () => clearInterval(timer);
  }, [healState]);

  // Stable startHeal (empty deps via healStateRef!) so healing NEVER recreates the WebGL engine/WS!
  const startHeal = useCallback((forced?: HealId) => {
    if (healStateRef.current) return;
    const cur = invRef.current;
    const hid: HealId | null = forced
      ? cur.heals[forced] > 0 ? forced : null
      : cur.heals.medkit > 0 ? 'medkit' : cur.heals.bandage > 0 ? 'bandage' : null;
    if (!hid) return;
    setHealState({ active: hid, start: Date.now(), duration: HEALS[hid].castTime });
  }, []);

  const switchWeaponSlot = useCallback((slot: 'primary' | 'secondary' | 'pistol') => {
    setInv((prev) => {
      if (!prev[slot]) return prev;
      return { ...prev, activeSlot: slot };
    });
  }, []);

  const cycleWeapon = useCallback(() => {
    setInv((prev) => {
      const order: Array<'primary' | 'secondary' | 'pistol'> = ['primary', 'secondary', 'pistol'];
      const avail = order.filter((k) => Boolean(prev[k]));
      if (avail.length <= 1) return prev;
      const idx = avail.indexOf(prev.activeSlot);
      return { ...prev, activeSlot: avail[(idx + 1) % avail.length] };
    });
  }, []);

  const handleThrowGrenade = useCallback(() => {
    const cur = invRef.current;
    const gid = cur.activeGrenade;
    if (cur.grenades[gid] <= 0) return;
    setInv((prev) => ({
      ...prev,
      grenades: { ...prev.grenades, [gid]: Math.max(0, prev.grenades[gid] - 1) },
    }));
    engineRef.current?.throwGrenade(gid);
  }, []);

  // Keyboard 'G' grenade throw shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (roomRef.current?.phase !== 'playing') return;
      if (e.code === 'KeyG' && !e.repeat) {
        handleThrowGrenade();
      }
      if (e.code === 'Escape' && panelRef.current !== 'none') {
        setActivePanel('none');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleThrowGrenade]);

  const applyGrantedLoot = useCallback((item: LootItem) => {
    setInv((prev) => {
      const next: InventoryState = {
        ...prev,
        ammo: { ...prev.ammo },
        scopes: { ...prev.scopes },
        grenades: { ...prev.grenades },
        heals: { ...prev.heals },
      };
      const cap = BACKPACK_LEVELS[prev.backpackLevel].capacity;
      const curWeight = computeInventoryWeight(prev);

      if (item.kind === 'helmet' && item.level && item.level > prev.helmetLevel) {
        next.helmetLevel = item.level;
        return next;
      }
      if (item.kind === 'armor' && item.level && item.level > prev.armorLevel) {
        next.armorLevel = item.level;
        setMaxArmor(ARMOR_LEVELS[item.level].maxArmor);
        setArmor(ARMOR_LEVELS[item.level].maxArmor);
        return next;
      }
      if (item.kind === 'backpack' && item.level && item.level > prev.backpackLevel) {
        next.backpackLevel = item.level;
        return next;
      }
      if (item.kind === 'weapon') {
        const wId = item.itemId as WeaponId;
        const wDef = WEAPONS[wId];
        if (!wDef) return prev;
        if (wDef.slotType === 'pistol') {
          next.pistol = { weaponId: wId, mag: wDef.magSize, scope: 'iron' };
        } else if (!next.primary) {
          next.primary = { weaponId: wId, mag: wDef.magSize, scope: 'iron' };
          next.activeSlot = 'primary';
        } else if (!next.secondary) {
          next.secondary = { weaponId: wId, mag: wDef.magSize, scope: 'iron' };
          next.activeSlot = 'secondary';
        } else {
          // Replace currently active primary/secondary
          const targetSlot = prev.activeSlot === 'secondary' ? 'secondary' : 'primary';
          next[targetSlot] = { weaponId: wId, mag: wDef.magSize, scope: 'iron' };
          next.activeSlot = targetSlot;
        }
        return next;
      }
      if (item.kind === 'ammo') {
        const at = item.itemId as keyof InventoryState['ammo'];
        if (at in next.ammo) next.ammo[at] += item.amount;
        return next;
      }
      if (item.kind === 'scope' && curWeight < cap + 15) {
        const sid = item.itemId as ScopeId;
        if (sid in next.scopes) {
          next.scopes[sid] += 1;
          // Auto-mount if active weapon supports it and currently has iron
          const act = next[next.activeSlot];
          if (act && act.scope === 'iron' && WEAPONS[act.weaponId].allowedScopes.includes(sid)) {
            next[next.activeSlot] = { ...act, scope: sid };
            next.scopes[sid] -= 1;
          }
        }
        return next;
      }
      if (item.kind === 'grenade') {
        const gid = item.itemId as GrenadeId;
        if (gid in next.grenades) next.grenades[gid] += item.amount;
        return next;
      }
      if (item.kind === 'heal') {
        const hid = item.itemId as HealId;
        if (hid in next.heals) next.heals[hid] += item.amount;
        return next;
      }
      return next;
    });
  }, []);

  // Mount Three.js Engine + WebSocket client ONCE
  useEffect(() => {
    const net = new GameNetClient();
    netRef.current = net;
    net.onStatusChange = (c) => setConnected(c);
    net.connect();

    const mount = mountRef.current;
    if (!mount) return;

    const engine = new WarehouseEngine(mount, loadSettings(), {
      onHudUpdate: (snap) => setHud(snap),
      onShoot: (payload) => {
        net.send({ type: 'combat:shoot', ...payload });
      },
      onConsumeBullet: () => {
        const cur = invRef.current;
        const sl = cur[cur.activeSlot];
        if (!sl || sl.mag <= 0) return false;
        setInv((prev) => {
          const s = prev[prev.activeSlot];
          if (!s || s.mag <= 0) return prev;
          return { ...prev, [prev.activeSlot]: { ...s, mag: s.mag - 1 } };
        });
        return true;
      },
      onReloadRequest: () => {
        const cur = invRef.current;
        const sl = cur[cur.activeSlot];
        if (!sl) return false;
        const def = WEAPONS[sl.weaponId];
        return sl.mag < def.magSize && cur.ammo[def.ammoType] > 0;
      },
      onReloadComplete: () => {
        setInv((prev) => {
          const sl = prev[prev.activeSlot];
          if (!sl) return prev;
          const def = WEAPONS[sl.weaponId];
          const needed = def.magSize - sl.mag;
          const avail = prev.ammo[def.ammoType];
          const load = Math.min(needed, avail);
          if (load <= 0) return prev;
          return {
            ...prev,
            [prev.activeSlot]: { ...sl, mag: sl.mag + load },
            ammo: { ...prev.ammo, [def.ammoType]: avail - load },
          };
        });
      },
      onPickupLoot: (lootId) => {
        net.send({ type: 'loot:pickup', lootId });
      },
      onThrowGrenade: (grenadeId, origin, vel) => {
        net.send({ type: 'grenade:throw', grenadeId, origin, vel });
      },
      onGrenadeExplode: (grenadeId, pos) => {
        net.send({ type: 'grenade:explode', grenadeId, pos });
      },
      onPlayerState: (st) => {
        net.send({ type: 'player:state', ...st });
      },
      onSwitchWeaponSlot: (slot) => switchWeaponSlot(slot),
      onToggleInventory: () => {
        setActivePanel((p) => {
          const next = p === 'inventory' ? 'none' : 'inventory';
          if (next === 'inventory') engine.exitPointerLock();
          return next;
        });
      },
      onToggleMap: () => {
        setShowMap((m) => {
          const next = !m;
          if (next) engine.exitPointerLock();
          return next;
        });
      },
      onUseHeal: () => startHeal(),
      onPointerLockChange: () => {},
      onContextLost: () => setContextLost(true),
    });

    engineRef.current = engine;
    const initProf = loadProfile();
    engine.setLocalAppearance(
      initProf.character,
      initProf.outfit,
      initProf.equippedOutfitSkin ?? DEFAULT_CHARACTER_OUTFITS[initProf.character],
    );
    engine.setEquippedSkins({ ...DEFAULT_EQUIPPED_SKINS, ...(initProf.equippedSkins ?? {}) });
    engine.setEquippedGearSkins(
      initProf.equippedHelmetSkin ?? DEFAULT_HELMET_SKIN_ID,
      initProf.equippedBackpackSkin ?? DEFAULT_BACKPACK_SKIN_ID,
    );
    engine.setMode('showcase');

    const unsub = net.subscribe((msg) => {
      if (msg.type === 'welcome') {
        setSelfId(String(msg.playerId));
        net.send({
          type: 'identity:register',
          playerCode: myCodeRef.current,
          name: profileRef.current.name,
          character: profileRef.current.character,
          outfit: profileRef.current.outfit,
          outfitSkinId: profileRef.current.equippedOutfitSkin ?? DEFAULT_CHARACTER_OUTFITS[profileRef.current.character],
          weaponSkinId: { ...DEFAULT_EQUIPPED_SKINS, ...(profileRef.current.equippedSkins ?? {}) }[invRef.current.primary?.weaponId ?? 'm4a1'] ?? null,
          helmetSkinId: profileRef.current.equippedHelmetSkin ?? DEFAULT_HELMET_SKIN_ID,
          backpackSkinId: profileRef.current.equippedBackpackSkin ?? DEFAULT_BACKPACK_SKIN_ID,
        });
        // Support deep-link ?room=CODE invite
        const invite = new URLSearchParams(window.location.search).get('room');
        if (invite) {
          net.send({
            type: 'room:join',
            code: invite,
            name: profileRef.current.name,
            character: profileRef.current.character,
            outfit: profileRef.current.outfit,
            outfitSkinId: profileRef.current.equippedOutfitSkin ?? DEFAULT_CHARACTER_OUTFITS[profileRef.current.character],
            weaponSkinId: { ...DEFAULT_EQUIPPED_SKINS, ...(profileRef.current.equippedSkins ?? {}) }[invRef.current.primary?.weaponId ?? 'm4a1'] ?? null,
            helmetSkinId: profileRef.current.equippedHelmetSkin ?? DEFAULT_HELMET_SKIN_ID,
            backpackSkinId: profileRef.current.equippedBackpackSkin ?? DEFAULT_BACKPACK_SKIN_ID,
          });
        }
      } else if (msg.type === 'identity:ok') {
        const code = String(msg.playerCode || '');
        if (code) {
          setMyCode(code);
          try {
            localStorage.setItem(PLAYER_CODE_KEY, code);
          } catch {
            // ignore
          }
        }
      } else if (msg.type === 'friends:status') {
        const list = ((msg.statuses ?? msg.friends) as FriendEntry[]) ?? [];
        if (list.length > 0) {
          setFriends((prev) => {
            const byCode = new Map(list.map((x) => [x.playerCode, x]));
            return prev.map((f) => {
              const live = byCode.get(f.playerCode);
              return live ? { ...f, ...live } : f;
            });
          });
        }
      } else if (msg.type === 'friend:sent') {
        setFriendStatusMsg({ type: 'ok', text: `تم إرسال طلب صداقة إلى ${String(msg.targetName || msg.targetCode)}` });
      } else if (msg.type === 'friend:error') {
        setFriendStatusMsg({ type: 'err', text: String(msg.message || 'تعذر تنفيذ الطلب') });
      } else if (msg.type === 'friend:incoming') {
        const req = msg.request as FriendRequestEntry;
        if (req?.fromCode) {
          setIncomingRequests((prev) => [req, ...prev.filter((r) => r.fromCode !== req.fromCode)]);
        }
      } else if (msg.type === 'friend:accepted') {
        const fr = msg.friend as FriendEntry;
        if (fr?.playerCode) {
          setFriends((prev) => [fr, ...prev.filter((f) => f.playerCode !== fr.playerCode)]);
          setFriendStatusMsg({ type: 'ok', text: `أصبحتما أصدقاء الآن: ${fr.name}` });
        }
      } else if (msg.type === 'squad:invited') {
        const invEntry = msg.invite as SquadInviteEntry;
        if (invEntry?.roomCode) setSquadInvite(invEntry);
      } else if (msg.type === 'squad:inviteSent') {
        setFriendStatusMsg({ type: 'ok', text: `تم إرسال دعوة للغرفة ${String(msg.roomCode)}` });
      } else if (msg.type === 'room:kicked') {
        setRoom(null);
        setResultsData(null);
        setActivePanel('none');
        setRoomError(String(msg.message || 'تم إخراجك من الغرفة من قِبل القائد.'));
        engine.syncRemotePlayers([], net.playerId);
        engine.setMode('showcase');
      } else if (msg.type === 'room:error') {
        setRoomError(String(msg.message || 'تعذر الانضمام للغرفة'));
      } else if (msg.type === 'room:joined') {
        const r = msg.room as RoomState;
        setRoom(r);
        setRoomError(null);
        setResultsData(null);
        setSquadInvite(null);
        engine.syncRemotePlayers(r.players, net.playerId);
        if (Array.isArray(msg.loot)) {
          engine.setAllLoot(msg.loot as LootItem[]);
        }
      } else if (msg.type === 'room:left') {
        setRoom(null);
        setResultsData(null);
        setActivePanel('none');
        engine.syncRemotePlayers([], net.playerId);
        engine.setMode('showcase');
      } else if (msg.type === 'room:state') {
        const r = msg.room as RoomState;
        setRoom(r);
        // Sync remote squadmates in BOTH playing AND lobby showcase so friends stand beside you!
        engine.syncRemotePlayers(r.players, net.playerId);
        if (r.phase === 'lobby') {
          engine.setMode('showcase');
        }
      } else if (msg.type === 'match:started') {
        const r = msg.room as RoomState;
        setRoom(r);
        setResultsData(null);
        setKillFeed([]);
        setActivePanel('none');
        setShowMap(false);
        setWaypoint(null);
        const freshInv = createStartingInventory();
        const preset =
          progressRef.current.loadoutPresets.find((p) => p.id === progressRef.current.activeLoadoutId) ??
          progressRef.current.loadoutPresets[0];
        if (preset) {
          const pDef = WEAPONS[preset.primaryWeapon];
          const sDef = WEAPONS[preset.secondaryWeapon];
          freshInv.primary = {
            weaponId: preset.primaryWeapon,
            mag: pDef.magSize,
            scope: pDef.allowedScopes.includes(preset.primaryScope) ? preset.primaryScope : pDef.allowedScopes[0],
          };
          freshInv.pistol = {
            weaponId: preset.secondaryWeapon,
            mag: sDef.magSize,
            scope: 'iron',
          };
          freshInv.activeSlot = 'primary';
        }
        setInv(freshInv);
        setHp(100);
        setMaxArmor(ARMOR_LEVELS[1].maxArmor);
        setArmor(ARMOR_LEVELS[1].maxArmor);
        setAlive(true);
        setHealState(null);
        if (Array.isArray(msg.loot)) engine.setAllLoot(msg.loot as LootItem[]);
        const me = r.players.find((p) => p.id === net.playerId);
        if (me) engine.setLocalSpawn(me.pos, me.yaw);
        engine.syncRemotePlayers(r.players, net.playerId);
        engine.setMode('playing');
        if (r.cameraMode) engine.setCameraMode(r.cameraMode);
        try {
          const orient = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
          void orient?.lock?.('landscape').catch(() => {});
        } catch {
          // Ignore if browser disallows orientation lock
        }
      } else if (msg.type === 'match:timer') {
        setRoom((prev) => (prev ? { ...prev, timeRemaining: Number(msg.timeRemaining) } : prev));
      } else if (msg.type === 'player:moved') {
        engine.updateRemoteMove(msg as unknown as {
          id: string;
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
          scopeId: ScopeId;
          helmetLevel: GearLevel;
          armorLevel: GearLevel;
          backpackLevel: GearLevel;
          helmetSkinId?: string | null;
          backpackSkinId?: string | null;
          outfitSkinId?: string | null;
          alive: boolean;
        });
      } else if (msg.type === 'combat:shot') {
        engine.onRemoteShot(
          String(msg.shooterId),
          msg.weaponId as WeaponId,
          msg.origin as { x: number; y: number; z: number },
          msg.hitPos as { x: number; y: number; z: number },
        );
      } else if (msg.type === 'combat:hitconfirm') {
        engine.showHitConfirm(Boolean(msg.headshot), Boolean(msg.killed));
      } else if (msg.type === 'combat:damaged') {
        const dmg = Number(msg.damage) || 0;
        setHp(Number(msg.hp));
        setArmor(Number(msg.armor));
        setInv((prev) => ({
          ...prev,
          helmetLevel: (msg.helmetLevel as GearLevel) ?? prev.helmetLevel,
          armorLevel: (msg.armorLevel as GearLevel) ?? prev.armorLevel,
        }));
        engine.showDamageTaken(dmg);
      } else if (msg.type === 'player:killed') {
        const entry = msg.entry as KillFeedItem;
        setKillFeed((prev) => [entry, ...prev].slice(0, 6));
        if (String(msg.victimId) === net.playerId) {
          setAlive(false);
          engine.setLocalAlive(false);
        }
      } else if (msg.type === 'player:respawned') {
        const p = msg.player as PlayerSummary;
        if (p.id === net.playerId) {
          setAlive(true);
          setHp(p.hp);
          setArmor(p.armor);
          engine.setLocalSpawn(p.pos, p.yaw);
        }
      } else if (msg.type === 'loot:granted') {
        applyGrantedLoot(msg.item as LootItem);
      } else if (msg.type === 'loot:removed') {
        engine.removeLootItem(String(msg.lootId));
      } else if (msg.type === 'loot:spawned') {
        engine.addLootItem(msg.item as LootItem);
      } else if (msg.type === 'grenade:thrown') {
        engine.onRemoteGrenade(
          String(msg.id),
          msg.grenadeId as GrenadeId,
          msg.origin as { x: number; y: number; z: number },
          msg.vel as { x: number; y: number; z: number },
        );
      } else if (msg.type === 'match:ended') {
        const players = (msg.players as PlayerSummary[]) ?? [];
        const winnerId = (msg.winnerId as string | null) ?? null;
        const winnerName = (msg.winnerName as string | null) ?? null;
        const winnerTeam = (msg.winnerTeam as TeamId | null) ?? null;
        const blueScore = Number(msg.blueScore ?? 0);
        const redScore = Number(msg.redScore ?? 0);
        const me = players.find((p) => p.id === net.playerId);
        let rankDelta = 0;
        let newRankPoints = progressRef.current.rankPoints;
        let passXpEarned = 0;
        if (me) {
          const won = winnerTeam ? me.team === winnerTeam : winnerId === net.playerId;
          const rewardCoins = (won ? 150 : 50) + me.kills * 25;
          const rewardXp = (won ? 120 : 60) + me.kills * 20;
          passXpEarned = (won ? 160 : 90) + me.kills * 25;
          rankDelta = computeMatchRankDelta({
            won,
            kills: me.kills,
            deaths: me.deaths,
            headshots: me.headshots,
            damage: me.damage,
            currentRp: progressRef.current.rankPoints,
          });
          newRankPoints = Math.max(0, progressRef.current.rankPoints + rankDelta);
          setProgress((prev) => ({
            ...prev,
            rankPoints: newRankPoints,
            passXp: prev.passXp + passXpEarned,
          }));

          const curProf = profileRef.current;
          const nextStats = {
            matches: curProf.matches + 1,
            wins: curProf.wins + (won ? 1 : 0),
            kills: curProf.kills + me.kills,
            deaths: curProf.deaths + me.deaths,
            headshots: curProf.headshots + me.headshots,
            damage: curProf.damage + me.damage,
          };
          const nextCoins = coinsRef.current + rewardCoins;
          const nextXp = xpRef.current + rewardXp;
          const nextLevel = Math.min(200, Math.max(levelRef.current, 1 + Math.floor(nextXp / 500)));
          setProfile((prev) => ({ ...prev, ...nextStats }));
          setCoins(nextCoins);
          setXp(nextXp);
          setLevel(nextLevel);
          saveLocalEconomy({ coins: nextCoins, uc: ucRef.current, ownedItems: ownedItemsRef.current });
          if (firebaseUserRef.current) {
            void recordMatchStats(firebaseUserRef.current.uid, {
              ...nextStats,
              coins: nextCoins,
              xp: nextXp,
              level: nextLevel,
            }).catch(() => {});
          }
        }
        setResultsData({
          winnerId,
          winnerName,
          winnerTeam,
          blueScore,
          redScore,
          players,
          rankDelta,
          newRankPoints,
          passXpEarned,
        });
        engine.setMode('showcase');
      }
    });

    return () => {
      unsub();
      net.disconnect();
      engine.dispose();
      engineRef.current = null;
    };
  }, [applyGrantedLoot, startHeal, switchWeaponSlot]);

  // Inventory actions
  const handleAttachScope = (slotKey: 'primary' | 'secondary' | 'pistol', scopeId: ScopeId) => {
    setInv((prev) => {
      const slot = prev[slotKey];
      if (!slot || slot.scope === scopeId) return prev;
      const scopes = { ...prev.scopes };
      if (slot.scope !== 'iron') scopes[slot.scope] += 1;
      if (scopeId !== 'iron') {
        if (scopes[scopeId] <= 0) return prev;
        scopes[scopeId] -= 1;
      }
      return { ...prev, scopes, [slotKey]: { ...slot, scope: scopeId } };
    });
  };

  const handleDropWeapon = (slotKey: 'primary' | 'secondary' | 'pistol') => {
    const slot = inv[slotKey];
    if (!slot) return;
    const def = WEAPONS[slot.weaponId];
    netRef.current?.send({
      type: 'loot:drop',
      item: {
        kind: 'weapon',
        itemId: slot.weaponId,
        amount: 1,
        name: def.name,
        nameAr: def.nameAr,
        rarity: def.rarity,
      },
    });
    setInv((prev) => {
      const next = { ...prev, [slotKey]: null };
      if (prev.activeSlot === slotKey) {
        next.activeSlot = next.primary ? 'primary' : next.secondary ? 'secondary' : 'pistol';
      }
      return next;
    });
  };

  const handleDropScope = (sid: ScopeId) => {
    if (inv.scopes[sid] <= 0) return;
    netRef.current?.send({
      type: 'loot:drop',
      item: { kind: 'scope', itemId: sid, amount: 1, name: SCOPES[sid].name, nameAr: SCOPES[sid].nameAr, rarity: SCOPES[sid].rarity },
    });
    setInv((prev) => ({ ...prev, scopes: { ...prev.scopes, [sid]: Math.max(0, prev.scopes[sid] - 1) } }));
  };

  const handleDropGrenade = (gid: GrenadeId) => {
    if (inv.grenades[gid] <= 0) return;
    netRef.current?.send({
      type: 'loot:drop',
      item: { kind: 'grenade', itemId: gid, amount: 1, name: GRENADES[gid].name, nameAr: GRENADES[gid].nameAr, rarity: GRENADES[gid].rarity },
    });
    setInv((prev) => ({ ...prev, grenades: { ...prev.grenades, [gid]: Math.max(0, prev.grenades[gid] - 1) } }));
  };

  const handleDropHeal = (hid: HealId) => {
    if (inv.heals[hid] <= 0) return;
    netRef.current?.send({
      type: 'loot:drop',
      item: { kind: 'heal', itemId: hid, amount: 1, name: HEALS[hid].name, nameAr: HEALS[hid].nameAr, rarity: HEALS[hid].rarity },
    });
    setInv((prev) => ({ ...prev, heals: { ...prev.heals, [hid]: Math.max(0, prev.heals[hid] - 1) } }));
  };

  const handleDropAmmo = (ammoType: keyof InventoryState['ammo']) => {
    const qty = Math.min(30, inv.ammo[ammoType]);
    if (qty <= 0) return;
    netRef.current?.send({
      type: 'loot:drop',
      item: { kind: 'ammo', itemId: ammoType, amount: qty, name: `${ammoType} Ammo`, nameAr: `ذخيرة ${ammoType}`, rarity: 'common' },
    });
    setInv((prev) => ({ ...prev, ammo: { ...prev.ammo, [ammoType]: Math.max(0, prev.ammo[ammoType] - qty) } }));
  };

  const isHost = room?.hostId === selfId;
  const inMatch = room?.phase === 'playing';

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0b0e12]">
      {/* Isolated Full-Viewport WebGL Container */}
      <div ref={mountRef} className="fixed inset-0 h-full w-full" />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 text-center p-6">
          <div className="wc-panel-solid rounded-xl p-6 max-w-sm">
            <h2 className="text-lg font-bold text-amber-400">توقف محرك الرسومات ثلاثية الأبعاد</h2>
            <p className="text-xs text-slate-300 mt-2">أعد تحميل الصفحة لاستئناف اللعب.</p>
          </div>
        </div>
      )}

      {/* Main Menu */}
      {!room && (
        <MainMenu
          profile={profile}
          connected={connected}
          coins={coins}
          uc={uc}
          level={level}
          rankPoints={progress.rankPoints}
          passLevel={passLevel}
          signedIn={Boolean(firebaseUser)}
          userPhotoUrl={firebaseUser?.photoURL ?? null}
          pendingRequestsCount={incomingRequests.length}
          error={roomError}
          onClearError={() => setRoomError(null)}
          onQuickPlay={() =>
            netRef.current?.send({
              type: 'room:quickplay',
              name: profile.name,
              character: profile.character,
              outfit: profile.outfit,
              outfitSkinId: equippedOutfitSkin,
              weaponSkinId: equippedSkins[inv.primary?.weaponId ?? 'm4a1'] ?? null,
              helmetSkinId: equippedHelmetSkin,
              backpackSkinId: equippedBackpackSkin,
            })
          }
          onCreateRoom={(opts) =>
            netRef.current?.send({
              type: 'room:create',
              name: profile.name,
              character: profile.character,
              outfit: profile.outfit,
              outfitSkinId: equippedOutfitSkin,
              weaponSkinId: equippedSkins[inv.primary?.weaponId ?? 'm4a1'] ?? null,
              helmetSkinId: equippedHelmetSkin,
              backpackSkinId: equippedBackpackSkin,
              roomName: opts?.roomName,
              cameraMode: opts?.cameraMode,
              password: opts?.password,
            })
          }
          onJoinRoom={(code, password) =>
            netRef.current?.send({
              type: 'room:join',
              code,
              password,
              name: profile.name,
              character: profile.character,
              outfit: profile.outfit,
              outfitSkinId: equippedOutfitSkin,
              weaponSkinId: equippedSkins[inv.primary?.weaponId ?? 'm4a1'] ?? null,
              helmetSkinId: equippedHelmetSkin,
              backpackSkinId: equippedBackpackSkin,
            })
          }
          onOpenPanel={(panel) => setActivePanel(panel)}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
        />
      )}

      {/* Lobby */}
      {room && room.phase === 'lobby' && activePanel === 'none' && (
        <LobbyModal
          room={room}
          selfId={selfId}
          friends={friends}
          onInviteFriend={(targetCode) => netRef.current?.send({ type: 'squad:invite', targetCode })}
          onToggleReady={() => {
            const me = room.players.find((p) => p.id === selfId);
            netRef.current?.send({ type: 'room:ready', ready: !(me?.ready ?? false) });
          }}
          onSwitchTeam={(team) => netRef.current?.send({ type: 'room:switchTeam', team })}
          onKickPlayer={(targetId) => netRef.current?.send({ type: 'room:kick', targetId })}
          onOpenFriends={() => setActivePanel('friends')}
          onStartMatch={() => netRef.current?.send({ type: 'room:start' })}
          onLeaveRoom={() => netRef.current?.send({ type: 'room:leave' })}
          onOpenCharacter={() => setActivePanel('character')}
        />
      )}

      {/* Active Match HUD */}
      {inMatch && (
        <>
          <GameHUD
            hud={hud}
            inv={inv}
            equippedSkins={equippedSkins}
            equippedHelmetSkin={equippedHelmetSkin}
            equippedBackpackSkin={equippedBackpackSkin}
            hp={hp}
            maxHp={maxHp}
            armor={armor}
            maxArmor={maxArmor}
            alive={alive}
            room={room}
            killFeed={killFeed}
            healProgress={healProgress}
            isMobileMode={isMobileMode}
            muted={settings.muted}
            crosshairColor={settings.crosshairColor}
            crosshairStyle={settings.crosshairStyle}
            mobileButtons={settings.mobileButtons}
            waypoint={waypoint}
            onToggleMute={() => setSettings((s) => ({ ...s, muted: !s.muted }))}
            onPickup={() => engineRef.current?.triggerPickup()}
            onPickupById={(id) => engineRef.current?.triggerPickupById(id)}
            onSwitchSlot={switchWeaponSlot}
            onThrowGrenade={handleThrowGrenade}
            onCycleGrenade={() => {
              const order: GrenadeId[] = ['frag', 'smoke', 'flash'];
              setInv((prev) => ({
                ...prev,
                activeGrenade: order[(order.indexOf(prev.activeGrenade) + 1) % order.length],
              }));
            }}
            onUseHeal={() => startHeal()}
            onToggleCamera={() => engineRef.current?.toggleCameraMode()}
            onOpenInventory={() => {
              engineRef.current?.exitPointerLock();
              setActivePanel('inventory');
            }}
            onOpenMap={() => {
              engineRef.current?.exitPointerLock();
              setShowMap(true);
            }}
            onOpenSettings={() => {
              engineRef.current?.exitPointerLock();
              setActivePanel('settings');
            }}
            onLeaveMatch={() => netRef.current?.send({ type: 'room:leave' })}
            onRequestLock={() => engineRef.current?.requestPointerLock()}
          />

          {isMobileMode && activePanel === 'none' && !showMap && alive && (
            <MobileControls
              settings={settings}
              inv={inv}
              hp={hp}
              armor={armor}
              ads={hud.ads}
              onMove={(x, y, s) => engineRef.current?.setMobileMove(x, y, s)}
              onLook={(dx, dy) => engineRef.current?.applyLookDelta(dx, dy)}
              onFire={(on) => engineRef.current?.setFiring(on)}
              onToggleAds={() => engineRef.current?.toggleAds()}
              onJump={() => engineRef.current?.triggerJump()}
              onCrouch={() => engineRef.current?.cycleCrouch()}
              onProne={() => engineRef.current?.toggleProne()}
              onReload={() => engineRef.current?.triggerReload()}
              onGrenade={handleThrowGrenade}
              onHeal={() => startHeal()}
              onOpenInventory={() => setActivePanel('inventory')}
              onSwitchWeapon={cycleWeapon}
            />
          )}

          {showMap && (
            <TacticalMapModal
              hud={hud}
              room={room}
              waypoint={waypoint}
              onSetWaypoint={setWaypoint}
              onClose={() => setShowMap(false)}
            />
          )}
        </>
      )}

      {/* Results Screen */}
      {resultsData && room?.phase === 'results' && (
        <ResultsScreen
          winnerId={resultsData.winnerId}
          winnerName={resultsData.winnerName}
          winnerTeam={resultsData.winnerTeam}
          blueScore={resultsData.blueScore}
          redScore={resultsData.redScore}
          players={resultsData.players}
          selfId={selfId}
          isHost={isHost}
          rankDelta={resultsData.rankDelta}
          newRankPoints={resultsData.newRankPoints}
          passXpEarned={resultsData.passXpEarned}
          onRematch={() => netRef.current?.send({ type: 'room:start' })}
          onReturnLobby={() => netRef.current?.send({ type: 'room:returnLobby' })}
          onLeave={() => netRef.current?.send({ type: 'room:leave' })}
        />
      )}

      {/* Side/Modal Panels */}
      {activePanel === 'character' && (
        <CharacterPanel
          character={profile.character}
          outfit={profile.outfit}
          equippedOutfitSkin={equippedOutfitSkin}
          ownedItems={ownedItems}
          equippedSkins={equippedSkins}
          onChangeCharacter={(character: CharacterId) => {
            setProfile((p) => {
              const outfitSkinId = DEFAULT_CHARACTER_OUTFITS[character];
              const next = { ...p, character, equippedOutfitSkin: outfitSkinId };
              persistAppearance(next.name, next.character, next.outfit, undefined, undefined, undefined, outfitSkinId);
              return next;
            });
          }}
          onChangeOutfit={(outfit: OutfitColors) => {
            setProfile((p) => {
              const next = { ...p, outfit };
              persistAppearance(next.name, next.character, next.outfit);
              return next;
            });
          }}
          onEquipOutfitSkin={(outfitSkinId, character, colors) => {
            setProfile((p) => {
              const next = { ...p, character, outfit: colors, equippedOutfitSkin: outfitSkinId };
              persistAppearance(next.name, character, colors, undefined, undefined, undefined, outfitSkinId);
              return next;
            });
          }}
          onEquipWeaponSkin={handleEquipWeaponSkin}
          onPreviewWeapon={handlePreviewWeapon}
          onClose={() => {
            setPreviewOverride(null);
            setActivePanel('none');
          }}
        />
      )}

      {activePanel === 'crates' && (
        <CratesPanel
          coins={coins}
          uc={uc}
          ownedItems={ownedItems}
          cratePulls={progress.cratePulls}
          onSpinCrate={handleSpinCrate}
          onPreviewCrateItem={handlePreviewCrateItem}
          onClearPreview={() => engineRef.current?.setShopPreview(null)}
          onClose={() => {
            engineRef.current?.setShopPreview(null);
            setActivePanel('none');
          }}
        />
      )}

      {activePanel === 'pass' && (
        <AkitoPassPanel
          uc={uc}
          passXp={progress.passXp}
          passPremium={progress.passPremium}
          claimedFree={progress.passClaimedFree}
          claimedPremium={progress.passClaimedPremium}
          onUnlockPremium={handleUnlockPass}
          onBuyLevels={handleBuyPassLevels}
          onClaimReward={handleClaimPassReward}
          onClaimAll={handleClaimAllPass}
          onClose={() => setActivePanel('none')}
        />
      )}

      {activePanel === 'rank' && (
        <RankPanel
          profile={profile}
          rankPoints={progress.rankPoints}
          claimedRankRewards={progress.claimedRankRewards}
          onClaimReward={handleClaimRankReward}
          onClose={() => setActivePanel('none')}
        />
      )}

      {activePanel === 'loadout' && (
        <LoadoutPanel
          presets={progress.loadoutPresets}
          activePresetId={progress.activeLoadoutId}
          equippedSkins={equippedSkins}
          onSelectPreset={(presetId) =>
            setProgress((prev) => ({ ...prev, activeLoadoutId: presetId }))
          }
          onUpdatePreset={(updated) =>
            setProgress((prev) => ({
              ...prev,
              loadoutPresets: prev.loadoutPresets.map((p) => (p.id === updated.id ? updated : p)),
            }))
          }
          onPreviewWeapon={handlePreviewWeapon}
          onClose={() => {
            setPreviewOverride(null);
            setActivePanel('none');
          }}
        />
      )}

      {activePanel === 'inventory' && (
        <InventoryPanel
          inv={inv}
          inMatch={inMatch}
          hp={hp}
          armor={armor}
          coins={coins}
          uc={uc}
          ownedItems={ownedItems}
          equippedSkins={equippedSkins}
          equippedHelmetSkin={equippedHelmetSkin}
          equippedBackpackSkin={equippedBackpackSkin}
          equippedOutfitSkin={equippedOutfitSkin}
          activeCharacter={profile.character}
          activeOutfit={profile.outfit}
          onSelectSlot={switchWeaponSlot}
          onAttachScope={handleAttachScope}
          onSelectGrenade={(gid) => setInv((p) => ({ ...p, activeGrenade: gid }))}
          onUseHeal={(hid) => startHeal(hid)}
          onDropWeapon={handleDropWeapon}
          onDropScope={handleDropScope}
          onDropGrenade={handleDropGrenade}
          onDropHeal={handleDropHeal}
          onDropAmmo={handleDropAmmo}
          onEquipAppearance={(character, outfit, outfitSkinId) => {
            setProfile((p) => {
              const nextOutfitSkin = outfitSkinId ?? DEFAULT_CHARACTER_OUTFITS[character];
              const next = { ...p, character, outfit, equippedOutfitSkin: nextOutfitSkin };
              persistAppearance(next.name, next.character, next.outfit, undefined, undefined, undefined, nextOutfitSkin);
              return next;
            });
          }}
          onEquipWeaponSkin={handleEquipWeaponSkin}
          onEquipHelmetSkin={handleEquipHelmetSkin}
          onEquipBackpackSkin={handleEquipBackpackSkin}
          onPreviewCharacter={handleShopPreview}
          onClose={() => setActivePanel('none')}
        />
      )}

      {activePanel === 'friends' && (
        <FriendsPanel
          myCode={myCode}
          friends={friends}
          incomingRequests={incomingRequests}
          room={room}
          selfId={selfId}
          statusMsg={friendStatusMsg}
          onSendRequest={(targetCode) => netRef.current?.send({ type: 'friend:request', targetCode })}
          onRespondRequest={(fromCode, accept) => {
            netRef.current?.send({ type: 'friend:respond', fromCode, accept });
            setIncomingRequests((prev) => prev.filter((r) => r.fromCode !== fromCode));
          }}
          onInviteFriend={(targetCode) => netRef.current?.send({ type: 'squad:invite', targetCode })}
          onRemoveFriend={(targetCode) => setFriends((prev) => prev.filter((f) => f.playerCode !== targetCode))}
          onKickMember={(targetId) => netRef.current?.send({ type: 'room:kick', targetId })}
          onClearStatus={() => setFriendStatusMsg(null)}
          onClose={() => setActivePanel('none')}
        />
      )}

      {activePanel === 'settings' && (
        <SettingsPanel
          settings={settings}
          onChange={setSettings}
          signedIn={Boolean(firebaseUser)}
          userEmail={firebaseUser?.email ?? null}
          playerName={profile.name}
          playerCode={myCode}
          connected={connected}
          onSaveName={(name) => {
            const curProf = profileRef.current;
            setProfile((p) => ({ ...p, name }));
            persistAppearance(name, curProf.character, curProf.outfit);
          }}
          onSignIn={() => void handleSignIn()}
          onSignOut={() => void handleSignOut()}
          onClose={() => setActivePanel('none')}
        />
      )}

      {activePanel === 'profile' && (
        <ProfilePanel
          profile={profile}
          level={level}
          xp={xp}
          rankPoints={progress.rankPoints}
          playerCode={myCode}
          userPhotoUrl={firebaseUser?.photoURL ?? null}
          onSaveName={(name) => {
            const curProf = profileRef.current;
            setProfile((p) => ({ ...p, name }));
            persistAppearance(name, curProf.character, curProf.outfit);
          }}
          onClose={() => setActivePanel('none')}
        />
      )}

      {activePanel === 'shop' && (
        <ShopPanel
          coins={coins}
          uc={uc}
          ownedItems={ownedItems}
          equippedSkins={equippedSkins}
          equippedHelmetSkin={equippedHelmetSkin}
          equippedBackpackSkin={equippedBackpackSkin}
          equippedOutfitSkin={equippedOutfitSkin}
          signedIn={Boolean(firebaseUser)}
          onSignIn={() => void handleSignIn()}
          onBuyItem={handleBuyItem}
          onEquipAppearance={(character, outfit, outfitSkinId) => {
            const curProf = profileRef.current;
            const nextOutfitSkin = outfitSkinId ?? DEFAULT_CHARACTER_OUTFITS[character];
            setProfile((p) => ({ ...p, character, outfit, equippedOutfitSkin: nextOutfitSkin }));
            persistAppearance(curProf.name, character, outfit, undefined, undefined, undefined, nextOutfitSkin);
          }}
          onEquipWeaponSkin={handleEquipWeaponSkin}
          onEquipHelmetSkin={handleEquipHelmetSkin}
          onEquipBackpackSkin={handleEquipBackpackSkin}
          onPreviewItem={handleShopPreview}
          onClose={() => setActivePanel('none')}
        />
      )}

      {activePanel === 'missions' && (
        <MissionsPanel
          profile={profile}
          claimedMissionIds={claimedMissionIds}
          signedIn={Boolean(firebaseUser)}
          onSignIn={() => void handleSignIn()}
          onClaimMission={handleClaimMission}
          onClose={() => setActivePanel('none')}
        />
      )}

      {activePanel === 'drive' && (
        <DriveVaultPanel
          uid={firebaseUser?.uid ?? null}
          driveToken={driveToken}
          backupPayload={{
            app: 'Warehouse Combat',
            exportedAt: new Date().toISOString(),
            profile,
            settings,
            economy: { coins, uc, level, xp, ownedItems, claimedMissionIds },
          }}
          onSignIn={handleSignIn}
          onClose={() => setActivePanel('none')}
        />
      )}

      {/* Incoming Live Squad Invite Toast (click Join to stand beside your friend!) */}
      {squadInvite && !inMatch && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 rounded-xl border border-amber-400/75 bg-[#11161d]/95 px-4 py-3 shadow-2xl flex items-center gap-3 max-w-[92vw]"
          data-ui="true"
        >
          <div className="text-right min-w-0">
            <div className="text-xs font-extrabold text-amber-300">دعوة للانضمام إلى فريق</div>
            <div className="text-[11px] text-white truncate">
              {squadInvite.fromName} يدعوك للغرفة <span className="font-mono-num text-amber-400" dir="ltr">{squadInvite.roomCode}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => {
                netRef.current?.send({
                  type: 'room:join',
                  code: squadInvite.roomCode,
                  name: profile.name,
                  character: profile.character,
                  outfit: profile.outfit,
                  outfitSkinId: equippedOutfitSkin,
                  weaponSkinId: equippedSkins[inv.primary?.weaponId ?? 'm4a1'] ?? null,
                  helmetSkinId: equippedHelmetSkin,
                  backpackSkinId: equippedBackpackSkin,
                  fromInvite: true,
                });
                setSquadInvite(null);
                setActivePanel('none');
              }}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
            >
              قبول
            </button>
            <button
              onClick={() => setSquadInvite(null)}
              className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
            >
              رفض
            </button>
          </div>
        </div>
      )}

      {/* Incoming Live Friend Request Toast */}
      {incomingRequests.length > 0 && activePanel !== 'friends' && !inMatch && !squadInvite && (
        <div
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 rounded-xl border border-sky-400/75 bg-[#11161d]/95 px-4 py-3 shadow-2xl flex items-center gap-3 max-w-[92vw]"
          data-ui="true"
        >
          <div className="text-right min-w-0">
            <div className="text-xs font-extrabold text-sky-300">طلب صداقة جديد</div>
            <div className="text-[11px] text-white truncate">
              {incomingRequests[0].fromName} <span className="font-mono-num text-slate-400" dir="ltr">#{incomingRequests[0].fromCode}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              onClick={() => {
                const req = incomingRequests[0];
                netRef.current?.send({ type: 'friend:respond', fromCode: req.fromCode, accept: true });
                setIncomingRequests((prev) => prev.filter((r) => r.fromCode !== req.fromCode));
              }}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer"
            >
              قبول
            </button>
            <button
              onClick={() => {
                const req = incomingRequests[0];
                netRef.current?.send({ type: 'friend:respond', fromCode: req.fromCode, accept: false });
                setIncomingRequests((prev) => prev.filter((r) => r.fromCode !== req.fromCode));
              }}
              className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
            >
              رفض
            </button>
          </div>
        </div>
      )}

      {/* Portrait Mobile Hint: encourage landscape on phones */}
      {isPortraitMobile && !dismissRotateHint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-6 text-center" data-ui="true">
          <div className="wc-panel-solid w-full max-w-xs rounded-xl border border-amber-500/40 p-6">
            <RotateCcw className="mx-auto mb-3 h-10 w-10 text-amber-400" />
            <h2 className="text-base font-bold text-white">أدِر هاتفك للوضع الأفقي</h2>
            <p className="mt-1.5 text-xs text-slate-300 leading-relaxed">
              تم تصميم لعبة Warehouse Combat للوضع الأفقي (Landscape) للحصول على أفضل رؤية وتحكم على الجوال.
            </p>
            <button
              onClick={() => setDismissRotateHint(true)}
              className="mt-4 w-full rounded-lg bg-amber-500 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 cursor-pointer"
            >
              متابعة على أي حال
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

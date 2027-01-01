import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type { CharacterId, OutfitColors, PlayerProfile } from '../shared/gameData.ts';

export const DRIVE_SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
];

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

const provider = new GoogleAuthProvider();
for (const scope of DRIVE_SCOPES) {
  provider.addScope(scope);
}

// In-memory access token cache (never stored in localStorage)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid ?? null,
      email: auth.currentUser?.email ?? null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
    },
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (err) {
    if (err instanceof Error && err.message.includes('client is offline')) {
      console.error('Firebase client offline; verify configuration.');
    }
  }
}
void testConnection();

export interface UserAccountDoc {
  uid: string;
  displayName: string;
  character: CharacterId;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  coins: number;
  uc: number;
  level: number;
  xp: number;
  matches: number;
  wins: number;
  kills: number;
  deaths: number;
  headshots: number;
  damage: number;
  ownedItems: string[];
  equippedSkins?: Record<string, string>;
}

export interface DriveAssetMeta {
  id: string;
  ownerId: string;
  driveFileId: string;
  name: string;
  mimeType: string;
  kind: 'image' | 'character' | 'backup';
}

export function initFirebaseAuth(
  onUser: (user: User | null, token: string | null) => void,
): () => void {
  return onAuthStateChanged(auth, (user) => {
    if (!user) {
      cachedAccessToken = null;
      onUser(null, null);
    } else if (!isSigningIn) {
      onUser(user, cachedAccessToken);
    }
  });
}

export async function signInWithGoogle(): Promise<{ user: User; accessToken: string | null }> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const cred = GoogleAuthProvider.credentialFromResult(result);
    cachedAccessToken = cred?.accessToken ?? null;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getCachedDriveToken(): string | null {
  return cachedAccessToken;
}

export async function logoutFirebase(): Promise<void> {
  await signOut(auth);
  cachedAccessToken = null;
}

export async function loadOrCreateUserAccount(user: User, fallbackProfile: PlayerProfile): Promise<UserAccountDoc> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserAccountDoc;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  const safeName = (user.displayName || fallbackProfile.name || 'Soldier').replace(/[<>]/g, '').slice(0, 28);
  const newAccount = {
    uid: user.uid,
    displayName: safeName,
    character: fallbackProfile.character,
    primaryColor: fallbackProfile.outfit.primary,
    secondaryColor: fallbackProfile.outfit.secondary,
    accentColor: fallbackProfile.outfit.accent,
    coins: 2500,
    uc: 350,
    level: 1,
    xp: 0,
    matches: fallbackProfile.matches,
    wins: fallbackProfile.wins,
    kills: fallbackProfile.kills,
    deaths: fallbackProfile.deaths,
    headshots: fallbackProfile.headshots,
    damage: fallbackProfile.damage,
    ownedItems: [],
    equippedSkins: {},
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, newAccount);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return {
    ...newAccount,
    ownedItems: [],
  };
}

export async function saveUserAppearance(
  uid: string,
  displayName: string,
  character: CharacterId,
  outfit: OutfitColors,
  equippedSkins?: Record<string, string>,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: displayName.slice(0, 32),
      character,
      primaryColor: outfit.primary,
      secondaryColor: outfit.secondary,
      accentColor: outfit.accent,
      equippedSkins: equippedSkins ?? {},
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function recordMatchStats(
  uid: string,
  stats: {
    matches: number;
    wins: number;
    kills: number;
    deaths: number;
    headshots: number;
    damage: number;
    coins: number;
    level: number;
    xp: number;
  },
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...stats,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateUserEconomy(
  uid: string,
  coins: number,
  uc: number,
  ownedItems: string[],
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      coins: Math.max(0, Math.min(10000000, Math.floor(coins))),
      uc: Math.max(0, Math.min(1000000, Math.floor(uc))),
      ownedItems: ownedItems.slice(0, 64),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function purchaseShopItem(
  uid: string,
  itemId: string,
  currency: 'coins' | 'uc',
  price: number,
  currentCoins: number,
  currentUc: number,
  ownedItems: string[],
): Promise<{ coins: number; uc: number; ownedItems: string[] }> {
  if (ownedItems.includes(itemId)) {
    return { coins: currentCoins, uc: currentUc, ownedItems };
  }
  const nextCoins = currency === 'coins' ? currentCoins - price : currentCoins;
  const nextUc = currency === 'uc' ? currentUc - price : currentUc;
  if (nextCoins < 0 || nextUc < 0) {
    throw new Error('الرصيد غير كافٍ لإتمام الشراء');
  }
  const nextOwned = [...ownedItems, itemId].slice(0, 64);

  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      coins: nextCoins,
      uc: nextUc,
      ownedItems: nextOwned,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, userPath);
  }

  const purchaseId = `buy_${itemId}_${Date.now()}`;
  const buyPath = `users/${uid}/purchases/${purchaseId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'purchases', purchaseId), {
      ownerId: uid,
      itemId,
      currency,
      price,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, buyPath);
  }

  return { coins: nextCoins, uc: nextUc, ownedItems: nextOwned };
}

export async function listClaimedMissions(uid: string): Promise<string[]> {
  const path = `users/${uid}/missions`;
  try {
    const q = query(collection(db, 'users', uid, 'missions'), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => String(d.data().missionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function claimMissionReward(
  uid: string,
  missionId: string,
  rewardCoins: number,
  currentCoins: number,
  currentXp: number,
  currentLevel: number,
  stats: { matches: number; wins: number; kills: number; deaths: number; headshots: number; damage: number },
): Promise<{ coins: number; xp: number; level: number }> {
  const nextCoins = currentCoins + rewardCoins;
  const nextXp = currentXp + Math.round(rewardCoins * 0.5);
  const nextLevel = Math.min(200, Math.max(currentLevel, 1 + Math.floor(nextXp / 500)));

  const mPath = `users/${uid}/missions/${missionId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'missions', missionId), {
      ownerId: uid,
      missionId,
      claimed: true,
      rewardCoins,
      claimedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, mPath);
  }

  await recordMatchStats(uid, {
    ...stats,
    coins: nextCoins,
    xp: nextXp,
    level: nextLevel,
  });

  return { coins: nextCoins, xp: nextXp, level: nextLevel };
}

export async function saveDriveFileRef(
  uid: string,
  meta: { driveFileId: string; name: string; mimeType: string; kind: 'image' | 'character' | 'backup' },
): Promise<void> {
  const safeId = meta.driveFileId.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 120) || `drv_${Date.now()}`;
  const path = `users/${uid}/driveFiles/${safeId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'driveFiles', safeId), {
      ownerId: uid,
      driveFileId: safeId,
      name: meta.name.slice(0, 120),
      mimeType: meta.mimeType.slice(0, 80),
      kind: meta.kind,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function listDriveFileRefs(uid: string): Promise<DriveAssetMeta[]> {
  const path = `users/${uid}/driveFiles`;
  try {
    const q = query(collection(db, 'users', uid, 'driveFiles'), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DriveAssetMeta, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function removeDriveFileRef(uid: string, refId: string): Promise<void> {
  const path = `users/${uid}/driveFiles/${refId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'driveFiles', refId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

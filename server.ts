import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  ARMOR_LEVELS,
  HEALS,
  HELMET_LEVELS,
  WEAPONS,
  type CharacterId,
  type GearLevel,
  type GrenadeId,
  type HealId,
  type KillFeedItem,
  type LootItem,
  type OutfitColors,
  type PlayerSummary,
  type RoomState,
  type ScopeId,
  type Stance,
  type TeamId,
  type WeaponId,
} from './src/shared/gameData.ts';
import { PLAYER_SPAWNS, generateInitialLoot } from './src/shared/warehouseMap.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MAX_PLAYERS_PER_ROOM = 4; // 2v2 TDM
const TEAM_MAX = 2;
const MATCH_DURATION_SEC = 300; // 5 minutes
const RESPAWN_DELAY_MS = 3200;
const KILL_LIMIT_TEAM = 15;

interface OnlineIdentity {
  playerId: string;
  playerCode: string;
  name: string;
  character: CharacterId;
  outfit: OutfitColors;
  weaponSkinId?: string | null;
  secondaryWeaponSkinId?: string | null;
  helmetSkinId?: string | null;
  backpackSkinId?: string | null;
  outfitSkinId?: string | null;
  ws: WebSocket;
}

interface ServerPlayer extends PlayerSummary {
  ws: WebSocket;
  helmetDurability: number;
  lastShotAt: number;
  respawnTimer: ReturnType<typeof setTimeout> | null;
}

interface Room {
  code: string;
  name: string;
  cameraMode: 'fps' | 'tps';
  password: string;
  phase: 'lobby' | 'playing' | 'results';
  hostId: string;
  players: Map<string, ServerPlayer>;
  loot: Map<string, LootItem>;
  killFeed: KillFeedItem[];
  timeRemaining: number;
  winnerId: string | null;
  winnerName: string | null;
  winnerTeam: TeamId | null;
  blueScore: number;
  redScore: number;
  matchNumber: number;
  isPublic: boolean;
  lootSeq: number;
  tickInterval: ReturnType<typeof setInterval> | null;
}

const rooms = new Map<string, Room>();
const clientToRoom = new Map<string, string>();
const onlineByCode = new Map<string, OnlineIdentity>();
const onlineByPlayerId = new Map<string, OnlineIdentity>();
let idSeq = 1;

function makePlayerId(): string {
  return `p_${Date.now().toString(36)}_${(idSeq++).toString(36)}`;
}

function makePlayerCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c = '';
  for (let i = 0; i < 6; i++) c += chars[Math.floor(Math.random() * chars.length)];
  return onlineByCode.has(c) ? makePlayerCode() : c;
}

function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? makeRoomCode() : code;
}

function sanitizeCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

function sanitizeName(raw: unknown): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  const cleaned = s.replace(/[<>]/g, '').slice(0, 18);
  return cleaned || `Player-${Math.floor(100 + Math.random() * 899)}`;
}

function sanitizeChar(raw: unknown): CharacterId {
  if (raw === 'Tariq' || raw === 'Rashed' || raw === 'Karim') return raw;
  if (raw === 'Adam') return 'Karim';
  if (raw === 'Soldier') return 'Rashed';
  return 'Tariq';
}

function sanitizeHexColor(raw: unknown, fallback: string): string {
  if (typeof raw === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw)) return raw;
  return fallback;
}

function sanitizeOutfit(raw: unknown): OutfitColors {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Partial<OutfitColors>;
  return {
    primary: sanitizeHexColor(obj.primary, '#1e242b'),
    secondary: sanitizeHexColor(obj.secondary, '#0f1318'),
    accent: sanitizeHexColor(obj.accent, '#f59e0b'),
  };
}

function sanitizeSkinId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_]/g, '').slice(0, 32);
  return cleaned || null;
}

function send(ws: WebSocket, msg: object): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcast(room: Room, msg: object, excludeId?: string): void {
  const data = JSON.stringify(msg);
  for (const p of room.players.values()) {
    if (excludeId && p.id === excludeId) continue;
    if (p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(data);
    }
  }
}

function pickBalancedTeam(room: Room): TeamId {
  let blue = 0;
  let red = 0;
  for (const p of room.players.values()) {
    if (p.team === 'blue') blue++;
    else red++;
  }
  return blue <= red ? 'blue' : 'red';
}

function getTeamSpawn(team: TeamId, slotIndex: number) {
  const blueSpawns = [PLAYER_SPAWNS[0], PLAYER_SPAWNS[2] ?? PLAYER_SPAWNS[0]];
  const redSpawns = [PLAYER_SPAWNS[1] ?? PLAYER_SPAWNS[0], PLAYER_SPAWNS[3] ?? PLAYER_SPAWNS[1] ?? PLAYER_SPAWNS[0]];
  const pool = team === 'blue' ? blueSpawns : redSpawns;
  return pool[slotIndex % pool.length];
}

function serializePlayer(p: ServerPlayer): PlayerSummary {
  return {
    id: p.id,
    playerCode: p.playerCode,
    name: p.name,
    character: p.character,
    outfit: p.outfit,
    team: p.team,
    ready: p.ready,
    isHost: p.isHost,
    alive: p.alive,
    hp: p.hp,
    maxHp: p.maxHp,
    armor: p.armor,
    maxArmor: p.maxArmor,
    helmetLevel: p.helmetLevel,
    armorLevel: p.armorLevel,
    backpackLevel: p.backpackLevel,
    kills: p.kills,
    deaths: p.deaths,
    damage: p.damage,
    headshots: p.headshots,
    wins: p.wins,
    pos: { ...p.pos },
    yaw: p.yaw,
    pitch: p.pitch,
    stance: p.stance,
    moving: p.moving,
    sprinting: p.sprinting,
    ads: p.ads,
    weaponId: p.weaponId,
    weaponSkinId: p.weaponSkinId ?? null,
    secondaryWeaponId: p.secondaryWeaponId ?? null,
    secondaryWeaponSkinId: p.secondaryWeaponSkinId ?? null,
    helmetSkinId: p.helmetSkinId ?? null,
    backpackSkinId: p.backpackSkinId ?? null,
    outfitSkinId: p.outfitSkinId ?? null,
    scopeId: p.scopeId,
    lastHitAt: p.lastHitAt,
  };
}

function serializeRoom(room: Room): RoomState {
  return {
    code: room.code,
    name: room.name,
    cameraMode: room.cameraMode,
    hasPassword: room.password.length > 0,
    phase: room.phase,
    hostId: room.hostId,
    maxPlayers: MAX_PLAYERS_PER_ROOM,
    timeRemaining: room.timeRemaining,
    winnerId: room.winnerId,
    winnerName: room.winnerName,
    winnerTeam: room.winnerTeam,
    blueScore: room.blueScore,
    redScore: room.redScore,
    matchNumber: room.matchNumber,
    players: Array.from(room.players.values()).map(serializePlayer),
  };
}

function broadcastRoom(room: Room): void {
  broadcast(room, { type: 'room:state', room: serializeRoom(room) });
}

function stopRoomTimer(room: Room): void {
  if (room.tickInterval) {
    clearInterval(room.tickInterval);
    room.tickInterval = null;
  }
}

function endMatch(room: Room, forcedWinner?: ServerPlayer, forcedTeam?: TeamId | null): void {
  if (room.phase !== 'playing') return;
  room.phase = 'results';
  stopRoomTimer(room);

  const sorted = Array.from(room.players.values()).sort((a, b) => {
    if (b.kills !== a.kills) return b.kills - a.kills;
    if (b.damage !== a.damage) return b.damage - a.damage;
    return a.deaths - b.deaths;
  });

  const winnerTeam: TeamId | null =
    forcedTeam ??
    (room.blueScore > room.redScore ? 'blue' : room.redScore > room.blueScore ? 'red' : sorted[0]?.team ?? null);

  const winner = forcedWinner ?? sorted.find((p) => p.team === winnerTeam) ?? sorted[0];
  room.winnerTeam = winnerTeam;
  if (winner) {
    room.winnerId = winner.id;
    room.winnerName = winner.name;
    for (const p of room.players.values()) {
      if (winnerTeam && p.team === winnerTeam) p.wins += 1;
      else if (!winnerTeam && p.id === winner.id) p.wins += 1;
    }
  }

  for (const p of room.players.values()) {
    if (p.respawnTimer) {
      clearTimeout(p.respawnTimer);
      p.respawnTimer = null;
    }
    p.ready = p.isHost;
  }

  broadcastRoom(room);
  broadcast(room, {
    type: 'match:ended',
    winnerId: room.winnerId,
    winnerName: room.winnerName,
    winnerTeam: room.winnerTeam,
    blueScore: room.blueScore,
    redScore: room.redScore,
    players: sorted.map(serializePlayer),
  });
}

function startMatch(room: Room): void {
  // Flexible start: allows 1v1, 1v2, 2v1, 2v2, or even solo practice!
  stopRoomTimer(room);
  room.phase = 'playing';
  room.matchNumber += 1;
  room.timeRemaining = MATCH_DURATION_SEC;
  room.winnerId = null;
  room.winnerName = null;
  room.winnerTeam = null;
  room.blueScore = 0;
  room.redScore = 0;
  room.killFeed = [];
  room.loot.clear();

  const initialLoot = generateInitialLoot();
  for (const item of initialLoot) {
    room.loot.set(item.id, item);
  }
  room.lootSeq = initialLoot.length + 1;

  let blueIdx = 0;
  let redIdx = 0;
  for (const p of room.players.values()) {
    const sp = getTeamSpawn(p.team, p.team === 'blue' ? blueIdx++ : redIdx++);
    if (p.respawnTimer) {
      clearTimeout(p.respawnTimer);
      p.respawnTimer = null;
    }
    p.alive = true;
    p.hp = 100;
    p.maxHp = 100;
    p.armorLevel = 1;
    p.helmetLevel = 1;
    p.backpackLevel = 1;
    p.maxArmor = ARMOR_LEVELS[1].maxArmor;
    p.armor = ARMOR_LEVELS[1].maxArmor;
    p.helmetDurability = HELMET_LEVELS[1].maxDurability;
    p.kills = 0;
    p.deaths = 0;
    p.damage = 0;
    p.headshots = 0;
    p.pos = { x: sp.x, y: sp.y, z: sp.z };
    p.yaw = sp.yaw;
    p.pitch = 0;
    p.stance = 'stand';
    p.weaponId = 'm4a1';
    p.secondaryWeaponId = null;
    p.scopeId = 'red_dot';
    p.moving = false;
    p.sprinting = false;
    p.ads = false;
  }

  broadcastRoom(room);
  broadcast(room, {
    type: 'match:started',
    room: serializeRoom(room),
    loot: Array.from(room.loot.values()),
  });

  room.tickInterval = setInterval(() => {
    if (room.phase !== 'playing') {
      stopRoomTimer(room);
      return;
    }
    room.timeRemaining = Math.max(0, room.timeRemaining - 1);
    broadcast(room, { type: 'match:timer', timeRemaining: room.timeRemaining });
    if (room.timeRemaining <= 0) {
      endMatch(room);
    }
  }, 1000);
}

function applyDamage(room: Room, attacker: ServerPlayer | null, victim: ServerPlayer, rawDamage: number, weaponName: string, headshot: boolean): void {
  if (!victim.alive || room.phase !== 'playing') return;
  // Disable friendly fire in 2v2 (except self frag)
  if (attacker && attacker.id !== victim.id && attacker.team === victim.team) return;

  let dmg = rawDamage;
  if (headshot && victim.helmetLevel > 0) {
    const red = HELMET_LEVELS[victim.helmetLevel].reduction;
    dmg = dmg * (1 - red * 0.7);
    victim.helmetDurability = Math.max(0, victim.helmetDurability - rawDamage * 0.6);
    if (victim.helmetDurability <= 0) {
      victim.helmetLevel = 0;
    }
  } else if (!headshot && victim.armor > 0 && victim.armorLevel > 0) {
    const red = ARMOR_LEVELS[victim.armorLevel].reduction;
    const absorbed = Math.min(victim.armor, rawDamage * red);
    victim.armor = Math.max(0, victim.armor - absorbed);
    dmg = Math.max(4, rawDamage - absorbed * 0.78);
  }

  const finalDmg = Math.max(1, Math.round(dmg));
  victim.hp = Math.max(0, victim.hp - finalDmg);
  victim.lastHitAt = Date.now();

  if (attacker && attacker.id !== victim.id) {
    attacker.damage += finalDmg;
    send(attacker.ws, {
      type: 'combat:hitconfirm',
      targetId: victim.id,
      damage: finalDmg,
      headshot,
      killed: victim.hp <= 0,
    });
  }

  send(victim.ws, {
    type: 'combat:damaged',
    damage: finalDmg,
    hp: victim.hp,
    armor: victim.armor,
    helmetLevel: victim.helmetLevel,
    armorLevel: victim.armorLevel,
    fromPos: attacker ? attacker.pos : null,
    headshot,
  });

  if (victim.hp <= 0) {
    victim.alive = false;
    victim.deaths += 1;
    if (attacker && attacker.id !== victim.id) {
      attacker.kills += 1;
      if (headshot) attacker.headshots += 1;
      if (attacker.team === 'blue') room.blueScore += 1;
      else room.redScore += 1;
    }

    const entry: KillFeedItem = {
      id: `kf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      killerName: attacker ? attacker.name : victim.name,
      victimName: victim.name,
      weaponName,
      headshot,
      ts: Date.now(),
    };
    room.killFeed.unshift(entry);
    room.killFeed = room.killFeed.slice(0, 6);

    broadcast(room, {
      type: 'player:killed',
      victimId: victim.id,
      killerId: attacker?.id ?? null,
      entry,
    });

    broadcastRoom(room);

    if (room.blueScore >= KILL_LIMIT_TEAM) {
      endMatch(room, attacker ?? undefined, 'blue');
      return;
    }
    if (room.redScore >= KILL_LIMIT_TEAM) {
      endMatch(room, attacker ?? undefined, 'red');
      return;
    }

    if (victim.respawnTimer) clearTimeout(victim.respawnTimer);
    victim.respawnTimer = setTimeout(() => {
      if (room.phase !== 'playing' || !room.players.has(victim.id)) return;
      const sp = getTeamSpawn(victim.team, Math.floor(Math.random() * 2));
      victim.alive = true;
      victim.hp = 100;
      victim.armor = ARMOR_LEVELS[victim.armorLevel].maxArmor;
      victim.pos = { x: sp.x, y: sp.y, z: sp.z };
      victim.yaw = sp.yaw;
      victim.pitch = 0;
      victim.stance = 'stand';
      broadcast(room, {
        type: 'player:respawned',
        player: serializePlayer(victim),
      });
    }, RESPAWN_DELAY_MS);
  } else {
    broadcast(room, {
      type: 'player:stats',
      id: victim.id,
      hp: victim.hp,
      armor: victim.armor,
      helmetLevel: victim.helmetLevel,
      armorLevel: victim.armorLevel,
    });
  }
}

function leaveCurrentRoom(playerId: string): void {
  const code = clientToRoom.get(playerId);
  if (!code) return;
  clientToRoom.delete(playerId);
  const room = rooms.get(code);
  if (!room) return;

  const player = room.players.get(playerId);
  if (player?.respawnTimer) clearTimeout(player.respawnTimer);
  room.players.delete(playerId);

  if (room.players.size === 0) {
    stopRoomTimer(room);
    rooms.delete(code);
    return;
  }

  if (room.hostId === playerId) {
    const next = room.players.values().next().value as ServerPlayer;
    room.hostId = next.id;
    next.isHost = true;
    next.ready = true;
  }

  broadcast(room, { type: 'player:left', playerId });
  broadcastRoom(room);
}

function createRoomWithHost(
  ws: WebSocket,
  identity: OnlineIdentity,
  isPublic: boolean,
  opts?: { name?: string; cameraMode?: 'fps' | 'tps'; password?: string },
): Room {
  leaveCurrentRoom(identity.playerId);
  const code = makeRoomCode();
  const cleanName = typeof opts?.name === 'string' && opts.name.trim().length > 0
    ? opts.name.trim().slice(0, 26)
    : `غرفة ${identity.name}`;
  const cleanCam: 'fps' | 'tps' = opts?.cameraMode === 'fps' ? 'fps' : 'tps';
  const cleanPass = typeof opts?.password === 'string' ? opts.password.trim().slice(0, 16) : '';
  const room: Room = {
    code,
    name: cleanName,
    cameraMode: cleanCam,
    password: cleanPass,
    phase: 'lobby',
    hostId: identity.playerId,
    players: new Map(),
    loot: new Map(),
    killFeed: [],
    timeRemaining: MATCH_DURATION_SEC,
    winnerId: null,
    winnerName: null,
    winnerTeam: null,
    blueScore: 0,
    redScore: 0,
    matchNumber: 0,
    isPublic: isPublic && cleanPass.length === 0,
    lootSeq: 1,
    tickInterval: null,
  };

  const sp = getTeamSpawn('blue', 0);
  const player: ServerPlayer = {
    id: identity.playerId,
    playerCode: identity.playerCode,
    ws,
    name: identity.name,
    character: identity.character,
    outfit: identity.outfit,
    team: 'blue',
    ready: true,
    isHost: true,
    alive: true,
    hp: 100,
    maxHp: 100,
    armor: ARMOR_LEVELS[1].maxArmor,
    maxArmor: ARMOR_LEVELS[1].maxArmor,
    helmetLevel: 1,
    armorLevel: 1,
    backpackLevel: 1,
    helmetDurability: HELMET_LEVELS[1].maxDurability,
    kills: 0,
    deaths: 0,
    damage: 0,
    headshots: 0,
    wins: 0,
    pos: { x: sp.x, y: sp.y, z: sp.z },
    yaw: sp.yaw,
    pitch: 0,
    stance: 'stand',
    moving: false,
    sprinting: false,
    ads: false,
    weaponId: 'm4a1',
    weaponSkinId: identity.weaponSkinId ?? null,
    secondaryWeaponId: null,
    secondaryWeaponSkinId: identity.secondaryWeaponSkinId ?? null,
    helmetSkinId: identity.helmetSkinId ?? null,
    backpackSkinId: identity.backpackSkinId ?? null,
    outfitSkinId: identity.outfitSkinId ?? null,
    scopeId: 'red_dot',
    lastShotAt: 0,
    respawnTimer: null,
  };

  room.players.set(identity.playerId, player);
  rooms.set(code, room);
  clientToRoom.set(identity.playerId, code);
  return room;
}

function joinRoomByCode(
  ws: WebSocket,
  identity: OnlineIdentity,
  code: string,
  password?: string,
  bypassPassword = false,
): { ok: true; room: Room } | { ok: false; error: string } {
  const normalized = sanitizeCode(code);
  const room = rooms.get(normalized);
  if (!room) return { ok: false, error: 'الغرفة غير موجودة. تحقق من الكود.' };
  if (!bypassPassword && room.password.length > 0 && room.password !== String(password ?? '').trim()) {
    return { ok: false, error: 'كلمة مرور الغرفة غير صحيحة.' };
  }
  if (room.players.size >= MAX_PLAYERS_PER_ROOM) return { ok: false, error: 'الغرفة ممتلئة (2 ضد 2 — الحد الأقصى 4 لاعبين).' };
  if (room.phase === 'results') return { ok: false, error: 'المباراة انتهت، انتظر العودة للوبي.' };

  leaveCurrentRoom(identity.playerId);
  const team = pickBalancedTeam(room);
  const sp = getTeamSpawn(team, room.players.size);
  const player: ServerPlayer = {
    id: identity.playerId,
    playerCode: identity.playerCode,
    ws,
    name: identity.name,
    character: identity.character,
    outfit: identity.outfit,
    team,
    ready: room.phase === 'playing',
    isHost: false,
    alive: true,
    hp: 100,
    maxHp: 100,
    armor: ARMOR_LEVELS[1].maxArmor,
    maxArmor: ARMOR_LEVELS[1].maxArmor,
    helmetLevel: 1,
    armorLevel: 1,
    backpackLevel: 1,
    helmetDurability: HELMET_LEVELS[1].maxDurability,
    kills: 0,
    deaths: 0,
    damage: 0,
    headshots: 0,
    wins: 0,
    pos: { x: sp.x, y: sp.y, z: sp.z },
    yaw: sp.yaw,
    pitch: 0,
    stance: 'stand',
    moving: false,
    sprinting: false,
    ads: false,
    weaponId: 'm4a1',
    weaponSkinId: identity.weaponSkinId ?? null,
    secondaryWeaponId: null,
    secondaryWeaponSkinId: identity.secondaryWeaponSkinId ?? null,
    helmetSkinId: identity.helmetSkinId ?? null,
    backpackSkinId: identity.backpackSkinId ?? null,
    outfitSkinId: identity.outfitSkinId ?? null,
    scopeId: 'red_dot',
    lastShotAt: 0,
    respawnTimer: null,
  };

  room.players.set(identity.playerId, player);
  clientToRoom.set(identity.playerId, room.code);
  return { ok: true, room };
}

async function bootServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size, online: onlineByPlayerId.size });
  });

  app.get('/api/rooms', (_req, res) => {
    const publicRooms = Array.from(rooms.values())
      .filter((r) => r.isPublic && r.players.size < MAX_PLAYERS_PER_ROOM && r.phase !== 'results')
      .map((r) => ({ code: r.code, players: r.players.size, maxPlayers: MAX_PLAYERS_PER_ROOM, phase: r.phase }));
    res.json({ rooms: publicRooms });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    const playerId = makePlayerId();
    const tempCode = makePlayerCode();
    const identity: OnlineIdentity = {
      playerId,
      playerCode: tempCode,
      name: `Player-${tempCode.slice(0, 3)}`,
      character: 'Tariq',
      outfit: { primary: '#3b3d40', secondary: '#2d4668', accent: '#1f2937' },
      ws,
    };
    onlineByPlayerId.set(playerId, identity);
    onlineByCode.set(tempCode, identity);

    send(ws, { type: 'welcome', playerId, playerCode: tempCode });

    ws.on('message', (rawBuf) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(rawBuf.toString());
      } catch {
        return;
      }

      const type = String(msg.type || '');

      // Persistent friend identity registration
      if (type === 'identity:register') {
        const reqCode = sanitizeCode(msg.playerCode);
        if (reqCode && reqCode.length >= 4 && !onlineByCode.has(reqCode)) {
          onlineByCode.delete(identity.playerCode);
          identity.playerCode = reqCode;
          onlineByCode.set(reqCode, identity);
        }
        identity.name = sanitizeName(msg.name);
        identity.character = sanitizeChar(msg.character);
        identity.outfit = sanitizeOutfit(msg.outfit);
        if (msg.weaponSkinId !== undefined) identity.weaponSkinId = sanitizeSkinId(msg.weaponSkinId);
        if (msg.helmetSkinId !== undefined) identity.helmetSkinId = sanitizeSkinId(msg.helmetSkinId);
        if (msg.backpackSkinId !== undefined) identity.backpackSkinId = sanitizeSkinId(msg.backpackSkinId);
        if (msg.outfitSkinId !== undefined) identity.outfitSkinId = sanitizeSkinId(msg.outfitSkinId);
        send(ws, { type: 'identity:ok', playerCode: identity.playerCode });
        return;
      }

      // Live online friend status lookup
      if (type === 'friends:status') {
        const codes = Array.isArray(msg.codes) ? msg.codes.slice(0, 40) : [];
        const statuses = codes
          .map((raw) => sanitizeCode(raw))
          .filter(Boolean)
          .map((code) => {
            const target = onlineByCode.get(code);
            return target
              ? {
                  playerCode: target.playerCode,
                  name: target.name,
                  character: target.character,
                  outfit: target.outfit,
                  online: true,
                  roomCode: clientToRoom.get(target.playerId) ?? null,
                }
              : { playerCode: code, online: false, roomCode: null };
          });
        send(ws, { type: 'friends:status', friends: statuses, statuses });
        return;
      }

      // Send friend request by player code
      if (type === 'friend:request') {
        const targetCode = sanitizeCode(msg.targetCode);
        if (!targetCode || targetCode === identity.playerCode) {
          send(ws, { type: 'friend:error', message: 'لا يمكنك إضافة نفسك أو كود غير صالح.' });
          return;
        }
        const target = onlineByCode.get(targetCode);
        if (!target) {
          send(ws, { type: 'friend:error', message: 'اللاعب غير متصل الآن. اطلب منه فتح اللعبة أولاً.' });
          return;
        }
        send(target.ws, {
          type: 'friend:incoming',
          request: {
            fromCode: identity.playerCode,
            fromName: identity.name,
            fromCharacter: identity.character,
            fromOutfit: identity.outfit,
            ts: Date.now(),
          },
        });
        send(ws, { type: 'friend:sent', targetCode, targetName: target.name });
        return;
      }

      // Accept or decline friend request
      if (type === 'friend:respond') {
        const fromCode = sanitizeCode(msg.fromCode);
        const accept = Boolean(msg.accept);
        const requester = onlineByCode.get(fromCode);
        if (accept && requester) {
          send(requester.ws, {
            type: 'friend:accepted',
            friend: {
              playerCode: identity.playerCode,
              name: identity.name,
              character: identity.character,
              outfit: identity.outfit,
              online: true,
              roomCode: clientToRoom.get(identity.playerId) ?? null,
            },
          });
          send(ws, {
            type: 'friend:accepted',
            friend: {
              playerCode: requester.playerCode,
              name: requester.name,
              character: requester.character,
              outfit: requester.outfit,
              online: true,
              roomCode: clientToRoom.get(requester.playerId) ?? null,
            },
          });
        }
        return;
      }

      // Live invite friend to join current room (creates room if host isn't in one yet!)
      if (type === 'squad:invite') {
        const targetCode = sanitizeCode(msg.targetCode);
        const target = onlineByCode.get(targetCode);
        if (!target) {
          send(ws, { type: 'friend:error', message: 'الصديق غير متصل الآن.' });
          return;
        }
        let roomCode = clientToRoom.get(identity.playerId);
        if (!roomCode) {
          const created = createRoomWithHost(ws, identity, false);
          roomCode = created.code;
          send(ws, { type: 'room:joined', room: serializeRoom(created), loot: Array.from(created.loot.values()) });
          broadcastRoom(created);
        }
        send(target.ws, {
          type: 'squad:invited',
          invite: {
            fromCode: identity.playerCode,
            fromName: identity.name,
            roomCode,
            ts: Date.now(),
          },
        });
        send(ws, { type: 'squad:inviteSent', targetName: target.name, roomCode });
        return;
      }

      if (type === 'room:create' || type === 'room:quickplay') {
        identity.name = sanitizeName(msg.name);
        identity.character = sanitizeChar(msg.character);
        identity.outfit = sanitizeOutfit(msg.outfit);
        if (msg.weaponSkinId !== undefined) identity.weaponSkinId = sanitizeSkinId(msg.weaponSkinId);
        if (msg.helmetSkinId !== undefined) identity.helmetSkinId = sanitizeSkinId(msg.helmetSkinId);
        if (msg.backpackSkinId !== undefined) identity.backpackSkinId = sanitizeSkinId(msg.backpackSkinId);
        if (msg.outfitSkinId !== undefined) identity.outfitSkinId = sanitizeSkinId(msg.outfitSkinId);

        if (type === 'room:quickplay') {
          const open = Array.from(rooms.values()).find(
            (r) => r.isPublic && r.password.length === 0 && r.players.size < MAX_PLAYERS_PER_ROOM && r.phase === 'lobby',
          );
          if (open) {
            const res = joinRoomByCode(ws, identity, open.code, undefined, true);
            if (res.ok) {
              send(ws, { type: 'room:joined', room: serializeRoom(res.room), loot: Array.from(res.room.loot.values()) });
              broadcastRoom(res.room);
              return;
            }
          }
        }

        const room = createRoomWithHost(ws, identity, type === 'room:quickplay', {
          name: typeof msg.roomName === 'string' ? msg.roomName : undefined,
          cameraMode: msg.cameraMode === 'fps' ? 'fps' : 'tps',
          password: typeof msg.password === 'string' ? msg.password : undefined,
        });
        send(ws, { type: 'room:joined', room: serializeRoom(room), loot: Array.from(room.loot.values()) });
        broadcastRoom(room);
        return;
      }

      if (type === 'room:join') {
        const code = String(msg.code || '');
        const password = typeof msg.password === 'string' ? msg.password : undefined;
        identity.name = sanitizeName(msg.name);
        identity.character = sanitizeChar(msg.character);
        identity.outfit = sanitizeOutfit(msg.outfit);
        if (msg.weaponSkinId !== undefined) identity.weaponSkinId = sanitizeSkinId(msg.weaponSkinId);
        if (msg.helmetSkinId !== undefined) identity.helmetSkinId = sanitizeSkinId(msg.helmetSkinId);
        if (msg.backpackSkinId !== undefined) identity.backpackSkinId = sanitizeSkinId(msg.backpackSkinId);
        if (msg.outfitSkinId !== undefined) identity.outfitSkinId = sanitizeSkinId(msg.outfitSkinId);
        const res = joinRoomByCode(ws, identity, code, password, Boolean(msg.fromInvite));
        if (!res.ok) {
          send(ws, { type: 'room:error', message: res.error });
          return;
        }
        send(ws, { type: 'room:joined', room: serializeRoom(res.room), loot: Array.from(res.room.loot.values()) });
        broadcastRoom(res.room);
        if (res.room.phase === 'playing') {
          send(ws, { type: 'match:started', room: serializeRoom(res.room), loot: Array.from(res.room.loot.values()) });
        }
        return;
      }

      const roomCode = clientToRoom.get(playerId);
      const room = roomCode ? rooms.get(roomCode) : undefined;
      const player = room?.players.get(playerId);

      if (type === 'room:leave') {
        leaveCurrentRoom(playerId);
        send(ws, { type: 'room:left' });
        return;
      }

      if (!room || !player) return;

      if (type === 'player:profile') {
        player.name = sanitizeName(msg.name);
        player.character = sanitizeChar(msg.character);
        player.outfit = sanitizeOutfit(msg.outfit);
        if (msg.weaponSkinId !== undefined) player.weaponSkinId = sanitizeSkinId(msg.weaponSkinId);
        if (msg.helmetSkinId !== undefined) player.helmetSkinId = sanitizeSkinId(msg.helmetSkinId);
        if (msg.backpackSkinId !== undefined) player.backpackSkinId = sanitizeSkinId(msg.backpackSkinId);
        if (msg.outfitSkinId !== undefined) player.outfitSkinId = sanitizeSkinId(msg.outfitSkinId);
        identity.name = player.name;
        identity.character = player.character;
        identity.outfit = player.outfit;
        identity.weaponSkinId = player.weaponSkinId;
        identity.helmetSkinId = player.helmetSkinId;
        identity.backpackSkinId = player.backpackSkinId;
        identity.outfitSkinId = player.outfitSkinId;
        broadcastRoom(room);
        return;
      }

      if (type === 'room:ready') {
        player.ready = Boolean(msg.ready);
        broadcastRoom(room);
        return;
      }

      if (type === 'room:switchTeam' && room.phase === 'lobby') {
        const desired: TeamId = msg.team === 'red' ? 'red' : 'blue';
        const count = Array.from(room.players.values()).filter((p) => p.team === desired).length;
        if (count < TEAM_MAX) {
          player.team = desired;
          broadcastRoom(room);
        }
        return;
      }

      // Host can kick/remove a player from the room/lobby
      if (type === 'room:kick') {
        if (!player.isHost) return;
        const targetId = String(msg.targetId || '');
        if (!targetId || targetId === player.id) return;
        const target = room.players.get(targetId);
        if (!target) return;
        leaveCurrentRoom(targetId);
        send(target.ws, { type: 'room:kicked', message: 'تم إخراجك من الغرفة بواسطة المضيف.' });
        return;
      }

      if (type === 'room:start') {
        if (!player.isHost) return;
        startMatch(room);
        return;
      }

      if (type === 'room:returnLobby') {
        if (!player.isHost) return;
        stopRoomTimer(room);
        room.phase = 'lobby';
        room.winnerId = null;
        room.winnerName = null;
        room.winnerTeam = null;
        for (const p of room.players.values()) {
          p.ready = p.isHost;
        }
        broadcastRoom(room);
        return;
      }

      if (type === 'player:state' && room.phase === 'playing') {
        const pos = msg.pos as { x?: number; y?: number; z?: number } | undefined;
        if (pos && typeof pos.x === 'number' && typeof pos.y === 'number' && typeof pos.z === 'number') {
          player.pos.x = Math.max(-31.5, Math.min(31.5, pos.x));
          player.pos.y = Math.max(0, Math.min(12, pos.y));
          player.pos.z = Math.max(-23.5, Math.min(23.5, pos.z));
        }
        if (typeof msg.yaw === 'number') player.yaw = msg.yaw;
        if (typeof msg.pitch === 'number') player.pitch = Math.max(-1.45, Math.min(1.45, msg.pitch));
        if (msg.stance === 'stand' || msg.stance === 'crouch' || msg.stance === 'prone') player.stance = msg.stance as Stance;
        player.moving = Boolean(msg.moving);
        player.sprinting = Boolean(msg.sprinting);
        player.ads = Boolean(msg.ads);
        if (typeof msg.weaponId === 'string' && msg.weaponId in WEAPONS) player.weaponId = msg.weaponId as WeaponId;
        if (msg.weaponSkinId !== undefined) player.weaponSkinId = sanitizeSkinId(msg.weaponSkinId);
        if (msg.secondaryWeaponId === null || (typeof msg.secondaryWeaponId === 'string' && msg.secondaryWeaponId in WEAPONS)) {
          player.secondaryWeaponId = msg.secondaryWeaponId as WeaponId | null;
        }
        if (msg.secondaryWeaponSkinId !== undefined) player.secondaryWeaponSkinId = sanitizeSkinId(msg.secondaryWeaponSkinId);
        if (msg.helmetSkinId !== undefined) player.helmetSkinId = sanitizeSkinId(msg.helmetSkinId);
        if (msg.backpackSkinId !== undefined) player.backpackSkinId = sanitizeSkinId(msg.backpackSkinId);
        if (msg.outfitSkinId !== undefined) player.outfitSkinId = sanitizeSkinId(msg.outfitSkinId);
        if (typeof msg.scopeId === 'string') player.scopeId = msg.scopeId as ScopeId;
        if (typeof msg.helmetLevel === 'number') player.helmetLevel = Math.max(0, Math.min(3, msg.helmetLevel)) as GearLevel;
        if (typeof msg.armorLevel === 'number') player.armorLevel = Math.max(0, Math.min(3, msg.armorLevel)) as GearLevel;
        if (typeof msg.backpackLevel === 'number') player.backpackLevel = Math.max(0, Math.min(3, msg.backpackLevel)) as GearLevel;

        broadcast(room, {
          type: 'player:moved',
          id: player.id,
          pos: player.pos,
          yaw: player.yaw,
          pitch: player.pitch,
          stance: player.stance,
          moving: player.moving,
          sprinting: player.sprinting,
          ads: player.ads,
          weaponId: player.weaponId,
          weaponSkinId: player.weaponSkinId ?? null,
          secondaryWeaponId: player.secondaryWeaponId,
          secondaryWeaponSkinId: player.secondaryWeaponSkinId ?? null,
          helmetSkinId: player.helmetSkinId ?? null,
          backpackSkinId: player.backpackSkinId ?? null,
          outfitSkinId: player.outfitSkinId ?? null,
          scopeId: player.scopeId,
          helmetLevel: player.helmetLevel,
          armorLevel: player.armorLevel,
          backpackLevel: player.backpackLevel,
          alive: player.alive,
        }, player.id);
        return;
      }

      if (type === 'combat:shoot' && room.phase === 'playing' && player.alive) {
        const wId = typeof msg.weaponId === 'string' && msg.weaponId in WEAPONS ? (msg.weaponId as WeaponId) : player.weaponId;
        const w = WEAPONS[wId];
        const now = Date.now();
        const minGap = Math.max(40, (1000 / w.fireRate) * 0.7);
        if (now - player.lastShotAt < minGap) return;
        player.lastShotAt = now;

        broadcast(room, {
          type: 'combat:shot',
          shooterId: player.id,
          weaponId: wId,
          origin: msg.origin,
          dir: msg.dir,
          hitPos: msg.hitPos,
        }, player.id);

        const hits = Array.isArray(msg.hits) ? msg.hits : [];
        for (const h of hits.slice(0, w.pellets)) {
          if (!h || typeof h !== 'object') continue;
          const targetId = String((h as Record<string, unknown>).targetId || '');
          const headshot = Boolean((h as Record<string, unknown>).headshot);
          const victim = room.players.get(targetId);
          if (!victim || victim.id === player.id || !victim.alive || victim.team === player.team) continue;
          const dist = Math.hypot(
            player.pos.x - victim.pos.x,
            player.pos.y - victim.pos.y,
            player.pos.z - victim.pos.z,
          );
          if (dist > w.range + 6) continue;
          const falloff = w.category === 'shotgun' ? Math.max(0.25, 1 - dist / w.range) : Math.max(0.65, 1 - dist / (w.range * 1.6));
          const raw = w.damage * falloff * (headshot ? w.headshotMult : 1);
          applyDamage(room, player, victim, raw, w.name, headshot);
        }
        return;
      }

      if (type === 'loot:pickup' && room.phase === 'playing' && player.alive) {
        const lootId = String(msg.lootId || '');
        const item = room.loot.get(lootId);
        if (!item) return;
        room.loot.delete(lootId);

        if (item.kind === 'armor' && item.level && item.level > player.armorLevel) {
          player.armorLevel = item.level;
          player.maxArmor = ARMOR_LEVELS[item.level].maxArmor;
          player.armor = ARMOR_LEVELS[item.level].maxArmor;
        } else if (item.kind === 'helmet' && item.level && item.level > player.helmetLevel) {
          player.helmetLevel = item.level;
          player.helmetDurability = HELMET_LEVELS[item.level].maxDurability;
        } else if (item.kind === 'backpack' && item.level && item.level > player.backpackLevel) {
          player.backpackLevel = item.level;
        }

        send(ws, { type: 'loot:granted', item });
        broadcast(room, { type: 'loot:removed', lootId });
        return;
      }

      if (type === 'loot:drop' && room.phase === 'playing') {
        const raw = msg.item as Partial<LootItem> | undefined;
        if (!raw || !raw.kind || !raw.itemId || !raw.name) return;
        const id = `loot_d_${room.lootSeq++}`;
        const item: LootItem = {
          id,
          kind: raw.kind,
          itemId: String(raw.itemId),
          level: raw.level,
          amount: Math.max(1, Number(raw.amount) || 1),
          name: String(raw.name).slice(0, 40),
          nameAr: String(raw.nameAr || raw.name).slice(0, 48),
          rarity: raw.rarity || 'common',
          x: Math.max(-30, Math.min(30, player.pos.x + Math.sin(player.yaw) * 1.1)),
          y: Math.max(0, player.pos.y),
          z: Math.max(-22, Math.min(22, player.pos.z + Math.cos(player.yaw) * 1.1)),
        };
        room.loot.set(id, item);
        broadcast(room, { type: 'loot:spawned', item });
        return;
      }

      if (type === 'grenade:throw' && room.phase === 'playing' && player.alive) {
        const gid = msg.grenadeId as GrenadeId;
        if (gid !== 'frag' && gid !== 'smoke' && gid !== 'flash') return;
        const origin = msg.origin as { x: number; y: number; z: number };
        const vel = msg.vel as { x: number; y: number; z: number };
        if (!origin || !vel) return;
        broadcast(room, {
          type: 'grenade:thrown',
          throwerId: player.id,
          grenadeId: gid,
          origin,
          vel,
          id: `g_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        }, player.id);
        return;
      }

      if (type === 'grenade:explode' && room.phase === 'playing') {
        const gid = msg.grenadeId as GrenadeId;
        const pos = msg.pos as { x: number; y: number; z: number } | undefined;
        if (!pos) return;
        if (gid === 'frag') {
          for (const target of room.players.values()) {
            if (!target.alive) continue;
            if (target.id !== player.id && target.team === player.team) continue;
            const d = Math.hypot(target.pos.x - pos.x, target.pos.y + 0.9 - pos.y, target.pos.z - pos.z);
            if (d <= 9.5) {
              const dmg = Math.round((1 - d / 10.5) * 125);
              applyDamage(room, player, target, dmg, 'Frag Grenade', false);
            }
          }
        }
        return;
      }

      if (type === 'heal:apply' && room.phase === 'playing' && player.alive) {
        const hid = msg.healId as HealId;
        if (hid !== 'medkit' && hid !== 'bandage') return;
        const def = HEALS[hid];
        player.hp = Math.min(player.maxHp, player.hp + def.healAmount);
        send(ws, { type: 'combat:damaged', damage: 0, hp: player.hp, armor: player.armor, helmetLevel: player.helmetLevel, armorLevel: player.armorLevel, fromPos: null, headshot: false });
        broadcast(room, { type: 'player:stats', id: player.id, hp: player.hp, armor: player.armor, helmetLevel: player.helmetLevel, armorLevel: player.armorLevel });
      }
    });

    ws.on('close', () => {
      onlineByPlayerId.delete(playerId);
      onlineByCode.delete(identity.playerCode);
      leaveCurrentRoom(playerId);
    });
  });

  const isProd = process.env.NODE_ENV === 'production' || (fs.existsSync(path.join(__dirname, 'dist', 'index.html')) && process.env.npm_lifecycle_event === 'start');
  if (isProd) {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Warehouse Combat server running on http://0.0.0.0:${PORT}`);
  });
}

bootServer();

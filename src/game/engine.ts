import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  GRENADES,
  RARITIES,
  SCOPES,
  WEAPONS,
  type CameraMode,
  type CharacterId,
  type GameSettings,
  type GearLevel,
  type GrenadeId,
  type LootItem,
  type OutfitColors,
  type PlayerSummary,
  type ScopeId,
  type Stance,
  type TeamId,
  type WeaponId,
} from '../shared/gameData.ts';
import {
  MAP_HALF_D,
  MAP_HALF_W,
  WAREHOUSE_BOXES,
  getFloorHeightAt,
} from '../shared/warehouseMap.ts';
import { SoundEngine } from './audio.ts';
import {
  buildCharacterModel,
  buildLootMesh,
  buildWeaponMesh,
  type CharacterRig,
} from './models.ts';
import { createWarehouseTextures, type WarehouseTextures } from './textures.ts';
import { buildWarehouseScene, type ShootingTargetRef } from './warehouseBuilder.ts';

export type EngineMode = 'showcase' | 'playing';

export interface HudSnapshot {
  fps: number;
  stance: Stance;
  cameraMode: CameraMode;
  ads: boolean;
  activeScope: ScopeId;
  activeWeapon: WeaponId;
  reloading: boolean;
  reloadProgress: number;
  sprinting: boolean;
  nearbyLoot: LootItem | null;
  nearbyLootList: LootItem[];
  flashAlpha: number;
  hitMarker: { active: boolean; headshot: boolean; killed: boolean };
  damageFlash: number;
  playerPos: { x: number; y: number; z: number; yaw: number };
  otherPlayers: Array<{ id: string; x: number; z: number; alive: boolean; name: string; team: TeamId }>;
  lootDots: Array<{ x: number; z: number; color: string }>;
  pointerLocked: boolean;
  inSmoke: boolean;
}

export interface EngineCallbacks {
  onHudUpdate: (snap: HudSnapshot) => void;
  onShoot: (payload: {
    weaponId: WeaponId;
    origin: { x: number; y: number; z: number };
    dir: { x: number; y: number; z: number };
    hitPos: { x: number; y: number; z: number };
    hits: Array<{ targetId: string; headshot: boolean }>;
  }) => void;
  onReloadRequest: () => boolean; // returns true if reload started
  onReloadComplete: () => void;
  onConsumeBullet: () => boolean; // returns true if bullet fired
  onPickupLoot: (lootId: string) => void;
  onThrowGrenade: (gid: GrenadeId, origin: { x: number; y: number; z: number }, vel: { x: number; y: number; z: number }) => void;
  onGrenadeExplode: (gid: GrenadeId, pos: { x: number; y: number; z: number }) => void;
  onPlayerState: (state: {
    pos: { x: number; y: number; z: number };
    yaw: number;
    pitch: number;
    stance: Stance;
    moving: boolean;
    sprinting: boolean;
    ads: boolean;
    weaponId: WeaponId;
    weaponSkinId: string | null;
    secondaryWeaponId: WeaponId | null;
    secondaryWeaponSkinId: string | null;
    helmetSkinId: string | null;
    backpackSkinId: string | null;
    outfitSkinId: string | null;
    scopeId: ScopeId;
    helmetLevel: GearLevel;
    armorLevel: GearLevel;
    backpackLevel: GearLevel;
  }) => void;
  onSwitchWeaponSlot: (slot: 'primary' | 'secondary' | 'pistol') => void;
  onToggleInventory: () => void;
  onToggleMap?: () => void;
  onUseHeal: () => void;
  onPointerLockChange: (locked: boolean) => void;
  onContextLost: () => void;
}

interface RemoteActor {
  summary: PlayerSummary;
  rig: CharacterRig;
  targetPos: THREE.Vector3;
  targetYaw: number;
  targetPitch: number;
  deathTime: number;
  recoil: number;
  nameSprite: THREE.Sprite;
  teamRing: THREE.Mesh;
  lastTeam: TeamId;
  lastName: string;
}

interface ActiveGrenade {
  id: string;
  grenadeId: GrenadeId;
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  fuse: number;
  ownerIsLocal: boolean;
}

interface ParticleItem {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  grow?: number;
  gravity?: number;
}

interface TracerItem {
  line: THREE.Line;
  life: number;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _dir = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function drawNameTexture(text: string, team: TeamId): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = 'rgba(11, 14, 18, 0.78)';
  ctx.fillRect(14, 12, 228, 40);
  ctx.strokeStyle = team === 'red' ? '#ef4444' : '#38bdf8';
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 12, 228, 40);
  ctx.fillStyle = team === 'red' ? '#fecaca' : '#e0f2fe';
  ctx.font = 'bold 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 14), 128, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeNameSprite(text: string, team: TeamId = 'blue'): THREE.Sprite {
  const tex = drawNameTexture(text, team);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.65, 0.41, 1);
  sprite.renderOrder = 10;
  return sprite;
}

export class WarehouseEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  public audio = new SoundEngine();
  private isSoftwareGl = false;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private textures!: WarehouseTextures;
  private bulletBlockers: THREE.Object3D[] = [];
  private targets: ShootingTargetRef[] = [];
  private warehouseGroup!: THREE.Group;
  private lobbyStageGroup!: THREE.Group;
  private lobbyPedestalRing!: THREE.Mesh;
  private lobbyBgTex: THREE.Texture | null = null;
  private raycaster = new THREE.Raycaster();
  private pendingLootRemoval = new Map<string, { item: LootItem; group: THREE.Group; expiresAt: number }>();

  private mode: EngineMode = 'showcase';
  private settings: GameSettings;

  // Local player state
  private localPos = new THREE.Vector3(-12, 0, -6);
  private localVel = new THREE.Vector3();
  private yaw = 0;
  private pitch = 0;
  private targetYaw = 0;
  private targetPitch = 0;
  private snapCameraNext = true;
  private grounded = true;
  private stance: Stance = 'stand';
  private cameraMode: CameraMode = 'tps';
  private ads = false;
  private activeWeapon: WeaponId = 'm4a1';
  private secondaryWeaponId: WeaponId | null = null;
  private activeScope: ScopeId = 'red_dot';
  private equippedSkins: Partial<Record<WeaponId, string>> = {
    m870: 'm870_default',
    awm: 'awm_default',
    mp5: 'mp5_default',
  };
  private equippedHelmetSkin = 'helmet_default';
  private equippedBackpackSkin = 'backpack_black';
  private equippedOutfitSkin = 'char_tariq_base';
  private helmetLevel: GearLevel = 1;
  private armorLevel: GearLevel = 1;
  private backpackLevel: GearLevel = 1;
  private localChar: CharacterId = 'Tariq';
  private localOutfit: OutfitColors = { primary: '#3b3d40', secondary: '#2d4668', accent: '#1f2937' };
  private localTeam: TeamId = 'blue';
  private localAlive = true;
  private currentEyeH = 1.62;
  private recoilPitchRecover = 0;

  private shopPreview: {
    kind: 'weapon' | 'character';
    weaponId?: WeaponId;
    skinId?: string | null;
    helmetSkinId?: string | null;
    backpackSkinId?: string | null;
    outfitSkinId?: string | null;
    outfit?: OutfitColors;
    character?: CharacterId;
    focusBack?: boolean;
  } | null = null;
  private shopPreviewWeaponGroup = new THREE.Group();
  private shopPreviewWeaponMesh: THREE.Group | null = null;
  private shopPreviewWeaponKey = '';
  private shopPreviewAngle = 0.2;

  private localRig!: CharacterRig;
  private fpWeaponRoot = new THREE.Group();
  private fpWeaponMesh: THREE.Group | null = null;
  private fpRecoil = 0;
  private muzzleLight!: THREE.PointLight;
  private muzzleFlashMesh!: THREE.Mesh;
  private muzzleTimer = 0;

  // Combat & timers
  private fireCooldown = 0;
  private firingHeld = false;
  private reloading = false;
  private reloadTimer = 0;
  private reloadDuration = 2.0;
  private footstepTimer = 0;
  private netSyncTimer = 0;
  private hudSyncTimer = 0;
  private flashAlpha = 0;
  private damageFlash = 0;
  private hitMarkerTimer = 0;
  private hitMarkerHeadshot = false;
  private hitMarkerKilled = false;
  private deathTime = 0;
  private showcaseAngle = 0.6;
  private currentFov = 74;
  private pointerLocked = false;

  // Input state
  private keys = new Set<string>();
  private mobileMove = { x: 0, y: 0 };
  private mobileSprinting = false;

  // World entities
  private remotes = new Map<string, RemoteActor>();
  private lootMeshes = new Map<string, { item: LootItem; group: THREE.Group }>();
  private grenades: ActiveGrenade[] = [];
  private particles: ParticleItem[] = [];
  private tracers: TracerItem[] = [];
  private smokeZones: Array<{ pos: THREE.Vector3; radius: number; life: number }> = [];

  // Shared geometries & pooled materials for particles/FX (prevents GC & shader hitching)
  private sparkGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
  private smokeGeo = new THREE.SphereGeometry(0.65, 7, 6);
  private grenadeGeo = new THREE.SphereGeometry(0.11, 8, 8);
  private sparkMats = new Map<number, THREE.MeshBasicMaterial>();
  private smokeMats = new Map<number, THREE.MeshLambertMaterial>();
  private grenadeMats: Record<GrenadeId, THREE.MeshStandardMaterial> = {
    frag: new THREE.MeshStandardMaterial({ color: 0x3e523a, roughness: 0.45, metalness: 0.5 }),
    smoke: new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.45, metalness: 0.5 }),
    flash: new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.45, metalness: 0.5 }),
  };
  private tracerMat = new THREE.LineBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.85 });
  private keyLight!: THREE.DirectionalLight;

  // Loop
  private frameId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private fpsDisplay = 60;

  constructor(container: HTMLElement, settings: GameSettings, callbacks: EngineCallbacks) {
    this.container = container;
    this.settings = settings;
    this.callbacks = callbacks;
    this.cameraMode = settings.defaultCamera;
    this.isSoftwareGl = detectSoftwareGl();

    this.applyAudioSettings(settings);
    this.initScene();
    this.bindEvents();
    this.lastTime = performance.now();
    this.tick();
  }

  private initScene(): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setSize(w, h);
    this.applyGraphicsQuality();
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x161c24);
    this.scene.fog = new THREE.FogExp2(0x161c24, 0.011);

    // Zero-dependency procedural studio environment map for PBR metal/optics
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(74, w / h, 0.08, 180);
    this.scene.add(this.camera);

    // First-person weapon rig mounted to camera
    this.camera.add(this.fpWeaponRoot);
    this.muzzleLight = new THREE.PointLight(0xffb443, 0, 9);
    this.muzzleLight.position.set(0.22, -0.1, -0.95);
    this.camera.add(this.muzzleLight);

    this.muzzleFlashMesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.11, 0),
      new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.9 }),
    );
    this.muzzleFlashMesh.position.set(0.22, -0.12, -0.95);
    this.muzzleFlashMesh.visible = false;
    this.camera.add(this.muzzleFlashMesh);

    // Realistic lighting rig: HemisphereLight + DirectionalLight key/fill with THREE.SRGBColorSpace output
    const hemi = new THREE.HemisphereLight(0xdceeff, 0x52483d, 1.38);
    hemi.position.set(0, 14, 0);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4de, 1.85);
    key.position.set(16, 20, 14);
    const useShadows = !this.isSoftwareGl && this.settings.shadowsEnabled && this.settings.graphicsQuality !== 'low';
    key.castShadow = useShadows;
    const shadowSize = this.settings.graphicsQuality === 'high' ? 1024 : 512;
    key.shadow.mapSize.set(shadowSize, shadowSize);
    key.shadow.camera.left = -36;
    key.shadow.camera.right = 36;
    key.shadow.camera.top = 28;
    key.shadow.camera.bottom = -28;
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 65;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.025;
    this.keyLight = key;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0x93c5fd, 0.85);
    fill.position.set(-18, 12, -16);
    this.scene.add(fill);

    // Build textures & warehouse
    this.textures = createWarehouseTextures(this.renderer.capabilities.getMaxAnisotropy());
    const built = buildWarehouseScene(this.textures, !this.isSoftwareGl && this.settings.shadowsEnabled);
    this.warehouseGroup = built.group;
    this.scene.add(this.warehouseGroup);
    this.bulletBlockers = built.bulletBlockers;
    this.targets = built.targets;

    // Build dedicated Sci-Fi Snowy Mountain Hangar Lobby Stage
    this.lobbyStageGroup = this.buildLobbyStage();
    this.lobbyStageGroup.visible = this.mode === 'showcase';
    this.warehouseGroup.visible = this.mode === 'playing';
    this.scene.add(this.lobbyStageGroup);

    // Build local player rig (visible in showcase and TPS)
    this.localRig = buildCharacterModel(this.localChar, this.localOutfit, 'local');
    this.scene.add(this.localRig.root);
    this.rebuildFpWeapon();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private updateLobbyBgCover(): void {
    const tex = this.lobbyBgTex;
    if (!tex || !tex.image) return;
    const img = tex.image as HTMLImageElement;
    if (!img.width || !img.height) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const screenAspect = w / Math.max(1, h);
    const imgAspect = img.width / img.height;
    if (screenAspect > imgAspect) {
      const sy = imgAspect / screenAspect;
      tex.repeat.set(1, sy);
      tex.offset.set(0, (1 - sy) * 0.5);
    } else {
      const sx = screenAspect / imgAspect;
      tex.repeat.set(sx, 1);
      tex.offset.set((1 - sx) * 0.5, 0);
    }
    tex.needsUpdate = true;
  }

  private buildLobbyStage(): THREE.Group {
    const g = new THREE.Group();

    // Load exact user-supplied futuristic snowy Alpine hangar photograph
    const loader = new THREE.TextureLoader();
    const tex = loader.load('/assets/aistudio/image_27007098_48c5d2e1.jpg', () => {
      this.updateLobbyBgCover();
      if (this.mode === 'showcase') {
        this.scene.background = tex;
      }
    });
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.lobbyBgTex = tex;

    // Transparent shadow-receiving ground plane so the soldier casts a realistic grounded shadow on the circular emblem floor
    const shadowFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.ShadowMaterial({ opacity: 0.48 }),
    );
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.set(0, 0.0, 4.5);
    shadowFloor.receiveShadow = true;
    g.add(shadowFloor);

    // Subtle glowing amber floor ring hugging the soldier's stance on the hangar emblem
    const glowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.72, 48),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.42 }),
    );
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.set(0, 0.008, 4.5);
    this.lobbyPedestalRing = glowRing;
    g.add(glowRing);

    return g;
  }

  private applyGraphicsQuality(): void {
    const q = this.settings.graphicsQuality;
    if (this.isSoftwareGl) {
      this.renderer.setPixelRatio(1);
      this.renderer.shadowMap.enabled = false;
      return;
    }
    const maxPr = q === 'low' ? 1 : q === 'medium' ? Math.min(1.25, window.devicePixelRatio) : Math.min(1.5, window.devicePixelRatio);
    this.renderer.setPixelRatio(maxPr);
    const shadowsOn = this.settings.shadowsEnabled && q !== 'low';
    this.renderer.shadowMap.enabled = shadowsOn;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (this.keyLight) {
      this.keyLight.castShadow = shadowsOn;
    }
  }

  private applyAudioSettings(s: GameSettings): void {
    this.audio.masterVolume = s.masterVolume;
    this.audio.sfxVolume = s.sfxVolume;
    this.audio.setMuted(s.muted);
  }

  public updateSettings(s: GameSettings): void {
    this.settings = s;
    this.applyAudioSettings(s);
    this.applyGraphicsQuality();
    if (this.mode === 'showcase') {
      this.cameraMode = s.defaultCamera;
    }
  }

  public setMode(mode: EngineMode): void {
    this.mode = mode;
    if (this.warehouseGroup) this.warehouseGroup.visible = mode === 'playing';
    if (this.lobbyStageGroup) this.lobbyStageGroup.visible = mode === 'showcase';
    if (this.scene?.fog instanceof THREE.FogExp2) {
      this.scene.fog.density = mode === 'showcase' ? 0.0 : 0.011;
    }
    if (mode === 'showcase') {
      if (this.lobbyBgTex) {
        this.updateLobbyBgCover();
        this.scene.background = this.lobbyBgTex;
      }
      this.ads = false;
      this.firingHeld = false;
      this.keys.clear();
      this.exitPointerLock();
      this.localRig.root.visible = true;
      this.localRig.setGear(0, 0, 0);
      this.localRig.setShowcaseMode(true, false);
      this.fpWeaponRoot.visible = false;
      for (const actor of this.remotes.values()) {
        actor.rig.setGear(0, 0, 0);
        actor.rig.setShowcaseMode(true, false);
      }
    } else {
      this.scene.background = new THREE.Color(0x161c24);
      this.cameraMode = this.settings.defaultCamera;
      this.fpWeaponRoot.visible = this.cameraMode === 'fps';
      this.localRig.root.visible = this.cameraMode === 'tps';
      this.localRig.setGear(this.helmetLevel, this.armorLevel, this.backpackLevel);
      this.localRig.setShowcaseMode(false, false);
      for (const actor of this.remotes.values()) {
        actor.rig.setGear(actor.summary.helmetLevel, actor.summary.armorLevel, actor.summary.backpackLevel);
        actor.rig.setShowcaseMode(false, false);
      }
      this.camera.up.set(0, 1, 0);
      this.camera.rotation.order = 'YXZ';
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
      this.snapCameraNext = true;
    }
    this.emitHudNow();
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
    if (this.mode === 'playing') {
      this.fpWeaponRoot.visible = mode === 'fps';
      this.localRig.root.visible = mode === 'tps';
      this.snapCameraNext = true;
    }
  }

  public setLocalAppearance(char: CharacterId, outfit: OutfitColors, outfitSkinId?: string | null): void {
    const changedChar = char !== this.localChar;
    this.localChar = char;
    this.localOutfit = outfit;
    if (outfitSkinId !== undefined && outfitSkinId !== null) {
      this.equippedOutfitSkin = outfitSkinId;
    }
    if (changedChar) {
      const pos = this.localRig.root.position.clone();
      const rotY = this.localRig.root.rotation.y;
      this.scene.remove(this.localRig.root);
      this.localRig = buildCharacterModel(char, outfit, 'local');
      this.localRig.root.position.copy(pos);
      this.localRig.root.rotation.y = rotY;
      this.localRig.setOutfitSkin(this.equippedOutfitSkin);
      this.localRig.setGear(this.mode === 'playing' ? this.helmetLevel : 0, this.mode === 'playing' ? this.armorLevel : 0, this.mode === 'playing' ? this.backpackLevel : 0);
      this.localRig.setHelmetSkin(this.equippedHelmetSkin);
      this.localRig.setBackpackSkin(this.equippedBackpackSkin);
      this.localRig.setWeapon(this.activeWeapon, this.activeScope, this.equippedSkins[this.activeWeapon] ?? null);
      this.localRig.setSecondaryWeapon(this.secondaryWeaponId, this.secondaryWeaponId ? (this.equippedSkins[this.secondaryWeaponId] ?? null) : null);
      this.localRig.setShowcaseMode(this.mode === 'showcase', Boolean(this.shopPreview?.focusBack || this.shopPreview?.helmetSkinId));
      this.scene.add(this.localRig.root);
    } else {
      this.localRig.setOutfitSkin(this.equippedOutfitSkin);
      this.localRig.setOutfit(outfit);
      if (this.mode !== 'playing' && !this.shopPreview) {
        this.localRig.setGear(0, 0, 0);
      }
    }
  }

  public setEquippedGearSkins(helmetSkinId?: string | null, backpackSkinId?: string | null, outfitSkinId?: string | null): void {
    this.equippedHelmetSkin = helmetSkinId || 'helmet_default';
    this.equippedBackpackSkin = backpackSkinId || 'backpack_black';
    if (outfitSkinId) this.equippedOutfitSkin = outfitSkinId;
    if (!this.shopPreview) {
      this.localRig.setOutfitSkin(this.equippedOutfitSkin);
      this.localRig.setHelmetSkin(this.equippedHelmetSkin);
      this.localRig.setBackpackSkin(this.equippedBackpackSkin);
    }
  }

  public setShopPreview(
    preview: {
      kind: 'weapon' | 'character';
      weaponId?: WeaponId;
      skinId?: string | null;
      helmetSkinId?: string | null;
      backpackSkinId?: string | null;
      outfitSkinId?: string | null;
      outfit?: OutfitColors;
      character?: CharacterId;
      focusBack?: boolean;
    } | null,
  ): void {
    const hadPreview = Boolean(this.shopPreview);
    this.shopPreview = preview;
    if (!this.shopPreviewWeaponGroup.parent) {
      this.scene.add(this.shopPreviewWeaponGroup);
    }
    if (!preview) {
      this.shopPreviewWeaponGroup.visible = false;
      if (hadPreview) {
        this.localRig.setOutfitSkin(this.equippedOutfitSkin);
        this.localRig.setOutfit(this.localOutfit);
        this.localRig.setGear(this.mode === 'playing' ? this.helmetLevel : 0, this.mode === 'playing' ? this.armorLevel : 0, this.mode === 'playing' ? this.backpackLevel : 0);
        this.localRig.setHelmetSkin(this.equippedHelmetSkin);
        this.localRig.setBackpackSkin(this.equippedBackpackSkin);
        this.localRig.setWeapon(this.activeWeapon, this.activeScope, this.equippedSkins[this.activeWeapon] ?? null);
        this.localRig.root.visible = this.mode === 'showcase' || this.cameraMode === 'tps';
      }
      return;
    }

    if (preview.kind === 'weapon' && preview.weaponId) {
      const key = `${preview.weaponId}:${preview.skinId ?? 'default'}`;
      if (key !== this.shopPreviewWeaponKey) {
        this.shopPreviewWeaponKey = key;
        if (this.shopPreviewWeaponMesh) {
          this.shopPreviewWeaponGroup.remove(this.shopPreviewWeaponMesh);
        }
        const mesh = buildWeaponMesh(preview.weaponId, preview.weaponId === 'awm' ? 'sniper' : 'iron', preview.skinId ?? null);
        const scale = preview.weaponId === 'glock17' || preview.weaponId === 'deagle'
          ? 4.4
          : preview.weaponId === 'awm'
            ? 2.15
            : preview.weaponId === 'mp5'
              ? 2.7
              : 2.45;
        mesh.scale.setScalar(scale);
        this.shopPreviewWeaponMesh = mesh;
        this.shopPreviewWeaponGroup.add(mesh);
      }
      this.shopPreviewWeaponGroup.visible = true;
      this.localRig.root.visible = false;
    } else if (preview.kind === 'character') {
      this.shopPreviewWeaponGroup.visible = false;
      this.localRig.root.visible = true;
      this.localRig.setOutfitSkin(preview.outfitSkinId ?? this.equippedOutfitSkin);
      this.localRig.setOutfit(preview.outfit ?? this.localOutfit);
      this.localRig.setGear(
        preview.helmetSkinId ? 2 : 0,
        0,
        preview.backpackSkinId ? 3 : 0,
      );
      this.localRig.setHelmetSkin(preview.helmetSkinId ?? this.equippedHelmetSkin);
      this.localRig.setBackpackSkin(preview.backpackSkinId ?? this.equippedBackpackSkin);
      if (preview.weaponId) {
        this.localRig.setWeapon(preview.weaponId, preview.weaponId === 'awm' ? 'sniper' : 'iron', preview.skinId ?? null);
      }
    }
  }

  public setEquippedSkins(skins: Partial<Record<WeaponId, string>>): void {
    this.equippedSkins = { ...skins };
    this.localRig.setWeapon(this.activeWeapon, this.activeScope, this.equippedSkins[this.activeWeapon] ?? null);
    this.localRig.setSecondaryWeapon(
      this.secondaryWeaponId,
      this.secondaryWeaponId ? (this.equippedSkins[this.secondaryWeaponId] ?? null) : null,
    );
    this.rebuildFpWeapon();
  }

  public setLocalLoadout(
    weaponId: WeaponId,
    scopeId: ScopeId,
    helmet: GearLevel,
    armor: GearLevel,
    backpack: GearLevel,
    secondaryWeaponId: WeaponId | null = null,
    skins?: Partial<Record<WeaponId, string>>,
  ): void {
    if (skins) {
      this.equippedSkins = { ...skins };
    }
    const weaponChanged = weaponId !== this.activeWeapon || scopeId !== this.activeScope;
    this.activeWeapon = weaponId;
    this.secondaryWeaponId = secondaryWeaponId;
    this.activeScope = scopeId;
    this.helmetLevel = helmet;
    this.armorLevel = armor;
    this.backpackLevel = backpack;
    if (!this.shopPreview) {
      this.localRig.setGear(
        this.mode === 'playing' ? helmet : 0,
        this.mode === 'playing' ? armor : 0,
        this.mode === 'playing' ? backpack : 0,
      );
    }
    this.localRig.setWeapon(weaponId, scopeId, this.equippedSkins[weaponId] ?? null);
    this.localRig.setSecondaryWeapon(secondaryWeaponId, secondaryWeaponId ? (this.equippedSkins[secondaryWeaponId] ?? null) : null);
    if (weaponChanged || skins) {
      if (weaponChanged) {
        this.reloading = false;
        this.reloadTimer = 0;
      }
      this.rebuildFpWeapon();
    }
  }

  public setLocalSpawn(pos: { x: number; y: number; z: number }, yaw: number): void {
    this.localPos.set(pos.x, pos.y, pos.z);
    this.localVel.set(0, 0, 0);
    this.yaw = yaw;
    this.targetYaw = yaw;
    this.pitch = 0;
    this.targetPitch = 0;
    this.recoilPitchRecover = 0;
    this.currentEyeH = 1.62;
    this.camera.up.set(0, 1, 0);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.set(0, yaw, 0, 'YXZ');
    this.snapCameraNext = true;
    this.stance = 'stand';
    this.localAlive = true;
    this.deathTime = 0;
    this.ads = false;
    this.reloading = false;
  }

  public setLocalAlive(alive: boolean): void {
    if (this.localAlive && !alive) this.deathTime = 0;
    this.localAlive = alive;
    if (!alive) {
      this.ads = false;
      this.firingHeld = false;
    }
  }

  private rebuildFpWeapon(): void {
    if (this.fpWeaponMesh) {
      this.fpWeaponRoot.remove(this.fpWeaponMesh);
    }
    this.fpWeaponMesh = buildWeaponMesh(this.activeWeapon, this.activeScope, this.equippedSkins[this.activeWeapon] ?? null);
    this.fpWeaponRoot.add(this.fpWeaponMesh);
  }

  public toggleCameraMode(): void {
    this.cameraMode = this.cameraMode === 'fps' ? 'tps' : 'fps';
    this.snapCameraNext = true;
    this.fpWeaponRoot.visible = this.mode === 'playing' && this.cameraMode === 'fps';
    this.localRig.root.visible = this.mode === 'showcase' || this.cameraMode === 'tps';
    this.emitHudNow();
  }

  public setAds(on: boolean): void {
    if (!this.localAlive || this.mode !== 'playing') return;
    this.ads = on;
  }

  public toggleAds(): void {
    this.setAds(!this.ads);
  }

  public setFiring(on: boolean): void {
    this.audio.unlock();
    this.firingHeld = on;
    if (on && this.mode === 'playing' && this.localAlive) {
      this.tryShoot();
    }
  }

  public triggerJump(): void {
    if (this.mode !== 'playing' || !this.localAlive) return;
    if (this.stance !== 'stand') {
      this.stance = 'stand';
      return;
    }
    if (this.grounded) {
      this.localVel.y = 7.4;
      this.grounded = false;
    }
  }

  public cycleCrouch(): void {
    if (this.mode !== 'playing' || !this.localAlive) return;
    this.stance = this.stance === 'crouch' ? 'stand' : 'crouch';
  }

  public toggleProne(): void {
    if (this.mode !== 'playing' || !this.localAlive) return;
    this.stance = this.stance === 'prone' ? 'stand' : 'prone';
  }

  public triggerReload(): void {
    if (this.mode !== 'playing' || !this.localAlive || this.reloading) return;
    if (this.callbacks.onReloadRequest()) {
      this.reloading = true;
      this.reloadDuration = WEAPONS[this.activeWeapon].reloadTime;
      this.reloadTimer = 0;
      this.ads = false;
      this.audio.playReload();
    }
  }

  public triggerPickup(): void {
    const loot = this.findNearestLoot();
    if (loot) {
      this.triggerPickupById(loot.id);
    }
  }

  public triggerPickupById(lootId: string): void {
    const entry = this.lootMeshes.get(lootId);
    if (!entry) return;
    // Optimistically remove immediately so pickup feels instantaneous (no round-trip lag!)
    this.scene.remove(entry.group);
    this.lootMeshes.delete(lootId);
    this.pendingLootRemoval.set(lootId, { item: entry.item, group: entry.group, expiresAt: performance.now() + 2600 });
    this.audio.playPickup();
    this.emitHudNow();
    this.callbacks.onPickupLoot(lootId);
  }

  public throwGrenade(gid: GrenadeId): void {
    if (this.mode !== 'playing' || !this.localAlive) return;
    this.audio.unlock();
    const origin = this.camera.position.clone();
    this.camera.getWorldDirection(_dir);
    origin.addScaledVector(_dir, 0.7);
    const vel = _dir.clone().multiplyScalar(17.5);
    vel.y += 5.2;
    this.spawnGrenade(`g_loc_${Date.now()}`, gid, origin, vel, true);
    this.callbacks.onThrowGrenade(
      gid,
      { x: origin.x, y: origin.y, z: origin.z },
      { x: vel.x, y: vel.y, z: vel.z },
    );
  }

  public setMobileMove(x: number, y: number, sprinting: boolean): void {
    this.mobileMove.x = x;
    this.mobileMove.y = y;
    this.mobileSprinting = sprinting;
  }

  public applyLookDelta(dx: number, dy: number): void {
    if (this.mode !== 'playing') return;
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    const cdx = THREE.MathUtils.clamp(dx, -60, 60);
    const cdy = THREE.MathUtils.clamp(dy, -60, 60);
    const scopeMul = this.ads ? (this.settings.scopeSens[this.activeScope] ?? 0.7) * this.settings.adsSensitivity : 1.0;
    const sens = 0.0022 * this.settings.sensitivity * scopeMul;
    const invertY = this.settings.invertY ? -1 : 1;
    this.targetYaw -= cdx * sens;
    this.targetPitch = THREE.MathUtils.clamp(this.targetPitch - cdy * sens * invertY, -1.25, 1.25);
  }

  public requestPointerLock(): void {
    try {
      this.audio.unlock();
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // Ignore if blocked in sandbox
    }
  }

  public exitPointerLock(): void {
    try {
      if (document.pointerLockElement) document.exitPointerLock?.();
    } catch {
      // Ignore
    }
  }

  // Multiplayer entity sync (also displays squadmates in lobby showcase!)
  public syncRemotePlayers(players: PlayerSummary[], selfId: string | null): void {
    const seen = new Set<string>();
    for (const p of players) {
      if (p.id === selfId) {
        this.localTeam = p.team;
        continue;
      }
      seen.add(p.id);
      let actor = this.remotes.get(p.id);
      if (!actor) {
        const rig = buildCharacterModel(p.character, p.outfit, p.id);
        rig.root.position.set(p.pos.x, p.pos.y, p.pos.z);
        const sprite = makeNameSprite(p.name, p.team);
        sprite.position.set(0, 2.28, 0);
        rig.root.add(sprite);
        const ringGeo = new THREE.RingGeometry(0.46, 0.56, 24);
        const ringMat = new THREE.MeshBasicMaterial({
          color: p.team === 'red' ? 0xef4444 : 0x38bdf8,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.78,
        });
        const teamRing = new THREE.Mesh(ringGeo, ringMat);
        teamRing.rotation.x = -Math.PI / 2;
        teamRing.position.y = 0.03;
        rig.root.add(teamRing);
        this.scene.add(rig.root);
        actor = {
          summary: p,
          rig,
          targetPos: new THREE.Vector3(p.pos.x, p.pos.y, p.pos.z),
          targetYaw: p.yaw,
          targetPitch: p.pitch,
          deathTime: 0,
          recoil: 0,
          nameSprite: sprite,
          teamRing,
          lastTeam: p.team,
          lastName: p.name,
        };
        this.remotes.set(p.id, actor);
      } else {
        actor.summary = p;
        actor.targetPos.set(p.pos.x, p.pos.y, p.pos.z);
        actor.targetYaw = p.yaw;
        actor.targetPitch = p.pitch;
        actor.rig.setOutfit(p.outfit);
        if (actor.lastTeam !== p.team || actor.lastName !== p.name) {
          actor.lastTeam = p.team;
          actor.lastName = p.name;
          const oldMap = (actor.nameSprite.material as THREE.SpriteMaterial).map;
          oldMap?.dispose();
          (actor.nameSprite.material as THREE.SpriteMaterial).map = drawNameTexture(p.name, p.team);
          actor.nameSprite.material.needsUpdate = true;
          (actor.teamRing.material as THREE.MeshBasicMaterial).color.setHex(p.team === 'red' ? 0xef4444 : 0x38bdf8);
        }
      }
      actor.rig.setOutfitSkin(p.outfitSkinId ?? null);
      actor.rig.setGear(this.mode === 'playing' ? p.helmetLevel : 0, this.mode === 'playing' ? p.armorLevel : 0, this.mode === 'playing' ? p.backpackLevel : 0);
      actor.rig.setHelmetSkin(p.helmetSkinId ?? null);
      actor.rig.setBackpackSkin(p.backpackSkinId ?? null);
      actor.rig.setWeapon(p.weaponId, p.scopeId, p.weaponSkinId ?? null);
      actor.rig.setSecondaryWeapon(p.secondaryWeaponId ?? null, p.secondaryWeaponSkinId ?? null);
      actor.rig.setShowcaseMode(this.mode === 'showcase', false);
    }

    for (const [id, actor] of this.remotes.entries()) {
      if (!seen.has(id)) {
        this.scene.remove(actor.rig.root);
        this.remotes.delete(id);
      }
    }
  }

  public updateRemoteMove(data: {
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
    helmetSkinId?: string | null;
    backpackSkinId?: string | null;
    outfitSkinId?: string | null;
    scopeId: ScopeId;
    helmetLevel: GearLevel;
    armorLevel: GearLevel;
    backpackLevel: GearLevel;
    alive: boolean;
  }): void {
    const actor = this.remotes.get(data.id);
    if (!actor) return;
    actor.targetPos.set(data.pos.x, data.pos.y, data.pos.z);
    actor.targetYaw = data.yaw;
    actor.targetPitch = data.pitch;
    actor.summary.stance = data.stance;
    actor.summary.moving = data.moving;
    actor.summary.sprinting = data.sprinting;
    actor.summary.ads = data.ads;
    actor.summary.alive = data.alive;
    actor.rig.setWeapon(data.weaponId, data.scopeId, data.weaponSkinId ?? null);
    if (data.secondaryWeaponId !== undefined) {
      actor.rig.setSecondaryWeapon(data.secondaryWeaponId, data.secondaryWeaponSkinId ?? null);
    }
    if (data.helmetSkinId !== undefined) actor.rig.setHelmetSkin(data.helmetSkinId);
    if (data.backpackSkinId !== undefined) actor.rig.setBackpackSkin(data.backpackSkinId);
    if (data.outfitSkinId !== undefined) actor.rig.setOutfitSkin(data.outfitSkinId);
    actor.rig.setGear(data.helmetLevel, data.armorLevel, data.backpackLevel);
  }

  public onRemoteShot(shooterId: string, weaponId: WeaponId, origin: { x: number; y: number; z: number }, hitPos: { x: number; y: number; z: number }): void {
    const actor = this.remotes.get(shooterId);
    if (actor) actor.recoil = 1.0;
    const o = new THREE.Vector3(origin.x, origin.y, origin.z);
    const h = new THREE.Vector3(hitPos.x, hitPos.y, hitPos.z);
    const dist = o.distanceTo(this.localPos);
    this.audio.playGunshot(WEAPONS[weaponId].category, Math.max(0.12, 1 - dist / 65));
    this.spawnTracer(o, h);
    this.spawnSparks(h, 4, 0xfbbf24);
  }

  public onRemoteGrenade(id: string, gid: GrenadeId, origin: { x: number; y: number; z: number }, vel: { x: number; y: number; z: number }): void {
    this.spawnGrenade(id, gid, new THREE.Vector3(origin.x, origin.y, origin.z), new THREE.Vector3(vel.x, vel.y, vel.z), false);
  }

  public showHitConfirm(headshot: boolean, killed: boolean): void {
    this.hitMarkerTimer = killed ? 0.35 : 0.2;
    this.hitMarkerHeadshot = headshot;
    this.hitMarkerKilled = killed;
    this.audio.playHitmarker(headshot || killed);
  }

  public showDamageTaken(dmg: number): void {
    if (dmg > 0) {
      this.damageFlash = Math.min(1, this.damageFlash + 0.55);
      this.audio.playDamageTaken();
    }
  }

  // Loot sync
  public setAllLoot(items: LootItem[]): void {
    for (const entry of this.lootMeshes.values()) {
      this.scene.remove(entry.group);
    }
    this.lootMeshes.clear();
    for (const item of items) {
      this.addLootItem(item);
    }
  }

  public addLootItem(item: LootItem): void {
    if (this.lootMeshes.has(item.id)) return;
    const grp = buildLootMesh(item);
    grp.position.set(item.x, item.y, item.z);
    this.scene.add(grp);
    this.lootMeshes.set(item.id, { item, group: grp });
  }

  public removeLootItem(lootId: string): void {
    this.pendingLootRemoval.delete(lootId);
    const entry = this.lootMeshes.get(lootId);
    if (!entry) return;
    this.scene.remove(entry.group);
    this.lootMeshes.delete(lootId);
    this.emitHudNow();
  }

  private findNearbyLootList(): LootItem[] {
    if (this.mode !== 'playing' || !this.localAlive) return [];
    const found: Array<{ item: LootItem; d: number }> = [];
    for (const { item } of this.lootMeshes.values()) {
      const d = Math.hypot(item.x - this.localPos.x, item.z - this.localPos.z);
      const dy = Math.abs(item.y - this.localPos.y);
      if (d < 3.25 && dy < 1.9) {
        found.push({ item, d });
      }
    }
    found.sort((a, b) => a.d - b.d);
    return found.slice(0, 6).map((f) => f.item);
  }

  private findNearestLoot(): LootItem | null {
    return this.findNearbyLootList()[0] ?? null;
  }

  private spawnGrenade(id: string, gid: GrenadeId, origin: THREE.Vector3, vel: THREE.Vector3, ownerIsLocal: boolean): void {
    const mesh = new THREE.Mesh(this.grenadeGeo, this.grenadeMats[gid]);
    mesh.position.copy(origin);
    this.scene.add(mesh);
    this.grenades.push({
      id,
      grenadeId: gid,
      mesh,
      vel: vel.clone(),
      fuse: GRENADES[gid].fuse,
      ownerIsLocal,
    });
  }

  private detonateGrenade(g: ActiveGrenade): void {
    const pos = g.mesh.position.clone();
    this.scene.remove(g.mesh);

    if (g.grenadeId === 'frag') {
      this.audio.playExplosion();
      this.spawnSparks(pos, 22, 0xf97316, 12);
      this.spawnSmokePuffs(pos, 10, 0x374151, 2.2);
      if (g.ownerIsLocal) {
        this.callbacks.onGrenadeExplode('frag', { x: pos.x, y: pos.y, z: pos.z });
      }
      // Slight local camera shake
      const d = pos.distanceTo(this.localPos);
      if (d < 14) {
        this.damageFlash = Math.max(this.damageFlash, (1 - d / 14) * 0.45);
      }
    } else if (g.grenadeId === 'smoke') {
      this.audio.playSmokeHiss();
      this.spawnSmokePuffs(pos, 24, 0xd1d5db, 5.2, 11.0);
      this.smokeZones.push({ pos: pos.clone(), radius: 6.5, life: 11.5 });
    } else if (g.grenadeId === 'flash') {
      this.audio.playFlashBang();
      this.spawnSparks(pos, 14, 0xffffff, 9);
      const d = pos.distanceTo(this.camera.position);
      if (d < 15) {
        this.flashAlpha = Math.max(this.flashAlpha, Math.min(1, 1.15 - d / 15));
      }
    }
  }

  private getSparkMat(color: number): THREE.MeshBasicMaterial {
    let mat = this.sparkMats.get(color);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color });
      this.sparkMats.set(color, mat);
    }
    return mat;
  }

  private getSmokeMat(color: number): THREE.MeshLambertMaterial {
    let mat = this.smokeMats.get(color);
    if (!mat) {
      mat = new THREE.MeshLambertMaterial({
        color,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      });
      this.smokeMats.set(color, mat);
    }
    return mat;
  }

  private spawnSparks(pos: THREE.Vector3, count: number, color: number, speed = 6.5): void {
    if (this.particles.length > 64) return;
    const mat = this.getSparkMat(color);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.sparkGeo, mat);
      m.position.copy(pos);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * speed * 2,
          Math.random() * speed + 1.5,
          (Math.random() - 0.5) * speed * 2,
        ),
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        gravity: 16,
      });
    }
  }

  private spawnSmokePuffs(pos: THREE.Vector3, count: number, color: number, spread = 2.0, duration = 2.2): void {
    const mat = this.getSmokeMat(color);
    const maxCount = Math.min(count, Math.max(0, 84 - this.particles.length));
    for (let i = 0; i < maxCount; i++) {
      const m = new THREE.Mesh(this.smokeGeo, mat);
      m.position.set(
        pos.x + (Math.random() - 0.5) * spread,
        pos.y + 0.5 + Math.random() * spread * 0.5,
        pos.z + (Math.random() - 0.5) * spread,
      );
      m.scale.setScalar(0.85 + Math.random() * 1.25);
      this.scene.add(m);
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.35 + Math.random() * 0.4, (Math.random() - 0.5) * 0.8),
        life: duration * (0.75 + Math.random() * 0.45),
        maxLife: duration,
        grow: 0.55,
        gravity: -0.05,
      });
    }
  }

  private spawnTracer(start: THREE.Vector3, end: THREE.Vector3): void {
    const geo = new THREE.BufferGeometry().setFromPoints([start.clone(), end.clone()]);
    const line = new THREE.Line(geo, this.tracerMat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0.07 });
  }

  private tryShoot(): void {
    if (this.fireCooldown > 0 || this.reloading || !this.localAlive) return;
    const def = WEAPONS[this.activeWeapon];
    if (!this.callbacks.onConsumeBullet()) {
      this.triggerReload();
      return;
    }

    this.fireCooldown = 1 / def.fireRate;
    this.fpRecoil = Math.min(1.5, this.fpRecoil + 0.9);
    this.muzzleTimer = 0.055;
    this.muzzleLight.intensity = 14;
    this.muzzleFlashMesh.visible = true;
    this.muzzleFlashMesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);

    this.audio.playGunshot(def.category, 1.0);

    // Build raycast targets list: remote hitboxes + world blockers + range targets
    const remoteBoxes: THREE.Object3D[] = [];
    for (const actor of this.remotes.values()) {
      if (!actor.summary.alive) continue;
      remoteBoxes.push(actor.rig.headHitbox, actor.rig.bodyHitbox);
    }
    const rangeMeshes = this.targets.map((t) => t.hitMesh);
    const allTargets = [...remoteBoxes, ...rangeMeshes, ...this.bulletBlockers];

    const origin = this.camera.position.clone();
    this.camera.getWorldDirection(_dir);
    const hits: Array<{ targetId: string; headshot: boolean }> = [];
    let mainHitPos = origin.clone().addScaledVector(_dir, def.range);

    for (let p = 0; p < def.pellets; p++) {
      const spreadAmt = this.ads ? def.adsSpread : def.spread;
      const d = _dir.clone();
      d.x += (Math.random() - 0.5) * spreadAmt;
      d.y += (Math.random() - 0.5) * spreadAmt;
      d.z += (Math.random() - 0.5) * spreadAmt;
      d.normalize();

      this.raycaster.set(origin, d);
      this.raycaster.far = def.range;
      const res = this.raycaster.intersectObjects(allTargets, false);
      if (res.length > 0) {
        const hit = res[0];
        if (p === 0) mainHitPos = hit.point.clone();
        const ud = hit.object.userData;
        if (ud?.targetPlayerId) {
          hits.push({ targetId: String(ud.targetPlayerId), headshot: ud.hitbox === 'head' });
          this.spawnSparks(hit.point, 5, ud.hitbox === 'head' ? 0xef4444 : 0xfbbf24);
        } else if (ud?.isRangeTarget) {
          const tRef = this.targets.find((t) => t.id === ud.targetId);
          if (tRef) tRef.hitTimer = 0.55;
          this.audio.playTargetPing();
          this.showHitConfirm(false, false);
          this.spawnSparks(hit.point, 6, 0x38bdf8);
        } else {
          this.spawnSparks(hit.point, 4, 0xd1d5db, 4);
        }
        this.spawnTracer(origin.clone().addScaledVector(d, 1.0), hit.point);
      } else {
        this.spawnTracer(origin.clone().addScaledVector(d, 1.0), origin.clone().addScaledVector(d, Math.min(60, def.range)));
      }
    }

    // Apply controlled recoil with reduced ADS climb and smooth automatic recovery
    const pitchKick = def.recoilPitch * (this.ads ? 0.22 : 0.72);
    this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + pitchKick, -1.25, 1.25);
    this.recoilPitchRecover = Math.min(0.14, this.recoilPitchRecover + pitchKick * 0.72);
    this.targetYaw += (Math.random() - 0.5) * def.recoilYaw * (this.ads ? 0.35 : 0.85);

    this.callbacks.onShoot({
      weaponId: this.activeWeapon,
      origin: { x: origin.x, y: origin.y, z: origin.z },
      dir: { x: _dir.x, y: _dir.y, z: _dir.z },
      hitPos: { x: mainHitPos.x, y: mainHitPos.y, z: mainHitPos.z },
      hits,
    });
  }

  private resolveHorizontalCollisions(pos: THREE.Vector3): void {
    const r = 0.42;
    const playerH = this.stance === 'prone' ? 0.6 : this.stance === 'crouch' ? 1.25 : 1.75;

    for (const b of WAREHOUSE_BOXES) {
      if (b.y > pos.y + playerH - 0.1 || b.y + b.h < pos.y + 0.35) continue;
      const minX = b.x - b.w / 2 - r;
      const maxX = b.x + b.w / 2 + r;
      const minZ = b.z - b.d / 2 - r;
      const maxZ = b.z + b.d / 2 + r;

      if (pos.x > minX && pos.x < maxX && pos.z > minZ && pos.z < maxZ) {
        const dxL = pos.x - minX;
        const dxR = maxX - pos.x;
        const dzN = pos.z - minZ;
        const dzS = maxZ - pos.z;
        const m = Math.min(dxL, dxR, dzN, dzS);
        if (m === dxL) pos.x = minX;
        else if (m === dxR) pos.x = maxX;
        else if (m === dzN) pos.z = minZ;
        else pos.z = maxZ;
      }
    }

    pos.x = THREE.MathUtils.clamp(pos.x, -MAP_HALF_W + r, MAP_HALF_W - r);
    pos.z = THREE.MathUtils.clamp(pos.z, -MAP_HALF_D + r, MAP_HALF_D - r);
  }

  private applyAdsAimAssist(dt: number): void {
    if (!this.ads || !this.localAlive || this.mode !== 'playing') return;
    const origin = this.camera.position;
    this.camera.getWorldDirection(_dir);
    const maxDist = Math.min(WEAPONS[this.activeWeapon].range, 65);
    const maxConeRad = 0.135; // ~7.7 deg gentle assist cone

    let bestAngle = maxConeRad;
    let bestYaw = 0;
    let bestPitch = 0;
    let found = false;

    for (const actor of this.remotes.values()) {
      if (!actor.summary.alive || actor.summary.team === this.localTeam) continue;
      const chestY = actor.summary.stance === 'prone' ? 0.26 : actor.summary.stance === 'crouch' ? 0.82 : 1.32;
      _v2.set(actor.rig.root.position.x, actor.rig.root.position.y + chestY, actor.rig.root.position.z);
      _v1.copy(_v2).sub(origin);
      const dist = _v1.length();
      if (dist < 1.1 || dist > maxDist) continue;
      _v1.divideScalar(dist);
      const dot = THREE.MathUtils.clamp(_dir.dot(_v1), -1, 1);
      const ang = Math.acos(dot);
      if (ang >= bestAngle) continue;

      // Ensure enemy chest is not occluded behind walls or crates
      this.raycaster.set(origin, _v1);
      this.raycaster.far = dist - 0.35;
      if (this.raycaster.intersectObjects(this.bulletBlockers, false).length > 0) continue;

      bestAngle = ang;
      bestYaw = Math.atan2(-_v1.x, -_v1.z);
      bestPitch = Math.asin(THREE.MathUtils.clamp(_v1.y, -0.95, 0.95));
      found = true;
    }

    if (!found) return;
    const yawDiff = Math.atan2(Math.sin(bestYaw - this.targetYaw), Math.cos(bestYaw - this.targetYaw));
    const pitchDiff = bestPitch - this.targetPitch;
    const blend = Math.min(0.28, 3.8 * dt * (1 - bestAngle / maxConeRad));
    this.targetYaw += yawDiff * blend;
    this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + pitchDiff * blend, -1.25, 1.25);
  }

  private updatePlayer(dt: number): void {
    if (!this.localAlive) {
      this.deathTime += dt;
      this.localRig.root.position.copy(this.localPos);
      this.localRig.root.rotation.y = this.yaw + Math.PI;
      this.localRig.root.visible = true;
      this.fpWeaponRoot.visible = false;
      this.localRig.animate(dt, this.elapsed, {
        moving: false,
        sprinting: false,
        stance: this.stance,
        pitch: this.pitch,
        alive: false,
        recoil: 0,
        deathTime: this.deathTime,
        grounded: this.grounded,
      });
      // Elevated death camera
      this.camera.up.set(0, 1, 0);
      this.camera.position.lerp(_v1.set(this.localPos.x + 2.8, this.localPos.y + 3.2, this.localPos.z + 2.8), dt * 3);
      this.camera.lookAt(this.localPos.x, this.localPos.y + 0.5, this.localPos.z);
      return;
    }

    // Input direction
    let fwd = 0;
    let strafe = 0;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) fwd += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) fwd -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) strafe += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) strafe -= 1;

    if (Math.abs(this.mobileMove.x) > 0.05 || Math.abs(this.mobileMove.y) > 0.05) {
      strafe += this.mobileMove.x;
      fwd += this.mobileMove.y;
    }

    const moving = Math.hypot(fwd, strafe) > 0.05;
    const sprinting = moving && !this.ads && this.stance === 'stand' && (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.mobileSprinting);
    const wDef = WEAPONS[this.activeWeapon];
    const baseSpeed = this.stance === 'prone' ? 1.85 : this.stance === 'crouch' ? 3.55 : sprinting ? 8.2 : 5.7;
    const speed = baseSpeed * wDef.moveSpeedMult * (this.ads ? 0.62 : 1.0);

    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    _v1.set(-sinY * fwd + cosY * strafe, 0, -cosY * fwd - sinY * strafe);
    if (_v1.lengthSq() > 1) _v1.normalize();

    this.localPos.x += _v1.x * speed * dt;
    this.localPos.z += _v1.z * speed * dt;
    this.resolveHorizontalCollisions(this.localPos);

    // Gravity & ramp/mezzanine height
    this.localVel.y -= 20.5 * dt;
    this.localPos.y += this.localVel.y * dt;
    const floorH = getFloorHeightAt(this.localPos.x, this.localPos.z, this.localPos.y);
    if (this.localPos.y <= floorH) {
      this.localPos.y = floorH;
      this.localVel.y = 0;
      this.grounded = true;
    } else if (this.localPos.y - floorH < 0.25 && this.localVel.y <= 0) {
      this.localPos.y = floorH;
      this.localVel.y = 0;
      this.grounded = true;
    }

    // Footsteps audio
    if (moving && this.grounded) {
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0) {
        this.audio.playFootstep(sprinting);
        this.footstepTimer = sprinting ? 0.29 : this.stance === 'crouch' ? 0.56 : 0.43;
      }
    }

    // Auto fire
    if (this.fireCooldown > 0) this.fireCooldown -= dt;
    if (this.firingHeld && WEAPONS[this.activeWeapon].auto) {
      this.tryShoot();
    }

    // Reload timer
    if (this.reloading) {
      this.reloadTimer += dt;
      if (this.reloadTimer >= this.reloadDuration) {
        this.reloading = false;
        this.reloadTimer = 0;
        this.callbacks.onReloadComplete();
      }
    }

    // Soft ADS aim assist & smooth vertical recoil recovery
    this.applyAdsAimAssist(dt);
    if (this.recoilPitchRecover > 0.0004 && (!this.firingHeld || this.fireCooldown > 0.015 || !WEAPONS[this.activeWeapon].auto)) {
      const recStep = this.recoilPitchRecover * (1 - Math.exp(-7.5 * dt));
      this.targetPitch = THREE.MathUtils.clamp(this.targetPitch - recStep, -1.25, 1.25);
      this.recoilPitchRecover -= recStep;
    }

    // Update camera FOV (real scope zoom!)
    const targetFov = this.ads ? SCOPES[this.activeScope].fov : sprinting ? 80 : 74;
    this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 16, dt);
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // Smoothly damp yaw/pitch and crouch/prone eye height for fluid movement
    this.yaw = THREE.MathUtils.damp(this.yaw, this.targetYaw, 38, dt);
    this.pitch = THREE.MathUtils.damp(this.pitch, this.targetPitch, 38, dt);

    const targetEyeH = this.stance === 'prone' ? 0.44 : this.stance === 'crouch' ? 1.08 : 1.62;
    this.currentEyeH = THREE.MathUtils.damp(this.currentEyeH, targetEyeH, 13, dt);
    const headPos = _v2.set(this.localPos.x, this.localPos.y + this.currentEyeH, this.localPos.z);

    // Keep camera strictly level (zero roll Z) on both FPS & TPS
    this.camera.up.set(0, 1, 0);
    this.camera.rotation.order = 'YXZ';

    // Camera FPS vs TPS (with wall collision raycast!)
    if (this.cameraMode === 'fps') {
      const bob = moving && this.grounded ? Math.sin(this.elapsed * (sprinting ? 13 : 9)) * 0.028 : 0;
      this.camera.position.set(headPos.x, headPos.y + bob, headPos.z);
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
      this.localRig.root.visible = false;
      this.fpWeaponRoot.visible = !(this.ads && (this.activeScope === 'x2' || this.activeScope === 'x4' || this.activeScope === 'sniper'));
      this.snapCameraNext = false;
    } else {
      const dist = this.ads ? 1.75 : 3.05;
      const rightOff = this.ads ? 0.45 : 0.56;
      const backX = Math.sin(this.yaw) * Math.cos(this.pitch) * dist + Math.cos(this.yaw) * rightOff;
      const backZ = Math.cos(this.yaw) * Math.cos(this.pitch) * dist - Math.sin(this.yaw) * rightOff;
      const backY = -Math.sin(this.pitch) * dist + 0.28;
      const desired = _v1.set(headPos.x + backX, Math.max(0.42, headPos.y + backY), headPos.z + backZ);
      desired.x = THREE.MathUtils.clamp(desired.x, -MAP_HALF_W + 0.45, MAP_HALF_W - 0.45);
      desired.z = THREE.MathUtils.clamp(desired.z, -MAP_HALF_D + 0.45, MAP_HALF_D - 0.45);

      // Raycast from head to desired camera position so camera never clips behind walls/racks
      const rayDir = _dir.copy(desired).sub(headPos);
      const maxLen = rayDir.length();
      if (maxLen > 0.1) {
        rayDir.divideScalar(maxLen);
        this.raycaster.set(headPos, rayDir);
        this.raycaster.far = maxLen;
        const hits = this.raycaster.intersectObjects(this.bulletBlockers, false);
        if (hits.length > 0 && hits[0].distance < maxLen) {
          desired.copy(headPos).addScaledVector(rayDir, Math.max(0.55, hits[0].distance - 0.25));
        }
      }

      if (this.snapCameraNext) {
        this.camera.position.copy(desired);
        this.snapCameraNext = false;
      } else {
        this.camera.position.lerp(desired, 1 - Math.exp(-28 * dt));
      }
      this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
      this.localRig.root.visible = true;
      this.fpWeaponRoot.visible = false;
    }

    // First-person weapon sway, ADS positioning & reload dip
    this.fpRecoil = THREE.MathUtils.damp(this.fpRecoil, 0, 14, dt);
    const targetWx = this.ads ? 0 : 0.24;
    const targetWy = this.ads ? -0.135 : this.reloading ? -0.34 : -0.22;
    const targetWz = this.ads ? -0.34 : -0.44;
    this.fpWeaponRoot.position.x = THREE.MathUtils.damp(this.fpWeaponRoot.position.x, targetWx, 16, dt);
    this.fpWeaponRoot.position.y = THREE.MathUtils.damp(this.fpWeaponRoot.position.y, targetWy + (moving ? Math.sin(this.elapsed * 10) * 0.008 : 0), 16, dt);
    this.fpWeaponRoot.position.z = THREE.MathUtils.damp(this.fpWeaponRoot.position.z, targetWz + this.fpRecoil * 0.08, 18, dt);
    this.fpWeaponRoot.rotation.x = THREE.MathUtils.damp(this.fpWeaponRoot.rotation.x, this.reloading ? -0.55 : this.fpRecoil * 0.14, 14, dt);

    // Local body rig update (visible in TPS)
    this.localRig.root.position.copy(this.localPos);
    this.localRig.root.rotation.y = this.yaw + Math.PI;
    this.localRig.animate(dt, this.elapsed, {
      moving,
      sprinting,
      stance: this.stance,
      pitch: this.pitch,
      alive: true,
      recoil: this.fpRecoil,
      deathTime: 0,
      grounded: this.grounded,
    });

    // Throttled network sync (20Hz)
    this.netSyncTimer -= dt;
    if (this.netSyncTimer <= 0) {
      this.netSyncTimer = 0.05;
      this.callbacks.onPlayerState({
        pos: { x: this.localPos.x, y: this.localPos.y, z: this.localPos.z },
        yaw: this.yaw,
        pitch: this.pitch,
        stance: this.stance,
        moving,
        sprinting,
        ads: this.ads,
        weaponId: this.activeWeapon,
        weaponSkinId: this.equippedSkins[this.activeWeapon] ?? null,
        secondaryWeaponId: this.secondaryWeaponId,
        secondaryWeaponSkinId: this.secondaryWeaponId ? (this.equippedSkins[this.secondaryWeaponId] ?? null) : null,
        helmetSkinId: this.equippedHelmetSkin,
        backpackSkinId: this.equippedBackpackSkin,
        outfitSkinId: this.equippedOutfitSkin,
        scopeId: this.activeScope,
        helmetLevel: this.helmetLevel,
        armorLevel: this.armorLevel,
        backpackLevel: this.backpackLevel,
      });
    }
  }

  private updateShowcase(dt: number): void {
    // Live Shop 3D Weapon Showcase (matching PUBG Mobile Weapons tab!)
    if (this.shopPreview?.kind === 'weapon') {
      this.localRig.root.visible = false;
      for (const actor of this.remotes.values()) {
        actor.rig.root.visible = false;
      }
      this.shopPreviewAngle += dt * 0.48;
      const swayY = Math.PI / 2 + Math.sin(this.shopPreviewAngle) * 0.34;
      this.shopPreviewWeaponGroup.visible = true;
      this.shopPreviewWeaponGroup.position.set(-0.62, 1.38 + Math.sin(this.elapsed * 1.4) * 0.035, 4.5);
      this.shopPreviewWeaponGroup.rotation.set(0.06, swayY, 0.0);

      this.camera.up.set(0, 1, 0);
      this.camera.position.set(0.08, 1.5, 7.65);
      this.camera.lookAt(0.08, 1.34, 4.5);
      if (Math.abs(this.camera.fov - 46) > 0.2) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 46, 8, dt);
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    // Live Shop 3D Soldier / Gear Showcase
    if (this.shopPreview?.kind === 'character') {
      this.shopPreviewWeaponGroup.visible = false;
      this.localRig.root.visible = true;
      this.localRig.setShowcaseMode(true, false);
      for (const actor of this.remotes.values()) {
        actor.rig.root.visible = false;
      }
      const targetRot = this.shopPreview.focusBack ? Math.PI - 0.36 : Math.sin(this.elapsed * 0.65) * 0.14;
      this.localRig.root.position.set(-0.78, 0, 4.5);
      this.localRig.root.rotation.y = THREE.MathUtils.damp(this.localRig.root.rotation.y, targetRot, 7, dt);
      this.localRig.animate(dt, this.elapsed, {
        moving: false,
        sprinting: false,
        stance: 'stand',
        pitch: 0,
        alive: true,
        recoil: 0,
        deathTime: 0,
        grounded: true,
      });
      this.camera.up.set(0, 1, 0);
      this.camera.position.set(0.04, 1.38, 6.75);
      this.camera.lookAt(0.0, 1.02, 4.5);
      if (Math.abs(this.camera.fov - 44) > 0.2) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 44, 8, dt);
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    this.shopPreviewWeaponGroup.visible = false;
    const squadCount = Math.min(3, this.remotes.size);
    this.showcaseAngle += dt * 0.55;
    this.localRig.root.visible = true;
    this.localRig.setShowcaseMode(true, false);
    this.localRig.root.position.set(0, 0, 4.5);
    this.localRig.root.rotation.y = Math.sin(this.showcaseAngle * 0.7) * 0.16;
    this.localRig.animate(dt, this.elapsed, {
      moving: false,
      sprinting: false,
      stance: 'stand',
      pitch: 0,
      alive: true,
      recoil: 0,
      deathTime: 0,
      grounded: true,
    });

    // Place up to 3 invited squadmates right beside the local soldier on the hangar emblem!
    const squadSpots: Array<[number, number, number, number]> = [
      [-1.45, 0, 3.85, 0.22],
      [1.45, 0, 3.85, -0.22],
      [2.65, 0, 3.25, -0.35],
    ];
    let idx = 0;
    for (const actor of this.remotes.values()) {
      if (idx < 3) {
        const [sx, sy, sz, srot] = squadSpots[idx];
        actor.rig.root.visible = true;
        actor.rig.setShowcaseMode(true, false);
        actor.rig.root.position.set(sx, sy, sz);
        actor.rig.root.rotation.y = srot;
        actor.teamRing.visible = true;
        actor.nameSprite.visible = true;
        actor.rig.animate(dt, this.elapsed + idx * 1.1, {
          moving: false,
          sprinting: false,
          stance: 'stand',
          pitch: 0,
          alive: true,
          recoil: 0,
          deathTime: 0,
          grounded: true,
        });
      } else {
        actor.rig.root.visible = false;
      }
      idx += 1;
    }

    // Frame straight into the futuristic snowy Alpine hangar so feet land squarely on the circular floor emblem
    this.camera.up.set(0, 1, 0);
    this.camera.position.set(
      Math.sin(this.showcaseAngle * 0.3) * 0.1,
      squadCount > 0 ? 1.52 : 1.4,
      squadCount > 0 ? 8.3 : 6.45,
    );
    this.camera.lookAt(0, squadCount > 0 ? 1.04 : 1.0, 4.5);
    if (Math.abs(this.camera.fov - 44) > 0.2) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 44, 6, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private updateWorldFX(dt: number): void {
    // Muzzle flash decay
    if (this.muzzleTimer > 0) {
      this.muzzleTimer -= dt;
      if (this.muzzleTimer <= 0) {
        this.muzzleLight.intensity = 0;
        this.muzzleFlashMesh.visible = false;
      }
    }

    // Remote actors interpolation (skip overwriting positions during showcase)
    if (this.mode === 'playing') {
      for (const actor of this.remotes.values()) {
        actor.rig.root.position.lerp(actor.targetPos, 1 - Math.exp(-15 * dt));
        const desiredRotY = actor.targetYaw + Math.PI;
        const yawDelta = Math.atan2(
          Math.sin(desiredRotY - actor.rig.root.rotation.y),
          Math.cos(desiredRotY - actor.rig.root.rotation.y),
        );
        actor.rig.root.rotation.y += yawDelta * (1 - Math.exp(-16 * dt));
        actor.recoil = THREE.MathUtils.damp(actor.recoil, 0, 12, dt);
        if (!actor.summary.alive) actor.deathTime += dt;
        else actor.deathTime = 0;
        actor.rig.animate(dt, this.elapsed, {
          moving: actor.summary.moving,
          sprinting: actor.summary.sprinting,
          stance: actor.summary.stance,
          pitch: actor.targetPitch,
          alive: actor.summary.alive,
          recoil: actor.recoil,
          deathTime: actor.deathTime,
          grounded: true,
        });
      }
    }

    // Floating loot spin
    for (const entry of this.lootMeshes.values()) {
      const f = entry.group.getObjectByName('float');
      if (f) {
        f.rotation.y += dt * 1.4;
        f.position.y = 0.46 + Math.sin(this.elapsed * 2.6 + entry.item.x) * 0.08;
      }
    }

    // Shooting target wobble
    for (const t of this.targets) {
      if (t.hitTimer > 0) {
        t.hitTimer -= dt;
        t.mesh.rotation.x = Math.sin(t.hitTimer * 18) * 0.35 * (t.hitTimer / 0.55);
      } else {
        t.mesh.rotation.x = THREE.MathUtils.damp(t.mesh.rotation.x, 0, 12, dt);
      }
    }

    // Grenades physics
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.vel.y -= 18 * dt;
      g.mesh.position.addScaledVector(g.vel, dt);
      g.mesh.rotation.x += dt * 8;
      g.mesh.rotation.z += dt * 6;
      const fh = getFloorHeightAt(g.mesh.position.x, g.mesh.position.z, g.mesh.position.y);
      if (g.mesh.position.y < fh + 0.12) {
        g.mesh.position.y = fh + 0.12;
        g.vel.y = -g.vel.y * 0.48;
        g.vel.x *= 0.72;
        g.vel.z *= 0.72;
      }
      if (Math.abs(g.mesh.position.x) > MAP_HALF_W - 0.3) {
        g.vel.x = -g.vel.x * 0.6;
        g.mesh.position.x = Math.sign(g.mesh.position.x) * (MAP_HALF_W - 0.3);
      }
      if (Math.abs(g.mesh.position.z) > MAP_HALF_D - 0.3) {
        g.vel.z = -g.vel.z * 0.6;
        g.mesh.position.z = Math.sign(g.mesh.position.z) * (MAP_HALF_D - 0.3);
      }
      g.fuse -= dt;
      if (g.fuse <= 0) {
        this.detonateGrenade(g);
        this.grenades.splice(i, 1);
      }
    }

    // Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      if (p.gravity) p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.grow) {
        if (p.life / p.maxLife < 0.25) {
          p.mesh.scale.multiplyScalar(Math.max(0.2, 1 - dt * 2.2));
        } else {
          p.mesh.scale.addScalar(p.grow * dt);
        }
      }
    }

    // Tracers
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const tr = this.tracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        this.scene.remove(tr.line);
        tr.line.geometry.dispose();
        this.tracers.splice(i, 1);
      }
    }

    // Smoke zones
    for (let i = this.smokeZones.length - 1; i >= 0; i--) {
      this.smokeZones[i].life -= dt;
      if (this.smokeZones[i].life <= 0) this.smokeZones.splice(i, 1);
    }

    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 0.38);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 1.9);
    this.hitMarkerTimer = Math.max(0, this.hitMarkerTimer - dt);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    this.fpsAccum += dt;
    this.fpsFrames += 1;
    if (this.fpsAccum >= 0.5) {
      this.fpsDisplay = Math.round(this.fpsFrames / this.fpsAccum);
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    if (this.mode === 'showcase') {
      this.updateShowcase(dt);
    } else {
      this.updatePlayer(dt);
    }
    this.updateWorldFX(dt);

    if (this.lobbyPedestalRing && this.mode === 'showcase') {
      this.lobbyPedestalRing.rotation.z += dt * 0.25;
    }

    // Restore any optimistically removed loot if server didn't confirm within timeout
    if (this.pendingLootRemoval.size > 0) {
      const tNow = performance.now();
      for (const [id, entry] of this.pendingLootRemoval.entries()) {
        if (tNow >= entry.expiresAt) {
          this.pendingLootRemoval.delete(id);
          if (!this.lootMeshes.has(id)) {
            this.scene.add(entry.group);
            this.lootMeshes.set(id, { item: entry.item, group: entry.group });
          }
        }
      }
    }

    this.renderer.render(this.scene, this.camera);

    // Emit HUD state at ~16Hz when playing near loot (~10Hz otherwise) for crisp responsiveness
    this.hudSyncTimer -= dt;
    if (this.hudSyncTimer <= 0) {
      this.hudSyncTimer = this.mode === 'playing' ? 0.06 : 0.14;
      this.emitHudNow();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private emitHudNow(): void {
    if (!this.camera || !this.callbacks) return;
    const inSmoke = this.smokeZones.some((sz) => sz.pos.distanceTo(this.camera.position) < sz.radius);
    this.callbacks.onHudUpdate({
      fps: this.fpsDisplay,
      stance: this.stance,
      cameraMode: this.cameraMode,
      ads: this.ads,
      activeScope: this.activeScope,
      activeWeapon: this.activeWeapon,
      reloading: this.reloading,
      reloadProgress: this.reloading ? Math.min(1, this.reloadTimer / this.reloadDuration) : 0,
      sprinting: this.keys.has('ShiftLeft') || this.mobileSprinting,
      nearbyLoot: this.findNearestLoot(),
      nearbyLootList: this.findNearbyLootList(),
      flashAlpha: this.flashAlpha,
      hitMarker: { active: this.hitMarkerTimer > 0, headshot: this.hitMarkerHeadshot, killed: this.hitMarkerKilled },
      damageFlash: this.damageFlash,
      playerPos: { x: this.localPos.x, y: this.localPos.y, z: this.localPos.z, yaw: this.yaw },
      otherPlayers: Array.from(this.remotes.values()).map((r) => ({
        id: r.summary.id,
        x: r.rig.root.position.x,
        z: r.rig.root.position.z,
        alive: r.summary.alive,
        name: r.summary.name,
        team: r.summary.team,
      })),
      lootDots: Array.from(this.lootMeshes.values()).map((l) => ({
        x: l.item.x,
        z: l.item.z,
        color: RARITIES[l.item.rarity].color,
      })),
      pointerLocked: this.pointerLocked,
      inSmoke,
    });
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (this.mode !== 'playing') return;
    if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    this.keys.add(e.code);
    if (e.repeat) return;

    if (e.code === 'Space') this.triggerJump();
    else if (e.code === 'KeyC') this.cycleCrouch();
    else if (e.code === 'KeyZ') this.toggleProne();
    else if (e.code === 'KeyR') this.triggerReload();
    else if (e.code === 'KeyE' || e.code === 'KeyF') this.triggerPickup();
    else if (e.code === 'KeyV') this.toggleCameraMode();
    else if (e.code === 'Digit1') this.callbacks.onSwitchWeaponSlot('primary');
    else if (e.code === 'Digit2') this.callbacks.onSwitchWeaponSlot('secondary');
    else if (e.code === 'Digit3') this.callbacks.onSwitchWeaponSlot('pistol');
    else if (e.code === 'KeyH') this.callbacks.onUseHeal();
    else if (e.code === 'Tab' || e.code === 'KeyI') this.callbacks.onToggleInventory();
    else if (e.code === 'KeyM') this.callbacks.onToggleMap?.();
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.mode !== 'playing' || !this.pointerLocked) return;
    this.applyLookDelta(e.movementX, e.movementY);
  };

  private onMouseDown = (e: MouseEvent): void => {
    if (this.mode !== 'playing') return;
    if ((e.target as HTMLElement)?.closest('[data-ui="true"]')) return;
    this.audio.unlock();
    if (!this.pointerLocked && this.settings.controlMode !== 'mobile') {
      this.requestPointerLock();
    }
    if (e.button === 0) this.setFiring(true);
    if (e.button === 2) this.setAds(true);
  };

  private onMouseUp = (e: MouseEvent): void => {
    if (e.button === 0) this.setFiring(false);
    if (e.button === 2) this.setAds(false);
  };

  private onContextMenu = (e: MouseEvent): void => {
    if (this.mode === 'playing') e.preventDefault();
  };

  private onPointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.callbacks.onPointerLockChange(this.pointerLocked);
  };

  private onResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.updateLobbyBgCover();
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost();
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('contextmenu', this.onContextMenu);
    window.addEventListener('resize', this.onResize);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('contextmenu', this.onContextMenu);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.sparkGeo.dispose();
    this.smokeGeo.dispose();
    this.grenadeGeo.dispose();
    this.tracerMat.dispose();
    for (const m of this.sparkMats.values()) m.dispose();
    for (const m of this.smokeMats.values()) m.dispose();
    for (const m of Object.values(this.grenadeMats)) m.dispose();
    this.textures.dispose();
    this.renderer.dispose();
  }
}

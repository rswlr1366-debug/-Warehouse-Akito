import * as THREE from 'three';
import {
  CHARACTERS,
  RARITIES,
  WEAPONS,
  type CharacterId,
  type GearLevel,
  type LootItem,
  type OutfitColors,
  type ScopeId,
  type Stance,
  type WeaponId,
} from '../shared/gameData.ts';
import { getWeaponSkin, type WeaponSkinDef } from '../shared/weaponSkins.ts';
import { getBackpackSkin, getHelmetSkin } from '../shared/gearSkins.ts';
import { getCharacterOutfit } from '../shared/characterSkins.ts';
import { attachSoldierGltf, type SoldierActionName } from './soldierGltf.ts';

// Shared cached weapon skin textures (with optional border flood-fill alpha cleanup for non-alpha WebP)
const weaponSkinTexCache = new Map<string, THREE.Texture>();
const gearTexCache = new Map<string, THREE.Texture>();

interface CharacterCutoutEntry {
  fullTex: THREE.CanvasTexture;
  torsoTex: THREE.CanvasTexture;
  aspect: number;
  ready: boolean;
  listeners: Array<(entry: CharacterCutoutEntry) => void>;
}

const characterCutoutCache = new Map<string, CharacterCutoutEntry>();

function makeBlankTex(w = 2, h = 2): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/**
 * Loads an exact transparent RGBA character outfit PNG, trims excess empty border padding
 * so height/ground alignment is exact, and creates both the full-body cutout texture
 * and a cropped torso artwork texture for the articulated in-match 3D rig.
 */
function getCharacterCutout(url: string, onReady?: (entry: CharacterCutoutEntry) => void): CharacterCutoutEntry {
  const existing = characterCutoutCache.get(url);
  if (existing) {
    if (existing.ready && onReady) onReady(existing);
    else if (onReady) existing.listeners.push(onReady);
    return existing;
  }

  const entry: CharacterCutoutEntry = {
    fullTex: makeBlankTex(),
    torsoTex: makeBlankTex(),
    aspect: 0.44,
    ready: false,
    listeners: onReady ? [onReady] : [],
  };
  characterCutoutCache.set(url, entry);

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const iw = img.naturalWidth || img.width || 512;
      const ih = img.naturalHeight || img.height || 1024;
      const scale = Math.min(1, 768 / Math.max(iw, ih));
      const sw = Math.max(2, Math.round(iw * scale));
      const sh = Math.max(2, Math.round(ih * scale));

      const tmp = document.createElement('canvas');
      tmp.width = sw;
      tmp.height = sh;
      const tctx = tmp.getContext('2d', { willReadFrequently: true })!;
      tctx.drawImage(img, 0, 0, sw, sh);

      const data = tctx.getImageData(0, 0, sw, sh).data;
      let minX = sw;
      let minY = sh;
      let maxX = 0;
      let maxY = 0;
      let found = false;

      for (let y = 0; y < sh; y++) {
        const row = y * sw * 4;
        for (let x = 0; x < sw; x++) {
          if (data[row + x * 4 + 3] > 20) {
            found = true;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      if (!found) {
        minX = 0;
        minY = 0;
        maxX = sw - 1;
        maxY = sh - 1;
      }

      const cropW = Math.max(2, maxX - minX + 1);
      const cropH = Math.max(2, maxY - minY + 1);

      const fullCanvas = document.createElement('canvas');
      fullCanvas.width = cropW;
      fullCanvas.height = cropH;
      fullCanvas.getContext('2d')!.drawImage(tmp, minX, minY, cropW, cropH, 0, 0, cropW, cropH);

      entry.fullTex.image = fullCanvas;
      entry.fullTex.anisotropy = 4;
      entry.fullTex.needsUpdate = true;
      entry.aspect = cropW / cropH;

      // Crop chest/torso artwork (18%..56% height, 18%..82% width of opaque figure)
      const tx = Math.round(minX + cropW * 0.22);
      const ty = Math.round(minY + cropH * 0.16);
      const tw = Math.max(2, Math.round(cropW * 0.56));
      const th = Math.max(2, Math.round(cropH * 0.34));
      const torsoCanvas = document.createElement('canvas');
      torsoCanvas.width = tw;
      torsoCanvas.height = th;
      torsoCanvas.getContext('2d')!.drawImage(tmp, tx, ty, tw, th, 0, 0, tw, th);

      entry.torsoTex.image = torsoCanvas;
      entry.torsoTex.anisotropy = 4;
      entry.torsoTex.needsUpdate = true;
      entry.ready = true;
    } catch {
      const loaderTex = getGearTexture(url);
      entry.fullTex = loaderTex as unknown as THREE.CanvasTexture;
      entry.ready = true;
    }
    const cbs = entry.listeners.splice(0);
    for (const cb of cbs) cb(entry);
  };
  img.src = url;
  return entry;
}

function getGearTexture(url: string): THREE.Texture {
  const existing = gearTexCache.get(url);
  if (existing) return existing;
  const loader = new THREE.TextureLoader();
  const tex = loader.load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  gearTexCache.set(url, tex);
  return tex;
}

function createGrayKeyedCanvasTexture(img: HTMLImageElement): THREE.CanvasTexture {
  const w = Math.min(img.naturalWidth || img.width || 1024, 1024);
  const h = Math.round(((img.naturalHeight || img.height || 576) / (img.naturalWidth || img.width || 1024)) * w);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);

  try {
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const isBgGray = (idx: number) => {
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const lum = (r + g + b) / 3;
      // Neutral gray studio backdrop pixels
      return max - min < 26 && lum > 82 && lum < 215;
    };

    // Flood fill from all 4 image borders so neutral gun metal INSIDE the silhouette stays 100% opaque
    const visited = new Uint8Array(w * h);
    const stack: number[] = [];
    const pushIfBg = (x: number, y: number) => {
      const p = y * w + x;
      if (visited[p]) return;
      if (isBgGray(p * 4)) {
        visited[p] = 1;
        stack.push(p);
      }
    };
    for (let x = 0; x < w; x++) {
      pushIfBg(x, 0);
      pushIfBg(x, h - 1);
    }
    for (let y = 0; y < h; y++) {
      pushIfBg(0, y);
      pushIfBg(w - 1, y);
    }
    while (stack.length > 0) {
      const p = stack.pop()!;
      data[p * 4 + 3] = 0;
      const x = p % w;
      const y = (p - x) / w;
      if (x > 0) pushIfBg(x - 1, y);
      if (x + 1 < w) pushIfBg(x + 1, y);
      if (y > 0) pushIfBg(x, y - 1);
      if (y + 1 < h) pushIfBg(x, y + 1);
    }
    ctx.putImageData(imgData, 0, 0);
  } catch {
    // Fallback if canvas tainting occurs
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function getWeaponSkinTexture(skin: WeaponSkinDef): THREE.Texture {
  const existing = weaponSkinTexCache.get(skin.id);
  if (existing) return existing;

  if (!skin.hasAlpha) {
    // Placeholder 1x1 transparent canvas texture until WebP loads & keys out its gray background
    const blank = document.createElement('canvas');
    blank.width = 2;
    blank.height = 2;
    const tempTex = new THREE.CanvasTexture(blank);
    tempTex.colorSpace = THREE.SRGBColorSpace;
    weaponSkinTexCache.set(skin.id, tempTex);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const keyed = createGrayKeyedCanvasTexture(img);
      tempTex.image = keyed.image;
      tempTex.anisotropy = 4;
      tempTex.needsUpdate = true;
    };
    img.src = skin.image;
    return tempTex;
  }

  const loader = new THREE.TextureLoader();
  const tex = loader.load(skin.image);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  weaponSkinTexCache.set(skin.id, tex);
  return tex;
}

// Shared procedural MultiCam tactical camouflage texture (cached once for zero GC/stutter)
let cachedCamoTex: THREE.CanvasTexture | null = null;
let cachedMolleTex: THREE.CanvasTexture | null = null;
let cachedIraqFlagTex: THREE.CanvasTexture | null = null;
let cachedChainmailTex: THREE.CanvasTexture | null = null;
let cachedDenimTex: THREE.CanvasTexture | null = null;

function getIraqiFlagTexture(): THREE.CanvasTexture {
  if (cachedIraqFlagTex) return cachedIraqFlagTex;
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ce1126';
  ctx.fillRect(0, 0, 192, 43);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 43, 192, 42);
  ctx.fillStyle = '#111111';
  ctx.fillRect(0, 85, 192, 43);
  ctx.fillStyle = '#007a3d';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('الله أكبر', 96, 65);
  // Subtle woven patch border
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 5;
  ctx.strokeRect(2.5, 2.5, 187, 123);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedIraqFlagTex = tex;
  return tex;
}

function getChainmailTexture(): THREE.CanvasTexture {
  if (cachedChainmailTex) return cachedChainmailTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1c1f24';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#757d88';
  ctx.lineWidth = 2.4;
  for (let y = 0; y < 128; y += 10) {
    const off = (y / 10) % 2 === 0 ? 0 : 6;
    for (let x = -6; x < 134; x += 12) {
      ctx.beginPath();
      ctx.arc(x + off, y, 5, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedChainmailTex = tex;
  return tex;
}

function getDenimTexture(): THREE.CanvasTexture {
  if (cachedDenimTex) return cachedDenimTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2d4668';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 2) {
    ctx.fillStyle = i % 4 === 0 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.09)';
    ctx.fillRect(i, 0, 1, 128);
    ctx.fillRect(0, (i + 1) % 128, 128, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedDenimTex = tex;
  return tex;
}

function getCamoTexture(): THREE.CanvasTexture {
  if (cachedCamoTex) return cachedCamoTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#5c5a44';
  ctx.fillRect(0, 0, 256, 256);

  const blotches = [
    { color: '#3b3d2e', count: 38, r: 22 },
    { color: '#787153', count: 34, r: 18 },
    { color: '#453b2c', count: 28, r: 16 },
    { color: '#9c9272', count: 22, r: 11 },
    { color: '#272a21', count: 26, r: 10 },
  ];
  let seed = 42;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (const b of blotches) {
    ctx.fillStyle = b.color;
    for (let i = 0; i < b.count; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const rx = b.r * (0.5 + rand() * 0.9);
      const ry = b.r * (0.35 + rand() * 0.7);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rand() * Math.PI);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  // Subtle woven ripstop fabric grain
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 256; i += 4) {
    ctx.fillRect(i, 0, 1, 256);
    ctx.fillRect(0, i, 256, 1);
  }
  cachedCamoTex = new THREE.CanvasTexture(c);
  cachedCamoTex.colorSpace = THREE.SRGBColorSpace;
  cachedCamoTex.wrapS = THREE.RepeatWrapping;
  cachedCamoTex.wrapT = THREE.RepeatWrapping;
  cachedCamoTex.repeat.set(1.5, 1.5);
  return cachedCamoTex;
}

function getMolleTexture(): THREE.CanvasTexture {
  if (cachedMolleTex) return cachedMolleTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#3d3f35';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 8; y < 128; y += 22) {
    ctx.fillStyle = '#2d2f27';
    ctx.fillRect(0, y, 128, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, y, 128, 2);
    for (let x = 16; x < 128; x += 24) {
      ctx.fillStyle = '#1b1d18';
      ctx.fillRect(x, y, 2, 10);
    }
  }
  cachedMolleTex = new THREE.CanvasTexture(c);
  cachedMolleTex.colorSpace = THREE.SRGBColorSpace;
  cachedMolleTex.wrapS = THREE.RepeatWrapping;
  cachedMolleTex.wrapT = THREE.RepeatWrapping;
  return cachedMolleTex;
}

// === SCULPTED ORGANIC ANATOMY GEOMETRIES (cached once — zero boxes/plain tubes!) ===
let cachedTorsoGeo: THREE.LatheGeometry | null = null;
let cachedThighGeo: THREE.LatheGeometry | null = null;
let cachedCalfGeo: THREE.LatheGeometry | null = null;
let cachedUpperArmGeo: THREE.LatheGeometry | null = null;
let cachedForearmGeo: THREE.LatheGeometry | null = null;
let cachedPelvisGeo: THREE.LatheGeometry | null = null;
let cachedAkitoTex: THREE.CanvasTexture | null = null;
let cachedCosmicTex: THREE.CanvasTexture | null = null;

function getSculptedTorsoGeo(): THREE.LatheGeometry {
  if (cachedTorsoGeo) return cachedTorsoGeo;
  const pts = [
    new THREE.Vector2(0.01, -0.26),
    new THREE.Vector2(0.165, -0.255),
    new THREE.Vector2(0.175, -0.18), // narrow waist
    new THREE.Vector2(0.188, -0.06), // lower abs
    new THREE.Vector2(0.214, 0.08),  // ribcage flare
    new THREE.Vector2(0.242, 0.19),  // muscular chest / lats
    new THREE.Vector2(0.228, 0.255), // upper pec slope
    new THREE.Vector2(0.135, 0.285), // trapezius into neck
    new THREE.Vector2(0.01, 0.288),
  ];
  cachedTorsoGeo = new THREE.LatheGeometry(pts, 20);
  cachedTorsoGeo.computeVertexNormals();
  return cachedTorsoGeo;
}

function getSculptedPelvisGeo(): THREE.LatheGeometry {
  if (cachedPelvisGeo) return cachedPelvisGeo;
  const pts = [
    new THREE.Vector2(0.01, -0.09),
    new THREE.Vector2(0.182, -0.08),
    new THREE.Vector2(0.205, -0.01),
    new THREE.Vector2(0.196, 0.065),
    new THREE.Vector2(0.176, 0.09),
    new THREE.Vector2(0.01, 0.092),
  ];
  cachedPelvisGeo = new THREE.LatheGeometry(pts, 18);
  cachedPelvisGeo.computeVertexNormals();
  return cachedPelvisGeo;
}

function getSculptedThighGeo(): THREE.LatheGeometry {
  if (cachedThighGeo) return cachedThighGeo;
  const pts = [
    new THREE.Vector2(0.01, -0.215),
    new THREE.Vector2(0.072, -0.21), // knee
    new THREE.Vector2(0.086, -0.11), // lower quad
    new THREE.Vector2(0.104, 0.02),  // mid quad swell
    new THREE.Vector2(0.108, 0.14),  // upper thigh
    new THREE.Vector2(0.092, 0.21),  // hip transition
    new THREE.Vector2(0.01, 0.215),
  ];
  cachedThighGeo = new THREE.LatheGeometry(pts, 16);
  cachedThighGeo.computeVertexNormals();
  return cachedThighGeo;
}

function getSculptedCalfGeo(): THREE.LatheGeometry {
  if (cachedCalfGeo) return cachedCalfGeo;
  const pts = [
    new THREE.Vector2(0.01, -0.185),
    new THREE.Vector2(0.056, -0.18), // ankle
    new THREE.Vector2(0.064, -0.08), // achilles taper
    new THREE.Vector2(0.084, 0.04),  // gastrocnemius calf swell
    new THREE.Vector2(0.082, 0.13),  // upper shin
    new THREE.Vector2(0.072, 0.182), // knee socket
    new THREE.Vector2(0.01, 0.185),
  ];
  cachedCalfGeo = new THREE.LatheGeometry(pts, 16);
  cachedCalfGeo.computeVertexNormals();
  return cachedCalfGeo;
}

function getSculptedUpperArmGeo(): THREE.LatheGeometry {
  if (cachedUpperArmGeo) return cachedUpperArmGeo;
  const pts = [
    new THREE.Vector2(0.01, -0.125),
    new THREE.Vector2(0.056, -0.12), // elbow
    new THREE.Vector2(0.068, -0.02), // mid bicep
    new THREE.Vector2(0.076, 0.06),  // upper bicep
    new THREE.Vector2(0.082, 0.115), // deltoid blend
    new THREE.Vector2(0.01, 0.125),
  ];
  cachedUpperArmGeo = new THREE.LatheGeometry(pts, 14);
  cachedUpperArmGeo.computeVertexNormals();
  return cachedUpperArmGeo;
}

function getSculptedForearmGeo(): THREE.LatheGeometry {
  if (cachedForearmGeo) return cachedForearmGeo;
  const pts = [
    new THREE.Vector2(0.01, -0.125),
    new THREE.Vector2(0.039, -0.12), // wrist
    new THREE.Vector2(0.048, -0.03), // mid forearm
    new THREE.Vector2(0.059, 0.055), // upper forearm swell
    new THREE.Vector2(0.054, 0.12),  // elbow blend
    new THREE.Vector2(0.01, 0.125),
  ];
  cachedForearmGeo = new THREE.LatheGeometry(pts, 14);
  cachedForearmGeo.computeVertexNormals();
  return cachedForearmGeo;
}

function getAkitoPlateTexture(): THREE.CanvasTexture {
  if (cachedAkitoTex) return cachedAkitoTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#75c43c';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 112);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(14, 14, 228, 24);
  ctx.fillStyle = '#a3e635';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AKITO', 128, 76);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedAkitoTex = tex;
  return tex;
}

function getCosmicCoatTexture(): THREE.CanvasTexture {
  if (cachedCosmicTex) return cachedCosmicTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#090916');
  grad.addColorStop(0.5, '#1e1040');
  grad.addColorStop(1, '#090916');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  // Starfield constellations
  ctx.fillStyle = '#fde68a';
  for (let i = 0; i < 65; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const r = (i % 5 === 0) ? 2.1 : 1.0;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Golden singularity glow ring
  const rg = ctx.createRadialGradient(128, 118, 14, 128, 118, 74);
  rg.addColorStop(0, '#020208');
  rg.addColorStop(0.32, '#f59e0b');
  rg.addColorStop(0.55, '#9333ea');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(128, 118, 74, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedCosmicTex = tex;
  return tex;
}

function stdMat(color: number | string, roughness = 0.72, metalness = 0.1, map?: THREE.Texture): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, map });
}

export function buildScopeMesh(scopeId: ScopeId): THREE.Group {
  const g = new THREE.Group();
  if (scopeId === 'iron') return g;

  const darkMetal = stdMat(0x181c22, 0.35, 0.85);
  const lensGlass = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.08,
    metalness: 0.2,
    transparent: true,
    opacity: 0.32,
  });

  if (scopeId === 'red_dot') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.016, 0.045), darkMetal);
    const housingL = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.026, 0.03), darkMetal);
    housingL.position.set(-0.014, 0.02, 0);
    const housingR = housingL.clone();
    housingR.position.x = 0.014;
    const housingT = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.004, 0.03), darkMetal);
    housingT.position.set(0, 0.032, 0);
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.024, 0.022), lensGlass);
    lens.position.set(0, 0.02, 0.01);
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.0022, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xff2222 }),
    );
    dot.position.set(0, 0.02, 0.012);
    g.add(base, housingL, housingR, housingT, lens, dot);
  } else if (scopeId === 'holographic') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.018, 0.062), darkMetal);
    const hoodL = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.034, 0.046), darkMetal);
    hoodL.position.set(-0.02, 0.024, -0.003);
    const hoodR = hoodL.clone();
    hoodR.position.x = 0.02;
    const hoodT = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.005, 0.046), darkMetal);
    hoodT.position.set(0, 0.04, -0.003);
    const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.036, 0.028), lensGlass);
    lens.position.set(0, 0.024, 0.016);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.0045, 0.0062, 14),
      new THREE.MeshBasicMaterial({ color: 0xff3333, side: THREE.DoubleSide }),
    );
    ring.position.set(0, 0.024, 0.018);
    g.add(base, hoodL, hoodR, hoodT, lens, ring);
  } else if (scopeId === 'x2' || scopeId === 'x4') {
    const len = scopeId === 'x4' ? 0.14 : 0.095;
    const rad = scopeId === 'x4' ? 0.021 : 0.018;
    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.022, 0.075), darkMetal);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad * 0.92, len, 12), darkMetal);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.026, 0);
    const bell = new THREE.Mesh(new THREE.CylinderGeometry(rad * 1.18, rad, 0.03, 12), darkMetal);
    bell.rotation.x = Math.PI / 2;
    bell.position.set(0, 0.026, -len / 2 - 0.012);
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.018, 8), stdMat(0x2d333c, 0.4, 0.8));
    turret.position.set(0, 0.048, 0);
    g.add(mount, tube, bell, turret);
  } else {
    const mountF = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.028, 0.02), darkMetal);
    mountF.position.set(0, 0.01, -0.05);
    const mountB = mountF.clone();
    mountB.position.z = 0.05;
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 12), darkMetal);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.034, 0);
    const bellFront = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.06, 12), darkMetal);
    bellFront.rotation.x = Math.PI / 2;
    bellFront.position.set(0, 0.034, -0.145);
    const bellRear = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.045, 12), darkMetal);
    bellRear.rotation.x = Math.PI / 2;
    bellRear.position.set(0, 0.034, 0.138);
    const turretTop = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.022, 10), stdMat(0x3a414a, 0.35, 0.85));
    turretTop.position.set(0, 0.06, 0);
    g.add(mountF, mountB, tube, bellFront, bellRear, turretTop);
  }
  return g;
}

export function buildWeaponMesh(weaponId: WeaponId, scopeId: ScopeId = 'iron', skinId?: string | null): THREE.Group {
  const def = WEAPONS[weaponId];
  const skin = getWeaponSkin(weaponId, skinId);
  const g = new THREE.Group();

  // If this weapon has a custom Batch 1 artwork skin, build an extruded multi-layer 3D skin matching the EXACT image!
  if (skin) {
    const tex = getWeaponSkinTexture(skin);
    const { len, height, yOffset, zOffset, thickness } = skin.modelScale;
    const pal = skin.palette;

    // 1. Exact alpha-cutout artwork layers extruded across thickness so the player sees the EXACT image from every angle
    const outerMat = new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.42,
      side: THREE.DoubleSide,
      roughness: pal.roughness ?? 0.36,
      metalness: pal.metalness ?? 0.55,
      emissive: pal.emissive ? new THREE.Color(pal.emissive) : new THREE.Color(0x000000),
      emissiveMap: pal.emissive ? tex : null,
      emissiveIntensity: pal.emissiveIntensity ?? 0,
    });
    const innerMat = new THREE.MeshStandardMaterial({
      color: pal.body,
      map: tex,
      alphaTest: 0.48,
      side: THREE.DoubleSide,
      roughness: 0.5,
      metalness: 0.6,
    });

    const planeGeo = new THREE.PlaneGeometry(len, height);
    const offsets = [-thickness * 0.5, -thickness * 0.34, -thickness * 0.17, 0, thickness * 0.17, thickness * 0.34, thickness * 0.5];
    offsets.forEach((ox, idx) => {
      const isOuter = idx === 0 || idx === offsets.length - 1;
      const p = new THREE.Mesh(planeGeo, isOuter ? outerMat : innerMat);
      // Rotating -PI/2 maps left of image (muzzle) straight forward to -Z and right of image (stock) to +Z!
      p.rotation.y = -Math.PI / 2;
      p.position.set(ox, yOffset, zOffset);
      g.add(p);
    });

    // 2. Solid sculpted 3D inner spine (barrel, receiver core, top rail) so aiming down sights & front views feel truly 3D
    const isPistol = weaponId === 'glock17' || weaponId === 'deagle';
    const bodyMat = stdMat(pal.body, pal.roughness ?? 0.38, pal.metalness ?? 0.68);
    const accentMat = stdMat(pal.accent, 0.32, 0.6);
    const metalMat = stdMat(pal.metal, 0.3, 0.85);
    const barrelLen = isPistol ? 0.12 : weaponId === 'awm' ? 0.58 : weaponId === 'm870' ? 0.48 : weaponId === 'm4a1' ? 0.36 : 0.24;
    const barrelZ = isPistol ? -0.115 : weaponId === 'awm' ? -0.52 : weaponId === 'm870' ? -0.34 : weaponId === 'm4a1' ? -0.34 : -0.28;
    const barrelY = isPistol ? 0.056 : weaponId === 'awm' ? 0.05 : weaponId === 'm870' ? 0.045 : weaponId === 'm4a1' ? 0.046 : 0.042;
    const barrelRad = isPistol ? 0.0085 : 0.011;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(barrelRad, barrelRad * 1.08, barrelLen, 10), metalMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, barrelY, barrelZ);
    const coreH = isPistol ? 0.036 : 0.052;
    const coreLen = isPistol ? 0.17 : weaponId === 'mp5' ? 0.28 : 0.34;
    const core = new THREE.Mesh(new THREE.BoxGeometry(thickness * 0.86, coreH, coreLen), bodyMat);
    core.position.set(0, isPistol ? 0.05 : 0.036, isPistol ? zOffset - 0.005 : zOffset + 0.06);
    const muzzleRad = isPistol ? 0.011 : 0.015;
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(muzzleRad, muzzleRad * 0.94, isPistol ? 0.025 : 0.048, 10), accentMat);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, barrelY, barrelZ - barrelLen / 2 - (isPistol ? 0.008 : 0.015));
    g.add(barrel, core, muzzle);

    // 3. Subtle glowing muzzle/accent strip matching legendary skin FX (Glacier, Phoenix, Dragon, Viper, Cyber, Sakura, Rex)
    if (pal.muzzleGlow) {
      const glowRing = new THREE.Mesh(
        new THREE.TorusGeometry(isPistol ? 0.013 : 0.018, isPistol ? 0.003 : 0.004, 6, 12),
        new THREE.MeshBasicMaterial({ color: pal.muzzleGlow, transparent: true, opacity: 0.92 }),
      );
      glowRing.position.set(0, barrelY, barrelZ - barrelLen / 2 - (isPistol ? 0.02 : 0.036));
      const sideGlow = new THREE.Mesh(
        new THREE.BoxGeometry(thickness + 0.005, isPistol ? 0.006 : 0.009, isPistol ? 0.13 : weaponId === 'awm' ? 0.42 : 0.26),
        new THREE.MeshBasicMaterial({ color: pal.muzzleGlow, transparent: true, opacity: 0.55 }),
      );
      sideGlow.position.set(0, isPistol ? 0.052 : 0.038, isPistol ? zOffset - 0.01 : barrelZ + 0.18);
      g.add(glowRing, sideGlow);
    }

    // 4. Optional high-zoom scope overlay if user equips x2 / x4 / sniper beyond the skin's built-in optic
    if (!isPistol && (scopeId === 'x2' || scopeId === 'x4' || (scopeId === 'sniper' && weaponId !== 'awm'))) {
      const s = buildScopeMesh(scopeId);
      s.position.set(0, 0.095, zOffset + 0.06);
      g.add(s);
    }
    return g;
  }

  const bodyMat = stdMat(def.color, 0.44, 0.68);
  const accentMat = stdMat(def.accentColor, def.category === 'shotgun' || weaponId === 'akm' ? 0.68 : 0.38, 0.25);
  const steelMat = stdMat(0x1f242c, 0.28, 0.9);

  if (weaponId === 'glock17' || weaponId === 'deagle') {
    const isDeagle = weaponId === 'deagle';
    const slide = new THREE.Mesh(new THREE.BoxGeometry(isDeagle ? 0.036 : 0.028, isDeagle ? 0.044 : 0.034, isDeagle ? 0.23 : 0.18), bodyMat);
    slide.position.set(0, 0.045, -0.05);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, isDeagle ? 0.07 : 0.04, 8), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.048, isDeagle ? -0.18 : -0.15);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(isDeagle ? 0.032 : 0.026, 0.11, 0.045), accentMat);
    grip.position.set(0, -0.015, 0.01);
    grip.rotation.x = 0.22;
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.035, 0.05), steelMat);
    guard.position.set(0, 0.018, -0.035);
    g.add(slide, barrel, grip, guard);
    if (scopeId !== 'iron') {
      const s = buildScopeMesh(scopeId);
      s.position.set(0, 0.07, -0.02);
      g.add(s);
    }
    return g;
  }

  if (weaponId === 'm870') {
    const recv = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.068, 0.22), bodyMat);
    recv.position.set(0, 0.03, 0);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.52, 10), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.048, -0.35);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.44, 8), bodyMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, 0.018, -0.32);
    const pump = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.052, 0.16), accentMat);
    pump.position.set(0, 0.014, -0.29);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.095, 0.29), accentMat);
    stock.position.set(0, -0.006, 0.24);
    stock.rotation.x = -0.1;
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.1, 0.05), accentMat);
    grip.position.set(0, -0.03, 0.08);
    grip.rotation.x = 0.25;
    g.add(recv, barrel, tube, pump, stock, grip);
    if (scopeId !== 'iron') {
      const s = buildScopeMesh(scopeId);
      s.position.set(0, 0.065, -0.02);
      g.add(s);
    }
    return g;
  }

  if (weaponId === 'awm') {
    const recv = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.066, 0.3), bodyMat);
    recv.position.set(0, 0.03, 0);
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.045, 0.42), bodyMat);
    chassis.position.set(0, 0.008, -0.22);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.014, 0.68, 10), steelMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.04, -0.5);
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.028, 0.075), steelMat);
    muzzle.position.set(0, 0.04, -0.85);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.11, 0.075), accentMat);
    mag.position.set(0, -0.048, -0.08);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.11, 0.32), bodyMat);
    stock.position.set(0, 0.01, 0.28);
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.032, 0.16), accentMat);
    cheek.position.set(0, 0.072, 0.26);
    const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.065, 8), steelMat);
    bolt.rotation.z = Math.PI / 2;
    bolt.position.set(0.042, 0.032, 0.04);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.11, 0.05), accentMat);
    grip.position.set(0, -0.04, 0.11);
    grip.rotation.x = 0.24;
    g.add(recv, chassis, barrel, muzzle, mag, stock, cheek, bolt, grip);
    const s = buildScopeMesh(scopeId === 'iron' ? 'sniper' : scopeId);
    s.position.set(0, 0.068, -0.02);
    g.add(s);
    return g;
  }

  const isSmg = weaponId === 'mp5';
  const isAk = weaponId === 'akm';
  const recvLen = isSmg ? 0.22 : 0.28;
  const handLen = isSmg ? 0.16 : isAk ? 0.24 : 0.26;
  const barrelLen = isSmg ? 0.16 : isAk ? 0.32 : 0.3;

  const recv = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.07, recvLen), bodyMat);
  recv.position.set(0, 0.032, 0);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.012, recvLen + handLen * 0.6), steelMat);
  rail.position.set(0, 0.072, -0.07);
  const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.052, handLen), isAk ? accentMat : bodyMat);
  handguard.position.set(0, 0.03, -(recvLen / 2 + handLen / 2 - 0.02));
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0105, barrelLen, 8), steelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.038, -(recvLen / 2 + handLen + barrelLen / 2 - 0.08));
  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.012, 0.05, 8), steelMat);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, 0.038, -(recvLen / 2 + handLen + barrelLen - 0.07));
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.03, isSmg ? 0.15 : 0.145, isSmg ? 0.036 : 0.058), steelMat);
  mag.position.set(0, -0.06, -0.08);
  mag.rotation.x = isAk ? -0.25 : isSmg ? -0.1 : -0.12;
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.11, 0.048), isAk ? accentMat : steelMat);
  grip.position.set(0, -0.042, 0.09);
  grip.rotation.x = 0.25;
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.09, isSmg ? 0.18 : 0.24), isAk ? accentMat : bodyMat);
  stock.position.set(0, 0.012, recvLen / 2 + (isSmg ? 0.09 : 0.11));

  g.add(recv, rail, handguard, barrel, muzzle, mag, grip, stock);
  if (scopeId !== 'iron') {
    const s = buildScopeMesh(scopeId);
    s.position.set(0, 0.078, -0.02);
    g.add(s);
  }
  return g;
}

export function buildRealisticHelmetMesh(level: GearLevel, skinId?: string | null): THREE.Group {
  const g = new THREE.Group();
  if (level === 0) {
    g.visible = false;
    return g;
  }

  const skin = getHelmetSkin(skinId);
  const pal = skin.palette;

  const shellMat = new THREE.MeshStandardMaterial({
    color: pal.shell,
    roughness: pal.roughness ?? 0.46,
    metalness: pal.metalness ?? 0.32,
    emissive: pal.emissive ? new THREE.Color(pal.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: pal.emissiveIntensity ?? 0,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: pal.trim,
    roughness: 0.52,
    metalness: 0.28,
  });
  const railMat = new THREE.MeshStandardMaterial({
    color: pal.rail,
    roughness: 0.42,
    metalness: 0.55,
  });
  const patchMat = new THREE.MeshStandardMaterial({
    color: pal.patch,
    roughness: 0.78,
    metalness: 0.08,
  });

  // Main dome: curved ballistic shell fitted snugly over head
  const domeRadius = level === 3 ? 0.124 : level === 2 ? 0.119 : 0.115;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(domeRadius, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
    shellMat,
  );
  dome.position.set(0, 0.03, 0);
  dome.castShadow = true;
  g.add(dome);

  // Brim / trim ring along the lower edge of the helmet
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(domeRadius + 0.002, domeRadius + 0.003, 0.022, 20, 1, true),
    trimMat,
  );
  rim.position.set(0, 0.02, 0);
  g.add(rim);

  // Side ARC tactical accessory rails (left & right)
  const railGeo = new THREE.BoxGeometry(0.014, 0.022, 0.09);
  const railLeft = new THREE.Mesh(railGeo, railMat);
  railLeft.position.set(-domeRadius * 0.98, 0.034, 0.01);
  railLeft.rotation.z = 0.22;
  const railRight = new THREE.Mesh(railGeo, railMat);
  railRight.position.set(domeRadius * 0.98, 0.034, 0.01);
  railRight.rotation.z = -0.22;
  g.add(railLeft, railRight);

  // Front NVG mount shroud on forehead
  const nvgBase = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.046, 0.018), railMat);
  nvgBase.position.set(0, 0.052, domeRadius * 0.98);
  const nvgBracket = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.026, 0.008), trimMat);
  nvgBracket.position.set(0, 0.052, domeRadius * 0.98 + 0.01);
  g.add(nvgBase, nvgBracket);

  // Top Velcro loop patch
  const patch = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.006, 0.09), patchMat);
  patch.position.set(0, domeRadius + 0.032, -0.01);
  g.add(patch);

  // Level-specific enhancements
  if (level === 3) {
    const heavyBrow = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.042, 0.038),
      new THREE.MeshStandardMaterial({ color: 0x22262c, roughness: 0.32, metalness: 0.82 }),
    );
    heavyBrow.position.set(0, 0.046, domeRadius * 0.92);
    const visorMount = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.016, 0.26, 12),
      new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.25, metalness: 0.9 }),
    );
    visorMount.rotation.z = Math.PI / 2;
    visorMount.position.set(0, 0.046, domeRadius * 0.94);
    g.add(heavyBrow, visorMount);
  } else if (level === 2) {
    const earL = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.055, 0.06), trimMat);
    earL.position.set(-domeRadius * 0.96, 0.008, -0.02);
    const earR = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.055, 0.06), trimMat);
    earR.position.set(domeRadius * 0.96, 0.008, -0.02);
    g.add(earL, earR);
  }

  // Glacier Ice legendary helmet icicle spikes
  if (pal.icicles) {
    const spikeMat = new THREE.MeshStandardMaterial({
      color: 0xc4eaff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.65,
      roughness: 0.15,
      metalness: 0.45,
    });
    const spikeGeo = new THREE.ConeGeometry(0.012, 0.052, 5);
    [-0.048, 0, 0.048].forEach((ox, idx) => {
      const sp = new THREE.Mesh(spikeGeo, spikeMat);
      sp.position.set(ox, domeRadius + 0.048, (idx === 1 ? 0.02 : -0.01));
      sp.rotation.x = -0.25;
      g.add(sp);
    });
  }

  return g;
}

export function buildRealisticBackpackMesh(level: GearLevel, skinId?: string | null): THREE.Group {
  const g = new THREE.Group();
  if (level === 0) {
    g.visible = false;
    return g;
  }

  const skin = getBackpackSkin(skinId);
  const pal = skin.palette;

  const lScale = level === 3 ? 1.06 : level === 2 ? 0.96 : 0.86;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: pal.body,
    roughness: pal.roughness ?? 0.72,
    metalness: pal.metalness ?? 0.14,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: pal.trim,
    roughness: 0.56,
    metalness: 0.22,
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: pal.strap,
    roughness: 0.82,
    metalness: 0.08,
  });

  const packRoot = new THREE.Group();
  packRoot.scale.setScalar(lScale);
  g.add(packRoot);

  // Main pack compartment (protruding backward from the soldier spine)
  const mainPack = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.38, 0.14), bodyMat);
  mainPack.position.set(0, 0, 0);
  mainPack.castShadow = true;
  packRoot.add(mainPack);

  // Front exterior pouch / expansion pocket
  const frontPouch = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.07), trimMat);
  frontPouch.position.set(0, -0.03, -0.095);
  frontPouch.castShadow = true;
  packRoot.add(frontPouch);

  // Top grab handle & closure flap
  const topFlap = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.05, 0.15), trimMat);
  topFlap.position.set(0, 0.18, -0.01);
  const grabHandle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.018, 0.025), strapMat);
  grabHandle.position.set(0, 0.215, 0.01);
  packRoot.add(topFlap, grabHandle);

  // Laser-cut MOLLE webbing straps across the outer pocket
  const molleGeo = new THREE.BoxGeometry(0.2, 0.01, 0.008);
  [-0.1, -0.05, 0, 0.05].forEach((oy) => {
    const strap = new THREE.Mesh(molleGeo, strapMat);
    strap.position.set(0, oy, -0.132);
    packRoot.add(strap);
  });

  // Contoured side compression rolls so pack has a soft organic rucksack silhouette
  const sideGeo = new THREE.CylinderGeometry(0.036, 0.042, 0.22, 12);
  const sideL = new THREE.Mesh(sideGeo, bodyMat);
  sideL.position.set(-0.148, -0.03, -0.015);
  const sideR = new THREE.Mesh(sideGeo, bodyMat);
  sideR.position.set(0.148, -0.03, -0.015);
  const topRoll = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.27, 12), trimMat);
  topRoll.rotation.z = Math.PI / 2;
  topRoll.position.set(0, 0.195, -0.02);
  packRoot.add(sideL, sideR, topRoll);

  // Outer textured artwork plane quad if skin provides one
  if (pal.frontTextureUrl) {
    const tex = getGearTexture(pal.frontTextureUrl);
    const artMat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      alphaTest: 0.25,
      roughness: 0.5,
      metalness: 0.1,
    });
    const artPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.24), artMat);
    artPlane.position.set(0, -0.03, -0.134);
    artPlane.rotation.y = Math.PI;
    packRoot.add(artPlane);
  }

  // Fire & Ice legendary dual glow
  if (pal.fireIceFx) {
    const fireGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.32, 0.12),
      new THREE.MeshStandardMaterial({
        color: 0xff5500,
        emissive: 0xff3b00,
        emissiveIntensity: 0.65,
        roughness: 0.2,
      }),
    );
    fireGlow.position.set(-0.14, 0, -0.01);

    const iceGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.018, 0.32, 0.12),
      new THREE.MeshStandardMaterial({
        color: 0x00c8ff,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.65,
        roughness: 0.2,
      }),
    );
    iceGlow.position.set(0.14, 0, -0.01);
    packRoot.add(fireGlow, iceGlow);
  }

  return g;
}

export function buildRealisticArmorMesh(level: GearLevel, rarityHex?: number): THREE.Group {
  const g = new THREE.Group();
  if (level === 0) {
    g.visible = false;
    return g;
  }

  const baseColor = level === 3 ? 0x1e242c : level === 2 ? 0x263445 : 0x3d4a35;
  const plateColor = level === 3 ? 0x11161d : level === 2 ? 0x1b2634 : 0x2e3927;
  const trimColor = rarityHex ?? (level === 3 ? 0xd97706 : level === 2 ? 0x3b82f6 : 0x6b7280);

  const fabricMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: 0.72,
    metalness: 0.18,
  });
  const plateMat = new THREE.MeshStandardMaterial({
    color: plateColor,
    roughness: 0.42,
    metalness: 0.55,
  });
  const strapMat = new THREE.MeshStandardMaterial({
    color: 0x16191e,
    roughness: 0.78,
    metalness: 0.16,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.38,
    metalness: 0.45,
  });

  // Tapered ballistic SAPI plate profile (anatomical swimmer-cut chest armor)
  const plateShape = new THREE.Shape();
  plateShape.moveTo(-0.14, -0.17);
  plateShape.lineTo(0.14, -0.17);
  plateShape.lineTo(0.16, 0.04);
  plateShape.lineTo(0.1, 0.16);
  plateShape.lineTo(0.055, 0.16);
  plateShape.quadraticCurveTo(0, 0.115, -0.055, 0.16);
  plateShape.lineTo(-0.1, 0.16);
  plateShape.lineTo(-0.16, 0.04);
  plateShape.closePath();

  const plateGeo = new THREE.ExtrudeGeometry(plateShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  plateGeo.center();

  const frontPlate = new THREE.Mesh(plateGeo, plateMat);
  frontPlate.position.set(0, 0, 0.055);
  frontPlate.castShadow = true;
  const backPlate = new THREE.Mesh(plateGeo, fabricMat);
  backPlate.position.set(0, 0.005, -0.055);
  backPlate.castShadow = true;
  g.add(frontPlate, backPlate);

  // Curved shoulder straps & ballistic collar yoke
  const strapGeo = new THREE.CylinderGeometry(0.032, 0.036, 0.17, 10);
  const strapL = new THREE.Mesh(strapGeo, strapMat);
  strapL.rotation.x = Math.PI / 2;
  strapL.position.set(-0.088, 0.158, 0);
  const strapR = new THREE.Mesh(strapGeo, strapMat);
  strapR.rotation.x = Math.PI / 2;
  strapR.position.set(0.088, 0.158, 0);
  g.add(strapL, strapR);

  // Side cummerbund harness wraps
  const cummGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.12, 12, 1, false, -Math.PI * 0.45, Math.PI * 0.9);
  const cummL = new THREE.Mesh(cummGeo, fabricMat);
  cummL.rotation.y = -Math.PI / 2;
  cummL.position.set(-0.138, -0.075, 0);
  const cummR = new THREE.Mesh(cummGeo, fabricMat);
  cummR.rotation.y = Math.PI / 2;
  cummR.position.set(0.138, -0.075, 0);
  g.add(cummL, cummR);

  // 3 front rifle magazine pouches along waist
  [-0.082, 0, 0.082].forEach((ox) => {
    const pouch = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.11, 8), fabricMat);
    pouch.scale.set(1.0, 1.0, 0.72);
    pouch.position.set(ox, -0.085, 0.092);
    const flap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.028, 0.025, 8), strapMat);
    flap.scale.set(1.0, 1.0, 0.75);
    flap.position.set(ox, -0.03, 0.094);
    g.add(pouch, flap);
  });

  // Heavy Lv.2 / Lv.3 chest trim bar & reinforced shoulder pauldrons
  const chestStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.022, 0.016), trimMat);
  chestStrip.position.set(0, 0.055, 0.088);
  g.add(chestStrip);

  if (level >= 2) {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 16, Math.PI * 1.25), fabricMat);
    collar.rotation.x = Math.PI / 2;
    collar.rotation.z = -Math.PI * 0.625;
    collar.position.set(0, 0.168, -0.01);
    g.add(collar);
  }
  if (level === 3) {
    const groinguard = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.06, 0.09, 10), plateMat);
    groinguard.scale.set(1.15, 1, 0.35);
    groinguard.position.set(0, -0.19, 0.062);
    g.add(groinguard);
  }

  return g;
}

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  torsoGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  weaponMount: THREE.Group;
  backWeaponMount: THREE.Group;
  helmetGroups: Record<1 | 2 | 3, THREE.Group>;
  armorGroups: Record<1 | 2 | 3, THREE.Group>;
  backpackGroups: Record<1 | 2 | 3, THREE.Group>;
  headHitbox: THREE.Mesh;
  bodyHitbox: THREE.Mesh;
  currentWeaponId: WeaponId;
  currentScopeId: ScopeId;
  setOutfit: (outfit: OutfitColors) => void;
  setOutfitSkin: (skinId?: string | null) => void;
  setGear: (helmet: GearLevel, armor: GearLevel, backpack: GearLevel) => void;
  setHelmetSkin: (skinId?: string | null) => void;
  setBackpackSkin: (skinId?: string | null) => void;
  setWeapon: (weaponId: WeaponId, scopeId: ScopeId, skinId?: string | null) => void;
  setSecondaryWeapon: (weaponId: WeaponId | null, skinId?: string | null) => void;
  setShowcaseMode: (enabled: boolean, showBack?: boolean) => void;
  animate: (dt: number, time: number, opts: {
    moving: boolean;
    sprinting: boolean;
    stance: Stance;
    pitch: number;
    alive: boolean;
    recoil: number;
    deathTime: number;
    grounded: boolean;
  }) => void;
}

/**
 * Articulated 3D soldier character supporting Batch 1 characters (Tariq, Rashed, Karim)
 * and all Batch 1 outfits (Casual Tee, Woodland Camo, Olive Spec-Ops, Iraqi Forces,
 * Iraq National White Kit, Iron Knight Armor, Glacier Frost Armor, Molten Inferno Armor),
 * with real GLTFLoader Soldier.glb skeletal rig, Mixamo bone equipment attachments,
 * two-handed tactical rifle posture, and ground-flush stomach prone crawl kinematics.
 */
export function buildCharacterModel(characterId: CharacterId, _outfit: OutfitColors, playerId?: string): CharacterRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // === REAL ANIMATED GLTF SOLDIER (loaded strictly from https://threejs.org/examples/models/gltf/Soldier.glb) ===
  const soldierHandle = attachSoldierGltf(bodyPivot, 'Idle');

  // Empty structural placeholders to preserve CharacterRig interface compatibility with engine.ts
  const headGroup = new THREE.Group();
  const torsoGroup = new THREE.Group();
  const leftArmPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  const leftLegPivot = new THREE.Group();
  const rightLegPivot = new THREE.Group();
  const helmetGroups: Record<1 | 2 | 3, THREE.Group> = {
    1: new THREE.Group(),
    2: new THREE.Group(),
    3: new THREE.Group(),
  };
  const armorGroups: Record<1 | 2 | 3, THREE.Group> = {
    1: new THREE.Group(),
    2: new THREE.Group(),
    3: new THREE.Group(),
  };
  const backpackGroups: Record<1 | 2 | 3, THREE.Group> = {
    1: new THREE.Group(),
    2: new THREE.Group(),
    3: new THREE.Group(),
  };

  // === LOBBY / DRESSING ROOM / SHOP / CRATES SHOWCASE (left unchanged per user request) ===
  const PORTRAIT_HEIGHT = 1.88;
  const portraitGroup = new THREE.Group();
  portraitGroup.visible = false;
  root.add(portraitGroup);

  const portraitOuterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    roughness: 0.42,
    metalness: 0.12,
  });
  const portraitDepthMat = new THREE.MeshStandardMaterial({
    color: 0xb8bec8,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.65,
    metalness: 0.22,
  });
  const portraitPlaneGeo = new THREE.PlaneGeometry(1, 1);
  const portraitLayers: THREE.Mesh[] = [];
  const layerZs = [-0.042, -0.028, -0.014, 0, 0.014, 0.028, 0.042];
  layerZs.forEach((zOff, idx) => {
    const isFrontOrBack = idx === 0 || idx === layerZs.length - 1;
    const plane = new THREE.Mesh(portraitPlaneGeo, isFrontOrBack ? portraitOuterMat : portraitDepthMat);
    plane.position.set(0, PORTRAIT_HEIGHT * 0.5, zOff);
    plane.castShadow = isFrontOrBack;
    plane.receiveShadow = false;
    portraitLayers.push(plane);
    portraitGroup.add(plane);
  });

  // Hero 3D weapon mount beside the operator in showcase so equipped weapon skins shine alongside exact character artwork
  const showcaseWeaponMount = new THREE.Group();
  showcaseWeaponMount.position.set(0.36, 0.94, 0.22);
  showcaseWeaponMount.rotation.set(0.14, Math.PI * 0.68, -0.28);
  showcaseWeaponMount.scale.setScalar(0.86);
  portraitGroup.add(showcaseWeaponMount);
  let showcaseWeaponMesh: THREE.Group | null = null;

  let activeCutoutUrl = '';
  let showcaseEnabled = false;
  let showcaseBackView = false;

  const updatePortraitVisual = (url: string) => {
    if (url === activeCutoutUrl) return;
    activeCutoutUrl = url;
    const applyEntry = (entry: CharacterCutoutEntry) => {
      if (activeCutoutUrl !== url) return;
      portraitOuterMat.map = entry.fullTex;
      portraitOuterMat.needsUpdate = true;
      portraitDepthMat.map = entry.fullTex;
      portraitDepthMat.needsUpdate = true;
      const w = Math.max(0.55, Math.min(1.55, PORTRAIT_HEIGHT * entry.aspect));
      for (const pl of portraitLayers) {
        pl.scale.set(w, PORTRAIT_HEIGHT, 1);
      }
    };
    const entry = getCharacterCutout(url, applyEntry);
    if (entry.ready) applyEntry(entry);
  };

  const syncShowcaseVisibility = () => {
    // Always display real 3D Soldier.glb holding only equipped weapon in Lobby & Showcase
    portraitGroup.visible = false;
    bodyPivot.visible = true;
    backWeaponMount.visible = !showcaseEnabled;
  };

  // Back secondary weapon mount attached to bodyPivot
  const backWeaponMount = new THREE.Group();
  backWeaponMount.position.set(-0.18, 1.32, -0.22);
  backWeaponMount.rotation.set(0.08, Math.PI, -0.78);
  backWeaponMount.scale.setScalar(0.92);
  bodyPivot.add(backWeaponMount);

  let currentWeaponId: WeaponId = 'm4a1';
  let currentScopeId: ScopeId = 'red_dot';
  let currentSkinId: string | null = null;
  let currentSecondaryId: WeaponId | null = null;
  let currentSecondarySkinId: string | null = null;
  let weaponMesh = buildWeaponMesh(currentWeaponId, currentScopeId, currentSkinId);
  let backWeaponMesh: THREE.Group | null = null;

  // Invisible raycast hitboxes attached directly to root (NEVER rendered)
  const hitboxGroup = new THREE.Group();
  root.add(hitboxGroup);

  const headHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.44, 0.46),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  headHitbox.position.set(0, 1.62, 0);
  headHitbox.userData = { targetPlayerId: playerId, hitbox: 'head' };
  hitboxGroup.add(headHitbox);

  const bodyHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 1.32, 0.56),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  bodyHitbox.position.set(0, 0.88, 0);
  bodyHitbox.userData = { targetPlayerId: playerId, hitbox: 'body' };
  hitboxGroup.add(bodyHitbox);

  let currentOutfitSkinId = '';

  const setOutfit = (_next: OutfitColors) => {
    // Showcase artwork uses exact outfit PNGs; in-match uses the real GLTFLoader Soldier.glb.
  };

  const setOutfitSkin = (skinId?: string | null) => {
    const resolved = getCharacterOutfit(skinId, characterId);
    if (resolved.id === currentOutfitSkinId) return;
    currentOutfitSkinId = resolved.id;
    updatePortraitVisual(resolved.image);
  };

  // Gear & Skin states
  let currentHelmetLevel: GearLevel = 1;
  let currentArmorLevel: GearLevel = 1;
  let currentBackpackLevel: GearLevel = 1; // Default Lv 1 at match entry per user request

  let currentHelmetSkinId = 'helmet_default';
  let currentBackpackSkinId = 'backpack_black';

  const updateEquippedHelmet = () => {
    if (currentHelmetLevel === 0) {
      soldierHandle.setHelmetMesh(null);
    } else {
      const hMesh = buildRealisticHelmetMesh(currentHelmetLevel, currentHelmetSkinId);
      soldierHandle.setHelmetMesh(hMesh);
    }
  };

  const updateEquippedBackpack = () => {
    if (currentBackpackLevel === 0) {
      soldierHandle.setBackpackMesh(null);
    } else {
      const bMesh = buildRealisticBackpackMesh(currentBackpackLevel, currentBackpackSkinId);
      soldierHandle.setBackpackMesh(bMesh);
    }
  };

  const setHelmetSkin = (skinId?: string | null) => {
    const resolved = getHelmetSkin(skinId);
    if (resolved.id === currentHelmetSkinId) return;
    currentHelmetSkinId = resolved.id;
    updateEquippedHelmet();
  };

  const setBackpackSkin = (skinId?: string | null) => {
    const resolved = getBackpackSkin(skinId);
    if (resolved.id === currentBackpackSkinId) return;
    currentBackpackSkinId = resolved.id;
    updateEquippedBackpack();
  };

  const setGear = (helmet: GearLevel, armor: GearLevel, backpack: GearLevel) => {
    currentHelmetLevel = helmet;
    currentArmorLevel = armor;
    currentBackpackLevel = backpack;
    updateEquippedHelmet();
    updateEquippedBackpack();
  };

  const setWeapon = (wId: WeaponId, sId: ScopeId, skinId: string | null = null) => {
    currentWeaponId = wId;
    currentScopeId = sId;
    currentSkinId = skinId;
    weaponMesh = buildWeaponMesh(wId, sId, skinId);
    soldierHandle.setWeaponMesh(weaponMesh);
    if (showcaseWeaponMesh) {
      showcaseWeaponMount.remove(showcaseWeaponMesh);
    }
    showcaseWeaponMesh = buildWeaponMesh(wId, sId, skinId);
    showcaseWeaponMount.add(showcaseWeaponMesh);
  };

  const setShowcaseMode = (enabled: boolean, showBack = false) => {
    showcaseEnabled = enabled;
    showcaseBackView = showBack;
    syncShowcaseVisibility();
  };

  const setSecondaryWeapon = (wId: WeaponId | null, skinId: string | null = null) => {
    if (wId === currentSecondaryId && skinId === currentSecondarySkinId) return;
    currentSecondaryId = wId;
    currentSecondarySkinId = skinId;
    if (backWeaponMesh) {
      backWeaponMount.remove(backWeaponMesh);
      backWeaponMesh = null;
    }
    if (wId) {
      backWeaponMesh = buildWeaponMesh(wId, wId === 'awm' ? 'sniper' : 'iron', skinId);
      backWeaponMount.add(backWeaponMesh);
    }
  };

  // Physically accurate pose & locomotion controller:
  // +Z = forward, -Z = back.
  // bodyPivot.rotation.x (+1.48) lays character FACE-DOWN ON STOMACH.
  const animate: CharacterRig['animate'] = (dt, time, opts) => {
    const isProne = opts.stance === 'prone';
    const isCrouch = opts.stance === 'crouch';

    // Sync always-active raycast hitboxes to current posture
    if (!opts.alive) {
      hitboxGroup.rotation.x = THREE.MathUtils.damp(hitboxGroup.rotation.x, -Math.PI * 0.48, 12, dt);
      hitboxGroup.position.y = THREE.MathUtils.damp(hitboxGroup.position.y, 0.14, 12, dt);
      headHitbox.position.y = THREE.MathUtils.damp(headHitbox.position.y, 1.62, 12, dt);
      bodyHitbox.position.y = THREE.MathUtils.damp(bodyHitbox.position.y, 0.88, 12, dt);
      bodyHitbox.scale.y = THREE.MathUtils.damp(bodyHitbox.scale.y, 1, 12, dt);
    } else if (isProne) {
      hitboxGroup.rotation.x = THREE.MathUtils.damp(hitboxGroup.rotation.x, 1.40, 11, dt);
      hitboxGroup.position.y = THREE.MathUtils.damp(hitboxGroup.position.y, 0.21, 11, dt);
      headHitbox.position.y = THREE.MathUtils.damp(headHitbox.position.y, 1.56, 11, dt);
      bodyHitbox.position.y = THREE.MathUtils.damp(bodyHitbox.position.y, 0.84, 11, dt);
      bodyHitbox.scale.y = THREE.MathUtils.damp(bodyHitbox.scale.y, 0.94, 11, dt);
    } else if (isCrouch) {
      hitboxGroup.rotation.x = THREE.MathUtils.damp(hitboxGroup.rotation.x, 0.14, 11, dt);
      hitboxGroup.position.y = THREE.MathUtils.damp(hitboxGroup.position.y, 0, 11, dt);
      headHitbox.position.y = THREE.MathUtils.damp(headHitbox.position.y, 1.16, 11, dt);
      bodyHitbox.position.y = THREE.MathUtils.damp(bodyHitbox.position.y, 0.62, 11, dt);
      bodyHitbox.scale.y = THREE.MathUtils.damp(bodyHitbox.scale.y, 0.74, 11, dt);
    } else {
      hitboxGroup.rotation.x = THREE.MathUtils.damp(hitboxGroup.rotation.x, 0, 12, dt);
      hitboxGroup.position.y = THREE.MathUtils.damp(hitboxGroup.position.y, 0, 12, dt);
      headHitbox.position.y = THREE.MathUtils.damp(headHitbox.position.y, 1.62, 12, dt);
      bodyHitbox.position.y = THREE.MathUtils.damp(bodyHitbox.position.y, 0.88, 12, dt);
      bodyHitbox.scale.y = THREE.MathUtils.damp(bodyHitbox.scale.y, 1, 12, dt);
    }

    // === REAL GLTFLOADER SOLDIER.GLB ANIMATION & KINEMATICS CONTROLLER (Both Match & Lobby) ===
    const soldier = soldierHandle.getInstance();

    if (!opts.alive) {
      const f = Math.min(1, opts.deathTime * 3.2);
      bodyPivot.rotation.x = THREE.MathUtils.lerp(bodyPivot.rotation.x, -Math.PI * 0.48, f);
      bodyPivot.position.y = THREE.MathUtils.lerp(bodyPivot.position.y, 0.14, f);
      if (soldier) {
        soldier.setTimeScale(0);
        soldier.update(dt);
      }
      return;
    }

    // Locomotion clip mapping
    const nextAction: SoldierActionName = !opts.moving
      ? 'Idle'
      : opts.sprinting
        ? 'Run'
        : 'Walk';

    if (soldier) {
      soldier.playAction(nextAction, 0.18);
      soldier.update(dt);
      // Immediately override arm bones and prone belly crawl kinematics
      soldier.applyCombatPose({
        stance: opts.stance,
        moving: opts.moving,
        sprinting: opts.sprinting,
        pitch: opts.pitch,
        recoil: opts.recoil,
        time,
      });
    }

    // Posture transforms: prone lifted to y=0.21 & pitch=1.40 so body rests ON TOP of floor without clipping
    const targetRotX = isProne ? 1.40 : isCrouch ? 0.2 : !opts.grounded ? 0.08 : 0;
    const targetY = isProne ? 0.21 : isCrouch ? -0.22 : 0;
    bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, targetRotX, 11, dt);
    bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, targetY, 11, dt);
    bodyPivot.rotation.z = isProne && opts.moving ? Math.sin(time * 7.2) * 0.035 : 0;
  };

  // Attach initial weapon, helmet, and backpack (level 1 default on entry)
  soldierHandle.setWeaponMesh(weaponMesh);
  updateEquippedHelmet();
  updateEquippedBackpack();

  // Apply initial starter character look & showcase weapon
  currentOutfitSkinId = '';
  setOutfitSkin(undefined);
  showcaseWeaponMesh = buildWeaponMesh(currentWeaponId, currentScopeId, currentSkinId);
  showcaseWeaponMount.add(showcaseWeaponMesh);
  syncShowcaseVisibility();

  return {
    root,
    bodyPivot,
    headGroup,
    torsoGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    weaponMount: soldierHandle.getInstance()?.weaponMount || root,
    backWeaponMount,
    helmetGroups,
    armorGroups,
    backpackGroups,
    headHitbox,
    bodyHitbox,
    currentWeaponId,
    currentScopeId,
    setOutfit,
    setOutfitSkin,
    setGear,
    setHelmetSkin,
    setBackpackSkin,
    setWeapon,
    setSecondaryWeapon,
    setShowcaseMode,
    animate,
  };
}
export function buildLootMesh(item: LootItem): THREE.Group {
  const g = new THREE.Group();
  const rColor = RARITIES[item.rarity].hex;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.44, 18),
    new THREE.MeshBasicMaterial({ color: rColor, side: THREE.DoubleSide, transparent: true, opacity: 0.78 }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  g.add(ring);

  const floatGroup = new THREE.Group();
  floatGroup.position.y = 0.46;
  floatGroup.name = 'float';
  g.add(floatGroup);

  if (item.kind === 'weapon') {
    const w = buildWeaponMesh(item.itemId as WeaponId, 'iron');
    w.scale.setScalar(1.1);
    floatGroup.add(w);
  } else if (item.kind === 'scope') {
    const s = buildScopeMesh(item.itemId as ScopeId);
    s.scale.setScalar(2.4);
    floatGroup.add(s);
  } else if (item.kind === 'helmet') {
    const h = buildRealisticHelmetMesh(item.level || 1);
    h.scale.setScalar(1.55);
    h.position.y = -0.02;
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.012, 6, 18),
      new THREE.MeshBasicMaterial({ color: rColor, transparent: true, opacity: 0.78 }),
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -0.1;
    floatGroup.add(h, collar);
  } else if (item.kind === 'armor') {
    const a = buildRealisticArmorMesh(item.level || 1, rColor);
    a.scale.setScalar(1.12);
    floatGroup.add(a);
  } else if (item.kind === 'backpack') {
    const b = buildRealisticBackpackMesh(item.level || 1);
    b.scale.setScalar(1.18);
    floatGroup.add(b);
  } else if (item.kind === 'ammo') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.24), stdMat(0x4b5a3c, 0.68, 0.35));
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.05, 0.25), stdMat(rColor, 0.45, 0.2));
    floatGroup.add(box, stripe);
  } else if (item.kind === 'grenade') {
    const col = item.itemId === 'frag' ? 0x3e523a : item.itemId === 'smoke' ? 0x64748b : 0xd1d5db;
    const body = new THREE.Mesh(
      item.itemId === 'frag' ? new THREE.SphereGeometry(0.14, 10, 8) : new THREE.CylinderGeometry(0.085, 0.085, 0.26, 10),
      stdMat(col, 0.5, 0.5),
    );
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 6, 14), stdMat(rColor, 0.35, 0.4));
    band.rotation.x = Math.PI / 2;
    floatGroup.add(body, band);
  } else if (item.kind === 'heal') {
    const isMed = item.itemId === 'medkit';
    const box = new THREE.Mesh(new THREE.BoxGeometry(isMed ? 0.38 : 0.24, isMed ? 0.28 : 0.16, isMed ? 0.2 : 0.2), stdMat(0xf1f5f9, 0.55, 0.1));
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(isMed ? 0.18 : 0.1, 0.05, isMed ? 0.22 : 0.22), stdMat(0xef4444, 0.4, 0.1));
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.05, isMed ? 0.18 : 0.1, isMed ? 0.22 : 0.22), stdMat(0xef4444, 0.4, 0.1));
    floatGroup.add(box, crossH, crossV);
  }

  return g;
}

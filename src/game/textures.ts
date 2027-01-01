import * as THREE from 'three';

export interface WarehouseTextures {
  floorMap: THREE.CanvasTexture;
  floorRough: THREE.CanvasTexture;
  wallMap: THREE.CanvasTexture;
  crateMap: THREE.CanvasTexture;
  containerBump: THREE.CanvasTexture;
  steelPlateMap: THREE.CanvasTexture;
  hazardMap: THREE.CanvasTexture;
  ceilingMap: THREE.CanvasTexture;
  targetMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTex(canvas: HTMLCanvasElement, repeatX: number, repeatY: number, isColor: boolean, maxAniso: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  tex.needsUpdate = true;
  return tex;
}

export function createWarehouseTextures(maxAniso: number): WarehouseTextures {
  // 1. Poured concrete floor with expansion joints & subtle wear
  const [fc, fctx] = makeCanvas(512, 512);
  fctx.fillStyle = '#3c4149';
  fctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 50 + Math.floor(Math.random() * 26);
    fctx.fillStyle = `rgba(${v},${v + 3},${v + 7},0.22)`;
    fctx.fillRect(x, y, 2 + Math.random() * 5, 2 + Math.random() * 5);
  }
  // Subtle oil stains
  for (let i = 0; i < 6; i++) {
    const g = fctx.createRadialGradient(
      Math.random() * 512, Math.random() * 512, 5,
      Math.random() * 512, Math.random() * 512, 60,
    );
    g.addColorStop(0, 'rgba(20, 22, 26, 0.22)');
    g.addColorStop(1, 'rgba(20, 22, 26, 0)');
    fctx.fillStyle = g;
    fctx.fillRect(0, 0, 512, 512);
  }
  // Expansion joint grid
  fctx.strokeStyle = 'rgba(24, 28, 34, 0.72)';
  fctx.lineWidth = 3;
  fctx.strokeRect(0, 0, 256, 256);
  fctx.strokeRect(256, 0, 256, 256);
  fctx.strokeRect(0, 256, 256, 256);
  fctx.strokeRect(256, 256, 256, 256);
  // Subtle highlight on slab edge
  fctx.strokeStyle = 'rgba(130, 140, 155, 0.14)';
  fctx.lineWidth = 1;
  fctx.strokeRect(3, 3, 250, 250);
  const floorMap = configureTex(fc, 10, 8, true, maxAniso);

  // Floor roughness
  const [frc, frctx] = makeCanvas(256, 256);
  frctx.fillStyle = '#c8c8c8';
  frctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1500; i++) {
    const g = 140 + Math.floor(Math.random() * 90);
    frctx.fillStyle = `rgb(${g},${g},${g})`;
    frctx.fillRect(Math.random() * 256, Math.random() * 256, 8, 8);
  }
  const floorRough = configureTex(frc, 10, 8, false, maxAniso);

  // 2. Industrial concrete/metal wall panels
  const [wc, wctx] = makeCanvas(512, 512);
  wctx.fillStyle = '#333b45';
  wctx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 32) {
    wctx.fillStyle = x % 64 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.08)';
    wctx.fillRect(x, 0, 16, 512);
    wctx.fillStyle = 'rgba(0,0,0,0.22)';
    wctx.fillRect(x, 0, 2, 512);
  }
  // Lower concrete dado band
  wctx.fillStyle = '#2c3138';
  wctx.fillRect(0, 340, 512, 172);
  // Amber safety stripe
  wctx.fillStyle = '#c98512';
  wctx.fillRect(0, 332, 512, 10);
  wctx.fillStyle = '#1f2329';
  for (let x = -20; x < 540; x += 36) {
    wctx.beginPath();
    wctx.moveTo(x, 332);
    wctx.lineTo(x + 16, 332);
    wctx.lineTo(x + 8, 342);
    wctx.lineTo(x - 8, 342);
    wctx.closePath();
    wctx.fill();
  }
  const wallMap = configureTex(wc, 6, 1, true, maxAniso);

  // 3. Wooden shipping crate
  const [cc, cctx] = makeCanvas(256, 256);
  cctx.fillStyle = '#8b653c';
  cctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    cctx.fillStyle = y % 64 === 0 ? '#966f44' : '#805c36';
    cctx.fillRect(0, y, 256, 30);
    cctx.fillStyle = '#4e351c';
    cctx.fillRect(0, y + 30, 256, 2);
  }
  // Wood grain streaks
  for (let i = 0; i < 400; i++) {
    cctx.fillStyle = Math.random() > 0.5 ? 'rgba(60,35,14,0.12)' : 'rgba(220,185,130,0.08)';
    cctx.fillRect(Math.random() * 256, Math.random() * 256, 28 + Math.random() * 40, 1.5);
  }
  // Diagonal brace & frame
  cctx.strokeStyle = '#6f4f2b';
  cctx.lineWidth = 22;
  cctx.strokeRect(11, 11, 234, 234);
  cctx.beginPath();
  cctx.moveTo(16, 16);
  cctx.lineTo(240, 240);
  cctx.stroke();
  cctx.strokeStyle = '#3f2b16';
  cctx.lineWidth = 2;
  cctx.strokeRect(22, 22, 212, 212);
  // Stencil mark
  cctx.fillStyle = 'rgba(25,18,12,0.45)';
  cctx.font = 'bold 20px monospace';
  cctx.fillText('FRG-04', 38, 210);
  const crateMap = configureTex(cc, 1, 1, true, maxAniso);

  // 4. Corrugated shipping container bump map
  const [cbc, cbctx] = makeCanvas(256, 256);
  for (let x = 0; x < 256; x++) {
    const v = Math.floor(128 + Math.sin((x / 256) * Math.PI * 2 * 14) * 110);
    cbctx.fillStyle = `rgb(${v},${v},${v})`;
    cbctx.fillRect(x, 0, 1, 256);
  }
  const containerBump = configureTex(cbc, 2, 1, false, maxAniso);

  // 5. Steel diamond-plate mezzanine texture
  const [sc, sctx] = makeCanvas(256, 256);
  sctx.fillStyle = '#3b424c';
  sctx.fillRect(0, 0, 256, 256);
  sctx.fillStyle = '#535d6b';
  for (let y = 8; y < 256; y += 24) {
    for (let x = 8; x < 256; x += 24) {
      sctx.save();
      sctx.translate(x + ((y / 24) % 2 === 0 ? 0 : 12), y);
      sctx.rotate(Math.PI / 4);
      sctx.fillRect(-5, -2, 10, 4);
      sctx.restore();
    }
  }
  sctx.strokeStyle = 'rgba(0,0,0,0.35)';
  sctx.lineWidth = 2;
  sctx.strokeRect(0, 0, 256, 256);
  const steelPlateMap = configureTex(sc, 6, 2, true, maxAniso);

  // 6. Yellow/Black hazard stripes
  const [hc, hctx] = makeCanvas(128, 128);
  hctx.fillStyle = '#d97706';
  hctx.fillRect(0, 0, 128, 128);
  hctx.fillStyle = '#181b20';
  for (let i = -128; i < 256; i += 32) {
    hctx.beginPath();
    hctx.moveTo(i, 0);
    hctx.lineTo(i + 16, 0);
    hctx.lineTo(i - 48, 128);
    hctx.lineTo(i - 64, 128);
    hctx.closePath();
    hctx.fill();
  }
  const hazardMap = configureTex(hc, 2, 1, true, maxAniso);

  // 7. Ceiling metal deck
  const [clc, clctx] = makeCanvas(256, 256);
  clctx.fillStyle = '#1f252d';
  clctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    clctx.fillStyle = x % 32 === 0 ? '#272f3a' : '#1b2027';
    clctx.fillRect(x, 0, 8, 256);
  }
  const ceilingMap = configureTex(clc, 14, 10, true, maxAniso);

  // 8. Shooting range tactical target
  const [tc, tctx] = makeCanvas(256, 384);
  tctx.fillStyle = '#d6cfc2';
  tctx.fillRect(0, 0, 256, 384);
  tctx.fillStyle = '#252a32';
  tctx.beginPath();
  tctx.arc(128, 72, 42, 0, Math.PI * 2);
  tctx.fill();
  tctx.fillRect(58, 120, 140, 230);
  // Bullseye rings
  tctx.strokeStyle = '#ef4444';
  tctx.lineWidth = 6;
  tctx.beginPath();
  tctx.arc(128, 200, 44, 0, Math.PI * 2);
  tctx.stroke();
  tctx.beginPath();
  tctx.arc(128, 200, 18, 0, Math.PI * 2);
  tctx.stroke();
  tctx.fillStyle = '#ef4444';
  tctx.beginPath();
  tctx.arc(128, 72, 14, 0, Math.PI * 2);
  tctx.fill();
  const targetMap = configureTex(tc, 1, 1, true, maxAniso);

  return {
    floorMap,
    floorRough,
    wallMap,
    crateMap,
    containerBump,
    steelPlateMap,
    hazardMap,
    ceilingMap,
    targetMap,
    dispose: () => {
      floorMap.dispose();
      floorRough.dispose();
      wallMap.dispose();
      crateMap.dispose();
      containerBump.dispose();
      steelPlateMap.dispose();
      hazardMap.dispose();
      ceilingMap.dispose();
      targetMap.dispose();
    },
  };
}

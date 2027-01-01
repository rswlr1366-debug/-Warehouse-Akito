import * as THREE from 'three';
import {
  MAP_HALF_D,
  MAP_HALF_W,
  MAP_HEIGHT,
  SHOOTING_TARGETS,
  WAREHOUSE_BOXES,
  WAREHOUSE_RAMPS,
} from '../shared/warehouseMap.ts';
import type { WarehouseTextures } from './textures.ts';

export interface ShootingTargetRef {
  id: string;
  mesh: THREE.Group;
  hitMesh: THREE.Mesh;
  hitTimer: number;
}

export interface WarehouseBuildResult {
  group: THREE.Group;
  bulletBlockers: THREE.Object3D[];
  targets: ShootingTargetRef[];
}

export function buildWarehouseScene(tex: WarehouseTextures, shadowsEnabled: boolean): WarehouseBuildResult {
  const group = new THREE.Group();
  const bulletBlockers: THREE.Object3D[] = [];
  const targets: ShootingTargetRef[] = [];

  // Shared materials
  const floorMat = new THREE.MeshStandardMaterial({
    map: tex.floorMap,
    roughnessMap: tex.floorRough,
    roughness: 0.85,
    metalness: 0.08,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: tex.wallMap,
    roughness: 0.82,
    metalness: 0.12,
  });
  const ceilingMat = new THREE.MeshStandardMaterial({
    map: tex.ceilingMap,
    roughness: 0.78,
    metalness: 0.35,
  });
  const steelDarkMat = new THREE.MeshStandardMaterial({
    color: 0x262c35,
    roughness: 0.45,
    metalness: 0.78,
  });
  const steelRailMat = new THREE.MeshStandardMaterial({
    color: 0xd98a12,
    roughness: 0.42,
    metalness: 0.55,
  });
  const plateMat = new THREE.MeshStandardMaterial({
    map: tex.steelPlateMap,
    roughness: 0.52,
    metalness: 0.72,
  });
  const crateMat = new THREE.MeshStandardMaterial({
    map: tex.crateMap,
    roughness: 0.86,
    metalness: 0.04,
  });
  const barrierMat = new THREE.MeshStandardMaterial({
    color: 0x6b7280,
    roughness: 0.92,
    metalness: 0.02,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    map: tex.hazardMap,
    roughness: 0.65,
    metalness: 0.12,
  });
  const rackOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xc25d15,
    roughness: 0.48,
    metalness: 0.5,
  });
  const rackBlueMat = new THREE.MeshStandardMaterial({
    color: 0x1e40af,
    roughness: 0.5,
    metalness: 0.55,
  });
  const officeMat = new THREE.MeshStandardMaterial({
    color: 0x4b5563,
    roughness: 0.8,
    metalness: 0.1,
  });

  // Floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(MAP_HALF_W * 2 + 2, MAP_HALF_D * 2 + 2), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = shadowsEnabled;
  group.add(floor);
  bulletBlockers.push(floor);

  // Painted floor lane lines (offset Y >= 0.02 to prevent Z-fighting)
  const lineMat = new THREE.MeshStandardMaterial({
    color: 0xd99a1e,
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const addLine = (x: number, z: number, w: number, d: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.02, z);
    m.receiveShadow = shadowsEnabled;
    group.add(m);
  };
  addLine(0, -14.8, 56, 0.18);
  addLine(0, 14.8, 56, 0.18);
  addLine(-27.8, 0, 0.18, 29.8);
  addLine(27.8, 0, 0.18, 29.8);
  addLine(0, 0, 0.14, 29.6);

  // Ceiling
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(MAP_HALF_W * 2 + 2, MAP_HALF_D * 2 + 2), ceilingMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = MAP_HEIGHT;
  group.add(ceiling);

  // Steel roof trusses & skylight clerestory strips
  for (let x = -24; x <= 24; x += 8) {
    const truss = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, MAP_HALF_D * 2), steelDarkMat);
    truss.position.set(x, MAP_HEIGHT - 0.55, 0);
    group.add(truss);
  }
  const skylightMat = new THREE.MeshBasicMaterial({ color: 0xdbeafe });
  for (let x = -20; x <= 20; x += 10) {
    for (const z of [-11, 0, 11]) {
      const lampFrame = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 0.85), steelDarkMat);
      lampFrame.position.set(x, MAP_HEIGHT - 1.1, z);
      const lampGlow = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.65), skylightMat);
      lampGlow.rotation.x = Math.PI / 2;
      lampGlow.position.set(x, MAP_HEIGHT - 1.2, z);
      group.add(lampFrame, lampGlow);
    }
  }
  // Upper clerestory windows on North & South walls
  const winMat = new THREE.MeshBasicMaterial({ color: 0xbdd7f0 });
  for (const z of [-MAP_HALF_D + 0.08, MAP_HALF_D - 0.08]) {
    for (let x = -24; x <= 24; x += 12) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 1.8), winMat);
      win.position.set(x, MAP_HEIGHT - 2.2, z);
      if (z > 0) win.rotation.y = Math.PI;
      group.add(win);
    }
  }

  // Build colliders & props
  const palletCrateGeo = new THREE.BoxGeometry(1.15, 0.95, 1.15);
  const palletPositions: THREE.Matrix4[] = [];

  for (const b of WAREHOUSE_BOXES) {
    if (b.kind === 'wall') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), wallMat);
      m.position.set(b.x, b.y + b.h / 2, b.z);
      m.receiveShadow = shadowsEnabled;
      group.add(m);
      bulletBlockers.push(m);
    } else if (b.kind === 'pillar') {
      const core = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), steelDarkMat);
      core.position.set(b.x, b.y + b.h / 2, b.z);
      core.castShadow = shadowsEnabled;
      core.receiveShadow = shadowsEnabled;
      const base = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.14, 1.35, b.d + 0.14), hazardMat);
      base.position.set(b.x, 0.675, b.z);
      const flange = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.25, 0.22, b.d + 0.25), steelDarkMat);
      flange.position.set(b.x, 0.11, b.z);
      group.add(core, base, flange);
      bulletBlockers.push(core);
    } else if (b.kind === 'container') {
      const cg = new THREE.Group();
      cg.position.set(b.x, b.y + b.h / 2, b.z);
      const cMat = new THREE.MeshStandardMaterial({
        color: b.color ?? 0x1e4e79,
        roughness: 0.58,
        metalness: 0.52,
        bumpMap: tex.containerBump,
        bumpScale: 0.08,
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), cMat);
      body.castShadow = shadowsEnabled;
      body.receiveShadow = shadowsEnabled;
      cg.add(body);
      // Steel corner frame trim
      const trim = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.08, 0.16, b.d + 0.08), steelDarkMat);
      trim.position.y = b.h / 2 - 0.08;
      const trimB = trim.clone();
      trimB.position.y = -b.h / 2 + 0.08;
      cg.add(trim, trimB);
      group.add(cg);
      bulletBlockers.push(body);
    } else if (b.kind === 'shelf') {
      const rg = new THREE.Group();
      rg.position.set(b.x, b.y, b.z);
      // 4 upright beams
      for (const sx of [-b.w / 2 + 0.12, b.w / 2 - 0.12]) {
        for (const sz of [-b.d / 2 + 0.12, b.d / 2 - 0.12]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, b.h, 0.16), rackBlueMat);
          post.position.set(sx, b.h / 2, sz);
          post.castShadow = shadowsEnabled;
          rg.add(post);
        }
      }
      // Horizontal orange rack beams & shelves
      for (const ly of [0.15, 1.65, 3.15, 4.6]) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.14, b.d), rackOrangeMat);
        beam.position.y = ly;
        rg.add(beam);
        if (ly < 4.5) {
          for (const px of [-b.w / 3, 0, b.w / 3]) {
            const m4 = new THREE.Matrix4().makeTranslation(b.x + px, ly + 0.54, b.z);
            palletPositions.push(m4);
          }
        }
      }
      // Invisible solid blocker for gameplay collision clarity
      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(b.w, b.h, b.d),
        new THREE.MeshBasicMaterial({ visible: false }),
      );
      hitBox.position.y = b.h / 2;
      rg.add(hitBox);
      group.add(rg);
      bulletBlockers.push(hitBox);
    } else if (b.kind === 'crate') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), crateMat);
      m.position.set(b.x, b.y + b.h / 2, b.z);
      m.castShadow = shadowsEnabled;
      m.receiveShadow = shadowsEnabled;
      group.add(m);
      bulletBlockers.push(m);
    } else if (b.kind === 'barrel') {
      const cylMat = new THREE.MeshStandardMaterial({
        color: b.color ?? 0xb91c1c,
        roughness: 0.42,
        metalness: 0.62,
      });
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(b.w * 0.48, b.w * 0.48, b.h, 16), cylMat);
      cyl.position.set(b.x, b.y + b.h / 2, b.z);
      cyl.castShadow = shadowsEnabled;
      cyl.receiveShadow = shadowsEnabled;
      const rib1 = new THREE.Mesh(new THREE.TorusGeometry(b.w * 0.49, 0.025, 8, 16), steelDarkMat);
      rib1.rotation.x = Math.PI / 2;
      rib1.position.set(b.x, b.y + b.h * 0.3, b.z);
      const rib2 = rib1.clone();
      rib2.position.y = b.y + b.h * 0.7;
      group.add(cyl, rib1, rib2);
      bulletBlockers.push(cyl);
    } else if (b.kind === 'barrier') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), barrierMat);
      m.position.set(b.x, b.y + b.h / 2, b.z);
      m.castShadow = shadowsEnabled;
      m.receiveShadow = shadowsEnabled;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.02, 0.14, b.d + 0.02), hazardMat);
      cap.position.set(b.x, b.y + b.h - 0.1, b.z);
      group.add(m, cap);
      bulletBlockers.push(m);
    } else if (b.kind === 'mezzanine') {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), plateMat);
      deck.position.set(b.x, b.y + b.h / 2, b.z);
      deck.castShadow = shadowsEnabled;
      deck.receiveShadow = shadowsEnabled;
      group.add(deck);
      bulletBlockers.push(deck);
      // Support I-beam legs under mezzanine
      for (const lx of [-b.w / 2 + 1.2, -7, 7, b.w / 2 - 1.2]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.45, b.y, 0.45), steelDarkMat);
        leg.position.set(b.x + lx, b.y / 2, b.z + (b.z < 0 ? 3.5 : -3.5));
        leg.castShadow = shadowsEnabled;
        group.add(leg);
      }
    } else if (b.kind === 'railing') {
      const topBar = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.09, 0.09), steelRailMat);
      topBar.position.set(b.x, b.y + b.h, b.z);
      const midBar = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.06, 0.06), steelRailMat);
      midBar.position.set(b.x, b.y + b.h * 0.5, b.z);
      group.add(topBar, midBar);
      const posts = Math.max(2, Math.floor(b.w / 2.5));
      for (let i = 0; i <= posts; i++) {
        const px = b.x - b.w / 2 + (b.w * i) / posts;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, b.h, 0.08), steelDarkMat);
        post.position.set(px, b.y + b.h / 2, b.z);
        group.add(post);
      }
    } else if (b.kind === 'office') {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), officeMat);
      m.position.set(b.x, b.y + b.h / 2, b.z);
      m.castShadow = shadowsEnabled;
      m.receiveShadow = shadowsEnabled;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.04, 0.16, b.d + 0.04), steelRailMat);
      trim.position.set(b.x, b.y + 1.25, b.z);
      group.add(m, trim);
      bulletBlockers.push(m);
    }
  }

  // Instanced pallets/crates loaded onto warehouse racks
  if (palletPositions.length > 0) {
    const inst = new THREE.InstancedMesh(palletCrateGeo, crateMat, palletPositions.length);
    inst.castShadow = false;
    inst.receiveShadow = shadowsEnabled;
    const tint = new THREE.Color();
    palletPositions.forEach((mat, i) => {
      inst.setMatrixAt(i, mat);
      const shade = 0.85 + (i % 5) * 0.06;
      tint.setRGB(shade, shade * 0.96, shade * 0.9);
      inst.setColorAt(i, tint);
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  }

  // Walkable Steel Ramps / Stairs to mezzanines
  for (const r of WAREHOUSE_RAMPS) {
    const len = r.x2 - r.x1;
    const width = r.z2 - r.z1;
    const dy = r.yHigh - r.yLow;
    const slopeLen = Math.hypot(len, dy);
    const angle = Math.atan2(dy, len) * (r.highAtMax ? 1 : -1);

    const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.22, width), plateMat);
    rampMesh.position.set((r.x1 + r.x2) / 2, (r.yLow + r.yHigh) / 2 - 0.11, (r.z1 + r.z2) / 2);
    rampMesh.rotation.z = angle;
    rampMesh.castShadow = shadowsEnabled;
    rampMesh.receiveShadow = shadowsEnabled;
    group.add(rampMesh);
    bulletBlockers.push(rampMesh);

    // Side safety rails along ramp
    for (const sz of [r.z1 + 0.08, r.z2 - 0.08]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.09, 0.09), steelRailMat);
      rail.position.set((r.x1 + r.x2) / 2, (r.yLow + r.yHigh) / 2 + 0.85, sz);
      rail.rotation.z = angle;
      group.add(rail);
    }
  }

  // Reactive tactical shooting targets (great for testing guns & scopes solo or pre-match)
  const targetMat = new THREE.MeshStandardMaterial({ map: tex.targetMap, roughness: 0.72, metalness: 0.15 });
  for (const t of SHOOTING_TARGETS) {
    const tg = new THREE.Group();
    tg.position.set(t.x, t.y, t.z);
    tg.rotation.y = t.yaw;

    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.6), steelDarkMat);
    stand.position.y = 0.05;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 0.1), steelDarkMat);
    post.position.y = 0.55;
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.15, 0.06), targetMat);
    board.position.y = 1.45;
    board.castShadow = shadowsEnabled;
    board.userData = { targetId: t.id, isRangeTarget: true };
    tg.add(stand, post, board);
    group.add(tg);
    targets.push({ id: t.id, mesh: tg, hitMesh: board, hitTimer: 0 });
  }

  return { group, bulletBlockers, targets };
}

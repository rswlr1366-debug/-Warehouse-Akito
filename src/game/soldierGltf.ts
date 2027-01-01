import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';

export const SOLDIER_GLB_URL = 'https://threejs.org/examples/models/gltf/Soldier.glb';

export type SoldierActionName = 'Idle' | 'Walk' | 'Run';

export interface CombatPoseOptions {
  stance: 'stand' | 'crouch' | 'prone';
  moving: boolean;
  sprinting: boolean;
  pitch: number;
  recoil: number;
  time: number;
}

export interface SoldierGltfInstance {
  group: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Partial<Record<SoldierActionName, THREE.AnimationAction>>;
  currentAction: SoldierActionName | null;
  playAction: (name: SoldierActionName, fadeDuration?: number) => void;
  setTimeScale: (scale: number) => void;
  update: (dt: number) => void;

  // Bones
  headBone: THREE.Bone | null;
  spineBone: THREE.Bone | null;
  rightHandBone: THREE.Bone | null;
  leftHandBone: THREE.Bone | null;
  rightArm: THREE.Bone | null;
  rightForeArm: THREE.Bone | null;
  leftArm: THREE.Bone | null;
  leftForeArm: THREE.Bone | null;
  rightUpLeg: THREE.Bone | null;
  rightLeg: THREE.Bone | null;
  leftUpLeg: THREE.Bone | null;
  leftLeg: THREE.Bone | null;

  // Mounts directly attached to respective bones
  helmetMount: THREE.Group;
  backpackMount: THREE.Group;
  weaponMount: THREE.Group;

  // Mesh setters
  setHelmetMesh: (mesh: THREE.Group | null) => void;
  setBackpackMesh: (mesh: THREE.Group | null) => void;
  setWeaponMesh: (mesh: THREE.Group | null) => void;

  // Post-update bone override
  applyCombatPose: (opts: CombatPoseOptions) => void;
}

export interface SoldierGltfHandle {
  getInstance: () => SoldierGltfInstance | null;
  setHelmetMesh: (mesh: THREE.Group | null) => void;
  setBackpackMesh: (mesh: THREE.Group | null) => void;
  setWeaponMesh: (mesh: THREE.Group | null) => void;
}

interface SoldierCacheState {
  status: 'idle' | 'loading' | 'loaded' | 'error';
  gltf: GLTF | null;
  listeners: Array<(gltf: GLTF) => void>;
}

const cache: SoldierCacheState = {
  status: 'idle',
  gltf: null,
  listeners: [],
};

function requestSoldierGltf(onLoaded: (gltf: GLTF) => void): void {
  if (cache.status === 'loaded' && cache.gltf) {
    onLoaded(cache.gltf);
    return;
  }
  if (cache.status === 'error') {
    return;
  }
  cache.listeners.push(onLoaded);
  if (cache.status === 'loading') {
    return;
  }

  cache.status = 'loading';
  const loader = new GLTFLoader();
  loader.load(
    SOLDIER_GLB_URL,
    (gltf) => {
      // Ensure all albedo textures use SRGBColorSpace so the soldier renders accurately
      gltf.scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.frustumCulled = false;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const mat of mats) {
            if (mat && 'map' in mat && mat.map) {
              (mat.map as THREE.Texture).colorSpace = THREE.SRGBColorSpace;
              mat.needsUpdate = true;
            }
          }
        }
      });

      cache.gltf = gltf;
      cache.status = 'loaded';
      const pending = cache.listeners.splice(0);
      for (const cb of pending) cb(gltf);
    },
    undefined,
    (error) => {
      cache.status = 'error';
      cache.listeners.length = 0;
      console.error(
        `[GLTFLoader] Failed to load Soldier.glb from ${SOLDIER_GLB_URL}. No cube/sphere fallback will be drawn.`,
        error,
      );
    },
  );
}

function findBone(root: THREE.Object3D, ...candidateNames: string[]): THREE.Bone | null {
  const normalize = (n: string) => n.replace(/^mixamorig:?/i, '').toLowerCase();
  const normalizedCandidates = candidateNames.map(normalize);
  let found: THREE.Bone | null = null;
  root.traverse((obj) => {
    if (found) return;
    if ((obj as THREE.Bone).isBone) {
      const norm = normalize(obj.name);
      if (normalizedCandidates.includes(norm)) {
        found = obj as THREE.Bone;
      }
    }
  });
  return found;
}

/**
 * Instantiates a cloned animated Soldier.glb rig attached to `targetParent`.
 * Provides bone slots for helmet, backpack, and weapon, and manages two-handed combat
 * aiming grip and stomach-down prone crawling kinematics.
 */
export function attachSoldierGltf(
  targetParent: THREE.Group,
  initialAction: SoldierActionName = 'Idle',
): SoldierGltfHandle {
  let instance: SoldierGltfInstance | null = null;
  let desiredAction: SoldierActionName = initialAction;

  let pendingHelmet: THREE.Group | null = null;
  let pendingBackpack: THREE.Group | null = null;
  let pendingWeapon: THREE.Group | null = null;

  requestSoldierGltf((gltf) => {
    const cloned = SkeletonUtils.clone(gltf.scene) as THREE.Group;
    // Soldier.glb natively faces -Z; rotate 180deg around Y so forward aligns with +Z
    cloned.rotation.y = Math.PI;
    cloned.position.set(0, 0, 0);
    cloned.scale.setScalar(1);

    cloned.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.frustumCulled = false;
      }
    });

    // Locate bones (handles mixamorigHead, mixamorig:Head, and Head)
    const headBone = findBone(cloned, 'Head');
    const spineBone = findBone(cloned, 'Spine2');
    const rightHandBone = findBone(cloned, 'RightHand');
    const leftHandBone = findBone(cloned, 'LeftHand');
    const rightArm = findBone(cloned, 'RightArm');
    const rightForeArm = findBone(cloned, 'RightForeArm');
    const leftArm = findBone(cloned, 'LeftArm');
    const leftForeArm = findBone(cloned, 'LeftForeArm');
    const rightUpLeg = findBone(cloned, 'RightUpLeg');
    const rightLeg = findBone(cloned, 'RightLeg');
    const leftUpLeg = findBone(cloned, 'LeftUpLeg');
    const leftLeg = findBone(cloned, 'LeftLeg');

    // 1. Helmet Mount: attached to headBone (which lives under 0.01-scaled Character root)
    const helmetMount = new THREE.Group();
    helmetMount.name = 'SoldierHelmetMount';
    if (headBone) {
      helmetMount.scale.set(95, 95, 95);
      helmetMount.position.set(0, 12, 2);
      headBone.add(helmetMount);
    } else {
      console.warn('[SoldierGltf] Head bone not found; falling back to root');
      helmetMount.position.set(0, 1.62, 0.05);
      cloned.add(helmetMount);
    }

    // 2. Backpack Mount: attached to spineBone (mixamorigSpine2)
    const backpackMount = new THREE.Group();
    backpackMount.name = 'SoldierBackpackMount';
    if (spineBone) {
      backpackMount.scale.set(85, 85, 85);
      backpackMount.position.set(0, 9, -16);
      backpackMount.rotation.set(0, 0, 0);
      spineBone.add(backpackMount);
    } else {
      console.warn('[SoldierGltf] Spine2 bone not found; falling back to root');
      backpackMount.position.set(0, 1.32, -0.18);
      cloned.add(backpackMount);
    }

    // 3. Weapon Mount: attached to rightHandBone, scaled proportionally to operator hands
    const weaponMount = new THREE.Group();
    weaponMount.name = 'SoldierWeaponMount';
    if (rightHandBone) {
      weaponMount.scale.set(78, 78, 78);
      weaponMount.position.set(0, 2, 1);
      weaponMount.rotation.set(-1.54, -2.94, -0.54);
      rightHandBone.add(weaponMount);
    } else {
      console.warn('[SoldierGltf] RightHand bone not found; falling back to root');
      weaponMount.position.set(-0.18, 1.24, 0.28);
      weaponMount.rotation.set(0, Math.PI, 0);
      cloned.add(weaponMount);
    }

    const setHelmetMesh = (mesh: THREE.Group | null) => {
      while (helmetMount.children.length > 0) {
        helmetMount.remove(helmetMount.children[0]);
      }
      if (mesh) helmetMount.add(mesh);
    };

    const setBackpackMesh = (mesh: THREE.Group | null) => {
      while (backpackMount.children.length > 0) {
        backpackMount.remove(backpackMount.children[0]);
      }
      if (mesh) backpackMount.add(mesh);
    };

    const setWeaponMesh = (mesh: THREE.Group | null) => {
      while (weaponMount.children.length > 0) {
        weaponMount.remove(weaponMount.children[0]);
      }
      if (mesh) weaponMount.add(mesh);
    };

    if (pendingHelmet) setHelmetMesh(pendingHelmet);
    if (pendingBackpack) setBackpackMesh(pendingBackpack);
    if (pendingWeapon) setWeaponMesh(pendingWeapon);

    const mixer = new THREE.AnimationMixer(cloned);
    const actions: Partial<Record<SoldierActionName, THREE.AnimationAction>> = {};

    const findClip = (name: SoldierActionName): THREE.AnimationClip | undefined => {
      const exact = gltf.animations.find((c) => c.name === name);
      if (exact) return exact;
      const lower = name.toLowerCase();
      return gltf.animations.find((c) => c.name.toLowerCase().includes(lower));
    };

    (['Idle', 'Walk', 'Run'] as const).forEach((name) => {
      const clip = findClip(name);
      if (clip) {
        const action = mixer.clipAction(clip);
        action.enabled = true;
        action.setEffectiveWeight(1);
        actions[name] = action;
      } else {
        console.error(
          `[GLTFLoader] Animation clip "${name}" not found inside ${SOLDIER_GLB_URL}. Available clips:`,
          gltf.animations.map((c) => c.name),
        );
      }
    });

    let currentAction: SoldierActionName | null = null;
    const playAction = (name: SoldierActionName, fadeDuration = 0.18) => {
      desiredAction = name;
      if (currentAction === name) return;
      const next = actions[name];
      if (!next) return;
      const prev = currentAction ? actions[currentAction] : undefined;
      if (prev && prev !== next) {
        prev.fadeOut(fadeDuration);
      }
      next.reset().setEffectiveWeight(1).fadeIn(fadeDuration).play();
      currentAction = name;
    };

    const setTimeScale = (scale: number) => {
      mixer.timeScale = scale;
    };

    const update = (dt: number) => {
      mixer.update(dt);
    };

    // Programmatically override arm bone rotations and prone crawl kinematics immediately after mixer.update()
    const applyCombatPose = (opts: CombatPoseOptions) => {
      if (opts.stance === 'prone') {
        // Stop walking/running animation completely when prone
        mixer.timeScale = 0;

        // Tilt head slightly upward so soldier faces forward while lying prone
        if (headBone) headBone.rotation.set(-0.38, 0, 0);

        if (opts.moving) {
          // Dynamic belly crawl kinematics: alternating arm reach & leg kicks with elbows clear of floor
          const crawlCycle = Math.sin(opts.time * 7.2);
          const crawlPhaseLeg = Math.cos(opts.time * 7.2);

          if (rightArm) rightArm.rotation.set(1.02 + crawlCycle * 0.24, -2.64, -0.52);
          if (rightForeArm) rightForeArm.rotation.set(-1.38 + Math.max(0, crawlCycle * 0.22), 0, 0);
          if (leftArm) leftArm.rotation.set(-0.98 - crawlCycle * 0.24, 1.86, -0.52);
          if (leftForeArm) leftForeArm.rotation.set(0.55 + Math.max(0, -crawlCycle * 0.22), 0, 0);

          if (rightUpLeg) rightUpLeg.rotation.x = crawlPhaseLeg * 0.26;
          if (rightLeg) rightLeg.rotation.x = Math.max(0, crawlPhaseLeg * 0.36);
          if (leftUpLeg) leftUpLeg.rotation.x = -crawlPhaseLeg * 0.26;
          if (leftLeg) leftLeg.rotation.x = Math.max(0, -crawlPhaseLeg * 0.36);
        } else {
          // Stationary prone: resting on forearms above ground with weapon held forward
          if (rightArm) rightArm.rotation.set(1.02, -2.64, -0.52);
          if (rightForeArm) rightForeArm.rotation.set(-1.38, 0, 0);
          if (leftArm) leftArm.rotation.set(-0.98, 1.86, -0.52);
          if (leftForeArm) leftForeArm.rotation.set(0.55, 0, 0);

          if (rightUpLeg) rightUpLeg.rotation.x = 0;
          if (rightLeg) rightLeg.rotation.x = 0;
          if (leftUpLeg) leftUpLeg.rotation.x = 0;
          if (leftLeg) leftLeg.rotation.x = 0;
        }
      } else {
        if (headBone) headBone.rotation.set(0, 0, 0);
        // Standing or crouching: locomotion clips drive legs naturally
        mixer.timeScale = opts.moving ? (opts.sprinting ? 1.15 : 1.0) : 1.0;

        // Two-handed forward combat rifle grip overriding idle/walk arm swinging
        const pitchOffset = -opts.pitch * 0.35;
        const recoilKick = opts.recoil * 0.28;

        if (rightArm) {
          rightArm.rotation.set(0.86 + pitchOffset - recoilKick, -2.64, -0.64);
        }
        if (rightForeArm) {
          rightForeArm.rotation.set(-1.5 + recoilKick * 0.3, 0, 0);
        }
        if (leftArm) {
          leftArm.rotation.set(-1.14 + pitchOffset - recoilKick, 1.86, -0.64);
        }
        if (leftForeArm) {
          leftForeArm.rotation.set(0.6, 0, 0);
        }
      }
    };

    targetParent.add(cloned);
    instance = {
      group: cloned,
      mixer,
      actions,
      get currentAction() {
        return currentAction;
      },
      playAction,
      setTimeScale,
      update,
      headBone,
      spineBone,
      rightHandBone,
      leftHandBone,
      rightArm,
      rightForeArm,
      leftArm,
      leftForeArm,
      rightUpLeg,
      rightLeg,
      leftUpLeg,
      leftLeg,
      helmetMount,
      backpackMount,
      weaponMount,
      setHelmetMesh,
      setBackpackMesh,
      setWeaponMesh,
      applyCombatPose,
    };

    playAction(desiredAction, 0);
  });

  return {
    getInstance: () => instance,
    setHelmetMesh: (mesh: THREE.Group | null) => {
      pendingHelmet = mesh;
      if (instance) instance.setHelmetMesh(mesh);
    },
    setBackpackMesh: (mesh: THREE.Group | null) => {
      pendingBackpack = mesh;
      if (instance) instance.setBackpackMesh(mesh);
    },
    setWeaponMesh: (mesh: THREE.Group | null) => {
      pendingWeapon = mesh;
      if (instance) instance.setWeaponMesh(mesh);
    },
  };
}

import * as THREE from 'three';
import {
  createGrassTexture,
  createPalette,
  createSignTexture,
  NightLightRegistry,
  registerEmissiveMaterial,
  ScenePalette,
} from './materials';

export interface AnimatedActor {
  update: (elapsed: number, nightFactor: number) => void;
}

export interface WorldBuildResult {
  landmarkGroups: Map<string, THREE.Group>;
  clickableObjects: THREE.Object3D[];
  animatedActors: AnimatedActor[];
  clouds: THREE.Group[];
}

function tagLandmark(group: THREE.Group, id: string) {
  group.userData.landmarkId = id;
  group.traverse((obj) => {
    obj.userData.landmarkId = id;
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

function addPointLight(
  parent: THREE.Object3D,
  registry: NightLightRegistry,
  color: number,
  maxIntensity: number,
  distance: number,
  x: number,
  y: number,
  z: number,
) {
  const light = new THREE.PointLight(color, 0, distance, 1.8);
  light.position.set(x, y, z);
  light.castShadow = false;
  parent.add(light);
  registry.pointLights.push({ light, maxIntensity });
}

function makeLowPolyTree(
  pal: ScenePalette,
  trunkHeight = 2.6,
  crownScale = 1.0,
  leafMat?: THREE.Material,
): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22 * crownScale, 0.34 * crownScale, trunkHeight, 6),
    pal.woodDark,
  );
  trunk.position.y = trunkHeight / 2;
  g.add(trunk);

  const mat = leafMat ?? pal.leafRich;
  const offsets: Array<[number, number, number, number]> = [
    [0, trunkHeight + 1.1 * crownScale, 0, 1.55 * crownScale],
    [-0.75 * crownScale, trunkHeight + 0.55 * crownScale, 0.45 * crownScale, 1.05 * crownScale],
    [0.72 * crownScale, trunkHeight + 0.6 * crownScale, -0.4 * crownScale, 1.1 * crownScale],
    [0.15 * crownScale, trunkHeight + 2.0 * crownScale, 0.1 * crownScale, 0.95 * crownScale],
  ];
  for (const [x, y, z, r] of offsets) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mat);
    puff.position.set(x, y, z);
    puff.rotation.set(x, y, z);
    g.add(puff);
  }
  return g;
}

function makeBananaTree(pal: ScenePalette, scale = 1.0): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.28, 2.5, 6),
    pal.leafOlive,
  );
  trunk.position.y = 1.25;
  trunk.rotation.z = 0.06;
  g.add(trunk);

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const leafPivot = new THREE.Group();
    leafPivot.position.set(-0.08, 2.4, 0);
    leafPivot.rotation.y = angle;

    const leafGeo = new THREE.BoxGeometry(0.58, 0.06, 2.0);
    leafGeo.translate(0, 0, 1.0);
    const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? pal.leafBright : pal.leafRich);
    leaf.rotation.x = 0.35 + (i % 2) * 0.12;
    leafPivot.add(leaf);
    g.add(leafPivot);
  }

  // Hanging yellow banana bunch + purple flower bud
  const bunch = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.75, 6), pal.goldYellow);
  bunch.position.set(0.25, 1.95, 0.25);
  bunch.rotation.x = Math.PI;
  g.add(bunch);

  const heart = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 5), pal.roseFlower);
  heart.position.set(0.28, 1.48, 0.28);
  heart.rotation.x = Math.PI;
  g.add(heart);

  g.scale.setScalar(scale);
  return g;
}

function makeLilyPad(pal: ScenePalette, r = 0.45, hasFlower = false): THREE.Group {
  const g = new THREE.Group();
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, 0.04, 7, 1, false, 0.3, Math.PI * 1.82),
    pal.leafRich,
  );
  pad.position.y = 0.02;
  g.add(pad);
  if (hasFlower) {
    const flower = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.35, 0), pal.pinkFlower);
    flower.position.y = 0.12;
    g.add(flower);
  }
  return g;
}

function makeStiltHut(
  pal: ScenePalette,
  windowMat: THREE.MeshStandardMaterial,
  registry: NightLightRegistry,
  variant: 'nursery' | 'microbe',
): THREE.Group {
  const g = new THREE.Group();
  // 4 wooden stilts
  const legGeo = new THREE.CylinderGeometry(0.14, 0.16, 1.3, 6);
  const legPos: Array<[number, number]> = [
    [-1.4, -1.1],
    [1.4, -1.1],
    [-1.4, 1.1],
    [1.4, 1.1],
  ];
  for (const [lx, lz] of legPos) {
    const leg = new THREE.Mesh(legGeo, pal.woodDark);
    leg.position.set(lx, 0.65, lz);
    g.add(leg);
  }

  // Floor deck
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.22, 3.0), pal.woodMed);
  deck.position.y = 1.25;
  g.add(deck);

  // Cabin walls
  const walls = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.7, 2.5), pal.woodLight);
  walls.position.y = 2.15;
  g.add(walls);

  // Door + glowing window
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.25, 0.12), pal.woodDark);
  door.position.set(-0.65, 1.95, 1.27);
  g.add(door);

  const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.65, 0.12), windowMat);
  win.position.set(0.65, 2.25, 1.27);
  g.add(win);

  // Thatched hip/gable roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.75, 1.65, 4), pal.thatch);
  roof.position.y = 3.8;
  roof.rotation.y = Math.PI / 4;
  g.add(roof);

  const ridge = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.18, 0.22), pal.thatchDark);
  ridge.position.y = 4.55;
  g.add(ridge);

  // Variant props out front
  if (variant === 'nursery') {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.14, 0.65), pal.woodMed);
    bench.position.set(0, 0.55, 1.85);
    g.add(bench);
    for (let i = -2; i <= 2; i++) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 0.22, 6), pal.roofOrange);
      pot.position.set(i * 0.36, 0.72, 1.85);
      g.add(pot);
      const sprout = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), pal.leafBright);
      sprout.position.set(i * 0.36, 0.92, 1.85);
      g.add(sprout);
    }
  } else {
    // Microbe bank fermentation drums
    const drumPositions: Array<[number, number]> = [
      [-1.1, 1.9],
      [-0.45, 2.05],
      [0.95, 1.95],
    ];
    for (const [dx, dz] of drumPositions) {
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.62, 8), pal.tankBlue);
      drum.position.set(dx, 0.31, dz);
      g.add(drum);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.08, 8), pal.metalDark);
      lid.position.set(dx, 0.64, dz);
      g.add(lid);
    }
  }

  addPointLight(g, registry, 0xffc870, 2.8, 11, 0.5, 2.4, 2.0);
  return g;
}

export function buildLowPolySchoolWorld(
  scene: THREE.Scene,
  registry: NightLightRegistry,
  isSoftwareGl: boolean,
): WorldBuildResult {
  const pal = createPalette();
  const landmarkGroups = new Map<string, THREE.Group>();
  const clickableObjects: THREE.Object3D[] = [];
  const animatedActors: AnimatedActor[] = [];
  const clouds: THREE.Group[] = [];

  // Shared emissive materials that light up at night
  const windowGlowMat = registerEmissiveMaterial(registry, 0x334155, 0xffcf70, 2.5, 0.25);
  const lanternBulbMat = registerEmissiveMaterial(registry, 0xfef08a, 0xffb74d, 3.2, 0.2);
  const fairyPinkMat = registerEmissiveMaterial(registry, 0xfbcfe8, 0xf472b6, 2.4, 0.3);

  // =========================================================================
  // 1. TERRAIN, EXPANDED MEADOW, ROLLING LOW-POLY HILLS & PATHWAYS
  // =========================================================================
  const grassTex = createGrassTexture();
  const groundGeo = new THREE.CircleGeometry(180, 48);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    roughness: 0.94,
    metalness: 0.0,
  });
  const outerGround = new THREE.Mesh(groundGeo, groundMat);
  outerGround.position.y = -0.04;
  outerGround.receiveShadow = true;
  scene.add(outerGround);

  // Slightly raised campus lawn pad
  const campusPad = new THREE.Mesh(
    new THREE.BoxGeometry(74, 0.16, 48),
    new THREE.MeshStandardMaterial({
      color: 0x8ad682,
      roughness: 0.92,
      flatShading: true,
    }),
  );
  campusPad.position.set(1, -0.08, 1);
  campusPad.receiveShadow = true;
  scene.add(campusPad);

  // Distant low-poly hills around horizon so there is no floating void
  const hillMat1 = new THREE.MeshStandardMaterial({ color: 0x6ab563, roughness: 0.95, flatShading: true });
  const hillMat2 = new THREE.MeshStandardMaterial({ color: 0x5aa357, roughness: 0.95, flatShading: true });
  const hillSpecs: Array<[number, number, number, number]> = [
    [-68, -58, 22, 9],
    [-25, -72, 28, 12],
    [32, -68, 25, 11],
    [76, -54, 24, 10],
    [-82, 8, 22, 8],
    [84, 14, 24, 9],
    [-55, 72, 26, 7],
    [52, 74, 24, 7],
  ];
  for (let i = 0; i < hillSpecs.length; i++) {
    const [hx, hz, hr, hh] = hillSpecs[i];
    const hill = new THREE.Mesh(
      new THREE.ConeGeometry(hr, hh, 7),
      i % 2 === 0 ? hillMat1 : hillMat2,
    );
    hill.position.set(hx, hh * 0.42, hz);
    hill.rotation.y = i * 0.7;
    scene.add(hill);
  }

  // Garden footpaths & stepping stones connecting zones
  const addPathStrip = (x: number, z: number, w: number, l: number, rotY = 0) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, l), pal.sandPath);
    p.position.set(x, 0.015, z);
    p.rotation.y = rotY;
    p.receiveShadow = true;
    scene.add(p);
  };
  addPathStrip(0, 12, 3.6, 20); // Main entrance spine up to pink arch
  addPathStrip(0, -5.5, 3.0, 16); // Center path north to chicken coop
  addPathStrip(-11, 8, 20, 2.2, 0.12); // Path toward gazebo & left ponds
  addPathStrip(-14, -10.5, 28, 2.2); // North-west service path
  addPathStrip(15, -10.5, 28, 2.2); // North-east path
  addPathStrip(8, 12, 10, 2.0, -0.2); // Path to welcome sign & canal

  // Cute Low-Poly Garden Streetlamps along the walkways (turn on at night!)
  const streetLampPositions: Array<[number, number]> = [
    [-2.5, 18.2],
    [2.5, 18.2],
    [-2.6, 6.2],
    [2.6, 6.2],
    [-9.5, 10.5],
    [-19.5, 8.0],
    [-12.5, -10.8],
    [-26.0, -10.8],
    [7.2, 9.8],
    [12.5, -10.8],
    [24.0, -10.8],
  ];
  streetLampPositions.forEach(([lx, lz], idx) => {
    const lamp = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.35, 6), pal.metalDark);
    base.position.y = 0.175;
    lamp.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.6, 6), pal.metalDark);
    pole.position.y = 1.48;
    lamp.add(pole);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 6), pal.metalDark);
    cap.position.y = 3.0;
    lamp.add(cap);
    const bulb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), lanternBulbMat);
    bulb.position.y = 2.75;
    lamp.add(bulb);

    lamp.position.set(lx, 0, lz);
    lamp.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = true;
    });
    scene.add(lamp);

    // Every other lamp casts a real PointLight so GPU/shader count stays super efficient
    if (!isSoftwareGl || idx % 2 === 0) {
      addPointLight(lamp, registry, 0xffb84d, idx % 2 === 0 ? 3.5 : 2.5, 12.5, 0, 2.7, 0);
    }
  });

  // =========================================================================
  // 2. BUILD ALL 27 LANDMARKS
  // =========================================================================
  const registerGroup = (id: string, group: THREE.Group, x: number, z: number) => {
    group.position.set(x, 0, z);
    tagLandmark(group, id);
    scene.add(group);
    landmarkGroups.set(id, group);
    clickableObjects.push(group);
  };

  // --- [1] entrance-sign: ศูนย์การเรียนรู้เศรษฐกิจพอเพียง ---
  {
    const g = new THREE.Group();
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.6, 7), pal.woodDark);
    postL.position.set(-2.9, 1.8, 0);
    const postR = postL.clone();
    postR.position.set(2.9, 1.8, 0);
    g.add(postL, postR);

    const signTex = createSignTexture(['ศูนย์การเรียนรู้', 'เศรษฐกิจพอเพียง'], {
      bgColor: '#9c5a25',
      borderColor: '#5c3111',
      textColor: '#fff5d6',
      fontSize: 52,
      width: 640,
      height: 280,
    });
    const boardMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.72 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(6.6, 2.6, 0.35), [
      pal.woodDark,
      pal.woodDark,
      pal.woodDark,
      pal.woodDark,
      boardMat,
      boardMat,
    ]);
    board.position.set(0, 2.55, 0);
    g.add(board);

    // Cute grass tufts & flower boxes at sign base
    for (const sx of [-2.9, 2.9]) {
      const shrub = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), pal.leafBright);
      shrub.position.set(sx, 0.35, 0.35);
      g.add(shrub);
    }
    const spotBulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.16, 0.25), lanternBulbMat);
    spotBulb.position.set(0, 0.12, 1.15);
    g.add(spotBulb);
    addPointLight(g, registry, 0xffd27d, 4.0, 12, 0, 1.8, 1.8);

    registerGroup('entrance-sign', g, 0, 20.5);
  }

  // --- [2] fences: รั้วซ้าย-ขวา ด้านหน้า ---
  {
    const g = new THREE.Group();
    const buildFenceRun = (startX: number, count: number) => {
      const run = new THREE.Group();
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(count * 1.15, 0.16, 0.14), pal.woodDark);
      railTop.position.set(startX + (count * 1.15) / 2 - 0.55, 1.55, 0);
      const railBot = railTop.clone();
      railBot.position.y = 0.65;
      run.add(railTop, railBot);

      for (let i = 0; i < count; i++) {
        const picket = new THREE.Mesh(
          new THREE.BoxGeometry(0.75, 2.15, 0.22),
          i % 3 === 0 ? pal.woodDark : i % 2 === 0 ? pal.woodMed : pal.woodLight,
        );
        picket.position.set(startX + i * 1.15, 1.075, 0.08);
        run.add(picket);
      }
      return run;
    };
    // Left fence run relative to landmark group position (-14, 0, 21.5)
    g.add(buildFenceRun(-18, 24));
    // Right fence run
    g.add(buildFenceRun(19, 24));
    registerGroup('fences', g, -14, 21.5);
  }

  // --- [3] pink-arch: ซุ้มพวงชมพู ---
  {
    const g = new THREE.Group();
    const archCurvePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = (i / 16) * Math.PI;
      archCurvePts.push(new THREE.Vector3(-Math.cos(t) * 2.7, 2.1 + Math.sin(t) * 3.1, 0));
    }
    const archCurve = new THREE.CatmullRomCurve3(archCurvePts);
    const frameGeo = new THREE.TubeGeometry(archCurve, 20, 0.18, 6, false);

    const frameF = new THREE.Mesh(frameGeo, pal.woodMed);
    frameF.position.z = 0.75;
    const frameB = new THREE.Mesh(frameGeo, pal.woodMed);
    frameB.position.z = -0.75;
    g.add(frameF, frameB);

    // Side pillars
    for (const px of [-2.7, 2.7]) {
      for (const pz of [-0.75, 0.75]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 2.2, 6), pal.woodDark);
        col.position.set(px, 1.1, pz);
        g.add(col);
      }
    }

    // Lush foliage + pink/rose/cream blossoms + fairy lights
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      const pt = archCurve.getPoint(t);
      const zSpread = (i % 3 - 1) * 0.65;
      const leaf = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.45 + (i % 2) * 0.12, 0),
        i % 2 === 0 ? pal.leafRich : pal.leafBright,
      );
      leaf.position.set(pt.x, pt.y, zSpread);
      g.add(leaf);

      const flowerMat = i % 3 === 0 ? pal.pinkFlower : i % 3 === 1 ? pal.roseFlower : pal.creamFlower;
      const blossom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), flowerMat);
      blossom.position.set(pt.x * 1.06, pt.y + 0.14, zSpread + (i % 2 === 0 ? 0.28 : -0.28));
      g.add(blossom);

      if (i % 3 === 0) {
        const fairy = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), fairyPinkMat);
        fairy.position.set(pt.x * 0.94, pt.y - 0.12, zSpread * 0.8);
        g.add(fairy);
      }
    }
    addPointLight(g, registry, 0xff85c0, 3.2, 11, 0, 4.0, 0);
    registerGroup('pink-arch', g, 0, 2.5);
  }

  // --- [4] chrysanthemum: ดอกเก็กฮวย ---
  {
    const g = new THREE.Group();
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.24, 8), pal.soil);
    bed.position.y = 0.12;
    g.add(bed);
    const flowerPositions: Array<[number, number, number]> = [
      [-0.9, 0.6, -0.7],
      [0.4, 0.95, -0.8],
      [-0.2, 0.75, 0.2],
      [1.0, 0.65, 0.4],
      [-0.9, 0.55, 0.9],
      [0.1, 0.6, 1.1],
    ];
    for (const [fx, fh, fz] of flowerPositions) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, fh, 5), pal.leafDeep);
      stem.position.set(fx, 0.2 + fh / 2, fz);
      g.add(stem);
      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.18), pal.leafRich);
      leaf.position.set(fx + 0.12, 0.2 + fh * 0.55, fz);
      g.add(leaf);
      const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), pal.goldYellow);
      bloom.scale.set(1, 0.68, 1);
      bloom.position.set(fx, 0.24 + fh, fz);
      g.add(bloom);
    }
    registerGroup('chrysanthemum', g, -5.8, 1.8);
  }

  // --- [5] chicken-coop: เล้าไก่ ---
  {
    const g = new THREE.Group();
    // Wooden stilts & coop box
    for (const [cx, cz] of [[-1.6, -0.9], [0.2, -0.9], [-1.6, 0.9], [0.2, 0.9]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.9, 6), pal.woodDark);
      leg.position.set(cx, 0.45, cz);
      g.add(leg);
    }
    const coopBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.45, 2.0), pal.woodLight);
    coopBody.position.set(-0.7, 1.55, 0);
    g.add(coopBody);

    const coopRoof = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 2.4), pal.roofGreen);
    coopRoof.position.set(-0.7, 2.45, 0);
    coopRoof.rotation.z = -0.18;
    g.add(coopRoof);

    // Nesting box on left
    const nestBox = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.75, 1.2), pal.woodMed);
    nestBox.position.set(-2.0, 1.35, 0);
    g.add(nestBox);

    // Wire run on right
    const runFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.5, 2.0), pal.woodDark);
    runFrame.position.set(1.5, 0.75, 0);
    const wireBox = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.4, 1.9),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, wireframe: true }),
    );
    wireBox.position.set(1.5, 0.75, 0);
    runFrame.visible = false;
    g.add(wireBox);
    const runRoof = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 2.2), pal.roofGreen);
    runRoof.position.set(1.5, 1.55, 0);
    g.add(runRoof);

    // Wooden ramp
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 0.55), pal.woodMed);
    ramp.position.set(0.75, 0.52, 0.95);
    ramp.rotation.z = -0.52;
    g.add(ramp);

    // Cute animated chickens!
    const chickens: THREE.Group[] = [];
    const chickenSpecs: Array<[number, number, number]> = [
      [-1.1, 1.85, 0xf59e0b],
      [1.2, 1.65, 0xea580c],
      [2.1, 1.35, 0xfef3c7],
    ];
    chickenSpecs.forEach(([chX, chZ, col], idx) => {
      const ch = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.28, 0),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.75, flatShading: true }),
      );
      body.position.y = 0.28;
      ch.add(body);
      const head = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.16, 0),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.75, flatShading: true }),
      );
      head.position.set(0.18, 0.52, 0);
      ch.add(head);
      const comb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.06), pal.roseFlower);
      comb.position.set(0.18, 0.68, 0);
      ch.add(comb);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), pal.goldYellow);
      beak.rotation.z = -Math.PI / 2;
      beak.position.set(0.34, 0.5, 0);
      ch.add(beak);

      ch.position.set(chX, 0, chZ);
      ch.rotation.y = idx * 1.4;
      g.add(ch);
      chickens.push(ch);
    });

    animatedActors.push({
      update: (elapsed) => {
        chickens.forEach((ch, idx) => {
          ch.rotation.z = Math.max(0, Math.sin(elapsed * 3.5 + idx * 2.1)) * 0.25;
          ch.position.y = Math.abs(Math.sin(elapsed * 2.4 + idx)) * 0.05;
        });
      },
    });

    addPointLight(g, registry, 0xffd480, 2.2, 9, 0.4, 1.9, 0.5);
    registerGroup('chicken-coop', g, -0.8, -14.5);
  }

  // --- [6] gazebo: ซุ้มรับรอง ---
  {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.5, 0.36, 8), pal.stone);
    base.position.y = 0.18;
    g.add(base);

    const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.9, 2.9, 0.14, 8), pal.woodMed);
    floor.position.y = 0.42;
    g.add(floor);

    // 4 pillars + low railing bench
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const px = Math.cos(ang) * 2.2;
      const pz = Math.sin(ang) * 2.2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 2.6, 6), pal.woodDark);
      col.position.set(px, 1.72, pz);
      g.add(col);
    }

    const bench = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.22, 5, 8), pal.woodLight);
    bench.rotation.x = Math.PI / 2;
    bench.position.y = 0.85;
    g.add(bench);

    // Warm coral inner ceiling & curved green two-tier Thai roof
    const ceiling = new THREE.Mesh(new THREE.ConeGeometry(3.2, 0.6, 8), pal.pigPink);
    ceiling.position.y = 2.9;
    g.add(ceiling);

    const roof1 = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.25, 8), pal.roofGreen);
    roof1.position.y = 3.55;
    g.add(roof1);

    const roof2 = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.1, 8), pal.roofGreen);
    roof2.position.y = 4.35;
    g.add(roof2);

    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.9, 6), pal.goldMetal);
    spire.position.y = 5.2;
    g.add(spire);

    const lantern = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 0), lanternBulbMat);
    lantern.position.y = 2.65;
    g.add(lantern);
    addPointLight(g, registry, 0xffc864, 3.8, 12, 0, 2.5, 0);

    registerGroup('gazebo', g, -12.5, 13.5);
  }

  // --- [7] herb-bed: ชาเสือมังกร ---
  {
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.72, 2.5), pal.woodMed);
    box.position.y = 0.36;
    g.add(box);
    const soilTop = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.14, 2.2), pal.soil);
    soilTop.position.y = 0.7;
    g.add(soilTop);

    for (let i = 0; i < 22; i++) {
      const bx = -1.4 + (i % 6) * 0.56;
      const bz = -0.75 + Math.floor(i / 6) * 0.48;
      const blade = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 1.1 + (i % 3) * 0.35, 4),
        i % 2 === 0 ? pal.leafDeep : pal.leafRich,
      );
      blade.position.set(bx, 1.25, bz);
      blade.rotation.z = ((i % 5) - 2) * 0.16;
      blade.rotation.x = ((i % 3) - 1) * 0.14;
      g.add(blade);
    }
    registerGroup('herb-bed', g, -22, 13);
  }

  // --- [8] left-ponds: บ่อปลา (โซนซ้าย 3 บ่อ) ---
  {
    const g = new THREE.Group();
    const koiList: Array<{ mesh: THREE.Group; centerZ: number; phase: number }> = [];
    const zOffsets = [-6.0, 0, 6.0];
    zOffsets.forEach((pz, idx) => {
      const pond = new THREE.Group();
      pond.position.set(0, 0, pz);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.32, 6, 12), pal.stone);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.12;
      pond.add(rim);

      const water = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.16, 12), pal.pondWater);
      water.position.y = 0.1;
      pond.add(water);

      pond.add(makeLilyPad(pal, 0.42, true));
      const pad2 = makeLilyPad(pal, 0.36, idx % 2 === 0);
      pad2.position.set(0.9, 0.16, -0.6);
      pond.add(pad2);

      // Cattails on pond edge
      for (let c = 0; c < 3; c++) {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.2, 5), pal.leafDeep);
        stalk.position.set(-1.8 + c * 0.25, 0.6, -1.1 + c * 0.2);
        pond.add(stalk);
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.32, 6), pal.woodDark);
        head.position.set(-1.8 + c * 0.25, 1.05, -1.1 + c * 0.2);
        pond.add(head);
      }

      // Swimming Koi fish
      const fish = new THREE.Group();
      const body = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.55, 5), pal.orangeAccent);
      body.rotation.x = Math.PI / 2;
      fish.add(body);
      fish.position.set(0.6, 0.16, 0.6);
      pond.add(fish);
      koiList.push({ mesh: fish, centerZ: 0, phase: idx * 2.1 });

      g.add(pond);
    });

    animatedActors.push({
      update: (elapsed) => {
        koiList.forEach(({ mesh, phase }) => {
          const t = elapsed * 1.1 + phase;
          mesh.position.x = Math.cos(t) * 1.1;
          mesh.position.z = Math.sin(t) * 1.1;
          mesh.rotation.y = -t;
        });
      },
    });
    registerGroup('left-ponds', g, -30.5, 9.5);
  }

  // --- [9] em-garden: แปลงการใช้ EM ---
  {
    const g = new THREE.Group();
    // Small bed on left
    const smallBox = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.55, 2.0), pal.woodMed);
    smallBox.position.set(-3.1, 0.275, 0.4);
    g.add(smallBox);
    const smallSoil = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.12, 1.75), pal.soil);
    smallSoil.position.set(-3.1, 0.54, 0.4);
    g.add(smallSoil);
    for (let i = 0; i < 6; i++) {
      const veg = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), pal.leafBright);
      veg.position.set(-3.6 + (i % 3) * 0.5, 0.72, 0.1 + Math.floor(i / 3) * 0.55);
      g.add(veg);
    }

    // Main fenced EM vegetable bed
    const mainBox = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.5, 3.8), pal.soil);
    mainBox.position.set(1.2, 0.25, 0);
    g.add(mainBox);

    // Picket trim around main EM bed
    for (let x = -0.9; x <= 3.3; x += 0.52) {
      for (const z of [-1.95, 1.95]) {
        const pk = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, 0.14), pal.woodLight);
        pk.position.set(x, 0.425, z);
        g.add(pk);
      }
    }
    for (let z = -1.6; z <= 1.6; z += 0.52) {
      for (const x of [-1.05, 3.45]) {
        const pk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.32), pal.woodLight);
        pk.position.set(x, 0.425, z);
        g.add(pk);
      }
    }

    // Cabbages & Carrots
    for (let r = 0; r < 3; r++) {
      const cab = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), pal.leafBright);
      cab.position.set(0.0 + r * 0.95, 0.68, -0.9);
      g.add(cab);

      const carrotTop = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 5), pal.leafRich);
      carrotTop.position.set(0.0 + r * 0.95, 0.8, 0.3);
      g.add(carrotTop);
      const carrotRoot = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 5), pal.orangeAccent);
      carrotRoot.rotation.x = Math.PI;
      carrotRoot.position.set(0.0 + r * 0.95, 0.54, 0.3);
      g.add(carrotRoot);

      const beet = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), pal.roseFlower);
      beet.position.set(0.0 + r * 0.95, 0.62, 1.25);
      g.add(beet);
    }

    // Blue watering can next to bed
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.52, 8), pal.tankBlue);
    can.position.set(4.1, 0.26, 0.6);
    g.add(can);
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.48, 6), pal.tankBlue);
    spout.position.set(3.8, 0.42, 0.6);
    spout.rotation.z = 0.75;
    g.add(spout);

    registerGroup('em-garden', g, -19, -2);
  }

  // --- [10] mango-tree: ต้นมะม่วง ---
  {
    const g = new THREE.Group();
    const mangoTree = makeLowPolyTree(pal, 3.2, 1.35, pal.leafRich);
    g.add(mangoTree);

    // Golden mangoes hanging under canopy
    const mangoOffsets: Array<[number, number, number]> = [
      [-1.0, 3.5, 0.9],
      [0.9, 3.7, 0.85],
      [0.1, 3.3, -1.1],
      [-0.6, 4.1, -0.7],
      [1.1, 3.4, -0.3],
    ];
    for (const [mx, my, mz] of mangoOffsets) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), pal.goldYellow);
      m.scale.set(0.85, 1.3, 0.85);
      m.position.set(mx, my, mz);
      g.add(m);
    }

    // Woodland backdrop trees just behind mango tree (matching the map)
    const bgTree1 = makeLowPolyTree(pal, 2.8, 0.95, pal.leafOlive);
    bgTree1.position.set(-1.8, 0, -3.5);
    const bgTree2 = makeLowPolyTree(pal, 3.4, 1.05, pal.leafDeep);
    bgTree2.position.set(1.6, 0, -4.0);
    g.add(bgTree1, bgTree2);

    registerGroup('mango-tree', g, -30.5, -2.5);
  }

  // --- [11] nursery: โรงเพาะชำ ---
  registerGroup('nursery', makeStiltHut(pal, windowGlowMat, registry, 'nursery'), -30.5, -15.5);

  // --- [12] compost: กองปุ๋ยหมัก ---
  {
    const g = new THREE.Group();
    // Slatted wooden compost bin
    for (const [cx, cz] of [[-1.1, -1.0], [1.1, -1.0], [-1.1, 1.0], [1.1, 1.0]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.9, 0.22), pal.woodDark);
      post.position.set(cx, 0.95, cz);
      g.add(post);
    }
    for (let h = 0.28; h <= 1.65; h += 0.34) {
      const slatF = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.22, 0.1), pal.woodMed);
      slatF.position.set(0, h, 1.02);
      const slatB = slatF.clone();
      slatB.position.z = -1.02;
      const slatL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 2.1), pal.woodMed);
      slatL.position.set(-1.12, h, 0);
      const slatR = slatL.clone();
      slatR.position.x = 1.12;
      g.add(slatF, slatB, slatL, slatR);
    }
    const pile = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), pal.soil);
    pile.scale.set(1.15, 0.85, 1.0);
    pile.position.y = 1.2;
    g.add(pile);

    // Organic green/orange scraps on top
    for (let i = 0; i < 6; i++) {
      const scrap = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.22, 0),
        i % 2 === 0 ? pal.leafOlive : pal.orangeAccent,
      );
      scrap.position.set((i - 2.5) * 0.32, 1.9, (i % 2 - 0.5) * 0.5);
      g.add(scrap);
    }
    registerGroup('compost', g, -23, -15.5);
  }

  // --- [13] pig-pen: คอกหมู ---
  {
    const g = new THREE.Group();
    const ground = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 3.4), pal.soil);
    ground.position.y = 0.05;
    g.add(ground);

    // Wooden fence enclosure
    for (let x = -1.9; x <= 1.9; x += 0.95) {
      for (const z of [-1.65, 1.65]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.35, 0.16), pal.woodDark);
        post.position.set(x, 0.675, z);
        g.add(post);
      }
    }
    for (const z of [-1.65, 1.65]) {
      for (const ry of [0.55, 1.05]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.14, 0.1), pal.woodLight);
        rail.position.set(0, ry, z);
        g.add(rail);
      }
    }
    for (const x of [-1.9, 1.9]) {
      for (const ry of [0.55, 1.05]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.14, 3.3), pal.woodLight);
        rail.position.set(x, ry, 0);
        g.add(rail);
      }
    }

    // Two cute Low-Poly Pink Pigs!
    const pigs: THREE.Group[] = [];
    const pigSpecs: Array<[number, number, number]> = [
      [-0.65, 0.25, 1.0],
      [0.85, -0.35, 0.78],
    ];
    pigSpecs.forEach(([px, pz, sc], idx) => {
      const pig = new THREE.Group();
      const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), pal.pigPink);
      body.scale.set(1.25, 0.95, 0.95);
      body.position.y = 0.65;
      pig.add(body);
      const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), pal.pigPink);
      head.position.set(0.68, 0.85, 0);
      pig.add(head);
      const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.16, 6), pal.pinkFlower);
      snout.rotation.z = Math.PI / 2;
      snout.position.set(1.06, 0.8, 0);
      pig.add(snout);
      for (const ez of [-0.22, 0.22]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 4), pal.pigPink);
        ear.position.set(0.6, 1.22, ez);
        pig.add(ear);
      }
      for (const [lx, lz] of [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.42, 5), pal.pigPink);
        leg.position.set(lx, 0.21, lz);
        pig.add(leg);
      }
      pig.position.set(px, 0, pz);
      pig.scale.setScalar(sc);
      pig.rotation.y = idx === 0 ? -0.4 : 2.3;
      g.add(pig);
      pigs.push(pig);
    });

    animatedActors.push({
      update: (elapsed) => {
        pigs.forEach((p, idx) => {
          p.position.y = Math.abs(Math.sin(elapsed * 2.1 + idx * 1.5)) * 0.08;
        });
      },
    });
    registerGroup('pig-pen', g, -15.5, -15);
  }

  // --- [14] microbe-bank: ธนาคารจุลินทรีย์ ---
  registerGroup('microbe-bank', makeStiltHut(pal, windowGlowMat, registry, 'microbe'), -8.2, -15.5);

  // --- [15] welcome-sign: ป้ายยินดีต้อนรับ + ถังเก็บน้ำ ---
  {
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 2.7, 6), pal.woodDark);
    post.position.set(0, 1.35, 0);
    g.add(post);

    const wTex = createSignTexture(['ยินดีต้อนรับ'], {
      bgColor: '#945b2c',
      borderColor: '#5c3413',
      textColor: '#fff8e7',
      fontSize: 66,
      width: 512,
      height: 192,
    });
    const wMat = new THREE.MeshStandardMaterial({ map: wTex, roughness: 0.72 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.1, 0.22), [
      pal.woodDark,
      pal.woodDark,
      pal.woodDark,
      pal.woodDark,
      wMat,
      wMat,
    ]);
    board.position.set(0, 2.25, 0);
    board.rotation.z = -0.05;
    g.add(board);

    // Large blue water tank behind welcome sign (faithful to reference map!)
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 2.7, 12), pal.tankBlue);
    tank.position.set(1.2, 1.35, -2.5);
    g.add(tank);
    const tankCap = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.15, 0.45, 12), pal.tankBlue);
    tankCap.position.set(1.2, 2.9, -2.5);
    g.add(tankCap);
    const faucet = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.45), pal.stone);
    faucet.position.set(1.2, 0.45, -1.25);
    g.add(faucet);

    const nearbyBanana = makeBananaTree(pal, 0.92);
    nearbyBanana.position.set(2.5, 0, -0.3);
    g.add(nearbyBanana);

    addPointLight(g, registry, 0xffd27d, 2.2, 8, 0, 2.2, 0.8);
    registerGroup('welcome-sign', g, 5.5, 11.5);
  }

  // --- [16] canal: คลองไส้ไก่ ---
  {
    const g = new THREE.Group();
    const canalCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-12.5, 0.06, 4.8),
      new THREE.Vector3(-6.0, 0.06, 2.5),
      new THREE.Vector3(-0.5, 0.06, 1.6),
      new THREE.Vector3(5.5, 0.06, -1.8),
      new THREE.Vector3(10.5, 0.06, -7.8),
    ]);

    // Sloped grassy bank underneath
    const bankGeo = new THREE.TubeGeometry(canalCurve, 32, 1.95, 8, false);
    bankGeo.scale(1, 0.16, 1);
    const bank = new THREE.Mesh(bankGeo, pal.leafOlive);
    bank.position.y = 0.03;
    g.add(bank);

    // Bright blue water ribbon
    const waterGeo = new THREE.TubeGeometry(canalCurve, 32, 1.35, 8, false);
    waterGeo.scale(1, 0.14, 1);
    const waterRibbon = new THREE.Mesh(waterGeo, pal.water);
    waterRibbon.position.y = 0.09;
    g.add(waterRibbon);

    // Tiny wooden rowboat bobbing in the canal
    const boat = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.28, 1.6), pal.woodMed);
    boat.add(hull);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.25), pal.woodDark);
    seat.position.y = 0.15;
    boat.add(seat);
    const boatPt = canalCurve.getPoint(0.45);
    boat.position.set(boatPt.x, 0.2, boatPt.z);
    boat.rotation.y = 0.85;
    g.add(boat);

    // Floating lotus pads in canal
    const lilyPt = canalCurve.getPoint(0.72);
    const canalLily = makeLilyPad(pal, 0.4, true);
    canalLily.position.set(lilyPt.x, 0.2, lilyPt.z);
    g.add(canalLily);

    // Row of flowering border plants along the lower bank (matching map)
    for (let i = 0; i < 10; i++) {
      const fx = -3.0 + i * 1.1;
      const fz = 5.4 - i * 0.42;
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), pal.leafBright);
      bush.position.set(fx, 0.35, fz);
      g.add(bush);
      const fl = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.2, 0),
        i % 2 === 0 ? pal.orangeAccent : pal.pinkFlower,
      );
      fl.position.set(fx, 0.72, fz);
      g.add(fl);
    }

    animatedActors.push({
      update: (elapsed) => {
        boat.position.y = 0.2 + Math.sin(elapsed * 1.8) * 0.04;
        boat.rotation.z = Math.sin(elapsed * 1.4) * 0.06;
      },
    });
    registerGroup('canal', g, 19.5, 10.5);
  }

  // --- [17] banana-trees: ต้นกล้วย ---
  {
    const g = new THREE.Group();
    const b1 = makeBananaTree(pal, 1.15);
    const b2 = makeBananaTree(pal, 0.9);
    b2.position.set(1.5, 0, 1.1);
    b2.rotation.y = 1.4;
    g.add(b1, b2);
    registerGroup('banana-trees', g, 23.8, -0.5);
  }

  // --- [18] planting-bed: แปลงปลูก ---
  {
    const g = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.58, 2.7), pal.woodMed);
    box.position.y = 0.29;
    g.add(box);
    const soilTop = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.14, 2.4), pal.soil);
    soilTop.position.y = 0.56;
    g.add(soilTop);

    for (let i = 0; i < 4; i++) {
      const cab = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), pal.leafBright);
      cab.position.set(-1.1 + (i % 2) * 0.85, 0.78, -0.55 + Math.floor(i / 2) * 1.1);
      g.add(cab);
    }
    // Staked tomato vines on right half
    for (let s = 0; s < 3; s++) {
      const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.5, 5), pal.woodLight);
      stake.position.set(0.6 + s * 0.45, 1.25, -0.4 + (s % 2) * 0.8);
      g.add(stake);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), pal.leafRich);
      bush.position.set(0.6 + s * 0.45, 1.15, -0.4 + (s % 2) * 0.8);
      g.add(bush);
      const tom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), pal.roseFlower);
      tom.position.set(0.72 + s * 0.45, 1.1, -0.25 + (s % 2) * 0.8);
      g.add(tom);
    }
    registerGroup('planting-bed', g, 16, 1.5);
  }

  // --- [19] veg-plot: แปลงผัก ---
  {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.62, 3.6), pal.woodLight);
    frame.position.y = 0.31;
    g.add(frame);
    const dirt = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.14, 3.25), pal.soil);
    dirt.position.y = 0.6;
    g.add(dirt);

    for (let gx = -1.1; gx <= 1.1; gx += 0.72) {
      for (let gz = -1.0; gz <= 1.0; gz += 0.72) {
        const plant = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.28, 0),
          Math.abs(gx + gz) > 1 ? pal.leafRich : pal.leafBright,
        );
        plant.position.set(gx, 0.82, gz);
        g.add(plant);
      }
    }
    // Terracotta pots on corner
    for (let p = 0; p < 2; p++) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.42, 7), pal.roofOrange);
      pot.position.set(2.2, 0.21, -0.8 + p * 0.85);
      g.add(pot);
      const herb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), pal.leafBright);
      herb.position.set(2.2, 0.56, -0.8 + p * 0.85);
      g.add(herb);
    }
    registerGroup('veg-plot', g, 26, -5);
  }

  // --- [20] frog-pond: บ่อกบ ---
  {
    const g = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.28, 6, 12), pal.leafOlive);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.12;
    g.add(rim);

    const water = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.16, 12), pal.pondWater);
    water.position.y = 0.1;
    g.add(water);

    const bigPad = makeLilyPad(pal, 0.95, false);
    bigPad.position.set(0, 0.18, 0);
    g.add(bigPad);

    const padSide = makeLilyPad(pal, 0.42, true);
    padSide.position.set(-1.1, 0.18, 0.7);
    g.add(padSide);

    // Cute Low-Poly Frog sitting on the center lily pad!
    const frog = new THREE.Group();
    const fBody = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), pal.frogGreen);
    fBody.scale.set(1.1, 0.85, 1.15);
    fBody.position.y = 0.28;
    frog.add(fBody);
    for (const ex of [-0.18, 0.18]) {
      const eye = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), pal.wallWhite);
      eye.position.set(ex, 0.56, 0.22);
      frog.add(eye);
      const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), pal.metalDark);
      pupil.position.set(ex, 0.58, 0.31);
      frog.add(pupil);
    }
    frog.position.set(0, 0.2, 0);
    g.add(frog);

    // Cattails
    for (let c = 0; c < 4; c++) {
      const ang = c * 0.45 + 2.2;
      const sx = Math.cos(ang) * 2.1;
      const sz = Math.sin(ang) * 2.1;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.35, 5), pal.leafDeep);
      stalk.position.set(sx, 0.68, sz);
      g.add(stalk);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.32, 6), pal.woodDark);
      tip.position.set(sx, 1.18, sz);
      g.add(tip);
    }

    animatedActors.push({
      update: (elapsed) => {
        const hop = Math.max(0, Math.sin(elapsed * 2.8));
        frog.position.y = 0.2 + Math.pow(hop, 6) * 0.35;
      },
    });
    registerGroup('frog-pond', g, 11, -6.5);
  }

  // --- [21] right-pond: บ่อปลา (โซนขวา) ---
  {
    const g = new THREE.Group();
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.32, 6, 12), pal.stone);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.12;
    g.add(rim);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 0.16, 12), pal.pondWater);
    water.position.y = 0.1;
    g.add(water);

    // Miniature wooden pier/dock
    const dock = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 1.85), pal.woodMed);
    dock.position.set(1.25, 0.34, 1.55);
    dock.rotation.y = -0.35;
    g.add(dock);
    for (const px of [0.85, 1.65]) {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.6, 5), pal.woodDark);
      pile.position.set(px, 0.25, 0.85);
      g.add(pile);
    }

    const p1 = makeLilyPad(pal, 0.44, true);
    p1.position.set(-0.9, 0.18, -0.5);
    const p2 = makeLilyPad(pal, 0.36, false);
    p2.position.set(0.3, 0.18, -1.1);
    g.add(p1, p2);

    const koi = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.55, 5), pal.goldYellow);
    koi.rotation.x = Math.PI / 2;
    koi.position.set(-0.5, 0.16, 0.8);
    g.add(koi);

    animatedActors.push({
      update: (elapsed) => {
        const t = elapsed * 0.95;
        koi.position.x = Math.cos(t) * 1.25;
        koi.position.z = Math.sin(t) * 1.25;
        koi.rotation.y = -t;
      },
    });
    registerGroup('right-pond', g, 19, -6.5);
  }

  // --- [22] soursop-trees: ต้นทุเรียนเทศ ---
  {
    const g = new THREE.Group();
    const tPositions: Array<[number, number, number]> = [
      [0, 0, 1.05],
      [0.8, -3.5, 0.92],
      [-0.5, 3.6, 0.88],
    ];
    for (const [tx, tz, sc] of tPositions) {
      const tr = makeLowPolyTree(pal, 2.8, sc, pal.leafRich);
      tr.position.set(tx, 0, tz);
      g.add(tr);
      // Hanging spiky green soursop fruits
      for (let f = 0; f < 2; f++) {
        const fruit = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 * sc, 0), pal.leafOlive);
        fruit.scale.set(0.85, 1.35, 0.85);
        fruit.position.set(tx + (f === 0 ? -0.55 : 0.5), 2.75 * sc, tz + 0.55);
        g.add(fruit);
      }
    }
    registerGroup('soursop-trees', g, 31.5, -2.5);
  }

  // --- [23] tamarind-fence: รั้วต้นมะขาม ---
  {
    const g = new THREE.Group();
    for (let i = -2; i <= 2; i++) {
      const t = makeLowPolyTree(pal, 2.3 + (i % 2) * 0.35, 0.82, pal.leafDeep);
      t.position.set((i % 2) * 0.45, 0, i * 3.2);
      g.add(t);
    }
    registerGroup('tamarind-fence', g, 34.5, 9.5);
  }

  // --- [24] mushroom-farm: ฟาร์มเห็ด ---
  {
    const g = new THREE.Group();
    const walls = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.0, 3.0), pal.wallWhite);
    walls.position.y = 1.0;
    g.add(walls);

    // Timber framing
    for (const fx of [-1.85, -0.65, 0.65, 1.85]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.05, 3.08), pal.woodDark);
      post.position.set(fx, 1.02, 0);
      g.add(post);
    }

    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.1, 1.8, 4), pal.thatch);
    roof.position.y = 2.9;
    roof.rotation.y = Math.PI / 4;
    g.add(roof);

    const win = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.7, 0.14), windowGlowMat);
    win.position.set(-1.1, 1.1, 1.52);
    g.add(win);

    // Giant cute Oyster Mushroom cluster out front!
    const cluster = new THREE.Group();
    cluster.position.set(1.0, 0.1, 1.8);
    const capSizes: Array<[number, number, number, number]> = [
      [0, 0.85, 0, 0.75],
      [-0.45, 0.55, 0.25, 0.55],
      [0.48, 0.5, 0.2, 0.52],
      [0.05, 0.35, 0.45, 0.42],
    ];
    for (const [mx, my, mz, mr] of capSizes) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, my, 6), pal.wallWhite);
      stem.position.set(mx, my / 2, mz);
      cluster.add(stem);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(mr, 0.28, 7), pal.mushroomCap);
      cap.position.set(mx, my, mz);
      cluster.add(cap);
    }
    g.add(cluster);

    addPointLight(g, registry, 0xffd27d, 2.6, 10, -0.6, 1.6, 2.0);
    registerGroup('mushroom-farm', g, 7.5, -15.5);
  }

  // --- [25] cottage: บ้านพัก ---
  {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.25, 3.8), pal.stone);
    base.position.y = 0.125;
    g.add(base);

    const body = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.3, 3.4), pal.wallCream);
    body.position.y = 1.4;
    g.add(body);

    // Steep pitched orange roof (triangular prism via 4-sided cone stretched)
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.15, 2.2, 4), pal.roofOrange);
    roof.position.y = 3.65;
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.05, 1, 0.92);
    g.add(roof);

    // Brick chimney
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.5, 0.55), pal.roofOrange);
    chimney.position.set(1.1, 3.9, -0.6);
    g.add(chimney);

    // Wooden door
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.45, 0.16), pal.woodMed);
    door.position.set(-0.75, 0.95, 1.72);
    g.add(door);

    // Glowing front & side windows
    const winF = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 0.16), windowGlowMat);
    winF.position.set(0.85, 1.45, 1.72);
    const winS = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 0.95), windowGlowMat);
    winS.position.set(2.02, 1.45, 0);
    const winAttic = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 0.16), windowGlowMat);
    winAttic.position.set(0, 2.95, 1.4);
    g.add(winF, winS, winAttic);

    addPointLight(g, registry, 0xffc66d, 3.6, 13, 0.5, 2.0, 2.3);
    registerGroup('cottage', g, 15.5, -15.5);
  }

  // --- [26] restroom: ห้องน้ำ ---
  {
    const g = new THREE.Group();
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.22, 2.8), pal.stone);
    step1.position.y = 0.11;
    const step2 = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.22, 2.5), pal.stone);
    step2.position.y = 0.33;
    g.add(step1, step2);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.8, 2.1), pal.wallBlue);
    cabin.position.y = 1.8;
    g.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 2.4), pal.wallWhite);
    roof.position.y = 3.3;
    g.add(roof);

    const toiletTex = createSignTexture(['TOILET'], {
      bgColor: '#1e639e',
      borderColor: '#e2e8f0',
      textColor: '#ffffff',
      fontSize: 78,
      width: 384,
      height: 160,
    });
    const signMat = new THREE.MeshStandardMaterial({ map: toiletTex, roughness: 0.4 });
    const doorSign = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 0.1), [
      pal.wallBlue,
      pal.wallBlue,
      pal.wallBlue,
      pal.wallBlue,
      signMat,
      signMat,
    ]);
    doorSign.position.set(0, 2.45, 1.07);
    g.add(doorSign);

    const porchBulb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), lanternBulbMat);
    porchBulb.position.set(0, 3.05, 1.2);
    g.add(porchBulb);
    addPointLight(g, registry, 0xfff0b3, 2.4, 9, 0, 2.9, 1.5);

    registerGroup('restroom', g, 22.8, -15.5);
  }

  // --- [27] bamboo-trellis: โครงไม้ไผ่ ---
  {
    const g = new THREE.Group();
    // Vertical & horizontal bamboo lattice
    for (const x of [-1.25, -0.42, 0.42, 1.25]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.4, 6), pal.bamboo);
      pole.position.set(x, 1.7, 0);
      g.add(pole);
    }
    for (const y of [0.7, 1.4, 2.1, 2.8, 3.35]) {
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.9, 6), pal.bamboo);
      bar.rotation.z = Math.PI / 2;
      bar.position.set(0, y, 0);
      g.add(bar);
    }
    // Climbing vines & flowers
    const vineCoords: Array<[number, number, number]> = [
      [-1.1, 0.9, 0.18],
      [-0.7, 1.8, -0.15],
      [0.2, 2.5, 0.18],
      [1.1, 1.3, 0.16],
      [0.8, 2.9, -0.16],
      [-0.3, 3.1, 0.16],
    ];
    for (let i = 0; i < vineCoords.length; i++) {
      const [vx, vy, vz] = vineCoords[i];
      const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), pal.leafBright);
      leaf.position.set(vx, vy, vz);
      g.add(leaf);
      if (i % 2 === 0) {
        const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), pal.goldYellow);
        fl.position.set(vx + 0.15, vy + 0.12, vz + 0.1);
        g.add(fl);
      }
    }
    registerGroup('bamboo-trellis', g, 28.5, -15.5);
  }

  // --- [28] big-tree: ต้นไม้ใหญ่ ---
  {
    const g = makeLowPolyTree(pal, 3.6, 1.55, pal.leafDeep);
    registerGroup('big-tree', g, 34, -14.5);
  }

  // =========================================================================
  // 3. FLOATING LOW-POLY CLOUDS & NIGHT FIREFLIES
  // =========================================================================
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.9,
    flatShading: true,
    transparent: true,
    opacity: 0.92,
  });
  const cloudCoords: Array<[number, number, number, number]> = [
    [-26, 22, -20, 1.2],
    [10, 24, -24, 1.4],
    [32, 21, 8, 1.0],
    [-16, 23, 18, 1.1],
  ];
  for (const [cx, cy, cz, cs] of cloudCoords) {
    const cGroup = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 0), cloudMat);
    const p2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.5, 0), cloudMat);
    p2.position.set(1.8, -0.35, 0.2);
    const p3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 0), cloudMat);
    p3.position.set(-1.7, -0.4, -0.2);
    cGroup.add(p1, p2, p3);
    cGroup.position.set(cx, cy, cz);
    cGroup.scale.setScalar(cs);
    scene.add(cGroup);
    clouds.push(cGroup);
  }

  // Magical Fireflies visible at night around gardens and ponds
  const fireflyCount = 70;
  const ffPositions = new Float32Array(fireflyCount * 3);
  for (let i = 0; i < fireflyCount; i++) {
    ffPositions[i * 3] = (Math.sin(i * 19.3) * 0.5) * 68;
    ffPositions[i * 3 + 1] = 0.8 + Math.abs(Math.cos(i * 7.7)) * 3.8;
    ffPositions[i * 3 + 2] = (Math.cos(i * 11.1) * 0.5) * 44;
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPositions, 3));
  const ffMat = new THREE.PointsMaterial({
    color: 0xfef08a,
    size: 0.35,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const fireflies = new THREE.Points(ffGeo, ffMat);
  scene.add(fireflies);
  registry.fireflies = fireflies;

  animatedActors.push({
    update: (elapsed, nightFactor) => {
      clouds.forEach((c, idx) => {
        c.position.x += 0.012 * (idx % 2 === 0 ? 1 : 0.7);
        if (c.position.x > 65) c.position.x = -65;
      });
      ffMat.opacity = Math.max(0, (nightFactor - 0.35) / 0.65) * 0.85;
      if (nightFactor > 0.35) {
        fireflies.position.y = Math.sin(elapsed * 1.4) * 0.25;
      }
    },
  });

  return {
    landmarkGroups,
    clickableObjects,
    animatedActors,
    clouds,
  };
}

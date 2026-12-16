import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BiomeType,
  CameraMode,
  GameSettings,
  VehicleCustomization,
  VehicleState,
} from '../game/types';
import { createMercedesMicrobus, MicrobusRig } from './microbusModel';
import { createProceduralTextures, ProceduralTextureSet } from './proceduralTextures';

interface TrafficCar {
  group: THREE.Group;
  laneX: number;
  zOffset: number;
  speedMps: number; // + towards -Z (same direction) or - towards +Z (oncoming)
  isOncoming: boolean;
}

export interface WorldController {
  updateFromState: (
    vehicle: VehicleState,
    settings: GameSettings,
    custom: VehicleCustomization,
    cameraMode: CameraMode,
    biome: BiomeType,
    isTitleScreen: boolean,
    dt: number
  ) => void;
  triggerCollisionShake: () => void;
  setTrafficCollisionsEnabled: (cb: (damage: number) => void) => void;
  dispose: () => void;
}

export function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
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

export function mountEgyptWorld(
  container: HTMLDivElement,
  initialCustom: VehicleCustomization,
  initialSettings: GameSettings,
  onCollisionDamage: (damage: number) => void
): WorldController {
  const isSoftwareGl = detectSoftwareWebGL();
  let collisionCb = onCollisionDamage;

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
  );
  renderer.shadowMap.enabled = !isSoftwareGl && initialSettings.graphicsQuality !== 'low';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.display = 'block';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const skyColor = new THREE.Color(0x9ac6e8);
  scene.background = skyColor;
  scene.fog = new THREE.FogExp2(0x9ac6e8, 0.0045);

  const camera = new THREE.PerspectiveCamera(
    62,
    (container.clientWidth || 1280) / (container.clientHeight || 720),
    0.15,
    650
  );

  // Mandatory Studio Environment Reflection via RoomEnvironment
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  pmremGenerator.dispose();

  // Warm / Cool Outdoor Rig
  const hemiLight = new THREE.HemisphereLight(0xaad4f5, 0x9c7b56, 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff1d6, 2.1);
  sunLight.position.set(45, 75, 25);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 160;
  sunLight.shadow.camera.left = -45;
  sunLight.shadow.camera.right = 45;
  sunLight.shadow.camera.top = 45;
  sunLight.shadow.camera.bottom = -45;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.02;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const textures: ProceduralTextureSet = createProceduralTextures(maxAniso);

  // Microbus Hero Rig
  const busRig: MicrobusRig = createMercedesMicrobus(
    isSoftwareGl,
    textures.plateMap,
    textures.contactShadowMap,
    initialCustom
  );
  scene.add(busRig.root);

  // Endless Scrolling Terrain & Road Strips (follows player Z cleanly in 420m modular chunks)
  const CHUNK_LEN = 420;
  const worldScroller = new THREE.Group();
  scene.add(worldScroller);

  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.groundSandMap,
    roughness: 0.92,
    metalness: 0.02,
  });
  const groundPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(760, 1260),
    groundMat
  );
  groundPlane.rotation.x = -Math.PI / 2;
  groundPlane.position.y = -0.05;
  groundPlane.receiveShadow = true;
  scene.add(groundPlane);

  // Asphalt Road Strip (14m wide, repeats smoothly via UV offset)
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphaltMap,
    bumpMap: textures.asphaltBump,
    bumpScale: 0.015,
    roughness: 0.78,
    metalness: 0.06,
  });
  textures.asphaltMap.repeat.set(1, 52);
  textures.asphaltBump.repeat.set(1, 52);
  const roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(13.5, 960), roadMat);
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.y = 0.0;
  roadMesh.receiveShadow = true;
  scene.add(roadMesh);

  // Nile / Coast Water Strip on the far left (-58m)
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0e7490,
    roughness: 0.16,
    metalness: 0.65,
  });
  const waterStrip = new THREE.Mesh(new THREE.PlaneGeometry(90, 960), waterMat);
  waterStrip.rotation.x = -Math.PI / 2;
  waterStrip.position.set(-72, -0.02, 0);
  scene.add(waterStrip);

  // Chunk builder (2 chunks of 420m each so horizon is always populated!)
  const chunkGroups: THREE.Group[] = [];
  const streetLampBulbs: THREE.MeshStandardMaterial[] = [];

  function buildWorldChunk(chunkIdx: number): THREE.Group {
    const chunk = new THREE.Group();
    const bldgMat = new THREE.MeshStandardMaterial({
      map: textures.buildingMap,
      roughness: 0.8,
      metalness: 0.05,
    });
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.6,
      roughness: 0.4,
    });
    const palmTrunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5338, roughness: 0.9 });
    const palmLeafMat = new THREE.MeshStandardMaterial({
      color: 0x3b7a38,
      roughness: 0.7,
      side: THREE.DoubleSide,
    });

    // Buildings & Date Palms along right and left sides
    for (let z = 0; z < CHUNK_LEN; z += 35) {
      const localZ = -z;

      // Right side Egyptian Apartment Buildings
      if (z % 70 === 0 && Math.abs(z - 290) > 40) {
        const h = 12 + ((z + chunkIdx * 17) % 14);
        const w = 11 + ((z * 3) % 6);
        const d = 12 + ((z * 5) % 6);
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bldgMat);
        bldg.position.set(16 + w * 0.5, h * 0.5 - 0.05, localZ);
        bldg.castShadow = !isSoftwareGl;
        bldg.receiveShadow = true;
        chunk.add(bldg);
      }

      // Left side lower villas / Nile corniche wall
      if (z % 105 === 0) {
        const bldgL = new THREE.Mesh(new THREE.BoxGeometry(10, 9, 11), bldgMat);
        bldgL.position.set(-18, 4.45, localZ);
        chunk.add(bldgL);
      }

      // Street Lamps every 35m
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 6.8, 8), poleMat);
      pole.position.set(7.6, 3.4, localZ);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.1), poleMat);
      arm.position.set(6.8, 6.7, localZ);
      const bulbMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.1,
      });
      streetLampBulbs.push(bulbMat);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 0.25), bulbMat);
      bulb.position.set(6.1, 6.62, localZ);
      chunk.add(pole, arm, bulb);

      // Date Palms along the road & Nile bank
      [-9.5, 9.5].forEach((px, pIdx) => {
        if ((z + pIdx * 35) % 70 !== 0) return;
        const palm = new THREE.Group();
        palm.position.set(px, 0, localZ - 12);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 6.2, 7), palmTrunkMat);
        trunk.position.y = 3.1;
        palm.add(trunk);
        for (let f = 0; f < 6; f++) {
          const frond = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.6, 4), palmLeafMat);
          frond.position.y = 6.1;
          frond.rotation.z = 0.85;
          frond.rotation.y = (f * Math.PI) / 3;
          palm.add(frond);
        }
        chunk.add(palm);
      });
    }

    // 1. Bus Stop Zone (موقف ركاب) at localZ = -140
    const busStop = new THREE.Group();
    busStop.position.set(8.2, 0, -140);
    const shelterRoof = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.16, 7.5),
      new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.4 })
    );
    shelterRoof.position.y = 2.8;
    const shelterBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.15, 2.8, 7.5),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
    );
    shelterBack.position.set(1.2, 1.4, 0);
    // Glowing stop bay stripe on road
    const bayStripe = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 12),
      new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.35 })
    );
    bayStripe.rotation.x = -Math.PI / 2;
    bayStripe.position.set(-3.8, 0.025, 0);
    // Waiting Egyptian passengers (composite head + torso + legs)
    const shirtColors = [0xf59e0b, 0x2563eb, 0xe11d48, 0xf8fafc];
    for (let p = 0; p < 4; p++) {
      const person = new THREE.Group();
      person.position.set(-0.2, 0, -2.2 + p * 1.4);
      const legs = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.85, 8),
        new THREE.MeshStandardMaterial({ color: 0x1e293b })
      );
      legs.position.y = 0.425;
      const torso = new THREE.Mesh(
        new THREE.CylinderGeometry(0.19, 0.16, 0.65, 8),
        new THREE.MeshStandardMaterial({ color: shirtColors[p] })
      );
      torso.position.y = 1.15;
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 10),
        new THREE.MeshStandardMaterial({ color: 0xc68642 })
      );
      head.position.y = 1.62;
      person.add(legs, torso, head);
      busStop.add(person);
    }
    busStop.add(shelterRoof, shelterBack, bayStripe);
    chunk.add(busStop);

    // 2. Gas Station & Maintenance Workshop (محطة بنزين وورشة) at localZ = -290
    const station = new THREE.Group();
    station.position.set(14.5, 0, -290);
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(11, 0.75, 16),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.35 })
    );
    canopy.position.y = 4.9;
    const canopySign = new THREE.Mesh(
      new THREE.PlaneGeometry(15.6, 2.2),
      new THREE.MeshStandardMaterial({ map: textures.stationSignMap, roughness: 0.3 })
    );
    canopySign.position.set(-5.52, 4.9, 0);
    canopySign.rotation.y = -Math.PI / 2;
    station.add(canopy, canopySign);

    [-5, 5].forEach((pz) => {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.32, 4.9, 10),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
      );
      pillar.position.set(-2.5, 2.45, pz);
      const pump = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 1.8, 0.9),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35 })
      );
      pump.position.set(-2.5, 0.9, pz + (pz > 0 ? -1.8 : 1.8));
      station.add(pillar, pump);
    });

    // Fueling pad on asphalt edge
    const fuelBay = new THREE.Mesh(
      new THREE.PlaneGeometry(5.5, 15),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.28 })
    );
    fuelBay.rotation.x = -Math.PI / 2;
    fuelBay.position.set(-8.6, 0.025, 0);
    station.add(fuelBay);
    chunk.add(station);

    // 3. Highway Overhead Gantry Sign & Toll Gate at localZ = -410
    const gantry = new THREE.Group();
    gantry.position.set(0, 0, -410);
    [-7.4, 7.4].forEach((gx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 6.8, 8), poleMat);
      col.position.set(gx, 3.4, 0);
      gantry.add(col);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(15.4, 0.35, 0.35), poleMat);
    beam.position.set(0, 6.6, 0);
    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(11.5, 2.3),
      new THREE.MeshStandardMaterial({ map: textures.gantrySignMap, roughness: 0.4 })
    );
    signBoard.position.set(0, 6.1, 0.22);
    const signBoardBack = signBoard.clone();
    signBoardBack.rotation.y = Math.PI;
    signBoardBack.position.z = -0.22;
    gantry.add(beam, signBoard, signBoardBack);
    chunk.add(gantry);

    return chunk;
  }

  for (let i = 0; i < 3; i++) {
    const ch = buildWorldChunk(i);
    ch.position.z = -i * CHUNK_LEN;
    chunkGroups.push(ch);
    worldScroller.add(ch);
  }

  // Iconic Egyptian Landmarks Horizon Group (follows player Z smoothly at a distance)
  const horizonLandmarks = new THREE.Group();
  scene.add(horizonLandmarks);

  const pyramidMat = new THREE.MeshStandardMaterial({
    color: 0xd6b078,
    roughness: 0.92,
    metalness: 0.02,
  });
  const pyramidsGroup = new THREE.Group();
  [
    { x: -185, z: -265, r: 58, h: 68 },
    { x: -240, z: -320, r: 46, h: 55 },
    { x: -135, z: -315, r: 30, h: 36 },
  ].forEach((p) => {
    const pyr = new THREE.Mesh(new THREE.ConeGeometry(p.r, p.h, 4), pyramidMat);
    pyr.rotation.y = Math.PI / 4;
    pyr.position.set(p.x, p.h * 0.5 - 0.5, p.z);
    pyramidsGroup.add(pyr);
  });
  horizonLandmarks.add(pyramidsGroup);

  // Cairo Tower (برج القاهرة)
  const cairoTowerGroup = new THREE.Group();
  cairoTowerGroup.position.set(-105, 0, -180);
  const towerShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 6.2, 74, 12),
    new THREE.MeshStandardMaterial({ color: 0xd1cdc4, roughness: 0.65 })
  );
  towerShaft.position.y = 37;
  const towerCrown = new THREE.Mesh(
    new THREE.CylinderGeometry(8.5, 4.5, 11, 12),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 })
  );
  towerCrown.position.y = 78;
  const towerSpire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.4, 1.2, 16, 8),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.4 })
  );
  towerSpire.position.y = 90;
  cairoTowerGroup.add(towerShaft, towerCrown, towerSpire);
  horizonLandmarks.add(cairoTowerGroup);

  // Upper Egypt Karnak Obelisk & Temple Pylon
  const upperTempleGroup = new THREE.Group();
  upperTempleGroup.position.set(95, 0, -195);
  const pylonL = new THREE.Mesh(new THREE.BoxGeometry(18, 28, 8), pyramidMat);
  pylonL.position.set(-12, 14, 0);
  const pylonR = pylonL.clone();
  pylonR.position.x = 12;
  const obelisk = new THREE.Mesh(
    new THREE.CylinderGeometry(1.2, 2.2, 34, 4),
    new THREE.MeshStandardMaterial({ color: 0xc2785c, roughness: 0.75 })
  );
  obelisk.position.set(0, 17, 14);
  upperTempleGroup.add(pylonL, pylonR, obelisk);
  horizonLandmarks.add(upperTempleGroup);

  // Alexandria Lighthouse / Citadel
  const coastalGroup = new THREE.Group();
  coastalGroup.position.set(-105, 0, -190);
  const citadelBase = new THREE.Mesh(
    new THREE.BoxGeometry(28, 18, 28),
    new THREE.MeshStandardMaterial({ color: 0xdfd3be, roughness: 0.85 })
  );
  citadelBase.position.y = 9;
  const lighthouseTower = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 4.8, 32, 12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
  );
  lighthouseTower.position.y = 32;
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 1.5 })
  );
  beacon.position.y = 50;
  coastalGroup.add(citadelBase, lighthouseTower, beacon);
  horizonLandmarks.add(coastalGroup);

  // Living AI Traffic Cars (white Cairo taxis, sedans, trucks)
  const trafficCars: TrafficCar[] = [];
  const carColors = [0xf8fafc, 0x1e40af, 0xb91c1c, 0x334155, 0xf59e0b, 0x0f766e];
  for (let i = 0; i < 8; i++) {
    const car = new THREE.Group();
    const isTaxi = i % 3 === 0;
    const isTruck = i % 4 === 3;
    const cColor = isTaxi ? 0xf8fafc : carColors[i % carColors.length];
    const carMat = new THREE.MeshStandardMaterial({
      color: cColor,
      roughness: 0.35,
      metalness: 0.4,
    });
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(isTruck ? 2.2 : 1.82, isTruck ? 1.7 : 0.72, isTruck ? 5.8 : 4.1),
      carMat
    );
    body.position.y = isTruck ? 1.15 : 0.62;
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(isTruck ? 2.0 : 1.58, 0.56, isTruck ? 1.8 : 2.1),
      carMat
    );
    cabin.position.set(0, isTruck ? 1.3 : 1.18, isTruck ? -1.9 : 0.1);
    const hl = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.16, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    hl.position.set(0, 0.65, isTruck ? -2.92 : -2.06);
    const tl = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.16, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    tl.position.set(0, 0.65, isTruck ? 2.92 : 2.06);
    car.add(body, cabin, hl, tl);

    if (isTaxi) {
      const taxiSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.16, 0.22),
        new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
      );
      taxiSign.position.set(0, 1.54, 0);
      car.add(taxiSign);
    }

    const isOncoming = i >= 4;
    const laneX = isOncoming ? -2.2 - (i % 2) * 2.5 : 1.8 + (i % 2) * 2.5;
    if (isOncoming) car.rotation.y = Math.PI;

    car.position.set(laneX, 0, -45 - i * 48);
    scene.add(car);
    trafficCars.push({
      group: car,
      laneX,
      zOffset: -45 - i * 48,
      speedMps: isOncoming ? -(14 + (i % 3) * 4) : 11 + (i % 3) * 3.5,
      isOncoming,
    });
  }

  // Weather Particle System (Pooled Points for rain or sandstorm dust)
  const PARTICLE_COUNT = 550;
  const particlePositions = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    particlePositions[i * 3] = (Math.random() - 0.5) * 44;
    particlePositions[i * 3 + 1] = Math.random() * 18;
    particlePositions[i * 3 + 2] = (Math.random() - 0.5) * 65;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: 0xdbeafe,
    size: 0.24,
    transparent: true,
    opacity: 0.65,
  });
  const weatherParticles = new THREE.Points(particleGeo, particleMat);
  weatherParticles.visible = false;
  scene.add(weatherParticles);

  // Pre-allocated math scratchpads (Zero GC inside animation loop)
  const _camTargetPos = new THREE.Vector3();
  const _camLookAt = new THREE.Vector3();
  const _skyDay = new THREE.Color(0x87bee8);
  const _skySunset = new THREE.Color(0xe88a55);
  const _skyNight = new THREE.Color(0x0b1222);
  const _fogTemp = new THREE.Color();

  let doorAnimAmount = 0;
  let wiperPhase = 0;
  let cameraTrauma = 0;
  let orbitAngle = 0.55;
  let lastAppliedCustomKey = '';
  let lastQuality = initialSettings.graphicsQuality;
  let collisionCooldown = 0;

  // Handle container resize cleanly
  const handleResize = () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  const resizeObserver = new ResizeObserver(handleResize);
  resizeObserver.observe(container);

  // Initial shader compile on GPU
  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  // Software WebGL loop pacing state
  let frameTimerId = 0;
  let disposed = false;
  let latestUpdateArgs: Parameters<WorldController['updateFromState']> | null = null;

  const afterDraw = (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) return;
      const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (status === gl.UNSIGNALED) {
        frameTimerId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameTimerId = window.setTimeout(cb, 80);
      }
    };
    frameTimerId = window.setTimeout(poll, 5);
  };

  let renderScheduled = false;
  const performRender = () => {
    renderScheduled = false;
    if (disposed || !latestUpdateArgs) return;

    const [vehicle, settings, custom, cameraMode, biome, isTitleScreen, dt] =
      latestUpdateArgs;

    // 1. Update graphics quality if changed
    if (settings.graphicsQuality !== lastQuality) {
      lastQuality = settings.graphicsQuality;
      renderer.shadowMap.enabled = !isSoftwareGl && lastQuality !== 'low';
      if (!isSoftwareGl) {
        const dpr =
          lastQuality === 'high'
            ? Math.min(window.devicePixelRatio, 2)
            : lastQuality === 'medium'
            ? Math.min(window.devicePixelRatio, 1.5)
            : 1;
        renderer.setPixelRatio(dpr);
      }
    }

    // 2. Apply customization only when changed
    const cKey = JSON.stringify(custom);
    if (cKey !== lastAppliedCustomKey) {
      lastAppliedCustomKey = cKey;
      busRig.applyCustomization(custom);
    }

    // 3. Position Bus in world (forward = -Z)
    const busZ = -vehicle.worldZ;
    busRig.root.position.set(vehicle.laneOffset, 0, busZ);
    busRig.root.rotation.y = vehicle.headingRad;

    // Wheel spin & steering
    const wheelSpinDelta = ((vehicle.speedKmh / 3.6) * dt) / 0.42;
    busRig.wheels.forEach((w) => {
      w.rotation.x -= wheelSpinDelta;
    });
    busRig.frontSteerPivots.forEach((p) => {
      p.rotation.y = vehicle.steerAngle * 0.85;
    });
    busRig.steeringWheel.rotation.z = -vehicle.steerAngle * 3.8;

    // Sliding Door, Headlights, Brake Lights, Wipers, Dashboard Gauges
    const targetDoor = vehicle.doorsOpen ? 1 : 0;
    doorAnimAmount += (targetDoor - doorAnimAmount) * Math.min(1, dt * 6);
    busRig.setDoorOpenAmount(doorAnimAmount);
    busRig.setHeadlights(vehicle.headlightsOn || settings.timeOfDay >= 18.5 || settings.timeOfDay < 5.5);
    busRig.setBraking(vehicle.brake > 0.1 || vehicle.handbrake);

    if (vehicle.wipersOn || settings.weather === 'rain') {
      wiperPhase += dt * 4.5;
      busRig.setWipersPhase(wiperPhase);
    }

    busRig.updateCluster(
      vehicle.speedKmh,
      vehicle.rpm,
      vehicle.fuel,
      vehicle.engineTemp,
      vehicle.gear
    );

    // 4. Scroll repeating road UVs, ground, water & 3D chunks seamlessly
    groundPlane.position.z = busZ;
    roadMesh.position.z = busZ;
    waterStrip.position.z = busZ;
    horizonLandmarks.position.z = busZ;

    // Offset asphalt texture seamlessly with worldZ
    textures.asphaltMap.offset.y = -(vehicle.worldZ / 960) * 52;
    textures.asphaltBump.offset.y = -(vehicle.worldZ / 960) * 52;

    const baseChunkIdx = Math.floor(vehicle.worldZ / CHUNK_LEN);
    chunkGroups.forEach((ch, idx) => {
      ch.position.z = -(baseChunkIdx + idx - 1) * CHUNK_LEN;
    });

    // 5. Biome Landmarks & Terrain Tuning
    const isGreen = biome === 'delta_green' || biome === 'cairo_urban';
    const targetGroundMap = isGreen ? textures.groundGreenMap : textures.groundSandMap;
    if (groundMat.map !== targetGroundMap) {
      groundMat.map = targetGroundMap;
      groundMat.needsUpdate = true;
    }

    pyramidsGroup.visible = biome === 'giza_pyramids' || biome === 'cairo_urban';
    cairoTowerGroup.visible = biome === 'cairo_urban';
    upperTempleGroup.visible = biome === 'upper_egypt' || biome === 'desert_oasis';
    coastalGroup.visible = biome === 'coastal_alex' || biome === 'suez_canal' || biome === 'red_sea';
    waterStrip.visible = biome !== 'desert_oasis' && biome !== 'giza_pyramids';
    waterMat.color.setHex(biome === 'red_sea' ? 0x0284c7 : 0x0d6e7a);

    // 6. Day / Night & Weather Atmosphere
    const t = settings.timeOfDay;
    const isNight = t < 5.5 || t >= 19.2;
    const isGolden = (t >= 5.5 && t < 7.8) || (t >= 16.5 && t < 19.2);

    if (isNight) {
      _fogTemp.copy(_skyNight);
      sunLight.intensity = 0.28;
      sunLight.color.setHex(0x8ea8d9);
      hemiLight.intensity = 0.38;
    } else if (isGolden) {
      _fogTemp.copy(_skySunset);
      sunLight.intensity = 1.65;
      sunLight.color.setHex(0xffb36b);
      hemiLight.intensity = 0.65;
    } else {
      _fogTemp.copy(_skyDay);
      sunLight.intensity = 2.1;
      sunLight.color.setHex(0xfff1d6);
      hemiLight.intensity = 0.85;
    }

    if (settings.weather === 'sandstorm') {
      _fogTemp.lerp(new THREE.Color(0xc99c62), 0.72);
      (scene.fog as THREE.FogExp2).density = 0.016;
      weatherParticles.visible = true;
      particleMat.color.setHex(0xd4a36a);
      particleMat.size = 0.34;
    } else if (settings.weather === 'fog') {
      _fogTemp.lerp(new THREE.Color(0xcbd5e1), 0.7);
      (scene.fog as THREE.FogExp2).density = 0.022;
      weatherParticles.visible = false;
    } else if (settings.weather === 'rain') {
      _fogTemp.lerp(new THREE.Color(0x64748b), 0.55);
      (scene.fog as THREE.FogExp2).density = 0.0085;
      weatherParticles.visible = true;
      particleMat.color.setHex(0xdbeafe);
      particleMat.size = 0.24;
    } else {
      (scene.fog as THREE.FogExp2).density =
        settings.graphicsQuality === 'low' ? 0.0055 : 0.0038;
      weatherParticles.visible = false;
    }

    (scene.background as THREE.Color).copy(_fogTemp);
    (scene.fog as THREE.FogExp2).color.copy(_fogTemp);

    streetLampBulbs.forEach((bm) => {
      bm.emissiveIntensity = isNight ? 1.8 : 0.05;
    });

    sunLight.position.set(40, Math.max(15, Math.sin((t / 24) * Math.PI) * 85), busZ + 30);
    sunLight.target.position.set(0, 0, busZ);

    // Update weather particle positions around bus
    if (weatherParticles.visible) {
      weatherParticles.position.set(0, 0, busZ - 12);
      const posAttr = particleGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        let py = posAttr.getY(i);
        let px = posAttr.getX(i);
        if (settings.weather === 'rain') {
          py -= dt * 24;
          if (py < 0) py = 18;
        } else {
          px -= dt * 16;
          if (px < -22) px = 22;
        }
        posAttr.setXY(i, px, py);
      }
      posAttr.needsUpdate = true;
    }

    // 7. Traffic Update & Collision Check
    if (collisionCooldown > 0) collisionCooldown -= dt;
    trafficCars.forEach((tc) => {
      tc.zOffset -= tc.speedMps * dt;
      // Wrap relative to busZ so traffic stays lively around the player
      const relZ = tc.zOffset - busZ;
      if (relZ > 45) tc.zOffset = busZ - 260 - Math.random() * 60;
      if (relZ < -310) tc.zOffset = busZ + 35;

      tc.group.position.set(tc.laneX, 0, tc.zOffset);

      if (!isTitleScreen && collisionCooldown <= 0) {
        const dz = Math.abs(tc.zOffset - busZ);
        const dx = Math.abs(tc.laneX - vehicle.laneOffset);
        if (dz < 4.7 && dx < 1.85) {
          collisionCooldown = 1.4;
          cameraTrauma = 1.0;
          collisionCb(8);
        }
      }
    });

    // 8. Camera Choreography (Title Flyaround vs Cockpit vs Hood vs Chase)
    if (isTitleScreen) {
      orbitAngle += dt * 0.22;
      _camTargetPos.set(
        vehicle.laneOffset + Math.sin(orbitAngle) * 8.4,
        2.6 + Math.sin(orbitAngle * 0.5) * 0.4,
        busZ - Math.cos(orbitAngle) * 8.6
      );
      _camLookAt.set(vehicle.laneOffset, 1.35, busZ - 0.5);
      camera.position.lerp(_camTargetPos, 1 - Math.exp(-5 * dt));
      camera.lookAt(_camLookAt);
      camera.fov = 56;
      camera.updateProjectionMatrix();
    } else if (cameraMode === 'cockpit') {
      busRig.cockpitCameraAnchor.getWorldPosition(_camTargetPos);
      camera.position.copy(_camTargetPos);
      _camLookAt.set(
        vehicle.laneOffset - Math.sin(vehicle.headingRad) * 18,
        1.42,
        busZ - Math.cos(vehicle.headingRad) * 18
      );
      camera.lookAt(_camLookAt);
      const targetFov = 74 + Math.min(8, Math.abs(vehicle.speedKmh) * 0.06);
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
      camera.updateProjectionMatrix();
    } else if (cameraMode === 'hood') {
      busRig.hoodCameraAnchor.getWorldPosition(_camTargetPos);
      camera.position.copy(_camTargetPos);
      _camLookAt.set(
        vehicle.laneOffset - Math.sin(vehicle.headingRad) * 30,
        1.25,
        busZ - Math.cos(vehicle.headingRad) * 30
      );
      camera.lookAt(_camLookAt);
      camera.fov = 65;
      camera.updateProjectionMatrix();
    } else if (cameraMode === 'orbit') {
      orbitAngle += dt * 0.45;
      camera.position.set(
        vehicle.laneOffset + Math.sin(orbitAngle) * 8.2,
        3.0,
        busZ + Math.cos(orbitAngle) * 8.2
      );
      camera.lookAt(vehicle.laneOffset, 1.3, busZ);
    } else {
      // Smooth Chase Cam with speed FOV kick & trauma shake
      _camTargetPos.set(
        vehicle.laneOffset * 0.85,
        3.55,
        busZ + 8.4
      );
      const dampFactor = 1 - Math.exp(-7.5 * dt);
      camera.position.lerp(_camTargetPos, dampFactor);

      if (cameraTrauma > 0) {
        const shake = cameraTrauma * cameraTrauma * 0.35;
        camera.position.x += (Math.random() - 0.5) * shake;
        camera.position.y += (Math.random() - 0.5) * shake;
        cameraTrauma = Math.max(0, cameraTrauma - dt * 2.2);
      }

      _camLookAt.set(vehicle.laneOffset, 1.55, busZ - 14);
      camera.lookAt(_camLookAt);
      const targetFov = 60 + Math.min(10, Math.abs(vehicle.speedKmh) * 0.08);
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 5);
      camera.updateProjectionMatrix();
    }

    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(() => {
        if (!disposed && latestUpdateArgs) {
          scheduleRender();
        }
      });
    }
  };

  function scheduleRender() {
    if (renderScheduled || disposed) return;
    renderScheduled = true;
    requestAnimationFrame(performRender);
  }

  return {
    updateFromState: (...args) => {
      latestUpdateArgs = args;
      if (!isSoftwareGl) {
        performRender();
      } else {
        scheduleRender();
      }
    },
    triggerCollisionShake: () => {
      cameraTrauma = 0.9;
    },
    setTrafficCollisionsEnabled: (cb) => {
      collisionCb = cb;
    },
    dispose: () => {
      disposed = true;
      window.clearTimeout(frameTimerId);
      resizeObserver.disconnect();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}

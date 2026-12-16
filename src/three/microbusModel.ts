import * as THREE from 'three';
import { VehicleCustomization } from '../game/types';
import { drawDashboardCluster } from './proceduralTextures';

export interface MicrobusRig {
  root: THREE.Group;
  bodyMesh: THREE.Mesh;
  liveryMesh: THREE.Mesh;
  slidingDoor: THREE.Group;
  steeringWheel: THREE.Group;
  wheels: THREE.Group[];
  frontSteerPivots: THREE.Group[];
  headlightMeshes: THREE.Mesh[];
  taillightMeshes: THREE.Mesh[];
  headlightSpotLeft: THREE.SpotLight;
  headlightSpotRight: THREE.SpotLight;
  wiperLeft: THREE.Group;
  wiperRight: THREE.Group;
  roofRackGroup: THREE.Group;
  neonTrimMesh: THREE.Mesh;
  cockpitCameraAnchor: THREE.Object3D;
  hoodCameraAnchor: THREE.Object3D;
  chaseCameraAnchor: THREE.Object3D;
  updateCluster: (speed: number, rpm: number, fuel: number, temp: number, gear: string) => void;
  applyCustomization: (c: VehicleCustomization) => void;
  setDoorOpenAmount: (amount01: number) => void;
  setHeadlights: (on: boolean) => void;
  setBraking: (braking: boolean) => void;
  setWipersPhase: (phaseRad: number) => void;
}

function createMercedesStar(radius: number, chromeMat: THREE.Material): THREE.Group {
  const starGroup = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius, radius * 0.1, 10, 28),
    chromeMat
  );
  starGroup.add(ring);

  for (let i = 0; i < 3; i++) {
    const spoke = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 0.12, radius * 0.96, radius * 0.08),
      chromeMat
    );
    const angle = (i * Math.PI * 2) / 3;
    spoke.rotation.z = angle;
    spoke.position.set(
      -Math.sin(angle) * radius * 0.48,
      Math.cos(angle) * radius * 0.48,
      0
    );
    starGroup.add(spoke);
  }
  return starGroup;
}

export function createMercedesMicrobus(
  isSoftwareGl: boolean,
  plateMap: THREE.Texture,
  contactShadowMap: THREE.Texture,
  initialCustom: VehicleCustomization
): MicrobusRig {
  const root = new THREE.Group();

  // Materials
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialCustom.paintColor),
    metalness: 0.25,
    roughness: 0.24,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });

  const liveryMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialCustom.liveryColor),
    metalness: 0.35,
    roughness: 0.3,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x1c1f26,
    roughness: 0.78,
    metalness: 0.1,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    metalness: 0.94,
    roughness: 0.14,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x99c4dc,
    metalness: 0.05,
    roughness: 0.06,
    transparent: true,
    opacity: isSoftwareGl ? 0.34 : 0.42,
    transmission: isSoftwareGl ? 0 : 0.65,
    ior: 1.5,
    depthWrite: false,
  });

  const seatMat = new THREE.MeshStandardMaterial({
    color: 0x4b5563,
    roughness: 0.85,
    metalness: 0.04,
  });

  const dashMat = new THREE.MeshStandardMaterial({
    color: 0x1e222b,
    roughness: 0.65,
    metalness: 0.12,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd1d5db,
    metalness: 0.85,
    roughness: 0.22,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.88,
    metalness: 0.05,
  });

  // Contact shadow disc grounded at y = 0.02
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 6.9),
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  root.add(shadowPlane);

  // 1. Primary Sculpted Sprinter Profile (Extruded side silhouette along X)
  // Forward direction of bus is -Z! Rear is +Z.
  // So in 2D shape (X = -Z forward, Y = height): x from -3.1 (front bumper) to +3.1 (rear)
  const busProfile = new THREE.Shape();
  busProfile.moveTo(-3.05, 0.42); // Front lower bumper
  busProfile.lineTo(-3.12, 0.95); // Grille nose
  busProfile.lineTo(-2.55, 1.32); // Hood end / windshield base
  busProfile.lineTo(-1.82, 2.38); // Windshield top
  busProfile.lineTo(-1.2, 2.58); // High-roof Sprinter crown
  busProfile.lineTo(2.92, 2.56); // Roof rear
  busProfile.lineTo(3.08, 2.38); // Rear upper bevel
  busProfile.lineTo(3.1, 0.44); // Rear bumper
  busProfile.lineTo(-3.05, 0.42);

  const bodyGeo = new THREE.ExtrudeGeometry(busProfile, {
    depth: 2.08,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 3,
  });
  // Rotate so X-shape becomes Z-axis (x->z, depth->x)
  bodyGeo.rotateY(-Math.PI / 2);
  // Center along X (-1.04 .. +1.04)
  bodyGeo.translate(1.04, 0, 0);

  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  root.add(bodyMesh);

  // 2. Lower Egyptian Livery Stripe Band (wraps sides & rear)
  const liveryMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.26, 0.24, 5.45),
    liveryMat
  );
  liveryMesh.position.set(0, 0.86, 0.28);
  root.add(liveryMesh);

  // 3. Dark Bumpers & Side Moldings
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.3, 0.34), trimMat);
  frontBumper.position.set(0, 0.46, -3.08);
  root.add(frontBumper);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.32, 0.26), trimMat);
  rearBumper.position.set(0, 0.46, 3.08);
  root.add(rearBumper);

  // Chassis floor slab (dark steel)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.14, 5.8), trimMat);
  chassis.position.set(0, 0.42, 0);
  root.add(chassis);

  // 4. Mercedes-Benz Grille + 3-Pointed Star Emblem
  const grilleGroup = new THREE.Group();
  grilleGroup.position.set(0, 1.02, -3.14);
  const grilleBack = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.38, 0.08), trimMat);
  grilleGroup.add(grilleBack);
  for (let s = -1; s <= 1; s++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.035, 0.09), chromeMat);
    slat.position.y = s * 0.1;
    grilleGroup.add(slat);
  }
  const star = createMercedesStar(0.16, chromeMat);
  star.position.z = -0.05;
  grilleGroup.add(star);
  root.add(grilleGroup);

  // Front & Rear License Plates
  const plateMat = new THREE.MeshStandardMaterial({ map: plateMap, roughness: 0.4 });
  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.03), plateMat);
  frontPlate.position.set(0, 0.56, -3.26);
  root.add(frontPlate);
  const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.16, 0.03), plateMat);
  rearPlate.position.set(0, 0.72, 3.22);
  root.add(rearPlate);

  // 5. Headlights & Taillights (positioned proud of front/rear bevel)
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff3c4,
    emissiveIntensity: 0.45,
    roughness: 0.1,
  });
  const headlightMeshes: THREE.Mesh[] = [];
  [-0.82, 0.82].forEach((xPos) => {
    const hlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.24, 0.12), trimMat);
    hlHousing.position.set(xPos, 0.98, -3.14);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.19, 0.14), headlightMat.clone());
    hl.position.set(xPos, 0.98, -3.15);
    root.add(hlHousing, hl);
    headlightMeshes.push(hl);
  });

  // Real SpotLights for night driving
  const headlightSpotLeft = new THREE.SpotLight(0xfff5d6, 0, 55, Math.PI / 5, 0.45, 1.5);
  headlightSpotLeft.position.set(-0.78, 1.05, -3.15);
  headlightSpotLeft.target.position.set(-0.78, 0.2, -24);
  root.add(headlightSpotLeft);
  root.add(headlightSpotLeft.target);

  const headlightSpotRight = new THREE.SpotLight(0xfff5d6, 0, 55, Math.PI / 5, 0.45, 1.5);
  headlightSpotRight.position.set(0.78, 1.05, -3.15);
  headlightSpotRight.target.position.set(0.78, 0.2, -24);
  root.add(headlightSpotRight);
  root.add(headlightSpotRight.target);

  const taillightMeshes: THREE.Mesh[] = [];
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  [-0.94, 0.94].forEach((xPos) => {
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.56, 0.12), tailMat.clone());
    tl.position.set(xPos, 1.08, 3.17);
    root.add(tl);
    taillightMeshes.push(tl);
  });

  // 6. Windshield, Side Windows, and Rear Sprinter Double-Door Windows
  const darkTintGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    metalness: 0.15,
    roughness: 0.08,
    transparent: true,
    opacity: 0.78,
  });

  // Windshield perimeter frame (4 hollow pillars/bars so interior cockpit sees clearly through the glass)
  const wsGroup = new THREE.Group();
  wsGroup.position.set(0, 1.85, -2.23);
  wsGroup.rotation.x = -0.605;
  const wsTop = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.06, 0.05), trimMat);
  wsTop.position.y = 0.59;
  const wsBottom = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.06, 0.05), trimMat);
  wsBottom.position.y = -0.59;
  const wsLeftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.22, 0.05), trimMat);
  wsLeftPillar.position.x = -1.0;
  const wsRightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.22, 0.05), trimMat);
  wsRightPillar.position.x = 1.0;
  wsGroup.add(wsTop, wsBottom, wsLeftPillar, wsRightPillar);
  root.add(wsGroup);

  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 1.12), glassMat);
  windshield.position.set(0, 1.85, -2.24);
  windshield.rotation.x = -0.605;
  windshield.renderOrder = 2;
  root.add(windshield);

  // Side windows (proud of bevel at x = +-1.14)
  const leftSideFrame = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.84, 4.25), trimMat);
  leftSideFrame.position.set(-1.12, 1.88, 0.45);
  const leftSideWindow = new THREE.Mesh(new THREE.PlaneGeometry(4.15, 0.76), darkTintGlassMat);
  leftSideWindow.position.set(-1.14, 1.88, 0.45);
  leftSideWindow.rotation.y = -Math.PI / 2;
  leftSideWindow.renderOrder = 2;
  root.add(leftSideFrame, leftSideWindow);

  const rightRearFrame = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.84, 2.7), trimMat);
  rightRearFrame.position.set(1.12, 1.88, 1.22);
  const rightRearWindow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.76), darkTintGlassMat);
  rightRearWindow.position.set(1.14, 1.88, 1.22);
  rightRearWindow.rotation.y = Math.PI / 2;
  rightRearWindow.renderOrder = 2;
  root.add(rightRearFrame, rightRearWindow);

  // Rear Sprinter Double-Door Seam, Twin Rear Windows & Chrome Mercedes Star
  const rearSeam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.9, 0.04), trimMat);
  rearSeam.position.set(0, 1.48, 3.17);
  root.add(rearSeam);

  [-0.48, 0.48].forEach((rx) => {
    const rWinFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.72, 0.04), trimMat);
    rWinFrame.position.set(rx, 1.88, 3.16);
    const rWin = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.64), darkTintGlassMat);
    rWin.position.set(rx, 1.88, 3.185);
    root.add(rWinFrame, rWin);
  });

  const rearStar = createMercedesStar(0.13, chromeMat);
  rearStar.position.set(0, 1.32, 3.19);
  root.add(rearStar);

  // Rear Livery Stripe Band across back doors
  const rearLivery = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.24, 0.04), liveryMat);
  rearLivery.position.set(0, 0.86, 3.17);
  root.add(rearLivery);

  // Animated Sliding Passenger Door (Right side, x = +1.14, z = -0.78)
  const slidingDoor = new THREE.Group();
  slidingDoor.position.set(1.14, 1.44, -0.78);
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.82, 1.32), bodyMat);
  doorPanel.position.set(0, -0.02, 0);
  slidingDoor.add(doorPanel);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.74, 1.12), darkTintGlassMat);
  doorGlass.position.set(0.01, 0.42, 0);
  doorGlass.renderOrder = 2;
  slidingDoor.add(doorGlass);
  const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.06, 0.18), trimMat);
  doorHandle.position.set(0.03, -0.1, -0.45);
  slidingDoor.add(doorHandle);
  root.add(slidingDoor);

  // 7. Roof AC Unit + Optional Roof Rack + Neon Accent
  const acUnit = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.22, 1.55), bodyMat);
  acUnit.position.set(0, 2.72, 0.35);
  root.add(acUnit);
  const acGrill = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.25), trimMat);
  acGrill.position.set(0, 2.74, -0.35);
  root.add(acGrill);

  const roofRackGroup = new THREE.Group();
  roofRackGroup.position.set(0, 2.68, 1.65);
  const rackRailL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 1.6), trimMat);
  rackRailL.position.x = -0.82;
  const rackRailR = rackRailL.clone();
  rackRailR.position.x = 0.82;
  roofRackGroup.add(rackRailL, rackRailR);
  for (let z = -0.6; z <= 0.6; z += 0.4) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.04, 0.06), trimMat);
    bar.position.z = z;
    roofRackGroup.add(bar);
  }
  roofRackGroup.visible = initialCustom.hasRoofRack;
  root.add(roofRackGroup);

  const neonMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.5,
  });
  const neonTrimMesh = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.04, 5.2), neonMat);
  neonTrimMesh.position.set(0, 0.39, 0.2);
  neonTrimMesh.visible = initialCustom.hasNeonTrim;
  root.add(neonTrimMesh);

  // 8. Interior Seats (14 passenger seats visible through windows & open door)
  for (let row = 0; row < 4; row++) {
    const zRow = -0.35 + row * 0.82;
    [-0.58, 0.02, 0.58].forEach((xSeat, colIdx) => {
      if (row === 0 && colIdx === 2) return; // stepwell entry space
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.12, 0.44), seatMat);
      cushion.position.set(xSeat, 0.92, zRow);
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.56, 0.1), seatMat);
      backrest.position.set(xSeat, 1.24, zRow + 0.18);
      root.add(cushion, backrest);
    });
  }

  // 9. Detailed Cockpit Dashboard, Live Cluster, Steering Wheel, Side Mirrors, Wipers
  const dashboardBase = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.48, 0.58), dashMat);
  dashboardBase.position.set(0, 1.32, -1.94);
  root.add(dashboardBase);

  // Live Gauge Cluster CanvasTexture
  const clusterCanvas = document.createElement('canvas');
  clusterCanvas.width = 512;
  clusterCanvas.height = 256;
  drawDashboardCluster(clusterCanvas, 0, 820, 82, 86, '1', initialCustom.dashboardTheme);
  const clusterTex = new THREE.CanvasTexture(clusterCanvas);
  clusterTex.colorSpace = THREE.SRGBColorSpace;

  const clusterHood = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.25, 0.14), trimMat);
  clusterHood.position.set(-0.48, 1.62, -1.78);
  root.add(clusterHood);

  const clusterScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.48, 0.22),
    new THREE.MeshBasicMaterial({ map: clusterTex })
  );
  // Left-hand drive in Egypt (driver sits on -X = left side of vehicle)
  clusterScreen.position.set(-0.48, 1.62, -1.705);
  clusterScreen.rotation.x = -0.12;
  root.add(clusterScreen);

  // Rotating Mercedes Steering Wheel
  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(-0.48, 1.54, -1.46);
  steeringWheel.rotation.x = -0.38;
  const swRim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 10, 28), trimMat);
  const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 16), trimMat);
  swHub.rotation.x = Math.PI / 2;
  const swStar = createMercedesStar(0.042, chromeMat);
  swStar.position.z = 0.025;
  const swSpokeL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.028, 0.02), trimMat);
  swSpokeL.position.x = -0.09;
  const swSpokeR = swSpokeL.clone();
  swSpokeR.position.x = 0.09;
  const swSpokeB = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.15, 0.02), trimMat);
  swSpokeB.position.y = -0.085;
  steeringWheel.add(swRim, swHub, swStar, swSpokeL, swSpokeR, swSpokeB);
  root.add(steeringWheel);

  // Side Wing Mirrors & Interior Rearview Mirror
  const mirrorGlassMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.98,
    roughness: 0.04,
  });

  [-1.24, 1.24].forEach((xM) => {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.045, 0.07), trimMat);
    arm.position.set(xM * 0.92, 1.62, -1.85);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.3, 0.1), trimMat);
    housing.position.set(xM, 1.68, -1.85);
    housing.rotation.y = xM < 0 ? 0.25 : -0.25;
    const mirrorFace = new THREE.Mesh(new THREE.PlaneGeometry(0.105, 0.26), mirrorGlassMat);
    mirrorFace.position.set(xM, 1.68, -1.795);
    mirrorFace.rotation.y = xM < 0 ? 0.25 : -0.25;
    root.add(arm, housing, mirrorFace);
  });

  // Interior center rearview mirror (compact, tucked cleanly at top of windshield)
  const innerMirror = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.03), trimMat);
  innerMirror.position.set(-0.08, 2.26, -1.76);
  const innerMirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.048), mirrorGlassMat);
  innerMirrorGlass.position.set(-0.08, 2.26, -1.742);
  root.add(innerMirror, innerMirrorGlass);

  // Windshield Wipers
  const wiperLeft = new THREE.Group();
  wiperLeft.position.set(-0.62, 1.44, -2.44);
  const bladeL = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.56, 0.028), trimMat);
  bladeL.position.y = 0.28;
  wiperLeft.add(bladeL);
  wiperLeft.rotation.z = -1.1;
  root.add(wiperLeft);

  const wiperRight = new THREE.Group();
  wiperRight.position.set(0.15, 1.44, -2.44);
  const bladeR = bladeL.clone();
  wiperRight.add(bladeR);
  wiperRight.rotation.z = -1.1;
  root.add(wiperRight);

  // 10. Four Composite Multi-Part Wheels (front wheels steer)
  const wheels: THREE.Group[] = [];
  const frontSteerPivots: THREE.Group[] = [];

  const wheelPositions: Array<{ x: number; z: number; isFront: boolean }> = [
    { x: -1.04, z: -2.02, isFront: true },
    { x: 1.04, z: -2.02, isFront: true },
    { x: -1.04, z: 1.88, isFront: false },
    { x: 1.04, z: 1.88, isFront: false },
  ];

  wheelPositions.forEach((wp) => {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wp.x, 0.42, wp.z);

    const spinGroup = new THREE.Group();
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.28, 24),
      tireMat
    );
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.26, 0.29, 16),
      rimMat
    );
    rim.rotation.z = Math.PI / 2;

    const hubCap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.09, 0.31, 12),
      chromeMat
    );
    hubCap.rotation.z = Math.PI / 2;

    // 5 visible rim spokes
    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.42), rimMat);
      spoke.rotation.x = (s * Math.PI) / 5;
      spinGroup.add(spoke);
    }

    spinGroup.add(tire, rim, hubCap);
    steerPivot.add(spinGroup);
    root.add(steerPivot);

    wheels.push(spinGroup);
    if (wp.isFront) frontSteerPivots.push(steerPivot);
  });

  // Camera anchors
  const cockpitCameraAnchor = new THREE.Object3D();
  cockpitCameraAnchor.position.set(-0.48, 1.84, -0.96);
  root.add(cockpitCameraAnchor);

  const hoodCameraAnchor = new THREE.Object3D();
  hoodCameraAnchor.position.set(0, 1.66, -2.55);
  root.add(hoodCameraAnchor);

  const chaseCameraAnchor = new THREE.Object3D();
  chaseCameraAnchor.position.set(0, 3.35, 7.6);
  root.add(chaseCameraAnchor);

  let currentCustom = initialCustom;
  let lastClusterDraw = 0;

  const applyCustomization = (c: VehicleCustomization) => {
    currentCustom = c;
    bodyMat.color.set(c.paintColor);
    liveryMat.color.set(c.liveryColor);

    if (c.seatStyle === 'velvet_red') seatMat.color.set(0x881337);
    else if (c.seatStyle === 'luxury_leather') seatMat.color.set(0xa16207);
    else seatMat.color.set(0x4b5563);

    if (c.rimStyle === 'chrome') {
      rimMat.color.set(0xf8fafc);
      rimMat.metalness = 0.95;
      rimMat.roughness = 0.1;
    } else if (c.rimStyle === 'sport') {
      rimMat.color.set(0x1e293b);
      rimMat.metalness = 0.7;
      rimMat.roughness = 0.28;
    } else {
      rimMat.color.set(0xcbd5e1);
      rimMat.metalness = 0.75;
      rimMat.roughness = 0.3;
    }

    const hlColor =
      c.headlightStyle === 'led_white'
        ? 0xe0f2fe
        : c.headlightStyle === 'xenon_gold'
        ? 0xfde047
        : 0xfff3c4;
    headlightSpotLeft.color.setHex(hlColor);
    headlightSpotRight.color.setHex(hlColor);

    if (c.dashboardTheme === 'carbon_sport') dashMat.color.set(0x0f172a);
    else if (c.dashboardTheme === 'royal_beige') dashMat.color.set(0x453526);
    else dashMat.color.set(0x1e222b);

    roofRackGroup.visible = c.hasRoofRack;
    neonTrimMesh.visible = c.hasNeonTrim;
  };

  return {
    root,
    bodyMesh,
    liveryMesh,
    slidingDoor,
    steeringWheel,
    wheels,
    frontSteerPivots,
    headlightMeshes,
    taillightMeshes,
    headlightSpotLeft,
    headlightSpotRight,
    wiperLeft,
    wiperRight,
    roofRackGroup,
    neonTrimMesh,
    cockpitCameraAnchor,
    hoodCameraAnchor,
    chaseCameraAnchor,
    updateCluster: (speed, rpm, fuel, temp, gear) => {
      const now = performance.now();
      if (now - lastClusterDraw < 90) return;
      lastClusterDraw = now;
      drawDashboardCluster(
        clusterCanvas,
        speed,
        rpm,
        fuel,
        temp,
        gear,
        currentCustom.dashboardTheme
      );
      clusterTex.needsUpdate = true;
    },
    applyCustomization,
    setDoorOpenAmount: (amount01) => {
      // Slide outward slightly (+X) and back (+Z) like a real Sprinter sliding door
      slidingDoor.position.x = 1.13 + Math.min(1, amount01 * 2.5) * 0.14;
      slidingDoor.position.z = -0.78 + amount01 * 1.12;
    },
    setHeadlights: (on) => {
      const inten = on ? 1.8 : 0.25;
      headlightMeshes.forEach((m) => {
        (m.material as THREE.MeshStandardMaterial).emissiveIntensity = inten;
      });
      headlightSpotLeft.intensity = on ? 42 : 0;
      headlightSpotRight.intensity = on ? 42 : 0;
    },
    setBraking: (braking) => {
      const inten = braking ? 2.2 : 0.3;
      taillightMeshes.forEach((m) => {
        (m.material as THREE.MeshStandardMaterial).emissiveIntensity = inten;
      });
    },
    setWipersPhase: (phaseRad) => {
      const angle = -1.1 + Math.sin(phaseRad) * 0.95;
      wiperLeft.rotation.z = angle;
      wiperRight.rotation.z = angle;
    },
  };
}

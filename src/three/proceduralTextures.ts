import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  buildingMap: THREE.CanvasTexture;
  gantrySignMap: THREE.CanvasTexture;
  stationSignMap: THREE.CanvasTexture;
  plateMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  groundSandMap: THREE.CanvasTexture;
  groundGreenMap: THREE.CanvasTexture;
}

function configureColorTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  // 1. Multi-lane Egyptian Asphalt Texture (512x512)
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 512;
  const rCtx = roadCanvas.getContext('2d')!;
  rCtx.fillStyle = '#262930';
  rCtx.fillRect(0, 0, 512, 512);

  // Subtle aggregate grain
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 32 + Math.floor(Math.random() * 26);
    rCtx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    rCtx.fillRect(x, y, 2, 2);
  }

  // Concrete curbs / shoulders on left & right
  rCtx.fillStyle = '#5a5852';
  rCtx.fillRect(0, 0, 26, 512);
  rCtx.fillRect(486, 0, 26, 512);

  // Painted black/yellow Egyptian curb blocks
  for (let y = 0; y < 512; y += 64) {
    rCtx.fillStyle = (y / 64) % 2 === 0 ? '#eab308' : '#18181b';
    rCtx.fillRect(20, y, 8, 64);
    rCtx.fillRect(484, y, 8, 64);
  }

  // Yellow outer edge lines
  rCtx.fillStyle = '#d99b26';
  rCtx.fillRect(38, 0, 5, 512);
  rCtx.fillRect(469, 0, 5, 512);

  // Center double solid yellow line (dividing opposite traffic)
  rCtx.fillStyle = '#eab308';
  rCtx.fillRect(249, 0, 4, 512);
  rCtx.fillRect(259, 0, 4, 512);

  // White dashed lane dividers (2 lanes each way)
  rCtx.fillStyle = '#e5e7eb';
  for (let y = 16; y < 512; y += 96) {
    rCtx.fillRect(142, y, 5, 48);
    rCtx.fillRect(365, y, 5, 48);
  }

  const asphaltMap = configureColorTexture(roadCanvas, maxAnisotropy, 1, 1);

  // Asphalt grayscale bump map
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3200; i++) {
    const g = 95 + Math.floor(Math.random() * 75);
    bCtx.fillStyle = `rgb(${g},${g},${g})`;
    bCtx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const asphaltBump = new THREE.CanvasTexture(bumpCanvas);
  asphaltBump.wrapS = THREE.RepeatWrapping;
  asphaltBump.wrapT = THREE.RepeatWrapping;
  asphaltBump.anisotropy = maxAnisotropy;

  // 2. Egyptian Urban Apartment Building Facade (512x512)
  const bldgCanvas = document.createElement('canvas');
  bldgCanvas.width = 512;
  bldgCanvas.height = 512;
  const blCtx = bldgCanvas.getContext('2d')!;
  blCtx.fillStyle = '#cdb594'; // warm Cairo sandstone stucco
  blCtx.fillRect(0, 0, 512, 512);

  // Brick/stucco band accents
  blCtx.fillStyle = '#b48a64';
  for (let row = 0; row < 6; row++) {
    blCtx.fillRect(0, row * 72 + 64, 512, 8);
  }

  // Windows & recessed Cairo balconies
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 4; col++) {
      const wx = 26 + col * 120;
      const wy = 18 + row * 72;
      // Balcony slab
      blCtx.fillStyle = '#9c7858';
      blCtx.fillRect(wx - 6, wy + 34, 84, 10);
      // Window frame
      blCtx.fillStyle = '#3b2e26';
      blCtx.fillRect(wx, wy, 72, 34);
      // Lit/dark interior glass
      const lit = (row + col) % 3 === 0;
      blCtx.fillStyle = lit ? '#f6d58e' : '#2c3d4f';
      blCtx.fillRect(wx + 4, wy + 4, 30, 26);
      blCtx.fillRect(wx + 38, wy + 4, 30, 26);
      // AC outdoor unit
      if ((row + col) % 2 === 0) {
        blCtx.fillStyle = '#d4d4d8';
        blCtx.fillRect(wx + 76, wy + 12, 16, 12);
      }
    }
  }

  // Ground floor Egyptian shopfronts
  blCtx.fillStyle = '#1f2937';
  blCtx.fillRect(0, 420, 512, 92);
  blCtx.fillStyle = '#b91c1c';
  blCtx.fillRect(16, 426, 220, 28);
  blCtx.fillStyle = '#0f766e';
  blCtx.fillRect(260, 426, 236, 28);
  blCtx.fillStyle = '#fef08a';
  blCtx.font = 'bold 18px Cairo, sans-serif';
  blCtx.textAlign = 'center';
  blCtx.fillText('كشري وحلواني النيل', 126, 446);
  blCtx.fillText('سوبر ماركت البركة 24 ساعة', 378, 446);

  const buildingMap = configureColorTexture(bldgCanvas, maxAnisotropy, 1, 1);

  // 3. Highway Overhead Gantry Sign
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 1024;
  signCanvas.height = 256;
  const sCtx = signCanvas.getContext('2d')!;
  sCtx.fillStyle = '#064e3b'; // Egyptian highway green
  sCtx.fillRect(0, 0, 1024, 256);
  sCtx.strokeStyle = '#ffffff';
  sCtx.lineWidth = 8;
  sCtx.strokeRect(12, 12, 1000, 232);
  sCtx.fillStyle = '#ffffff';
  sCtx.font = 'bold 54px Cairo, sans-serif';
  sCtx.textAlign = 'center';
  sCtx.fillText('القاهرة · الجيزة · الإسكندرية الصحراوي', 512, 108);
  sCtx.fillStyle = '#fbbf24';
  sCtx.font = 'bold 40px Cairo, sans-serif';
  sCtx.fillText('↑ طريق المحور السريع  |  السرعة القصوى 120 كم/س ↑', 512, 185);
  const gantrySignMap = configureColorTexture(signCanvas, maxAnisotropy, 1, 1);
  gantrySignMap.wrapS = THREE.ClampToEdgeWrapping;
  gantrySignMap.wrapT = THREE.ClampToEdgeWrapping;

  // 4. Gas Station Canopy Texture
  const stCanvas = document.createElement('canvas');
  stCanvas.width = 1024;
  stCanvas.height = 256;
  const stCtx = stCanvas.getContext('2d')!;
  stCtx.fillStyle = '#b91c1c';
  stCtx.fillRect(0, 0, 1024, 256);
  stCtx.fillStyle = '#fbbf24';
  stCtx.fillRect(0, 198, 1024, 34);
  stCtx.fillStyle = '#ffffff';
  stCtx.font = 'bold 58px Cairo, sans-serif';
  stCtx.textAlign = 'center';
  stCtx.fillText('محطة وقود النيل الوطنية · بنزين 92 / سولار', 512, 105);
  stCtx.font = 'bold 34px Cairo, sans-serif';
  stCtx.fillStyle = '#fef3c7';
  stCtx.fillText('تغيير زيوت · صيانة إطارات · استراحة سائقين', 512, 166);
  const stationSignMap = configureColorTexture(stCanvas, maxAnisotropy, 1, 1);
  stationSignMap.wrapS = THREE.ClampToEdgeWrapping;
  stationSignMap.wrapT = THREE.ClampToEdgeWrapping;

  // 5. Egyptian License Plate Texture
  const plCanvas = document.createElement('canvas');
  plCanvas.width = 256;
  plCanvas.height = 96;
  const pCtx = plCanvas.getContext('2d')!;
  pCtx.fillStyle = '#f8fafc';
  pCtx.fillRect(0, 0, 256, 96);
  pCtx.fillStyle = '#dc2626'; // Red band for microbus/commercial (أجرة)
  pCtx.fillRect(0, 0, 256, 28);
  pCtx.fillStyle = '#ffffff';
  pCtx.font = 'bold 16px Cairo, sans-serif';
  pCtx.textAlign = 'center';
  pCtx.fillText('مصر · أجرة', 128, 20);
  pCtx.strokeStyle = '#0f172a';
  pCtx.lineWidth = 4;
  pCtx.strokeRect(2, 2, 252, 92);
  pCtx.fillStyle = '#0f172a';
  pCtx.font = 'bold 38px Cairo, sans-serif';
  pCtx.fillText('م ص ر  2027', 128, 76);
  const plateMap = configureColorTexture(plCanvas, maxAnisotropy, 1, 1);
  plateMap.wrapS = THREE.ClampToEdgeWrapping;
  plateMap.wrapT = THREE.ClampToEdgeWrapping;

  // 6. Radial Contact Shadow
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 256;
  shCanvas.height = 256;
  const shCtx = shCanvas.getContext('2d')!;
  const grad = shCtx.createRadialGradient(128, 128, 20, 128, 128, 124);
  grad.addColorStop(0, 'rgba(0,0,0,0.65)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.32)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 256, 256);
  const contactShadowMap = new THREE.CanvasTexture(shCanvas);

  // 7. Ground Desert Sand Texture & Delta Green Texture
  const sandCanvas = document.createElement('canvas');
  sandCanvas.width = 256;
  sandCanvas.height = 256;
  const sdCtx = sandCanvas.getContext('2d')!;
  sdCtx.fillStyle = '#d4b483';
  sdCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2500; i++) {
    sdCtx.fillStyle = i % 2 === 0 ? '#c7a471' : '#dec194';
    sdCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
  }
  const groundSandMap = configureColorTexture(sandCanvas, maxAnisotropy, 40, 40);

  const greenCanvas = document.createElement('canvas');
  greenCanvas.width = 256;
  greenCanvas.height = 256;
  const grCtx = greenCanvas.getContext('2d')!;
  grCtx.fillStyle = '#6f7c54';
  grCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    grCtx.fillStyle = i % 2 === 0 ? '#5d6b45' : '#808d61';
    grCtx.fillRect(Math.random() * 256, Math.random() * 256, 6, 3);
  }
  const groundGreenMap = configureColorTexture(greenCanvas, maxAnisotropy, 40, 40);

  return {
    asphaltMap,
    asphaltBump,
    buildingMap,
    gantrySignMap,
    stationSignMap,
    plateMap,
    contactShadowMap,
    groundSandMap,
    groundGreenMap,
  };
}

export function drawDashboardCluster(
  canvas: HTMLCanvasElement,
  speedKmh: number,
  rpm: number,
  fuel: number,
  temp: number,
  gear: string,
  theme: 'classic_wood' | 'carbon_sport' | 'royal_beige'
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Cluster background
  ctx.fillStyle =
    theme === 'carbon_sport'
      ? '#0f172a'
      : theme === 'royal_beige'
      ? '#1e1b18'
      : '#111827';
  ctx.fillRect(0, 0, w, h);

  const accent =
    theme === 'carbon_sport'
      ? '#38bdf8'
      : theme === 'royal_beige'
      ? '#f59e0b'
      : '#22c55e';

  // Left Dial: Speedometer (0..160)
  const spX = 115;
  const spY = 128;
  drawGaugeDial(ctx, spX, spY, 88, Math.min(1, Math.abs(speedKmh) / 160), `${Math.round(Math.abs(speedKmh))}`, 'كم/س', accent);

  // Right Dial: Tachometer (0..5000 RPM)
  const rpmX = 397;
  const rpmY = 128;
  drawGaugeDial(ctx, rpmX, rpmY, 88, Math.min(1, rpm / 5000), `${(rpm / 1000).toFixed(1)}`, '×1000 RPM', '#ef4444');

  // Center Mercedes MFD screen
  ctx.fillStyle = '#090d16';
  ctx.fillRect(216, 42, 80, 172);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.strokeRect(216, 42, 80, 172);

  // Gear indicator
  ctx.fillStyle = accent;
  ctx.font = 'bold 42px Chakra Petch, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(gear, 256, 98);

  // Fuel bar
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 14px Cairo, sans-serif';
  ctx.fillText(`وقود ${Math.round(fuel)}%`, 256, 134);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(226, 144, 60, 8);
  ctx.fillStyle = fuel < 20 ? '#ef4444' : '#f59e0b';
  ctx.fillRect(226, 144, Math.max(2, (fuel / 100) * 60), 8);

  // Engine Temp
  ctx.fillStyle = temp > 106 ? '#ef4444' : '#cbd5e1';
  ctx.font = 'bold 14px Cairo, sans-serif';
  ctx.fillText(`حرارة ${Math.round(temp)}°`, 256, 186);
}

function drawGaugeDial(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  ratio: number,
  valueText: string,
  unit: string,
  needleColor: string
) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#0a0f1c';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#334155';
  ctx.stroke();

  // Ticks
  const startA = Math.PI * 0.75;
  const endA = Math.PI * 2.25;
  for (let i = 0; i <= 10; i++) {
    const a = startA + (i / 10) * (endA - startA);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 14), cy + Math.sin(a) * (r - 14));
    ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
    ctx.strokeStyle = i >= 8 ? '#ef4444' : '#cbd5e1';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Needle
  const needleA = startA + ratio * (endA - startA);
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needleA) * (r - 16), cy + Math.sin(needleA) * (r - 16));
  ctx.strokeStyle = needleColor;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#e2e8f0';
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 24px Chakra Petch, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(valueText, cx, cy + 44);
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 12px Cairo, sans-serif';
  ctx.fillText(unit, cx, cy + 62);
}

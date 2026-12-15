import * as THREE from 'three';

export interface NightLightRegistry {
  emissiveMaterials: Array<{
    material: THREE.MeshStandardMaterial;
    dayColor: THREE.Color;
    nightColor: THREE.Color;
    maxIntensity: number;
  }>;
  pointLights: Array<{
    light: THREE.PointLight;
    maxIntensity: number;
  }>;
  fireflies: THREE.Points | null;
}

export function createSignTexture(
  lines: string[],
  options: {
    bgColor?: string;
    borderColor?: string;
    textColor?: string;
    fontSize?: number;
    width?: number;
    height?: number;
  } = {},
): THREE.CanvasTexture {
  const width = options.width ?? 512;
  const height = options.height ?? 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Wood or painted background
  ctx.fillStyle = options.bgColor ?? '#8c5327';
  ctx.fillRect(0, 0, width, height);

  // Subtle wood grain lines
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.lineWidth = 3;
  for (let y = 18; y < height; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(width * 0.3, y + 4, width * 0.7, y - 4, width, y + 2);
    ctx.stroke();
  }

  // Border frame
  ctx.strokeStyle = options.borderColor ?? '#522c12';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, width - 20, height - 20);

  // Text
  ctx.fillStyle = options.textColor ?? '#fff7e6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontSize = options.fontSize ?? 44;
  ctx.font = `700 ${fontSize}px "Prompt", "Noto Sans Thai", sans-serif`;

  const lineHeight = fontSize * 1.32;
  const totalHeight = lines.length * lineHeight;
  const startY = (height - totalHeight) / 2 + lineHeight / 2;

  lines.forEach((line, idx) => {
    const y = startY + idx * lineHeight;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillText(line, width / 2 + 2, y + 3);
    ctx.fillStyle = options.textColor ?? '#fff7e6';
    ctx.fillText(line, width / 2, y);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createGrassTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#7ec876';
  ctx.fillRect(0, 0, size, size);

  // Cute stylized low-poly meadow speckles
  const palette = ['#71be69', '#8cd47e', '#6ab563', '#96dc88'];
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = palette[i % palette.length];
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 24634.6345) % 1;
    const px = Math.abs(x) * size;
    const py = Math.abs(y) * size;
    const r = 6 + (i % 14);
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function registerEmissiveMaterial(
  registry: NightLightRegistry,
  colorHex: number,
  nightEmissiveHex: number,
  maxIntensity = 2.0,
  roughness = 0.35,
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: new THREE.Color(0x000000),
    emissiveIntensity: 0,
    roughness,
    metalness: 0.05,
    flatShading: true,
  });
  registry.emissiveMaterials.push({
    material: mat,
    dayColor: new THREE.Color(colorHex),
    nightColor: new THREE.Color(nightEmissiveHex),
    maxIntensity,
  });
  return mat;
}

export function createPalette() {
  return {
    woodDark: new THREE.MeshStandardMaterial({ color: 0x6b3e1e, roughness: 0.88, flatShading: true }),
    woodMed: new THREE.MeshStandardMaterial({ color: 0x9c6234, roughness: 0.82, flatShading: true }),
    woodLight: new THREE.MeshStandardMaterial({ color: 0xc98e52, roughness: 0.78, flatShading: true }),
    bamboo: new THREE.MeshStandardMaterial({ color: 0xd97736, roughness: 0.72, flatShading: true }),
    thatch: new THREE.MeshStandardMaterial({ color: 0xc29b59, roughness: 0.94, flatShading: true }),
    thatchDark: new THREE.MeshStandardMaterial({ color: 0xa67c3e, roughness: 0.94, flatShading: true }),
    stone: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85, flatShading: true }),
    soil: new THREE.MeshStandardMaterial({ color: 0x5b3b24, roughness: 0.96, flatShading: true }),
    sandPath: new THREE.MeshStandardMaterial({ color: 0xe6cfa8, roughness: 0.92, flatShading: true }),
    water: new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.14,
      metalness: 0.12,
      transparent: true,
      opacity: 0.86,
      flatShading: true,
    }),
    pondWater: new THREE.MeshStandardMaterial({
      color: 0x22b8cf,
      roughness: 0.18,
      metalness: 0.1,
      transparent: true,
      opacity: 0.88,
      flatShading: true,
    }),
    leafBright: new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.75, flatShading: true }),
    leafRich: new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.78, flatShading: true }),
    leafDeep: new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8, flatShading: true }),
    leafOlive: new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.76, flatShading: true }),
    roofGreen: new THREE.MeshStandardMaterial({ color: 0x4d9b6a, roughness: 0.55, flatShading: true }),
    roofOrange: new THREE.MeshStandardMaterial({ color: 0xea6a2a, roughness: 0.6, flatShading: true }),
    wallCream: new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.82, flatShading: true }),
    wallWhite: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85, flatShading: true }),
    wallBlue: new THREE.MeshStandardMaterial({ color: 0x2b82c9, roughness: 0.5, flatShading: true }),
    tankBlue: new THREE.MeshStandardMaterial({ color: 0x3b82f6, roughness: 0.35, metalness: 0.08, flatShading: true }),
    pinkFlower: new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.6, flatShading: true }),
    roseFlower: new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.6, flatShading: true }),
    creamFlower: new THREE.MeshStandardMaterial({ color: 0xfff1f2, roughness: 0.65, flatShading: true }),
    goldYellow: new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5, flatShading: true }),
    orangeAccent: new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6, flatShading: true }),
    pigPink: new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.65, flatShading: true }),
    mushroomCap: new THREE.MeshStandardMaterial({ color: 0xe2d2b5, roughness: 0.78, flatShading: true }),
    frogGreen: new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45, flatShading: true }),
    metalDark: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.75, flatShading: true }),
    goldMetal: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.25, metalness: 0.8, flatShading: true }),
  };
}

export type ScenePalette = ReturnType<typeof createPalette>;

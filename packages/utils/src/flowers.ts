export type BloomMode = "video" | "bomb";

export interface FlowerAssetConfig {
  id: string;
  src: string;
  /** Relative spawn probability weight to match the video's soft pastel balance. */
  weight: number;
  /** Natural display size multiplier. */
  sizeScale: number;
  /** Optional subtle opacity adjustment (0..1) for soft pastel blending. */
  opacity?: number;
}

export interface FlowerSprite {
  id: number;
  assetIndex: number;
  /** Starting position (for bomb blast from center). */
  startX: number;
  startY: number;
  /** Current animated coordinates. */
  x: number;
  y: number;
  /** Final resting coordinates. */
  targetX: number;
  targetY: number;
  /** Current animated scale. */
  scale: number;
  targetScale: number;
  /** Base pixel size before scale. */
  baseSize: number;
  /** Entrance rotation offset animated by GSAP (radians). */
  rotation: number;
  /** Independent continuous base angle updated every frame so rotation never stalls. */
  idleAngle: number;
  /** Continuous rotation speed (rad/sec). */
  idleSpin: number;
  /** Current animated opacity. */
  alpha: number;
  targetAlpha: number;
  /** Depth layer (0 = back, 1 = front) for sorting & parallax feel. */
  depth: number;
  /** Delay in seconds from animation start. */
  delay: number;
  /** Tween duration in seconds. */
  duration: number;
  /** Rotation delta during entrance. */
  spinAmount: number;
}

export const DEFAULT_FLOWERS: FlowerAssetConfig[] = [
  // Pastel roses & soft daisies (matching the video's warm romantic palette)
  { id: "rose-cream", src: "/flowers/rose-cream.webp", weight: 14, sizeScale: 1.24, opacity: 0.98 },
  { id: "rose-peach", src: "/flowers/rose-peach.webp", weight: 13, sizeScale: 1.22, opacity: 0.98 },
  { id: "rose-dusty", src: "/flowers/rose-dusty.webp", weight: 10, sizeScale: 1.18, opacity: 0.97 },
  { id: "daisy-white", src: "/flowers/daisy-white.webp", weight: 12, sizeScale: 1.08, opacity: 0.98 },
  { id: "daisy-blush", src: "/flowers/daisy-blush.webp", weight: 12, sizeScale: 1.1, opacity: 0.98 },
  { id: "dahlia-lavender", src: "/flowers/dahlia-lavender.webp", weight: 10, sizeScale: 1.14, opacity: 0.97 },
  { id: "lisianthus-pink", src: "/flowers/lisianthus-pink.webp", weight: 9, sizeScale: 1.06, opacity: 0.98 },
  { id: "narcissus-cream", src: "/flowers/narcissus-cream.webp", weight: 8, sizeScale: 1.05, opacity: 0.96 },
  { id: "forgetmenot-blue", src: "/flowers/forgetmenot-blue.webp", weight: 8, sizeScale: 0.96, opacity: 0.97 },
  { id: "clover-cream", src: "/flowers/clover-cream.webp", weight: 7, sizeScale: 1.0, opacity: 0.96 },

  // Lilies (prominent addition per revision)
  { id: "lily-cream", src: "/flowers/lily-cream.webp", weight: 10, sizeScale: 1.2, opacity: 0.98 },
  { id: "lily-pink", src: "/flowers/lily-pink.webp", weight: 9, sizeScale: 1.18, opacity: 0.98 },
  { id: "lily-asiatic", src: "/flowers/lily-asiatic.webp", weight: 7, sizeScale: 1.15, opacity: 0.97 },
  { id: "lily-calla", src: "/flowers/lily-calla.webp", weight: 7, sizeScale: 1.12, opacity: 0.97 },
  { id: "lily-peach", src: "/flowers/lily-peach.webp", weight: 6, sizeScale: 1.1, opacity: 0.96 },

  // Hero golden, purple & pink accents
  { id: "sunflower-warm", src: "/flowers/sunflower-warm.webp", weight: 8, sizeScale: 1.22, opacity: 0.98 },
  { id: "pansy-white-purple", src: "/flowers/pansy-white-purple.webp", weight: 7, sizeScale: 0.98, opacity: 0.98 },
  { id: "dahlia-blue", src: "/flowers/dahlia-blue.webp", weight: 6, sizeScale: 1.12, opacity: 0.96 },
  { id: "anemone-lavender", src: "/flowers/anemone-lavender.webp", weight: 6, sizeScale: 1.04, opacity: 0.96 },
  { id: "clematis-purple", src: "/flowers/clematis-purple.webp", weight: 5, sizeScale: 1.04, opacity: 0.95 },
  { id: "rose-garden", src: "/flowers/rose-garden.webp", weight: 6, sizeScale: 1.14, opacity: 0.97 },
  { id: "dahlia-pink", src: "/flowers/dahlia-pink.webp", weight: 5, sizeScale: 1.08, opacity: 0.96 },
  { id: "daisy-yellow", src: "/flowers/daisy-yellow.webp", weight: 5, sizeScale: 0.98, opacity: 0.96 },
  { id: "orchid-pink", src: "/flowers/orchid-pink.webp", weight: 4, sizeScale: 1.0, opacity: 0.95 },
];

export function pickWeightedAssetIndex(assets: FlowerAssetConfig[], rand = Math.random): number {
  const total = assets.reduce((sum, a) => sum + a.weight, 0);
  let roll = rand() * total;
  for (let i = 0; i < assets.length; i++) {
    roll -= assets[i].weight;
    if (roll <= 0) return i;
  }
  return 0;
}

export async function preloadFlowerImages(
  assets: FlowerAssetConfig[]
): Promise<HTMLImageElement[]> {
  return Promise.all(
    assets.map(
      (asset) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const img = new Image();
          img.decoding = "async";
          img.onload = () => resolve(img);
          img.onerror = () => reject(new Error(`Failed to load flower asset: ${asset.src}`));
          img.src = asset.src;
        })
    )
  );
}

interface CoveragePoint {
  x: number;
  y: number;
  layer: "under" | "main" | "accent";
}

/**
 * Generate a dense, jittered multi-layer grid so 100% of the viewport (including corners
 * and edges) is completely covered by overlapping flowers with zero white gaps.
 */
function generateFullScreenPoints(width: number, height: number, baseUnit: number): CoveragePoint[] {
  const points: CoveragePoint[] = [];
  const margin = baseUnit * 0.25;

  // 1. Broad under-layer (slightly larger blooms sealing any micro-gaps between petals)
  const underStep = baseUnit * 0.56;
  for (let y = -margin; y <= height + margin; y += underStep) {
    for (let x = -margin; x <= width + margin; x += underStep) {
      points.push({
        x: x + (Math.random() - 0.5) * underStep * 0.55,
        y: y + (Math.random() - 0.5) * underStep * 0.55,
        layer: "under",
      });
    }
  }

  // 2. Dense main floral layer
  const mainStep = baseUnit * 0.44;
  for (let y = -margin * 0.5; y <= height + margin * 0.5; y += mainStep) {
    for (let x = -margin * 0.5; x <= width + margin * 0.5; x += mainStep) {
      points.push({
        x: x + (Math.random() - 0.5) * mainStep * 0.65,
        y: y + (Math.random() - 0.5) * mainStep * 0.65,
        layer: "main",
      });
    }
  }

  // 3. Foreground accent blooms for natural depth
  const accentCount = Math.max(28, Math.round((width * height) / 32000));
  for (let i = 0; i < accentCount; i++) {
    points.push({
      x: Math.random() * width,
      y: Math.random() * height,
      layer: "accent",
    });
  }

  return points;
}

/**
 * Version 1: Classic Video Blooming
 * Starts from a small center cluster and blooms outward until 100% of the screen
 * is carpeted with rotating, overlapping realistic flowers.
 */
export function generateVideoBloomSprites(
  width: number,
  height: number,
  assets: FlowerAssetConfig[] = DEFAULT_FLOWERS
): FlowerSprite[] {
  const cx = width / 2;
  const cy = height / 2;
  const maxDist = Math.hypot(cx, cy) || 1;
  const baseUnit = Math.max(125, Math.min(182, Math.min(width, height) * 0.21));

  const points = generateFullScreenPoints(width, height, baseUnit);

  // Sort by radial distance from center (+ gentle organic jitter) so it blooms outward smoothly
  const ranked = points
    .map((pt) => {
      const dist = Math.hypot(pt.x - cx, pt.y - cy);
      const normDist = dist / maxDist;
      return {
        pt,
        normDist,
        waveOrder: normDist + (Math.random() - 0.5) * 0.08,
      };
    })
    .sort((a, b) => a.waveOrder - b.waveOrder);

  const sprites: FlowerSprite[] = ranked.map((entry, i) => {
    const { pt, normDist } = entry;
    const isInitialCluster = normDist < 0.17 && i < 20;
    const assetIndex = pickWeightedAssetIndex(assets);
    const asset = assets[assetIndex];

    const layerScale =
      pt.layer === "under"
        ? 1.18 + Math.random() * 0.28
        : pt.layer === "accent"
          ? 0.92 + Math.random() * 0.36
          : 0.9 + Math.random() * 0.36;

    const targetScale = asset.sizeScale * layerScale;
    const initialRot = Math.random() * Math.PI * 2;
    const spinDir = Math.random() > 0.5 ? 1 : -1;

    const originRatio = isInitialCluster ? 0.45 : 0.86;
    const startX = cx + (pt.x - cx) * originRatio;
    const startY = cy + (pt.y - cy) * originRatio;

    const clampedProgress = Math.min(1, Math.max(0, normDist));
    const delay = isInitialCluster
      ? i * 0.02
      : 0.35 + Math.pow(clampedProgress, 0.92) * 3.85 + Math.random() * 0.16;

    const depthBase = pt.layer === "under" ? 0.2 : pt.layer === "main" ? 0.6 : 0.92;

    return {
      id: i,
      assetIndex,
      startX,
      startY,
      x: startX,
      y: startY,
      targetX: pt.x,
      targetY: pt.y,
      scale: 0,
      targetScale,
      baseSize: baseUnit,
      rotation: 0,
      idleAngle: initialRot,
      idleSpin: spinDir * (0.24 + Math.random() * 0.24),
      alpha: 0,
      targetAlpha: asset.opacity ?? 0.98,
      depth: depthBase + Math.random() * 0.08,
      delay,
      duration: isInitialCluster ? 0.8 : 0.95 + Math.random() * 0.4,
      spinAmount: spinDir * (1.1 + Math.random() * 1.2),
    };
  });

  // Sort draw order so under-layer always sits cleanly behind main & accent blooms
  sprites.sort((a, b) => a.depth - b.depth);
  return sprites;
}

/**
 * Version 2: Flower Bomb Explosion
 * Progressive circular radial explosion: expands outward in fast round waves
 * from the center (never all at once) until 100% of the viewport is filled.
 */
export function generateFlowerBombSprites(
  width: number,
  height: number,
  assets: FlowerAssetConfig[] = DEFAULT_FLOWERS
): FlowerSprite[] {
  const cx = width / 2;
  const cy = height / 2;
  const maxDist = Math.hypot(cx, cy) || 1;
  const baseUnit = Math.max(128, Math.min(186, Math.min(width, height) * 0.215));

  const points = generateFullScreenPoints(width, height, baseUnit);

  // Sort strictly by circular radial distance from center (+ subtle organic variance)
  // so the explosion forms an expanding circle and spawns progressively without lag.
  const ranked = points
    .map((pt) => {
      const dist = Math.hypot(pt.x - cx, pt.y - cy);
      const normDist = Math.min(1.05, dist / maxDist);
      return {
        pt,
        dist,
        normDist,
        waveOrder: normDist + (Math.random() - 0.5) * 0.04,
      };
    })
    .sort((a, b) => a.waveOrder - b.waveOrder);

  const sprites: FlowerSprite[] = ranked.map((entry, i) => {
    const { pt, dist, normDist } = entry;
    const assetIndex = pickWeightedAssetIndex(assets);
    const asset = assets[assetIndex];

    const layerDepth =
      pt.layer === "under"
        ? Math.random() * 0.35
        : pt.layer === "main"
          ? 0.35 + Math.random() * 0.48
          : 0.83 + Math.random() * 0.17;

    const layerScale =
      pt.layer === "under"
        ? 1.18 + Math.random() * 0.26
        : pt.layer === "accent"
          ? 0.95 + Math.random() * 0.4
          : 0.88 + Math.random() * 0.38;

    const targetScale = asset.sizeScale * layerScale;
    const initialRot = Math.random() * Math.PI * 2;
    const spinDir = Math.random() > 0.5 ? 1 : -1;

    const angle = Math.atan2(pt.y - cy, pt.x - cx);
    // Launch each circular wave outward from an inner ring offset so sprites
    // never pile up at (cx, cy) simultaneously while still bursting radially.
    const launchTravel = Math.min(dist, 140 + normDist * 150);
    const startRadius = Math.max(0, dist - launchTravel);
    const startX = cx + Math.cos(angle) * startRadius;
    const startY = cy + Math.sin(angle) * startRadius;

    // Curved S-velocity timing: clear slow start -> high-speed peak burst -> smooth slow settle
    const u = Math.min(1, Math.max(0, normDist / 1.05));
    const curvedDelayProgress =
      u < 0.5 ? 0.5 * Math.pow(2 * u, 0.32) : 1 - 0.5 * Math.pow(2 * (1 - u), 0.32);

    return {
      id: i,
      assetIndex,
      startX,
      startY,
      x: startX,
      y: startY,
      targetX: pt.x,
      targetY: pt.y,
      scale: 0,
      targetScale,
      baseSize: baseUnit,
      rotation: 0,
      idleAngle: initialRot,
      idleSpin: spinDir * (0.18 + Math.random() * 0.18),
      alpha: 0,
      targetAlpha: asset.opacity ?? 0.98,
      depth: layerDepth,
      delay: curvedDelayProgress * 1.45 + Math.random() * 0.04,
      duration: 1.05 + (1 - layerDepth) * 0.3 + Math.random() * 0.15,
      spinAmount: spinDir * (1.05 + layerDepth * 1.05 + Math.random() * 0.65),
    };
  });

  sprites.sort((a, b) => a.depth - b.depth);
  return sprites;
}

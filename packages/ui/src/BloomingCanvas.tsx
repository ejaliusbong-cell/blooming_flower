import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  BloomMode,
  DEFAULT_FLOWERS,
  FlowerAssetConfig,
  FlowerSprite,
  generateFlowerBombSprites,
  generateVideoBloomSprites,
  preloadFlowerImages,
} from "@flower/utils";

export interface BloomingCanvasProps {
  mode: BloomMode;
  replayKey?: number;
  assets?: FlowerAssetConfig[];
  fadeOutOnClick?: boolean;
  className?: string;
  onReady?: () => void;
  onProgress?: (progress: number) => void;
  onComplete?: () => void;
  onFadeOutStart?: () => void;
  onFadeOutComplete?: () => void;
}

interface BombCoreFX {
  pulseScale: number;
  shockwaveRadius: number;
  shockwaveAlpha: number;
}

export const BloomingCanvas: React.FC<BloomingCanvasProps> = ({
  mode,
  replayKey = 0,
  assets = DEFAULT_FLOWERS,
  fadeOutOnClick = true,
  className,
  onReady,
  onProgress,
  onComplete,
  onFadeOutStart,
  onFadeOutComplete,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imagesRef = useRef<HTMLImageElement[] | null>(null);
  const aspectsRef = useRef<number[]>([]);
  const spritesRef = useRef<FlowerSprite[]>([]);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const fadeTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const isFadingRef = useRef(false);
  const stageOpacityRef = useRef({ value: 1 });
  const bombFxRef = useRef<BombCoreFX>({
    pulseScale: 1,
    shockwaveRadius: 0,
    shockwaveAlpha: 0,
  });
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const [imagesLoaded, setImagesLoaded] = useState(false);

  const onReadyRef = useRef(onReady);
  const onProgressRef = useRef(onProgress);
  const onCompleteRef = useRef(onComplete);
  const onFadeOutStartRef = useRef(onFadeOutStart);
  const onFadeOutCompleteRef = useRef(onFadeOutComplete);
  onReadyRef.current = onReady;
  onProgressRef.current = onProgress;
  onCompleteRef.current = onComplete;
  onFadeOutStartRef.current = onFadeOutStart;
  onFadeOutCompleteRef.current = onFadeOutComplete;

  // Preload all realistic flower images once
  useEffect(() => {
    let cancelled = false;
    preloadFlowerImages(assets)
      .then((imgs) => {
        if (cancelled) return;
        imagesRef.current = imgs;
        aspectsRef.current = imgs.map((img) => img.naturalWidth / (img.naturalHeight || 1));
        setImagesLoaded(true);
        onReadyRef.current?.();
      })
      .catch((err) => {
        console.error("Flower preload error:", err);
      });

    return () => {
      cancelled = true;
    };
  }, [assets]);

  // Main GSAP + High-DPI Canvas render & animation loop
  useEffect(() => {
    if (!imagesLoaded) return;
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const images = imagesRef.current;
    if (!container || !canvas || !images) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resizeCanvas = () => {
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    resizeCanvas();

    const buildAndPlay = () => {
      timelineRef.current?.kill();
      fadeTimelineRef.current?.kill();
      isFadingRef.current = false;
      stageOpacityRef.current.value = 1;

      const sprites =
        mode === "video"
          ? generateVideoBloomSprites(width, height, assets)
          : generateFlowerBombSprites(width, height, assets);

      spritesRef.current = sprites;
      bombFxRef.current = {
        pulseScale: 1,
        shockwaveRadius: 0,
        shockwaveAlpha: 0,
      };

      const tl = gsap.timeline({
        onUpdate: () => {
          onProgressRef.current?.(tl.progress());
        },
        onComplete: () => {
          onProgressRef.current?.(1);
          onCompleteRef.current?.();
        },
      });

      if (mode === "bomb") {
        // Anticipation implosion pulse at center before radial blast
        tl.to(
          bombFxRef.current,
          {
            pulseScale: 0.72,
            duration: 0.28,
            ease: "power2.in",
          },
          0
        );
        tl.to(
          bombFxRef.current,
          {
            pulseScale: 1,
            duration: 0.2,
            ease: "back.out(2)",
          },
          0.32
        );

        const maxShock = Math.hypot(width, height) * 0.58;
        tl.fromTo(
          bombFxRef.current,
          { shockwaveRadius: 12, shockwaveAlpha: 0.45 },
          {
            shockwaveRadius: maxShock,
            shockwaveAlpha: 0,
            duration: 0.95,
            ease: "power3.out",
          },
          0.34
        );

        // Pre-seed up to 24 center-most sprites for the trembling core bud before blast
        let seeded = 0;
        const cx = width / 2;
        const cy = height / 2;
        for (let i = 0; i < sprites.length && seeded < 24; i++) {
          const s = sprites[i];
          if (Math.hypot(s.targetX - cx, s.targetY - cy) < Math.min(width, height) * 0.28) {
            seeded++;
            tl.to(
              s,
              {
                scale: s.targetScale * 0.34,
                alpha: 0.95,
                rotation: s.rotation + s.spinAmount * 0.12,
                duration: 0.28,
                ease: "power2.out",
              },
              0
            );
          }
        }

        // Detonate all sprites radially with expo.out deceleration
        for (let i = 0; i < sprites.length; i++) {
          const s = sprites[i];
          const targetRot = s.rotation + s.spinAmount;

          tl.to(
            s,
            {
              x: s.targetX,
              y: s.targetY,
              duration: s.duration,
              ease: "expo.out",
            },
            s.delay
          );

          tl.to(
            s,
            {
              scale: s.targetScale,
              duration: s.duration * 0.65,
              ease: "back.out(1.22)",
            },
            s.delay
          );

          tl.to(
            s,
            {
              rotation: targetRot,
              duration: s.duration * 1.15,
              ease: "power3.out",
            },
            s.delay
          );

          tl.to(
            s,
            {
              alpha: s.targetAlpha,
              duration: 0.24,
              ease: "power1.out",
            },
            s.delay
          );
        }
      } else {
        // Version 1: Classic Video Bloom (smooth concentric outward blooming + continuous rotation)
        for (let i = 0; i < sprites.length; i++) {
          const s = sprites[i];
          const targetRot = s.rotation + s.spinAmount;

          tl.to(
            s,
            {
              x: s.targetX,
              y: s.targetY,
              duration: s.duration,
              ease: "power3.out",
            },
            s.delay
          );

          tl.to(
            s,
            {
              scale: s.targetScale,
              duration: s.duration,
              ease: "back.out(1.28)",
            },
            s.delay
          );

          tl.to(
            s,
            {
              rotation: targetRot,
              duration: s.duration * 1.2,
              ease: "power2.out",
            },
            s.delay
          );

          tl.to(
            s,
            {
              alpha: s.targetAlpha,
              duration: Math.min(0.42, s.duration * 0.45),
              ease: "power1.out",
            },
            s.delay
          );
        }
      }

      timelineRef.current = tl;
    };

    buildAndPlay();

    let lastWidth = width;
    let lastHeight = height;

    const renderTick = (_time: number, deltaMs: number) => {
      const dt = Math.min(deltaMs, 50) / 1000;
      const sprites = spritesRef.current;
      const ptr = pointerRef.current;
      const fx = bombFxRef.current;
      const aspects = aspectsRef.current;
      const stageAlpha = stageOpacityRef.current.value;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      if (stageAlpha <= 0.005) return;

      // White floral backdrop that fades out cleanly on click
      ctx.save();
      ctx.globalAlpha = stageAlpha;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      // Subtle bomb shockwave ring behind flowers
      if (fx.shockwaveAlpha > 0.005) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(width / 2, height / 2, fx.shockwaveRadius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(232, 180, 184, ${fx.shockwaveAlpha * stageAlpha})`;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.restore();
      }

      for (let i = 0; i < sprites.length; i++) {
        const s = sprites[i];
        const effectiveAlpha = s.alpha * stageAlpha;
        if (effectiveAlpha <= 0.005 || s.scale <= 0.005) continue;

        // Continuous organic rotation even after bloom settles
        s.rotation += s.idleSpin * dt;

        let drawScale = s.scale;
        let drawRot = s.rotation;

        if (mode === "bomb" && fx.pulseScale !== 1 && !isFadingRef.current) {
          drawScale *= fx.pulseScale;
        }

        // Subtle tactile hover reaction around cursor
        if (ptr.active && !isFadingRef.current) {
          const dx = s.x - ptr.x;
          const dy = s.y - ptr.y;
          const distSq = dx * dx + dy * dy;
          const influenceR = 135;
          if (distSq < influenceR * influenceR) {
            const factor = 1 - Math.sqrt(distSq) / influenceR;
            drawScale *= 1 + factor * 0.1;
            drawRot += factor * 0.18 * (s.idleSpin >= 0 ? 1 : -1);
          }
        }

        const img = images[s.assetIndex];
        if (!img) continue;

        const aspect = aspects[s.assetIndex] || 1;
        const w = s.baseSize * drawScale * (aspect >= 1 ? 1 : aspect);
        const h = s.baseSize * drawScale * (aspect >= 1 ? 1 / aspect : 1);

        ctx.save();
        ctx.globalAlpha = effectiveAlpha;
        ctx.translate(s.x, s.y);
        ctx.rotate(drawRot);
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
        ctx.restore();
      }
    };

    gsap.ticker.add(renderTick);

    const handleResize = () => {
      const nextW = container.clientWidth || window.innerWidth;
      const nextH = container.clientHeight || window.innerHeight;
      if (Math.abs(nextW - lastWidth) > 40 || Math.abs(nextH - lastHeight) > 40) {
        lastWidth = nextW;
        lastHeight = nextH;
        resizeCanvas();
        buildAndPlay();
      } else {
        resizeCanvas();
      }
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
      gsap.ticker.remove(renderTick);
      timelineRef.current?.kill();
      fadeTimelineRef.current?.kill();
    };
  }, [imagesLoaded, mode, replayKey, assets]);

  const handleCanvasClick = () => {
    if (!fadeOutOnClick || isFadingRef.current || !imagesLoaded) return;
    const container = containerRef.current;
    const sprites = spritesRef.current;
    if (!container || sprites.length === 0) return;

    isFadingRef.current = true;
    onFadeOutStartRef.current?.();
    timelineRef.current?.kill();
    fadeTimelineRef.current?.kill();

    const cx = (container.clientWidth || window.innerWidth) / 2;
    const cy = (container.clientHeight || window.innerHeight) / 2;
    const maxDist = Math.hypot(cx, cy) || 1;

    const fadeTl = gsap.timeline({
      onComplete: () => {
        onFadeOutCompleteRef.current?.();
      },
    });

    // Smoothly fade the white canvas backdrop out to reveal underlying transition stage
    fadeTl.to(
      stageOpacityRef.current,
      {
        value: 0,
        duration: 0.95,
        ease: "power2.inOut",
      },
      0.15
    );

    // Each visible flower softly expands, rotates, and fades away in an outward ripple
    for (let i = 0; i < sprites.length; i++) {
      const s = sprites[i];
      if (s.alpha <= 0.01) continue;
      const distNorm = Math.min(1, Math.hypot(s.x - cx, s.y - cy) / maxDist);
      const stagger = distNorm * 0.22;

      fadeTl.to(
        s,
        {
          alpha: 0,
          scale: s.scale * 1.14,
          rotation: s.rotation + (s.idleSpin >= 0 ? 0.35 : -0.35),
          duration: 0.72,
          ease: "power2.inOut",
        },
        stagger
      );
    }

    fadeTimelineRef.current = fadeTl;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    };
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
  };

  return (
    <div ref={containerRef} className={`flower-stage ${className ?? ""}`}>
      <canvas
        ref={canvasRef}
        className="flower-canvas"
        onClick={handleCanvasClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      />
    </div>
  );
};

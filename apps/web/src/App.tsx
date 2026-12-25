import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import Lenis from "lenis";
import { BloomControls, BloomingCanvas } from "@flower/ui";
import { BloomMode, DEFAULT_FLOWERS, formatSiteTitle } from "@flower/utils";

const specificFlowers = [
  { id: "lily-cream", label: "Lily Casablanca Putih" },
  { id: "sunflower-warm", label: "Sunflower" },
  { id: "rose-peach", label: "Mawar" },
  { id: "daisy-white", label: "Daisy Putih" },
].map((flower) => ({
  ...flower,
  assets: DEFAULT_FLOWERS.filter((asset) => asset.id === flower.id),
}));

export const App: React.FC = () => {
  const [category, setCategory] = useState<"random" | "specific">("random");
  const [flower, setFlower] = useState(specificFlowers[0]);
  const [mode, setMode] = useState<BloomMode>("video");
  const [replayKey, setReplayKey] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isComplete, setIsComplete] = useState(false);
  const [isFadedOut, setIsFadedOut] = useState(false);

  useEffect(() => {
    document.title = formatSiteTitle(
      mode === "video" ? "Classic Bloom" : "Flower Bomb",
      "Digital Flowers"
    );
  }, [mode]);

  // Synchronize Lenis smooth scrolling with GSAP ticker
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
    };
  }, []);

  const handleModeChange = useCallback((nextMode: BloomMode) => {
    setMode(nextMode);
    setProgress(0);
    setIsComplete(false);
    setIsFadedOut(false);
    setReplayKey((k) => k + 1);
  }, []);

  const handleReplay = useCallback(() => {
    setProgress(0);
    setIsComplete(false);
    setIsFadedOut(false);
    setReplayKey((k) => k + 1);
  }, []);

  const resetStage = () => {
    setIsReady(false);
    setProgress(0);
    setIsComplete(false);
    setIsFadedOut(false);
  };

  return (
    <main className="app-shell">
      <section className="bloom-viewport" aria-label="Digital flower blooming stage">
        <nav className="flower-picker" aria-label="Pilihan bunga">
          <select
            aria-label="Kategori bunga"
            value={category}
            onChange={(event) => {
              setCategory(event.target.value === "specific" ? "specific" : "random");
              resetStage();
            }}
          >
            <option value="random">Random Flower</option>
            <option value="specific">Spesifik Flower</option>
          </select>
          {category === "specific" && (
            <select
              aria-label="Jenis bunga"
              value={flower.id}
              onChange={(event) => {
                const next = specificFlowers.find((item) => item.id === event.target.value);
                if (next) {
                  setFlower(next);
                  resetStage();
                }
              }}
            >
              {specificFlowers.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          )}
        </nav>
        <div className="bloom-underlay">
          <AnimatePresence>
            {isFadedOut && (
              <motion.span
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 0.75, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.6, ease: "easeOut" }}
              >
                Click Replay to bloom again
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div className="bloom-canvas-layer">
          <BloomingCanvas
            key={category === "random" ? "random" : flower.id}
            assets={category === "specific" ? flower.assets : undefined}
            mode={mode}
            replayKey={replayKey}
            fadeOutOnClick
            onReady={() => setIsReady(true)}
            onProgress={setProgress}
            onComplete={() => setIsComplete(true)}
            onFadeOutStart={() => setIsFadedOut(true)}
          />
        </div>

        <AnimatePresence>
          {isReady && isComplete && !isFadedOut && (
            <motion.div
              className="bloom-click-hint"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
            >
              Click anywhere to fade out
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {!isReady && (
            <motion.div
              className="bloom-loader"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
            >
              <div className="bloom-loader-dot">
                <motion.span
                  className="bloom-loader-pulse"
                  animate={{ scale: [1, 1.5, 1], opacity: [0.6, 1, 0.6] }}
                  transition={{ repeat: Infinity, duration: 1.2 }}
                />
                <span>Preparing flowers...</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <BloomControls
          mode={mode}
          onModeChange={handleModeChange}
          onReplay={handleReplay}
          progress={progress}
          isReady={isReady}
        />
      </section>
    </main>
  );
};

export default App;

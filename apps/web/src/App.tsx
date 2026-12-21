import React, { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import gsap from "gsap";
import Lenis from "lenis";
import { BloomControls, BloomingCanvas } from "@flower/ui";
import { BloomMode, formatSiteTitle } from "@flower/utils";

export const App: React.FC = () => {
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

  return (
    <main className="app-shell">
      <section className="bloom-viewport" aria-label="Digital flower blooming stage">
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

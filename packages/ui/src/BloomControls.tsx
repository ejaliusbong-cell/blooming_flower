import React from "react";
import { motion } from "framer-motion";
import { BloomMode } from "@flower/utils";

export interface BloomControlsProps {
  mode: BloomMode;
  onModeChange: (mode: BloomMode) => void;
  onReplay: () => void;
  progress: number;
  isReady: boolean;
}

const MODES: { id: BloomMode; label: string; badge: string }[] = [
  { id: "video", label: "Classic Bloom", badge: "V1" },
  { id: "bomb", label: "Flower Bomb", badge: "V2" },
];

export const BloomControls: React.FC<BloomControlsProps> = ({
  mode,
  onModeChange,
  onReplay,
  progress,
  isReady,
}) => {
  return (
    <motion.div
      className="bloom-dock"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: isReady ? 1 : 0.4, y: 0 }}
      transition={{ type: "spring", stiffness: 260, damping: 24, delay: 0.15 }}
    >
      <div className="bloom-segmented" role="tablist" aria-label="Bloom animation mode">
        {MODES.map((item) => {
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`bloom-tab ${active ? "is-active" : ""}`}
              onClick={() => onModeChange(item.id)}
            >
              {active && (
                <motion.span
                  layoutId="bloom-active-pill"
                  className="bloom-tab-pill"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
              <span className="bloom-tab-content">
                <span className="bloom-tab-badge">{item.badge}</span>
                <span>{item.label}</span>
              </span>
            </button>
          );
        })}
      </div>

      <motion.button
        type="button"
        className="bloom-replay-btn"
        onClick={onReplay}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.95 }}
        title="Replay animation"
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
          <path d="M3 3v5h5" />
        </svg>
        <span>Replay</span>
      </motion.button>

      <div className="bloom-progress-track" aria-hidden="true">
        <div
          className="bloom-progress-fill"
          style={{ transform: `scaleX(${Math.min(1, Math.max(0, progress))})` }}
        />
      </div>
    </motion.div>
  );
};

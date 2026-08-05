import { useState, useEffect } from "react";
import { playGlitchSound } from "./cyberpunkSounds";

// ── Constants ─────────────────────────────────────────────────────────────────
const GLITCH_CHARS = "アイウエオカキクケコ01サシスセソ■□▪▫";

// ── Helpers ───────────────────────────────────────────────────────────────────
function randomGlitchParams() {
  const frames      = 4 + Math.floor(Math.random() * 7);   // 4–10
  const frameMs     = 30 + Math.floor(Math.random() * 31); // 30–60ms
  const durationSec = (frames * frameMs) / 1000;
  const nextDelay   = 3000 + Math.random() * 5000;         // 3–8s
  return { frames, frameMs, durationSec, nextDelay };
}

// ── GlitchText ────────────────────────────────────────────────────────────────
// Props:
//   text        – the string to display and glitch
//   sound       – whether to play the glitch sound (default: true)
//                 Pass sound={false} on pages that don't load cyberpunkSounds
export function GlitchText({
  text,
  sound = false,
}: {
  text: string;
  sound?: boolean;
}) {
  const [glitched, setGlitched] = useState(text);
  const [active,   setActive  ] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let outerTimeout: ReturnType<typeof setTimeout>;
    let intervalId:   ReturnType<typeof setInterval>;

    const scheduleNext = () => {
      const { frames, frameMs, durationSec, nextDelay } = randomGlitchParams();
      outerTimeout = setTimeout(() => {
        if (cancelled) return;
        setActive(true);
        if (sound) playGlitchSound(durationSec);
        let frame = 0;
        intervalId = setInterval(() => {
          if (cancelled) { clearInterval(intervalId); return; }
          setGlitched(
            text
              .split("")
              .map((c) =>
                c === " "
                  ? " "
                  : Math.random() > 0.55
                  ? GLITCH_CHARS[Math.floor(Math.random() * GLITCH_CHARS.length)]
                  : c
              )
              .join("")
          );
          frame++;
          if (frame >= frames) {
            clearInterval(intervalId);
            if (cancelled) return;
            setGlitched(text);
            setActive(false);
            scheduleNext();
          }
        }, frameMs);
      }, nextDelay);
    };

    scheduleNext();
    return () => {
      cancelled = true;
      clearTimeout(outerTimeout);
      clearInterval(intervalId);
    };
  }, [text, sound]);

  return (
    <span style={{ color: active ? "var(--secondary)" : "inherit" }}>
      {glitched}
    </span>
  );
}

export default GlitchText;

import {
  useState,
  useEffect,
  useCallback,
  useContext,
  createContext,
  type ReactNode,
} from "react";

// ─── DEV FLAG ────────────────────────────────────────────────────────────────
// Set to `false` (or remove) before shipping to production.
const SHOW_REPLAY_BUTTON = true;
// ─────────────────────────────────────────────────────────────────────────────

// ── SplashContext ─────────────────────────────────────────────────────────────
// Consumed by any page component that needs to know when the splash has
// finished (e.g. Home's boot sequence). Import useSplash() in those components.
export const SplashContext = createContext<{
  splashDone: boolean;
  hexTick: string;
}>({ splashDone: false, hexTick: "0000" });

export function useSplash() {
  return useContext(SplashContext);
}

// ── Splash ────────────────────────────────────────────────────────────────────
// Three-phase animation:
//   1. logo  — "STEEFUN.COM" slashes in; hex ring draws itself
//   2. hold  — everything sits for ~800ms
//   3. wipe  — two diagonal panels shear off-screen, revealing the page
function Splash({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<"logo" | "hex" | "wipe" | "done">("logo");

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("hex"),  700);
    const t2 = setTimeout(() => setPhase("wipe"), 1500);
    const t3 = setTimeout(() => { setPhase("done"); onDone(); }, 2300);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onDone]);

  if (phase === "done") return null;

  return (
    <div className={`sp-root sp-${phase}`} aria-hidden="true">
      <div className="sp-panel sp-panel-tl" />
      <div className="sp-panel sp-panel-br" />
      <div className="sp-center">
        <svg className="sp-hex" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">
          <polygon
            className="sp-hex-ring"
            points="100,10 182,55 182,145 100,190 18,145 18,55"
            fill="none" stroke="var(--secondary)" strokeWidth="1.5"
          />
          <polygon
            className="sp-hex-ring sp-hex-ring-inner"
            points="100,28 166,66 166,134 100,172 34,134 34,66"
            fill="none" stroke="var(--primary-hi)" strokeWidth="0.8"
          />
          <line className="sp-crosshair" x1="100" y1="0"   x2="100" y2="200" stroke="var(--secondary)" strokeWidth="0.5" />
          <line className="sp-crosshair" x1="0"   y1="100" x2="200" y2="100" stroke="var(--secondary)" strokeWidth="0.5" />
        </svg>
        <div className="sp-logo">
          STEEFUN<span className="sp-logo-dot">.</span>COM
        </div>
        <div className="sp-tagline">// INITIALIZING OPERATOR INTERFACE</div>
      </div>
    </div>
  );
}

// ── PageLayout ────────────────────────────────────────────────────────────────
// Wrap every page with this component. It is fully self-contained — it imports
// nothing from homeShared or any other page-level file.
//
// Renders:
//   • CSS custom properties + font import (scoped to :root)
//   • Dot-grid + ambient bloom + scanline overlays  (fixed, z-index 0–10)
//   • Top/bottom gradient bars                      (fixed, z-index 50)
//   • Side tick rulers                              (fixed, z-index 20)
//   • Status strip                                  (fixed top, z-index 60)
//   • Footer strip                                  (fixed bottom, z-index 60)
//   • Splash animation                              (fixed, z-index 500)
//   • DEV replay button                             (fixed, z-index 999)
//   • {children}
export default function PageLayout({ children }: { children: ReactNode }) {
  const [splashKey,  setSplashKey ] = useState(0);
  const [splashDone, setSplashDone] = useState(false);
  const [tick,       setTick      ] = useState(0);

  const handleSplashDone = useCallback(() => setSplashDone(true), []);

  const replaySplash = () => {
    setSplashDone(false);
    setSplashKey((k) => k + 1);
  };

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 90);
    return () => clearInterval(id);
  }, []);

  const hexTick = tick.toString(16).toUpperCase().padStart(4, "0");

  return (
    <SplashContext.Provider value={{ splashDone, hexTick }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Rajdhani:wght@400;600;700&display=swap');

        :root {
          --primary:        #502864;
          --primary-lo:     #3a1d4a;
          --primary-hi:     #7a3e9a;
          --primary-glow:   rgba(80, 40, 100, 0.4);
          --secondary:      #50c850;
          --secondary-lo:   #2e7a2e;
          --secondary-glow: rgba(80, 200, 80, 0.15);
          --surface:        rgba(13, 9, 16, 0.85);
          --surface-hi:     rgba(19, 14, 26, 0.92);
          --border:         #1e1228;
          --text:           #ddd0ea;
          --muted:          #5e4a70;
          --font-ui:        'Rajdhani', sans-serif;
          --font-mono:      'Share Tech Mono', monospace;
        }

        @keyframes pl-pulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.2; }
        }

        /* ── Page shell ─────────────────────────────────────────── */
        .pl-root {
          min-height: 100vh;
          background: transparent;
          color: var(--text);
          font-family: var(--font-mono);
          position: relative;
          overflow-x: hidden;
        }

        /* dot grid */
        .pl-root::before {
          content: '';
          position: fixed; inset: 0;
          background-image: radial-gradient(rgba(80,40,100,0.18) 1px, transparent 1px);
          background-size: 36px 36px;
          pointer-events: none; z-index: 0;
        }

        .pl-bloom {
          position: fixed; inset: 0;
          background: radial-gradient(
            ellipse 55% 45% at 50% 50%,
            rgba(80,40,100,0.18) 0%,
            rgba(80,200,80,0.03) 60%,
            transparent 100%
          );
          pointer-events: none; z-index: 0;
        }

        .pl-scan {
          position: fixed; inset: 0;
          background: repeating-linear-gradient(
            0deg,
            transparent, transparent 3px,
            rgba(0,0,0,0.06) 3px, rgba(0,0,0,0.06) 4px
          );
          pointer-events: none; z-index: 10;
        }

        .pl-bar {
          position: fixed; left: 0; right: 0; height: 2px;
          background: linear-gradient(
            90deg,
            transparent 0%, var(--primary) 25%,
            var(--secondary) 50%, var(--primary) 75%, transparent 100%
          );
          z-index: 50;
        }
        .pl-bar.top    { top: 0; }
        .pl-bar.bottom { bottom: 0; }

        .pl-ruler {
          position: fixed; top: 0; bottom: 0; width: 1px;
          background: repeating-linear-gradient(
            to bottom,
            var(--primary) 0, var(--primary) 3px,
            transparent 3px, transparent 14px
          );
          opacity: 0.3; z-index: 20;
        }
        .pl-ruler.l { left: 1.5rem; }
        .pl-ruler.r { right: 1.5rem; }

        /* ── Status strip (top) ─────────────────────────────────── */
        .pl-status {
          position: fixed; top: 0.6rem; left: 50%;
          transform: translateX(-50%);
          display: flex; gap: 2rem; align-items: center;
          font-size: 0.58rem; letter-spacing: 0.14em;
          color: var(--muted); z-index: 60; white-space: nowrap;
          font-family: var(--font-mono);
        }
        .pl-pulse-dot {
          width: 5px; height: 5px; border-radius: 50%;
          background: var(--secondary);
          box-shadow: 0 0 6px var(--secondary);
          animation: pl-pulse 1.6s ease-in-out infinite;
        }

        /* ── Footer strip (bottom) ──────────────────────────────── */
        .pl-footer {
          position: fixed; bottom: 0.6rem; left: 50%;
          transform: translateX(-50%);
          display: flex; gap: 2rem; align-items: center;
          font-size: 0.58rem; letter-spacing: 0.14em;
          color: var(--muted); z-index: 60; white-space: nowrap;
          font-family: var(--font-mono);
        }
        .pl-footer-hi { color: var(--primary-hi); }

        /* ── DEV replay button ──────────────────────────────────── */
        .pl-dev-replay {
          position: fixed; bottom: 1.2rem; right: 1.2rem; z-index: 999;
          background: var(--surface);
          border: 1px solid var(--primary-hi);
          color: var(--secondary);
          font-family: var(--font-mono);
          font-size: 0.58rem; letter-spacing: 0.14em; text-transform: uppercase;
          padding: 0.5rem 0.9rem; cursor: pointer;
          clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%);
          transition: background 0.2s, border-color 0.2s;
        }
        .pl-dev-replay:hover {
          background: var(--primary-lo);
          border-color: var(--secondary);
        }

        /* ── Splash ─────────────────────────────────────────────── */
        .sp-root {
          position: fixed; inset: 0; z-index: 500;
          display: flex; align-items: center; justify-content: center;
          pointer-events: none;
          font-family: var(--font-mono);
        }
        .sp-panel {
          position: absolute; width: 100%; height: 100%;
          transition: transform 0.55s cubic-bezier(0.7, 0, 0.3, 1);
        }
        .sp-panel-tl {
          background: #07050a;
          clip-path: polygon(0 0, 100% 0, 100% 55%, 0 100%);
        }
        .sp-panel-br {
          background: #07050a;
          clip-path: polygon(0 45%, 100% 0, 100% 100%, 0 100%);
        }
        .sp-wipe .sp-panel-tl { transform: translateY(-105%); }
        .sp-wipe .sp-panel-br { transform: translateY(105%); }

        .sp-center {
          position: relative; z-index: 1;
          display: flex; flex-direction: column;
          align-items: center; gap: 0.6rem;
          transition: opacity 0.2s;
        }
        .sp-wipe .sp-center { opacity: 0; }

        .sp-hex {
          width: 160px; height: 160px;
          position: absolute; top: 50%; left: 50%;
          transform: translate(-50%, -50%);
          opacity: 0; transition: opacity 0.3s; overflow: visible;
        }
        .sp-hex-phase .sp-hex { opacity: 1; }

        .sp-hex-ring {
          stroke-dasharray: 700; stroke-dashoffset: 700;
          transition: stroke-dashoffset 0.6s ease 0.1s;
        }
        .sp-hex-ring-inner {
          stroke-dasharray: 500; stroke-dashoffset: 500;
          transition: stroke-dashoffset 0.5s ease 0.25s;
        }
        .sp-crosshair {
          stroke-dasharray: 200; stroke-dashoffset: 200; opacity: 0.3;
          transition: stroke-dashoffset 0.4s ease 0.35s;
        }
        .sp-hex-phase .sp-hex-ring,
        .sp-hex-phase .sp-hex-ring-inner,
        .sp-hex-phase .sp-crosshair { stroke-dashoffset: 0; }

        .sp-logo {
          font-family: var(--font-ui);
          font-size: clamp(2rem, 6vw, 3.5rem);
          font-weight: 700; letter-spacing: 0.2em; text-transform: uppercase;
          color: var(--text); position: relative; z-index: 2;
          clip-path: polygon(0 0, 0 0, 0 100%, 0 100%);
          transition: clip-path 0.5s cubic-bezier(0.16, 1, 0.3, 1) 0.15s;
        }
        .sp-logo-dot { color: var(--secondary); }
        .sp-hex-phase .sp-logo { clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%); }

        .sp-tagline {
          font-size: 0.55rem; letter-spacing: 0.18em; text-transform: uppercase;
          color: var(--secondary-lo); position: relative; z-index: 2;
          opacity: 0; transition: opacity 0.3s ease 0.4s;
        }
        .sp-hex-phase .sp-tagline { opacity: 1; }

        /* ── Content area ───────────────────────────────────────── */
        .pl-content {
          position: relative; z-index: 1;
          min-height: 100vh;
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          padding: 3.5rem 2rem;
        }

        @media (max-width: 480px) {
          .pl-ruler { display: none; }
        }
      `}</style>

      <div className="pl-root">
        <div className="pl-bloom" />
        <div className="pl-scan" />
        <div className="pl-bar top" />
        <div className="pl-bar bottom" />
        <div className="pl-ruler l" />
        <div className="pl-ruler r" />

        {/* status strip — top */}
        <div className="pl-status">
          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <div className="pl-pulse-dot" />
            <span>SYS ACTIVE</span>
          </div>
          <span>0x{hexTick}</span>
          <span>steefun.com</span>
        </div>

        {/* footer strip — bottom */}
        <div className="pl-footer">
          <span>NERV — SPECIAL OPERATIONS DIV.</span>
          <span className="pl-footer-hi">#{hexTick}</span>
          <span>© {new Date().getFullYear()}</span>
        </div>

        <Splash key={splashKey} onDone={handleSplashDone} />

        {SHOW_REPLAY_BUTTON && (
          <button className="pl-dev-replay" onClick={replaySplash}>
            ⟳ REPLAY SPLASH
          </button>
        )}

        <div className="pl-content">
          {children}
        </div>
      </div>
    </SplashContext.Provider>
  );
}

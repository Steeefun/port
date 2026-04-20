import { useState, useEffect } from "react";

// ── PageLayout ────────────────────────────────────────────────────────────────
// Pure overlay — render it once at the root alongside your page components,
// not as a wrapper around them. All elements are position:fixed so they float
// over whatever is beneath. No children, no wrapper div.
//
//   • CSS custom properties + font import
//   • Dot-grid + ambient bloom + scanline overlays  (fixed, z-index 0–10)
//   • Top/bottom gradient bars                      (fixed, z-index 50)
//   • Side tick rulers                              (fixed, z-index 20)
//   • Status strip                                  (fixed top,    z-index 60)
//   • Footer strip                                  (fixed bottom, z-index 60)
export default function PageLayout() {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 90);
    return () => clearInterval(id);
  }, []);

  const hexTick = tick.toString(16).toUpperCase().padStart(4, "0");

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&family=Rajdhani:wght@400;600;700&display=swap');

        :root {
          --primary:        #502864;
          --primary-lo:     #7a00b3;
          --primary-hi:     #7a3e9a;
          --primary-glow:   rgba(80, 40, 100, 0.4);
          --secondary:      #50c850;
          --secondary-lo:   #2e7a2e;
		  --secondary-hi:	#8fd08f;
          --secondary-glow: rgba(80, 200, 80, 0.25);
		  --tertiary:		#ffaf00;
		  --tertiary-lo:	#b37a00;
		  --red:			#d54d38;
		  --red-hi:			#ff7ac8;
		  --blue:			#646cff;
		  --blue-hi:		#59c3e7;
		  --blue-lo:		#535bf2;
		  --yellow:			#fee909;
		  --yellow-lo:		#9da21e;
          --surface:        rgba(13, 9, 16, 0.85);
          --surface-hi:     rgba(19, 14, 26, 0.92);
          --border:         #1e1228;
          --text:           #ddd0ea;
		  --text-hi:		#ffffff;
          --muted:          #735988;
		  --ink:			#0d0c0a;
		  --ink-lo:			#000000;
		  --slate:			#3b3b3b;
          --font-ui:        'Rajdhani', sans-serif;
          --font-mono:      'Share Tech Mono', monospace;
        }

        @keyframes pl-pulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.2; }
        }

        /* dot grid */
        .pl-dot-grid {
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

        /* status strip — top */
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

        /* footer strip — bottom */
        .pl-footer {
          position: fixed; bottom: 0.6rem; left: 50%;
          transform: translateX(-50%);
          display: flex; gap: 2rem; align-items: center;
          font-size: 0.58rem; letter-spacing: 0.14em;
          color: var(--muted); z-index: 60; white-space: nowrap;
          font-family: var(--font-mono);
        }
        .pl-footer-hi { color: var(--primary-hi); }

        @media (max-width: 480px) {
          .pl-ruler { display: none; }
        }
      `}</style>

      <div className="pl-dot-grid" />
      <div className="pl-bloom" />
      <div className="pl-scan" />
      <div className="pl-bar top" />
      <div className="pl-bar bottom" />
      <div className="pl-ruler l" />
      <div className="pl-ruler r" />

      <div className="pl-status">
        <div style={{ display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <div className="pl-pulse-dot" />
          <span>SYS ACTIVE</span>
        </div>
        <span>0x{hexTick}</span>
        <span>steefun.com</span>
      </div>

      <div className="pl-footer">
        <span>NERV — SPECIAL OPERATIONS DIV.</span>
        <span className="pl-footer-hi">#{hexTick}</span>
        <span>© {new Date().getFullYear()}</span>
      </div>
    </>
  );
}

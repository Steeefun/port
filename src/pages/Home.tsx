import { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import { playGlitchSound, playClickSound } from "../component/cyberpunkSounds";

// ── Page definitions ──────────────────────────────────────────────────────────
const pages = [
  {
    key: "about",
    label: "About Me",
    secondaryLabel: "私について",
    href: "/about",
    description: "Personnel file. Identity. Origin.",
    shortcut: "SYS-01",
    code: "PERS",
  },
  {
    key: "projects",
    label: "Projects",
    secondaryLabel: "プロジェクス",
    href: "/projects",
    description: "Deployed units. Active constructs.",
    shortcut: "SYS-02",
    code: "PROJ",
  },
  {
    key: "calendar",
    label: "Calendar",
    secondaryLabel: "カレンダー",
    href: "/calendar",
    description: "Sync schedule. Request uplink.",
    shortcut: "SYS-03",
    code: "SYNC",
  },
  {
    key: "contact",
    label: "Contact",
    secondaryLabel: "コンタクト",
    href: "/contact",
    description: "Open channel. Transmit signal.",
    shortcut: "SYS-04",
    code: "COMM",
  },
];

// ── GlitchText ────────────────────────────────────────────────────────────────
const GLITCH_CHARS = "アイウエオカキクケコ01サシスセソ■□▪▫";

// Randomized timing ranges:
//   interval between glitches: 3000–8000ms  (was fixed 4500–6500ms)
//   frames per glitch:          4–10         (was fixed 6)
//   ms per frame:               30–60ms      (was fixed 40ms)
// This prevents the sound from feeling metronomic.
function randomGlitchParams() {
  const frames      = 4 + Math.floor(Math.random() * 7);   // 4–10
  const frameMs     = 30 + Math.floor(Math.random() * 31); // 30–60ms
  const durationSec = (frames * frameMs) / 1000;
  const nextDelay   = 3000 + Math.random() * 5000;         // 3–8s
  return { frames, frameMs, durationSec, nextDelay };
}

function GlitchText({ text }: { text: string }) {
  const [glitched, setGlitched] = useState(text);
  const [active,   setActive  ] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let outerTimeout: ReturnType<typeof setTimeout>;
    let intervalId: ReturnType<typeof setInterval>;

    const scheduleNext = () => {
      const { frames, frameMs, durationSec, nextDelay } = randomGlitchParams();
      outerTimeout = setTimeout(() => {
        if (cancelled) return;
        setActive(true);
        playGlitchSound(durationSec);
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
  }, [text]);

  return (
    <span style={{ color: active ? "var(--secondary)" : "inherit" }}>
      {glitched}
    </span>
  );
}

// ── ShimmerLabel ──────────────────────────────────────────────────────────────
// Renders `primary` text but occasionally bleeds characters from `secondary`.
// - First character always uses --primary-hi color.
// - Spacing is preserved by rendering the whole string as a single text node
//   inside a <span> with letter-spacing inherited, then overlaying only the
//   first char as a colored <span> via an absolutely positioned element.
// - `secondary` defaults to `description` if not provided.
// - At most 30% of characters shimmer at once to keep the label readable.
// - Hold duration is long enough to be noticed (300–600ms).
function ShimmerLabel({ primary, secondary }: { primary: string; secondary: string }) {
  const [shimmedChars, setShimmedChars] = useState<(string | null)[]>(
    () => Array(primary.length).fill(null)
  );

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;

    const scheduleShimmer = () => {
      const delay = 2500 + Math.random() * 3500;   // 2.5–6s between events
      timeoutId = setTimeout(() => {
        const len = primary.length;
        // Cap swap count at 30% of label length, minimum 1
        const maxSwap = Math.max(1, Math.floor(len * 0.3));
        const swapCount = 1 + Math.floor(Math.random() * maxSwap);
        const positions = Array.from({ length: len }, (_, i) => i)
          .sort(() => Math.random() - 0.5)
          .slice(0, swapCount);

        setShimmedChars(Array.from({ length: len }, (_, i) => {
          if (!positions.includes(i)) return null;
          // Use the matching index in secondary if available, else wrap around
          return secondary[i % secondary.length] ?? null;
        }));

        // Hold long enough to read (300–600ms), then restore and reschedule
        const holdMs = 300 + Math.random() * 300;
        setTimeout(() => {
          setShimmedChars(Array(len).fill(null));
          scheduleShimmer();
        }, holdMs);
      }, delay);
    };

    scheduleShimmer();
    return () => clearTimeout(timeoutId);
  }, [primary, secondary]);

  // Render as a single string to preserve letter-spacing, but wrap the
  // first character so it can be colored independently.
  const displayed = primary.split("").map((c, i) =>
    shimmedChars[i] !== null ? shimmedChars[i]! : c
  );

  return (
    <span style={{ letterSpacing: "inherit" }}>
      <span style={{ color: "var(--primary-hi)", filter: "brightness(1.5) saturate(1.2)" }}>
        {displayed[0]}
      </span>
      {displayed.slice(1).join("")}
    </span>
  );
}
// Fully self-contained. Only imports: react.
// Owns: boot sequence, header, nav grid.
export default function Home() {
  const [bootLine, setBootLine] = useState(0);
  const [booted,   setBooted  ] = useState(false);

  const bootSequence = [
    "> MAGI SYSTEM v3.0 — INITIALIZING",
    "> SYNAPSE LINK ESTABLISHED",
    "> OPERATOR PROFILE LOADED",
    "> ALL SYSTEMS NOMINAL — WELCOME BACK",
  ];

  useEffect(() => {
    if (bootLine < bootSequence.length) {
      const t = setTimeout(() => setBootLine((l) => l + 1), 420);
      return () => clearTimeout(t);
    } else {
      const t = setTimeout(() => setBooted(true), 300);
      return () => clearTimeout(t);
    }
  }, [bootLine]);

  return (
    <>
      <style>{`
        /* ── Boot sequence ──────────────────────────────────────── */
        .hm-boot {
          display: flex; flex-direction: column; gap: 0.35rem;
          width: 100%; max-width: 580px;
          margin-bottom: 2.2rem;
          min-height: 5rem;
        }
        .hm-boot-line {
          font-size: 0.63rem; letter-spacing: 0.09em;
          animation: hm-slideIn 0.3s ease both;
        }
        .hm-boot-line.past   { color: var(--secondary-lo); opacity: 0.5; }
        .hm-boot-line.active { color: var(--secondary); }
        .hm-caret {
          display: inline-block; margin-left: 2px;
          animation: hm-blink 0.7s step-end infinite;
        }

        /* ── Header ─────────────────────────────────────────────── */
        .hm-header {
          text-align: center; margin-bottom: 2rem;
          opacity: 0; transition: opacity 0.6s;
        }
        .hm-header.show { opacity: 1; }

        .hm-eyebrow {
          font-size: 0.58rem; letter-spacing: 0.3em; text-transform: uppercase;
          color: var(--secondary);
          display: flex; align-items: center; justify-content: center; gap: 1rem;
          margin-bottom: 0.5rem;
        }
        .hm-eyebrow-line {
          display: block; width: 48px; height: 1px;
          background: linear-gradient(90deg, transparent, var(--secondary-lo));
        }
        .hm-eyebrow-line.r {
          background: linear-gradient(90deg, var(--secondary-lo), transparent);
        }

        .hm-name {
          font-family: var(--font-ui);
          font-size: clamp(2.8rem, 7vw, 5rem);
          font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase;
          line-height: 1;
          text-shadow: 0 0 30px var(--primary-glow), 0 0 60px rgba(80,40,100,0.25);
        }
        .hm-name-hi {
          color: var(--primary-hi);
          filter: brightness(1.5) saturate(1.2);
          text-shadow: 0 0 20px var(--primary-glow), 0 0 40px var(--primary-glow);
        }

        .hm-sub {
          font-size: 0.6rem; letter-spacing: 0.22em; text-transform: uppercase;
          color: var(--muted); margin-top: 0.5rem;
        }

        /* ── Angular nav grid ───────────────────────────────────── */
        .hm-grid {
          display: grid; grid-template-columns: repeat(2, 1fr);
          gap: 3px; width: 100%; max-width: 580px;
          opacity: 0; transition: opacity 0.5s 0.15s;
        }
        .hm-grid.show { opacity: 1; }

        .hm-card {
          background:
            repeating-linear-gradient(
              -45deg,
              transparent           0px,
              transparent           16px,
              var(--primary-lo)     16px,
              var(--primary-lo)     36px
            );
          padding: 1.6rem 1.4rem 1.4rem 1.6rem;
          text-decoration: none; color: var(--text);
          display: flex; flex-direction: column; gap: 0.45rem;
          position: relative; overflow: hidden;
          transition: background 0.25s; cursor: pointer;
          clip-path: polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 0 100%);
        }
        .hm-card:nth-child(even) {
          clip-path: polygon(0 0, 100% 0, 100% 100%, 18px 100%, 0 calc(100% - 18px));
        }
        .hm-card:nth-child(3) {
          clip-path: polygon(18px 0, 100% 0, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%, 0 18px);
        }
        .hm-card:hover {
          background:
            repeating-linear-gradient(
              -45deg,
              transparent           0px,
              transparent           16px,
              var(--primary-hi)     16px,
              var(--primary-hi)     36px
            );
        }

        .hm-slash {
          position: absolute; top: 0; right: 0;
          width: 26px; height: 26px; overflow: visible; pointer-events: none;
        }
        .hm-slash line {
          stroke: var(--primary-hi); stroke-width: 1.5;
          opacity: 0; transition: opacity 0.2s, stroke 0.2s;
        }
        .hm-card:nth-child(even) .hm-slash {
          top: auto; bottom: 0; right: auto; left: 0;
          transform: rotate(180deg);
        }
        .hm-card:hover .hm-slash line { opacity: 1; stroke: var(--secondary); }

        .hm-slash-bl {
          position: absolute; bottom: 0; left: 0;
          width: 26px; height: 26px; overflow: visible; pointer-events: none;
          transform: rotate(180deg);
        }
        .hm-slash-bl line {
          stroke: var(--secondary); stroke-width: 1.5;
          opacity: 0; transition: opacity 0.2s;
        }
        .hm-card:hover .hm-slash-bl line { opacity: 1; }

        .hm-sweep {
          position: absolute; left: -20%; right: -20%;
          height: 55%; top: -55%;
          background: linear-gradient(170deg, transparent 40%, rgba(80,200,80,0.045) 70%, transparent 100%);
          transition: top 0.5s ease; pointer-events: none;
        }
        .hm-card:hover .hm-sweep { top: 115%; }

        .hm-card-meta {
          display: flex; justify-content: space-between;
          font-size: 0.52rem; letter-spacing: 0.14em; margin-bottom: 0.05rem;
        }
        .hm-card-shortcut { color: var(--muted); filter: brightness(1.1); }
        .hm-card-code { color: var(--primary-hi); transition: color 0.2s; filter: brightness(1.1); }
        .hm-card:hover .hm-card-code { color: var(--secondary); }

        .hm-divider {
          width: 100%; height: 1px;
          background: linear-gradient(90deg, var(--primary-lo) 0%, var(--primary-hi) 40%, transparent 100%);
          transition: background 0.2s;
          transform: skewX(-8deg); transform-origin: left center;
        }
        .hm-card:hover .hm-divider {
          background: linear-gradient(90deg, var(--secondary-lo) 0%, var(--secondary) 40%, transparent 100%);
        }

        .hm-label {
          font-family: var(--font-ui);
          font-size: 1.3rem; font-weight: 700; letter-spacing: 0.08em;
          text-transform: uppercase;
          display: flex; align-items: center; gap: 0.5rem;
          transition: color 0.2s;
          transform: skewX(-4deg);
        }
        .hm-arrow {
          font-size: 0.6rem; color: var(--muted);
          transition: color 0.2s, transform 0.2s;
          transform: skewX(4deg);
        }
        .hm-card:hover .hm-label { color: var(--secondary); }
        .hm-card:hover .hm-arrow { color: var(--secondary); transform: skewX(4deg) translateX(5px); }

        .hm-desc {
          font-size: 0.6rem; letter-spacing: 0.08em; text-transform: uppercase;
          color: var(--muted); line-height: 1.55; transition: color 0.2s;
          filter: brightness(1.1);
        }
        .hm-card:hover .hm-desc { color: #6aaa6a; }

        @keyframes hm-slideIn {
          from { opacity: 0; transform: translateX(-8px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes hm-blink {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0; }
        }

        @media (max-width: 480px) {
          .hm-grid { grid-template-columns: 1fr; }
          .hm-card,
          .hm-card:nth-child(even),
          .hm-card:nth-child(3) {
            clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 0 100%);
          }
        }
      `}</style>

      {/* boot sequence */}
      <div className="hm-boot">
        {bootSequence.slice(0, bootLine).map((line, i) => (
          <div
            key={i}
            className={`hm-boot-line ${i === bootLine - 1 ? "active" : "past"}`}
          >
            {line}
            {i === bootLine - 1 && <span className="hm-caret">█</span>}
          </div>
        ))}
      </div>

      {/* header */}
      <header className={`hm-header ${booted ? "show" : ""}`}>
        <p className="hm-eyebrow">
          <span className="hm-eyebrow-line" />
          Operator Interface
          <span className="hm-eyebrow-line r" />
        </p>
        <h1 className="hm-name" style={{ position: "relative" }}>
          {/* Invisible anchor — always "STEPHEN SIU", sets the fixed layout size */}
          <span style={{ visibility: "hidden", whiteSpace: "nowrap" }}>
            STEPHEN <span>SIU</span>
          </span>
          {/* Glitch text sits absolutely on top — can't affect layout */}
          <span style={{ position: "absolute", inset: 0, whiteSpace: "nowrap", overflow: "hidden" }}>
            <GlitchText text="STEPHEN" />{" "}
            <span className="hm-name-hi">SIU</span>
          </span>
        </h1>
        <p className="hm-sub">Select destination module</p>
      </header>

      {/* angular nav grid */}
      <nav className={`hm-grid ${booted ? "show" : ""}`} aria-label="Site navigation">
        {pages.map((page, i) => (
          <NavLink
            key={page.key}
            to={page.href}
            className={`${booted ? "cursor-target" : ""} hm-card`}
            onMouseDown={(e) => {
              playClickSound();
              e.currentTarget.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
            }}
          >
            <div className="hm-sweep" />

            <svg className="hm-slash" viewBox="0 0 26 26" xmlns="http://www.w3.org/2000/svg">
              <line x1="26" y1="0" x2="0" y2="26" />
            </svg>

            {i % 2 === 1 && (
              <svg className="hm-slash-bl" viewBox="0 0 26 26" xmlns="http://www.w3.org/2000/svg">
                <line x1="26" y1="0" x2="0" y2="26" />
              </svg>
            )}

            <div className="hm-card-meta">
              <span className="hm-card-shortcut">{page.shortcut}</span>
              <span className="hm-card-code">{page.code}</span>
            </div>
            <div className="hm-divider" />
            <span className="hm-label">
              <ShimmerLabel primary={page.label} secondary={page.secondaryLabel ?? page.description} />
              <span className="hm-arrow">▶</span>
            </span>
            <span className="hm-desc">{page.description}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}

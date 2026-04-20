import { useEffect, useState } from 'react';
import { GlitchText } from '../component/glitchText';
import ElectricBorder from '../component/ElectricBorder';

type TWindowSize = [number, number];

const PANEL_MAX_WIDTH = 860;
const PANEL_PADDING = 1.4 * 16 * 2; // 1.4rem each side at 16px base

export default function Calendar() {
  const darkStyle = {
    filter: 'brightness(66%)',
    display: 'block',
  };

  const initSize: TWindowSize = [window.innerWidth, window.innerHeight];
  const [windowSize, setWindowSize] = useState<TWindowSize>(initSize);

  useEffect(() => {
    const handleResize = (): void => {
      setWindowSize([window.innerWidth, window.innerHeight]);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <div className="cal-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@300;400;600;700&family=DM+Mono:wght@400;500&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .cal-root {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0;
          width: 100%;
        }

        /* ── PAGE HEADER ── */
        .cal-eyebrow {
          display: flex; align-items: center; gap: 0.6rem;
          font-size: 0.52rem; letter-spacing: 0.22em; text-transform: uppercase;
          color: var(--muted); margin-bottom: 0.55rem;
          width: 100%; max-width: 860px;
        }
        .cal-eyebrow-line {
          flex: 1; height: 1px;
          background: linear-gradient(90deg, transparent, var(--primary-lo));
        }
        .cal-eyebrow-line.r {
          background: linear-gradient(90deg, var(--primary-lo), transparent);
        }

        .cal-title {
          font-family: 'Rajdhani', sans-serif;
          font-size: clamp(2.2rem, 6vw, 3.8rem);
          font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase;
          line-height: 1; margin: 0 0 0.3rem;
          text-shadow: 0 0 30px var(--primary-glow), 0 0 60px rgba(80,40,100,0.25);
          align-self: flex-start;
          width: 100%; max-width: 860px;
        }
        .cal-title-hi {
          color: var(--primary-hi);
          filter: brightness(1.5) saturate(1.2);
          text-shadow: 0 0 20px var(--primary-glow), 0 0 40px var(--primary-glow);
        }

        .cal-subtitle {
          font-size: 0.6rem; letter-spacing: 0.22em; text-transform: uppercase;
          color: var(--muted); margin-bottom: 1.5rem;
          align-self: flex-start;
          width: 100%; max-width: 860px;
        }

        /* ── META STRIP ── */
        .cal-meta-strip {
          display: flex; align-items: center; justify-content: space-between;
          flex-wrap: wrap; gap: 0.6rem;
          padding: 0.5rem 1rem;
          width: 100%; max-width: 860px;
          background: repeating-linear-gradient(
            -45deg,
            transparent 0px, transparent 12px,
            var(--tertiary-lo) 12px, var(--tertiary-lo) 24px
          );
          clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 0 100%);
          margin-bottom: 3px;
          font-family: 'DM Mono', monospace;
          font-size: 0.5rem; letter-spacing: 0.18em; text-transform: uppercase;
          color: var(--text);
        }

        /* ── IFRAME PANEL ── */
        .cal-panel {
          background: repeating-linear-gradient(
            -45deg,
            transparent 0px, transparent 16px,
            var(--tertiary-lo) 16px, var(--tertiary-lo) 36px
          );
          padding: 1.4rem;
          clip-path: polygon(0 0, 100% 0, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%);
          position: relative; overflow: hidden;
          width: 100%; max-width: 860px;
        }

        .cal-corner {
          position: absolute; bottom: 0; right: 0;
          width: 26px; height: 26px; overflow: visible; pointer-events: none;
        }
        .cal-corner line {
          stroke: var(--primary-hi); stroke-width: 1.5; opacity: 0.6;
        }

        .cal-iframe-wrap {
          clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%);
          overflow: hidden;
          line-height: 0;
        }

        /* ── STATUS BAR ── */
        .cal-status-bar {
          display: flex; align-items: center; justify-content: space-between;
          padding: 0.45rem 1rem;
          width: 100%; max-width: 860px;
          border-top: 1px solid var(--primary-lo);
          font-family: 'DM Mono', monospace;
          font-size: 0.48rem; letter-spacing: 0.16em; text-transform: uppercase;
          color: var(--muted);
          margin-top: 3px;
        }
        .cal-status-dot {
          display: inline-block;
          width: 5px; height: 5px; border-radius: 50%;
          background: var(--secondary);
          margin-right: 0.4rem;
          box-shadow: 0 0 6px var(--secondary);
          animation: pulse 2s infinite;
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0.3; }
        }
      `}</style>

      {/* Page header */}
      <p className="cal-eyebrow">
        <span className="cal-eyebrow-line" />
        Schedule Module — SYS-03
        <span className="cal-eyebrow-line r" />
      </p>
      <h1 className="cal-title">
        <GlitchText text="CAL" sound={true} /><span className="cal-title-hi">ENDAR</span>
      </h1>
      <p className="cal-subtitle">Live feed. Eastern time.</p>

      {/* Meta strip */}
      <div className="cal-meta-strip">
        <span>TZ — America/New_York</span>
        <span>CAL-EMBED-v1</span>
      </div>

      {/* iframe panel */}
      <div className="cal-panel">
        <svg className="cal-corner" viewBox="0 0 26 26" xmlns="http://www.w3.org/2000/svg">
          <line x1="26" y1="0" x2="0" y2="26" />
        </svg>

        <ElectricBorder color="#50c850" speed={1} chaos={0.15} style={{ borderRadius: 8 }}>
          <div className="cal-iframe-wrap">
            <iframe
              className="cursor-target"
              style={darkStyle}
              src="https://calendar.google.com/calendar/embed?height=600&wkst=1&ctz=America%2FNew_York&showPrint=0&showTitle=0&src=YW5nZWxmaXJlN3hAZ21haWwuY29t&src=YzBlZjE5YWQzMzIzMzFiZjA2MDY0ZmEzODhmOWZiNGRlYmY4ODhiMzgxOGY3ODZiNGM5NGEwYWM5MTEwODUzN0Bncm91cC5jYWxlbmRhci5nb29nbGUuY29t&src=ZW4udXNhI2hvbGlkYXlAZ3JvdXAudi5jYWxlbmRhci5nb29nbGUuY29t&color=%239e69af&color=%230b8043&color=%23a79b8e"
              width={Math.min(windowSize[0] / 2, PANEL_MAX_WIDTH - PANEL_PADDING)}
              height={windowSize[1] / 2}
            />
          </div>
        </ElectricBorder>
      </div>

      {/* Status bar */}
      <div className="cal-status-bar">
        <span><span className="cal-status-dot" />Live sync active</span>
        <span>Google Calendar — Embedded Feed</span>
      </div>
    </div>
  );
}

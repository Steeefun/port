import React, { useRef, useState } from 'react';
import emailjs from '@emailjs/browser';
import { GlitchText } from '../component/glitchText';

const Contact: React.FC = () => {
  const formRef = useRef<HTMLFormElement>(null);
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [focused, setFocused] = useState<string | null>(null);

  const sendEmail = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formRef.current) return;

    setStatus('sending');

    const service    = import.meta.env.VITE_EMAILJS_SERVICE;
    const template   = import.meta.env.VITE_EMAILJS_TEMPLATE;
    const public_key = import.meta.env.VITE_EMAILJS_PUBLIC_KEY;

    emailjs
      .sendForm(service, template, formRef.current, { publicKey: public_key })
      .then(
        () => setStatus('success'),
        () => setStatus('error'),
      );
  };

  return (
    <>
      <style>{`
        /* ── Contact page layout ─────────────────────────────────── */
        .ct-wrap {
          width: 100%; min-width: 360px; max-width: 580px;
          display: flex; flex-direction: column; gap: 0;
        }

        /* ── Page header ─────────────────────────────────────────── */
        .ct-eyebrow {
          display: flex; align-items: center; gap: 0.6rem;
          font-size: 0.52rem; letter-spacing: 0.22em; text-transform: uppercase;
          color: var(--muted); margin-bottom: 0.55rem;
        }
        .ct-eyebrow-line {
          flex: 1; height: 1px;
          background: linear-gradient(90deg, transparent, var(--primary-lo));
        }
        .ct-eyebrow-line.r {
          background: linear-gradient(90deg, var(--primary-lo), transparent);
        }

        .ct-title {
          font-family: var(--font-ui);
          font-size: clamp(2.2rem, 6vw, 3.8rem);
          font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase;
          line-height: 1; margin: 0 0 0.3rem;
          text-shadow: 0 0 30px var(--primary-glow), 0 0 60px rgba(80,40,100,0.25);
        }
        .ct-title-hi {
          color: var(--primary-hi);
          filter: brightness(1.5) saturate(1.2);
          text-shadow: 0 0 20px var(--primary-glow), 0 0 40px var(--primary-glow);
        }

        .ct-subtitle {
          font-size: 0.6rem; letter-spacing: 0.22em; text-transform: uppercase;
          color: var(--muted); margin-bottom: 2rem;
        }

        /* ── Social / email strip ────────────────────────────────── */
        .ct-meta-strip {
          display: flex; align-items: center; justify-content: space-between;
          flex-wrap: wrap; gap: 0.6rem;
          padding: 0.75rem 1rem;
          background: repeating-linear-gradient(
            -45deg,
            transparent 0px, transparent 12px,
            var(--tertiary-lo) 12px, var(--tertiary-lo) 24px
          );
          clip-path: polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 0 100%);
          margin-bottom: 3px;
        }
        .ct-insta-link {
          display: flex; align-items: center;
          color: var(--secondary); text-decoration: none;
          transition: color 0.2s, filter 0.2s;
        }
        .ct-insta-link:hover {
          color: var(--text);
          filter: drop-shadow(0 0 6px var(--secondary));
        }
        .ct-social-list {
          list-style: none; margin: 0; padding: 0;
          display: flex; gap: 1rem; align-items: center;
        }
        .ct-social-list a {
          display: flex; align-items: center;
          color: var(--muted); text-decoration: none;
          transition: color 0.2s, filter 0.2s;
        }
        .ct-social-list a:hover {
          color: var(--secondary);
          filter: drop-shadow(0 0 6px var(--secondary));
        }

        /* ── Form panel ──────────────────────────────────────────── */
        .ct-panel {
          background: repeating-linear-gradient(
            -45deg,
            transparent 0px, transparent 16px,
            var(--tertiary-lo) 16px, var(--tertiary-lo) 36px
          );
          padding: 1.8rem 1.6rem;
          clip-path: polygon(0 0, 100% 0, 100% calc(100% - 18px), calc(100% - 18px) 100%, 0 100%);
          position: relative; overflow: hidden;
        }

        /* corner accent */
        .ct-corner {
          position: absolute; bottom: 0; right: 0;
          width: 26px; height: 26px; overflow: visible; pointer-events: none;
        }
        .ct-corner line {
          stroke: var(--primary-hi); stroke-width: 1.5; opacity: 0.6;
        }

        /* ── Field rows ──────────────────────────────────────────── */
        .ct-fields {
          display: flex; flex-direction: column; gap: 1.2rem;
        }

        .ct-field {
          display: flex; flex-direction: column; gap: 0.4rem;
          position: relative;
        }

        .ct-field-header {
          display: flex; align-items: center; justify-content: space-between;
        }

        .ct-label {
          text-transform: uppercase;
          color: var(--text); transition: color 0.2s;
        }
        .ct-field.is-focused .ct-label { color: var(--secondary); }

        .ct-field-code {
          font-size: 0.48rem; letter-spacing: 0.14em;
          color: var(--primary-hi); opacity: 0.7;
        }

        /* the divider under the label */
        .ct-field-rule {
          width: 100%; height: 1px;
          background: linear-gradient(90deg, var(--primary-lo) 0%, var(--primary-hi) 40%, transparent 100%);
          transform: skewX(-8deg); transform-origin: left center;
          transition: background 0.2s;
          margin-bottom: 0.25rem;
        }
        .ct-field.is-focused .ct-field-rule {
          background: linear-gradient(90deg, var(--secondary-lo) 0%, var(--secondary) 40%, transparent 100%);
        }

        /* inputs & textarea */
        .ct-input, .ct-textarea {
          background: var(--slate);
          border: none;
		  border-bottom: 1px solid var(--primary-lo);
          color: var(--text);
          font-family: var(--font-mono, monospace);
          font-size: 0.82rem; letter-spacing: 0.05em;
          padding: 0.45rem 0.1rem;
          outline: none; width: 100%;
          transition: border-color 0.2s, box-shadow 0.2s;
          caret-color: var(--secondary);
        }
        .ct-input:focus, .ct-textarea:focus {
          border-color: var(--secondary);
          box-shadow: 0 2px 0 -1px var(--secondary);
        }
        .ct-textarea {
          resize: none; min-height: 110px;
          background: var(--slate);
          border: 1px solid var(--primary-lo);
          padding: 0.6rem 0.5rem;
          clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%);
        }
        .ct-textarea:focus {
          border-color: var(--secondary);
          box-shadow: none;
        }

        /* ── Divider between form and button ─────────────────────── */
        .ct-rule {
          width: 100%; height: 1px; margin: 1.4rem 0 1.2rem;
        }

        /* ── Submit row ──────────────────────────────────────────── */
        .ct-submit-row {
          display: flex; align-items: center; justify-content: space-between;
          gap: 1rem; flex-wrap: wrap;
        }

        .ct-status {
          font-size: 0.55rem; letter-spacing: 0.16em; text-transform: uppercase;
          min-height: 1em;
        }
        .ct-status.success { color: var(--secondary); }
        .ct-status.error   { color: var(--red-hi); }
        .ct-status.sending { color: var(--muted); }

        .ct-btn {
          background: var(--blue-hi);
          border: 1px solid transparent;
          color: var(--ink-lo);
          font-size: 1rem; text-transform: uppercase;
          padding: 0.65rem 1.5rem;
          cursor: pointer;
          clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%);
          position: relative; overflow: hidden;
          transition: color 0.2s, border-color 0.2s, box-shadow 0.2s;
        }
        .ct-btn:hover {
          color: var(--ink-lo);
          border-color: var(--yellow-lo);
		  background: var(--yellow);
          box-shadow: 0 0 14px var(--yellow-lo, rgba(80,220,80,0.25));
        }
        .ct-btn:disabled {
          opacity: 0.45; cursor: not-allowed;
        }

        /* sweep shimmer inside button */
        .ct-btn-sweep {
          position: absolute; left: -20%; right: -20%;
          height: 55%; top: -55%;
          background: var(--red);
          transition: top 0.5s ease; pointer-events: none;
        }
        .ct-btn:hover .ct-btn-sweep { top: 115%; }

        .ct-btn-arrow {
          display: inline-block; margin-left: 0.5rem;
          font-size: 0.5rem; color: var(--muted);
          transition: color 0.2s, transform 0.2s;
        }
        .ct-btn:hover .ct-btn-arrow {
          color: var(--red);
          transform: translateX(4px);
        }

        /* ── Responsive ──────────────────────────────────────────── */
        @media (max-width: 480px) {
          .ct-panel { padding: 1.4rem 1.1rem; }
          .ct-submit-row { flex-direction: column; align-items: flex-start; }
        }
      `}</style>

      <div className="ct-wrap">
        {/* Page header */}
        <p className="ct-eyebrow">
          <span className="ct-eyebrow-line" />
          Comms Module — SYS-04
          <span className="ct-eyebrow-line r" />
        </p>
        <h1 className="ct-title">
          <GlitchText text="CON" sound={true} /><span className="ct-title-hi">TACT</span>
        </h1>
        <p className="ct-subtitle">Open channel. Transmit signal.</p>

        {/* Social / email strip */}
        <div className="ct-meta-strip">
          <a href="https://www.instagram.com/steefunshoe" className="ct-insta-link cursor-target" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
            {/* Instagram logo */}
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5" stroke="currentColor" strokeWidth="2" fill="none"/>
              <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" fill="none"/>
              <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor"/>
            </svg>
          </a>
          <ul className="ct-social-list">
            <li>
              <a href="https://github.com/steeefun" className="cursor-target" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                {/* GitHub logo */}
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                  <path d="M12 2C6.477 2 2 6.477 2 12c0 4.418 2.865 8.166 6.839 9.489.5.092.682-.217.682-.482 0-.237-.009-.868-.013-1.703-2.782.604-3.369-1.342-3.369-1.342-.454-1.154-1.11-1.462-1.11-1.462-.908-.62.069-.607.069-.607 1.003.07 1.531 1.03 1.531 1.03.892 1.529 2.341 1.087 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.11-4.555-4.943 0-1.091.39-1.984 1.029-2.683-.103-.253-.446-1.27.098-2.647 0 0 .84-.269 2.75 1.025A9.578 9.578 0 0 1 12 6.836a9.59 9.59 0 0 1 2.504.337c1.909-1.294 2.747-1.025 2.747-1.025.546 1.377.202 2.394.1 2.647.64.699 1.028 1.592 1.028 2.683 0 3.842-2.339 4.687-4.566 4.935.359.309.678.919.678 1.852 0 1.336-.012 2.415-.012 2.743 0 .267.18.578.688.48C19.138 20.163 22 16.418 22 12c0-5.523-4.477-10-10-10z"/>
                </svg>
              </a>
            </li>
          </ul>
        </div>

        {/* Form panel */}
        <div className="ct-panel">
          <svg className="ct-corner" viewBox="0 0 26 26" xmlns="http://www.w3.org/2000/svg">
            <line x1="26" y1="0" x2="0" y2="26" />
          </svg>

          <form ref={formRef} onSubmit={sendEmail}>
            <div className="ct-fields">

              {/* Name */}
              <div className={`ct-field${focused === 'name' ? ' is-focused' : ''}`}>
                <div className="ct-field-header">
                  <label className="ct-label" htmlFor="ct-name">Name</label>
                  <span className="ct-field-code">INP-01</span>
                </div>
                <div className="ct-field-rule" />
                <input
                  id="ct-name"
                  className="ct-input cursor-target"
                  type="text"
                  name="name"
                  required
                  autoComplete="off"
                  onFocus={() => setFocused('name')}
                  onBlur={() => setFocused(null)}
                />
              </div>

              {/* Email */}
              <div className={`ct-field${focused === 'email' ? ' is-focused' : ''}`}>
                <div className="ct-field-header">
                  <label className="ct-label" htmlFor="ct-email">Email</label>
                  <span className="ct-field-code">INP-02</span>
                </div>
                <div className="ct-field-rule" />
                <input
                  id="ct-email"
                  className="ct-input cursor-target"
                  type="email"
                  name="email"
                  required
                  autoComplete="off"
                  onFocus={() => setFocused('email')}
                  onBlur={() => setFocused(null)}
                />
              </div>

              {/* Message */}
              <div className={`ct-field${focused === 'message' ? ' is-focused' : ''}`}>
                <div className="ct-field-header">
                  <label className="ct-label" htmlFor="ct-message">Message</label>
                  <span className="ct-field-code">INP-03</span>
                </div>
                <div className="ct-field-rule" />
                <textarea
                  id="ct-message"
                  className="ct-textarea cursor-target"
                  name="message"
                  required
                  onFocus={() => setFocused('message')}
                  onBlur={() => setFocused(null)}
                />
              </div>

            </div>

            <div className="ct-rule" />

            <div className="ct-submit-row">
              <span className={`ct-status ${status !== 'idle' ? status : ''}`}>
                {status === 'idle'    && ''}
                {status === 'sending' && '> TRANSMITTING...'}
                {status === 'success' && '> SIGNAL RECEIVED — STANDING BY'}
                {status === 'error'   && '> TRANSMISSION FAILED — RETRY'}
              </span>
              <button
                className="ct-btn cursor-target"
                type="submit"
                disabled={status === 'sending'}
              >
                <div className="ct-btn-sweep" />
                Send Message
                <span className="ct-btn-arrow">▶</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
};

export default Contact;

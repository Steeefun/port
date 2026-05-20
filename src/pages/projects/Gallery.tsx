import { useState, useEffect, useCallback } from "react";
import { RefreshCw, ImageOff } from "lucide-react";

// ─── Config ───────────────────────────────────────────────────────────────────

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:5000";
const API_ENDPOINT   = `${API_BASE}/api/images`;

// ─── Types ────────────────────────────────────────────────────────────────────

interface ServerImage {
  src: string;
  name: string;
  width?: number;
  height?: number;
}

type LoadState = "idle" | "loading" | "success" | "error";

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function fetchImages(endpoint: string): Promise<ServerImage[]> {
  const res = await fetch(endpoint);
  if (!res.ok) throw new Error(`Server returned ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data.images)) throw new Error("Unexpected response shape");
  return data.images as ServerImage[];
}

function resolvedSrc(src: string) {
  return src.startsWith("http") ? src : `${API_BASE}${src}`;
}

// ─── Lightbox ─────────────────────────────────────────────────────────────────

function Lightbox({
  image, index, total, onClose, onPrev, onNext,
}: {
  image: ServerImage; index: number; total: number;
  onClose: () => void; onPrev: () => void; onNext: () => void;
}) {
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape")      onClose();
      if (e.key === "ArrowLeft")   onPrev();
      if (e.key === "ArrowRight")  onNext();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose, onPrev, onNext]);

  return (
    <div className="ig-lb-backdrop" onClick={onClose}>
      {/* corner decoration — top-right */}
      <svg className="ig-lb-corner tr" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
        <line x1="32" y1="0" x2="0" y2="32" />
      </svg>
      {/* corner decoration — bottom-left */}
      <svg className="ig-lb-corner bl" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
        <line x1="32" y1="0" x2="0" y2="32" />
      </svg>

      <button className="ig-lb-close" onClick={onClose}>✕</button>

      <button className="ig-lb-nav prev" onClick={(e) => { e.stopPropagation(); onPrev(); }}>‹</button>

      <div className="ig-lb-stage" onClick={(e) => e.stopPropagation()}>
        <img src={resolvedSrc(image.src)} alt={image.name} className="ig-lb-img" />
        <div className="ig-lb-meta">
          <span className="ig-lb-name">{image.name.replace(/\.[^.]+$/, "").toUpperCase()}</span>
          <span className="ig-lb-counter">{String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}</span>
        </div>
      </div>

      <button className="ig-lb-nav next" onClick={(e) => { e.stopPropagation(); onNext(); }}>›</button>
    </div>
  );
}

// ─── Gallery Card ─────────────────────────────────────────────────────────────

function GalleryCard({ image, index, onClick }: {
  image: ServerImage; index: number; onClick: () => void;
}) {
  const [loaded,  setLoaded]  = useState(false);
  const [errored, setErrored] = useState(false);

  // Alternate clip-path corners like Home.tsx cards
  const clipClass = index % 3 === 0 ? "clip-tr"
                  : index % 3 === 1 ? "clip-bl"
                  : "clip-both";

  if (errored) {
    return (
      <div className={`ig-card ig-card-err ${clipClass}`}>
        <ImageOff size={18} strokeWidth={1} />
        <span>{image.name}</span>
      </div>
    );
  }

  return (
    <div
      className={`ig-card ${clipClass} ${loaded ? "ig-card-ready" : ""}`}
      style={{ animationDelay: `${index * 55}ms` }}
      onClick={onClick}
    >
      {/* hatch + sweep — identical to .hm-card */}
      <div className="ig-sweep" />

      {/* corner slash SVG */}
      <svg className="ig-slash" viewBox="0 0 22 22" xmlns="http://www.w3.org/2000/svg">
        <line x1="22" y1="0" x2="0" y2="22" />
      </svg>

      <img
        src={resolvedSrc(image.src)}
        alt={image.name}
        className="ig-img"
        onLoad={() => setLoaded(true)}
        onError={() => setErrored(true)}
      />

      {/* hover overlay */}
      <div className="ig-overlay">
        <div className="ig-overlay-divider" />
        <span className="ig-overlay-seq">IMG-{String(index + 1).padStart(3, "0")}</span>
        <span className="ig-overlay-name">
          {image.name.replace(/\.[^.]+$/, "").toUpperCase()}
        </span>
        <span className="ig-overlay-cta">▶ OPEN</span>
      </div>
    </div>
  );
}

// ─── Masonry Grid ─────────────────────────────────────────────────────────────

function MasonryGrid({ images, onSelect }: {
  images: ServerImage[]; onSelect: (i: number) => void;
}) {
  const COLS = 3;
  const cols: ServerImage[][] = Array.from({ length: COLS }, () => []);
  images.forEach((img, i) => cols[i % COLS].push(img));
  const globalIdx = (col: number, row: number) => row * COLS + col;

  return (
    <div className="ig-masonry">
      {cols.map((col, ci) => (
        <div key={ci} className="ig-masonry-col">
          {col.map((img, ri) => {
            const idx = globalIdx(ci, ri);
            return (
              <GalleryCard
                key={img.src + idx}
                image={img}
                index={idx}
                onClick={() => onSelect(idx)}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ─── Boot Loader ──────────────────────────────────────────────────────────────

function BootLoader() {
  const lines = [
    "> MEDIA STREAM — INITIALIZING",
    "> LOCATING IMAGE ARCHIVE",
    "> DECRYPTING FILE INDEX",
    "> MOUNTING GALLERY MODULE",
  ];
  const [visible, setVisible] = useState(1);
  useEffect(() => {
    if (visible >= lines.length) return;
    const t = setTimeout(() => setVisible((v) => v + 1), 380);
    return () => clearTimeout(t);
  }, [visible]);

  return (
    <div className="ig-boot">
      {lines.slice(0, visible).map((line, i) => (
        <div key={i} className={`ig-boot-line ${i === visible - 1 ? "active" : "past"}`}>
          {line}
          {i === visible - 1 && <span className="ig-caret">█</span>}
        </div>
      ))}
    </div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function Gallery() {
  const [images,       setImages]       = useState<ServerImage[]>([]);
  const [loadState,    setLoadState]    = useState<LoadState>("idle");
  const [error,        setError]        = useState("");
  const [lightboxIdx,  setLightboxIdx]  = useState<number | null>(null);
  const [booted,       setBooted]       = useState(false);

  const load = useCallback(async () => {
    setLoadState("loading");
    setBooted(false);
    setError("");
    try {
      const imgs = await fetchImages(API_ENDPOINT);
      setImages(imgs);
      setLoadState("success");
      setTimeout(() => setBooted(true), 300);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setLoadState("error");
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handlePrev = useCallback(() =>
    setLightboxIdx((i) => i === null ? null : (i - 1 + images.length) % images.length),
  [images.length]);

  const handleNext = useCallback(() =>
    setLightboxIdx((i) => i === null ? null : (i + 1) % images.length),
  [images.length]);

  return (
    <>
      <style>{`
        /* ── Shared tokens (mirrors Home.tsx variables) ──────────── */
        .ig-root {
          --clip-size: 18px;
          width: 100%; max-width: 980px;
          color: var(--text);
        }

        /* ── Boot sequence ──────────────────────────────────────── */
        .ig-boot {
          display: flex; flex-direction: column; gap: 0.35rem;
          margin-bottom: 2rem; min-height: 4.5rem;
        }
        .ig-boot-line {
          font-size: 0.63rem; letter-spacing: 0.09em;
          animation: ig-slideIn 0.3s ease both;
        }
        .ig-boot-line.past   { color: var(--secondary-lo); opacity: 0.5; }
        .ig-boot-line.active { color: var(--secondary); }
        .ig-caret {
          display: inline-block; margin-left: 2px;
          animation: ig-blink 0.7s step-end infinite;
        }

        /* ── Header ─────────────────────────────────────────────── */
        .ig-header {
          display: flex; align-items: flex-end;
          justify-content: space-between;
          margin-bottom: 1.8rem;
          padding-bottom: 0.9rem;
          border-bottom: 1px solid var(--primary-lo);
          opacity: 0; transition: opacity 0.5s;
        }
        .ig-header.show { opacity: 1; }

        .ig-eyebrow {
          font-size: 0.55rem; letter-spacing: 0.28em; text-transform: uppercase;
          color: var(--secondary); margin-bottom: 0.35rem;
        }
        .ig-title {
          font-family: var(--font-ui);
          font-size: clamp(1.6rem, 4vw, 2.4rem);
          font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase;
          line-height: 1;
          color: var(--text);
          text-shadow: 0 0 20px var(--primary-glow);
        }
        .ig-title-hi {
          color: var(--primary-hi);
          filter: brightness(1.5) saturate(1.2);
        }

        .ig-header-right {
          display: flex; align-items: center; gap: 1.2rem;
        }
        .ig-count {
          font-size: 0.52rem; letter-spacing: 0.14em;
          color: var(--muted);
        }
        .ig-refresh {
          display: flex; align-items: center; gap: 0.4rem;
          background: transparent;
          border: 1px solid var(--primary-lo);
          color: var(--muted);
          padding: 0.45rem 0.9rem;
          font-family: var(--font-ui); font-size: 0.52rem; letter-spacing: 0.12em;
          text-transform: uppercase; cursor: pointer;
          clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%);
          transition: border-color 0.2s, color 0.2s, background 0.2s;
        }
        .ig-refresh:hover:not(:disabled) {
          border-color: var(--secondary);
          color: var(--secondary);
          background: var(--tertiary-lo);
        }
        .ig-refresh:disabled { opacity: 0.4; cursor: not-allowed; }
        .ig-spin { animation: ig-spin 1s linear infinite; }

        /* ── Masonry ────────────────────────────────────────────── */
        .ig-masonry {
          display: grid; grid-template-columns: repeat(3, 1fr);
          gap: 3px;
          opacity: 0; transition: opacity 0.5s 0.1s;
        }
        .ig-masonry.show { opacity: 1; }
        .ig-masonry-col { display: flex; flex-direction: column; gap: 3px; }

        /* ── Card — mirrors .hm-card exactly ───────────────────── */
        .ig-card {
          position: relative; overflow: hidden; cursor: pointer;
          background:
            repeating-linear-gradient(
              -45deg,
              transparent          0px,
              transparent          16px,
              var(--tertiary-lo)   16px,
              var(--tertiary-lo)   36px
            );
          opacity: 0;
          transition: background 0.25s;
        }
        .ig-card-ready {
          animation: ig-fadeUp 0.45s ease both;
        }
        /* clip-path variants matching Home.tsx card corners */
        .ig-card.clip-tr   { clip-path: polygon(0 0, calc(100% - var(--clip-size)) 0, 100% var(--clip-size), 100% 100%, 0 100%); }
        .ig-card.clip-bl   { clip-path: polygon(0 0, 100% 0, 100% 100%, var(--clip-size) 100%, 0 calc(100% - var(--clip-size))); }
        .ig-card.clip-both { clip-path: polygon(var(--clip-size) 0, 100% 0, 100% calc(100% - var(--clip-size)), calc(100% - var(--clip-size)) 100%, 0 100%, 0 var(--clip-size)); }

        .ig-card:hover {
          background:
            repeating-linear-gradient(
              -45deg,
              transparent        0px,
              transparent        16px,
              var(--primary-hi)  16px,
              var(--primary-hi)  36px
            );
        }

        /* sweep — same as .hm-sweep */
        .ig-sweep {
          position: absolute; left: -20%; right: -20%;
          height: 55%; top: -55%;
          background: linear-gradient(170deg, transparent 40%, rgba(80,200,80,0.045) 70%, transparent 100%);
          transition: top 0.5s ease; pointer-events: none; z-index: 2;
        }
        .ig-card:hover .ig-sweep { top: 115%; }

        /* corner slash — same as .hm-slash */
        .ig-slash {
          position: absolute; top: 0; right: 0;
          width: 22px; height: 22px; overflow: visible; pointer-events: none; z-index: 3;
        }
        .ig-slash line {
          stroke: var(--primary-hi); stroke-width: 1.5;
          opacity: 0; transition: opacity 0.2s, stroke 0.2s;
        }
        .ig-card:hover .ig-slash line { opacity: 1; stroke: var(--secondary); }

        .ig-img {
          display: block; width: 100%; height: auto;
          transform: scale(1); transition: transform 0.55s cubic-bezier(0.25,0.46,0.45,0.94);
          position: relative; z-index: 1;
        }
        .ig-card:hover .ig-img { transform: scale(1.04); }

        /* hover overlay */
        .ig-overlay {
          position: absolute; inset: 0; z-index: 4;
          display: flex; flex-direction: column;
          justify-content: flex-end;
          padding: 0.85rem 0.9rem 0.9rem;
          background: linear-gradient(0deg, rgba(0,0,0,0.72) 0%, transparent 55%);
          opacity: 0; transition: opacity 0.3s ease;
        }
        .ig-card:hover .ig-overlay { opacity: 1; }

        .ig-overlay-divider {
          width: 100%; height: 1px; margin-bottom: 0.5rem;
          background: linear-gradient(90deg, var(--primary-lo), var(--primary-hi) 40%, transparent 100%);
          transform: skewX(-8deg); transform-origin: left;
        }
        .ig-card:hover .ig-overlay-divider {
          background: linear-gradient(90deg, var(--secondary-lo), var(--secondary) 40%, transparent 100%);
        }
        .ig-overlay-seq {
          font-size: 0.5rem; letter-spacing: 0.16em;
          color: var(--secondary); margin-bottom: 0.2rem;
        }
        .ig-overlay-name {
          font-family: var(--font-ui); font-size: 0.72rem;
          font-weight: 700; letter-spacing: 0.08em;
          color: var(--text);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
          transform: skewX(-4deg);
        }
        .ig-overlay-cta {
          font-size: 0.52rem; letter-spacing: 0.14em;
          color: var(--muted); margin-top: 0.25rem;
          transition: color 0.2s;
        }
        .ig-card:hover .ig-overlay-cta { color: var(--secondary); }

        /* ── Error card ─────────────────────────────────────────── */
        .ig-card-err {
          aspect-ratio: 4/3;
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          gap: 0.4rem; opacity: 0.35;
          font-size: 0.5rem; letter-spacing: 0.1em;
          color: var(--muted);
        }

        /* ── Status states (loading / error / empty) ─────────────  */
        .ig-status {
          display: flex; flex-direction: column;
          align-items: center; justify-content: center;
          gap: 1rem; padding: 6rem 0;
          font-size: 0.6rem; letter-spacing: 0.14em; text-transform: uppercase;
          color: var(--muted);
        }
        .ig-status-msg { color: var(--secondary-lo); }
        .ig-status-err { color: var(--muted); font-size: 0.52rem; margin-top: -0.5rem; }
        .ig-retry {
          display: flex; align-items: center; gap: 0.5rem;
          background: transparent; border: 1px solid var(--primary-lo);
          color: var(--text); padding: 0.5rem 1.2rem;
          font-family: var(--font-ui); font-size: 0.52rem; letter-spacing: 0.12em;
          text-transform: uppercase; cursor: pointer;
          clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%);
          transition: border-color 0.2s, color 0.2s;
        }
        .ig-retry:hover { border-color: var(--secondary); color: var(--secondary); }

        /* ── Lightbox ───────────────────────────────────────────── */
        .ig-lb-backdrop {
          position: fixed; inset: 0; z-index: 1000;
          background: rgba(4,3,2,0.93);
          backdrop-filter: blur(14px);
          display: flex; align-items: center; justify-content: center;
          animation: ig-fadeIn 0.2s ease;
        }
        .ig-lb-corner {
          position: absolute; width: 36px; height: 36px;
          overflow: visible; pointer-events: none;
        }
        .ig-lb-corner.tr { top: 20px; right: 20px; }
        .ig-lb-corner.bl { bottom: 20px; left: 20px; transform: rotate(180deg); }
        .ig-lb-corner line { stroke: var(--secondary); stroke-width: 1.5; opacity: 0.5; }

        .ig-lb-close {
          position: absolute; top: 20px; right: 20px;
          background: transparent; border: 1px solid var(--primary-lo);
          color: var(--muted); width: 36px; height: 36px;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; font-size: 0.7rem;
          clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%);
          transition: border-color 0.2s, color 0.2s;
          z-index: 2;
        }
        .ig-lb-close:hover { border-color: var(--secondary); color: var(--secondary); }

        .ig-lb-nav {
          position: absolute;
          background: transparent; border: 1px solid var(--primary-lo);
          color: var(--muted); width: 40px; height: 40px;
          display: flex; align-items: center; justify-content: center;
          cursor: pointer; font-size: 1.4rem;
          transition: border-color 0.2s, color 0.2s; z-index: 2;
        }
        .ig-lb-nav:hover { border-color: var(--secondary); color: var(--secondary); }
        .ig-lb-nav.prev { left: 20px; clip-path: polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%); }
        .ig-lb-nav.next { right: 20px; clip-path: polygon(0 0, 100% 0, 100% 100%, 8px 100%, 0 calc(100% - 8px)); }

        .ig-lb-stage {
          display: flex; flex-direction: column; align-items: center; gap: 0.8rem;
          max-width: 80vw; max-height: 85vh;
        }
        .ig-lb-img {
          max-width: 100%; max-height: 76vh; object-fit: contain;
          box-shadow: 0 0 80px rgba(0,0,0,0.8), 0 0 0 1px var(--primary-lo);
          clip-path: polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 18px 100%, 0 calc(100% - 18px));
        }
        .ig-lb-meta {
          display: flex; align-items: center; gap: 1.5rem;
          width: 100%; justify-content: space-between;
        }
        .ig-lb-name {
          font-family: var(--font-ui); font-size: 0.65rem;
          letter-spacing: 0.14em; color: var(--text);
        }
        .ig-lb-counter {
          font-size: 0.52rem; letter-spacing: 0.14em; color: var(--secondary);
        }

        /* ── Keyframes ──────────────────────────────────────────── */
        @keyframes ig-slideIn {
          from { opacity: 0; transform: translateX(-8px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes ig-blink {
          0%, 100% { opacity: 1; } 50% { opacity: 0; }
        }
        @keyframes ig-spin   { to { transform: rotate(360deg); } }
        @keyframes ig-fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes ig-fadeUp {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        /* ── Responsive ─────────────────────────────────────────── */
        @media (max-width: 600px) {
          .ig-masonry { grid-template-columns: repeat(2, 1fr); }
        }
        @media (max-width: 380px) {
          .ig-masonry { grid-template-columns: 1fr; }
          .ig-card.clip-tr,
          .ig-card.clip-bl,
          .ig-card.clip-both {
            clip-path: polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%);
          }
        }
      `}</style>

      <div className="ig-root">

        {/* Boot loader — shown while fetching */}
        {loadState === "loading" && <BootLoader />}

        {/* Header */}
        <header className={`ig-header ${booted ? "show" : ""}`}>
          <div>
            <p className="ig-eyebrow">Media Archive</p>
            <h2 className="ig-title">
              IMAGE{" "}
              <span className="ig-title-hi">GALLERY</span>
            </h2>
          </div>
          <div className="ig-header-right">
            {loadState === "success" && (
              <span className="ig-count">
                {String(images.length).padStart(3, "0")} {images.length === 1 ? "FILE" : "FILES"}
              </span>
            )}
            <button
              className="ig-refresh"
              onClick={load}
              disabled={loadState === "loading"}
            >
              <RefreshCw
                size={11}
                className={loadState === "loading" ? "ig-spin" : ""}
              />
              REFRESH
            </button>
          </div>
        </header>

        {/* Error state */}
        {loadState === "error" && (
          <div className="ig-status">
            <ImageOff size={32} strokeWidth={1} />
            <span className="ig-status-msg">STREAM FAILURE</span>
            <span className="ig-status-err">{error}</span>
            <button className="ig-retry" onClick={load}>
              <RefreshCw size={11} /> RETRY
            </button>
          </div>
        )}

        {/* Empty state */}
        {loadState === "success" && images.length === 0 && (
          <div className="ig-status">
            <ImageOff size={32} strokeWidth={1} />
            <span className="ig-status-msg">NO FILES FOUND</span>
          </div>
        )}

        {/* Grid */}
        {loadState === "success" && images.length > 0 && (
          <MasonryGrid
            images={images}
            onSelect={setLightboxIdx}
          />
        )}

        {/* "show" class applied to masonry once booted */}
        <style>{`
          .ig-masonry { ${booted ? "opacity:1;" : "opacity:0;"} }
        `}</style>
      </div>

      {/* Lightbox */}
      {lightboxIdx !== null && images[lightboxIdx] && (
        <Lightbox
          image={images[lightboxIdx]}
          index={lightboxIdx}
          total={images.length}
          onClose={() => setLightboxIdx(null)}
          onPrev={handlePrev}
          onNext={handleNext}
        />
      )}
    </>
  );
}

// ─── Flask Server (app.py) ────────────────────────────────────────────────────
//
// from flask import Flask, jsonify, send_from_directory
// from flask_cors import CORS
// import os
//
// app = Flask(__name__)
// CORS(app)
//
// IMAGE_FOLDER = os.path.join(app.root_path, "media", "images")
// IMAGE_EXTS   = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif"}
//
// @app.route("/media/images/<path:filename>")
// def serve_image(filename):
//     return send_from_directory(IMAGE_FOLDER, filename)
//
// @app.route("/api/images")
// def list_images():
//     files = [f for f in os.listdir(IMAGE_FOLDER)
//              if os.path.splitext(f)[1].lower() in IMAGE_EXTS]
//     return jsonify({"images": [{"src": f"/media/images/{f}", "name": f}
//                                 for f in sorted(files)]})
//
// if __name__ == "__main__":
//     app.run(debug=True)

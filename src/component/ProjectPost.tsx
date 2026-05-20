import { useState, useEffect } from "react";

// ── Types ────────────────────────────────────────────────────────────────────

export interface ProjectPostData {
  slug: string;
  title: string;
  date: string;
  tags: string[];
  summary: string;
  images: string[];
  body: BodyBlock[];
}

type BodyBlock =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "image"; filename: string; caption?: string }
  | { type: "spec-table"; rows: { label: string; value: string }[] };

// ── Config ───────────────────────────────────────────────────────────────────

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:5000";

function mediaUrl(filename: string) {
  return `${API_BASE}/media/${filename}`;
}

// ── Hook ─────────────────────────────────────────────────────────────────────

function useProjectPost(slug: string) {
  const [post, setPost] = useState<ProjectPostData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setPost(null);
    fetch(`${API_BASE}/api/posts/${slug}`)
      .then((res) => {
        if (!res.ok) throw new Error("not found");
        return res.json();
      })
      .then((data) => setPost(data))
      .catch(() => setPost(null))
      .finally(() => setLoading(false));
  }, [slug]);

  return { post, loading };
}

// ── Sub-components ───────────────────────────────────────────────────────────

function Skeleton() {
  return (
    <div className="pp-skeleton">
      <div className="pp-sk-hero" />
      <div className="pp-sk-line pp-sk-title" />
      <div className="pp-sk-line pp-sk-sub" />
      <div className="pp-sk-line" />
      <div className="pp-sk-line pp-sk-short" />
    </div>
  );
}

function HeroImage({ filename, title }: { filename: string; title: string }) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  return (
    <div className="pp-hero-wrap">
      {!loaded && !errored && <div className="pp-sk-hero pp-hero-placeholder" />}
      {errored ? (
        <div className="pp-hero-error">
          <span>⚠ image unavailable: <code>{filename}</code></span>
        </div>
      ) : (
        <img
          src={mediaUrl(filename)}
          alt={title}
          className={`pp-hero-img ${loaded ? "pp-hero-img--loaded" : ""}`}
          onLoad={() => setLoaded(true)}
          onError={() => setErrored(true)}
        />
      )}
    </div>
  );
}

function InlineImage({ filename, caption }: { filename: string; caption?: string }) {
  const [errored, setErrored] = useState(false);

  return (
    <figure className="pp-figure">
      {errored ? (
        <div className="pp-inline-error">image unavailable: <code>{filename}</code></div>
      ) : (
        <img
          src={mediaUrl(filename)}
          alt={caption ?? filename}
          className="pp-inline-img"
          onError={() => setErrored(true)}
          loading="lazy"
        />
      )}
      {caption && <figcaption className="pp-caption">{caption}</figcaption>}
    </figure>
  );
}

function SpecTable({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <table className="pp-table">
      <tbody>
        {rows.map((r) => (
          <tr key={r.label}>
            <td className="pp-table-label">{r.label}</td>
            <td className="pp-table-value">{r.value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function BodyRenderer({ blocks }: { blocks: BodyBlock[] }) {
  return (
    <div className="pp-body">
      {blocks.map((block, i) => {
        switch (block.type) {
          case "paragraph":
            return <p key={i} className="pp-para">{block.text}</p>;
          case "heading":
            return <h3 key={i} className="pp-h3">{block.text}</h3>;
          case "image":
            return <InlineImage key={i} filename={block.filename} caption={block.caption} />;
          case "spec-table":
            return <SpecTable key={i} rows={block.rows} />;
        }
      })}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function ProjectPost({ slug }: { slug: string }) {
  const { post, loading } = useProjectPost(slug);

  if (loading) return <Skeleton />;
  if (!post) return <p className="pp-error">Post not found: <code>{slug}</code></p>;

  const [year, month, day] = post.date.split("-").map(Number);
  const dateObj = new Date(year, month - 1, day);
  const formattedDate = !isNaN(dateObj.getTime())
  	? dateObj.toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" })
  	: null;

  return (
    <article className="pp-article">
      <style>{postStyles}</style>

      <HeroImage filename={post.images[0]} title={post.title} />

      <header className="pp-header">
        <div className="pp-meta">
          <time className="pp-date">{formattedDate}</time>
          <div className="pp-tags">
            {post.tags.map((t) => (
              <span key={t} className="cursor-target pp-tag">{t}</span>
            ))}
          </div>
        </div>
        <h2 className="pp-title">{post.title}</h2>
        <p className="pp-summary">{post.summary}</p>
        <div className="pp-rule" />
      </header>

      <BodyRenderer blocks={post.body} />
    </article>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────

const postStyles = `
.pp-article {
  text-align: left;
  max-width: 720px;
  margin: 0 auto;
  padding-bottom: 3rem;
  font-family: inherit;
}

.pp-hero-wrap {
  width: 100%;
  height: 340px;
  border-radius: 10px;
  overflow: hidden;
  position: relative;
  background: var(--primary-hi);
  margin-bottom: 1.5rem;
}

.pp-hero-placeholder {
  position: absolute;
  inset: 0;
  border-radius: 0;
  height: 100%;
}

.pp-hero-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity 0.4s ease;
}

.pp-hero-img--loaded { opacity: 1; }

.pp-hero-error {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--text);
  font-size: 12px;
  opacity: 0.6;
  padding: 1rem;
  text-align: center;
}

.pp-header { margin-bottom: 1.5rem; }

.pp-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 0.6rem;
}

.pp-date {
  font-size: 12px;
  color: var(--text);
  opacity: 0.55;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.pp-tags { display: flex; gap: 6px; flex-wrap: wrap; }

.pp-tag {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 20px;
  border: 1px solid var(--tertiary-lo);
  color: var(--tertiary);
  letter-spacing: 0.03em;
}

.pp-title {
  font-size: 28px;
  font-weight: 600;
  color: var(--text);
  margin: 0 0 0.5rem;
  line-height: 1.25;
}

.pp-summary {
  font-size: 15px;
  color: var(--text);
  opacity: 0.75;
  line-height: 1.65;
  margin: 0;
}

.pp-rule {
  height: 1px;
  background: linear-gradient(to right, var(--tertiary-lo), transparent);
  margin-top: 1.25rem;
}

.pp-body { display: flex; flex-direction: column; gap: 1rem; }

.pp-para {
  font-size: 15px;
  color: var(--text);
  opacity: 0.85;
  line-height: 1.8;
  margin: 0;
}

.pp-h3 {
  font-size: 17px;
  font-weight: 600;
  color: #8fd08f;
  margin: 0.5rem 0 0;
  letter-spacing: 0.02em;
}

.pp-figure {
  margin: 0.5rem 0;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--primary-hi);
}

.pp-inline-img {
  width: 100%;
  display: block;
  object-fit: cover;
}

.pp-inline-error {
  padding: 0.75rem 1rem;
  font-size: 12px;
  color: var(--text);
  opacity: 0.5;
  background: var(--primary-hi);
  border-radius: 8px;
}

.pp-caption {
  font-size: 12px;
  color: var(--text);
  opacity: 0.5;
  padding: 6px 12px 8px;
  background: var(--primary-hi);
  margin: 0;
  font-style: italic;
}

.pp-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;
  border-radius: 8px;
  overflow: hidden;
}

.pp-table tr:nth-child(odd)  { background: var(--primary-hi); }
.pp-table tr:nth-child(even) { background: transparent; }

.pp-table-label {
  padding: 7px 14px;
  color: var(--tertiary);
  font-weight: 500;
  width: 38%;
  white-space: nowrap;
}

.pp-table-value {
  padding: 7px 14px;
  color: var(--text);
  opacity: 0.85;
}

.pp-skeleton {
  max-width: 720px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 4px;
}

.pp-sk-hero {
  width: 100%;
  height: 340px;
  border-radius: 10px;
  background: linear-gradient(90deg, var(--primary-hi) 25%, #2a2a3a 50%, var(--primary-hi) 75%);
  background-size: 200% 100%;
  animation: pp-shimmer 1.4s infinite;
}

.pp-sk-line {
  height: 14px;
  border-radius: 4px;
  background: linear-gradient(90deg, var(--primary-hi) 25%, #2a2a3a 50%, var(--primary-hi) 75%);
  background-size: 200% 100%;
  animation: pp-shimmer 1.4s infinite;
  width: 100%;
}

.pp-sk-title { height: 26px; width: 60%; }
.pp-sk-sub   { height: 14px; width: 40%; }
.pp-sk-short { width: 75%; }

@keyframes pp-shimmer {
  0%   { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

.pp-error {
  color: var(--text);
  opacity: 0.6;
  font-size: 14px;
  text-align: center;
  padding: 2rem;
}
`;

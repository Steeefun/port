import { useState, useEffect, useRef } from "react";
import { useNavigate } from 'react-router-dom';
import ElectricBorder from '../component/ElectricBorder';
import ProfileCard from '../component/ProfileCard';

const roles = ["Designer", "Developer", "Creator", "Thinker"];

const skills = [
  { name: "React & TypeScript", level: 92 },
  { name: "UI/UX Design", level: 85 },
  { name: "Node.js", level: 78 },
  { name: "Motion & Animation", level: 80 },
  { name: "Systems Thinking", level: 88 },
];

const projects = [
  {
    title: "Wavelength",
    description: "Real-time collaborative music production tool built for remote bands.",
    tags: ["React", "WebSockets", "Web Audio API"],
    year: "2024",
  },
  {
    title: "Folio OS",
    description: "A desktop-metaphor portfolio experience with drag-and-drop windows.",
    tags: ["TypeScript", "Canvas", "Framer Motion"],
    year: "2023",
  },
  {
    title: "Cartograph",
    description: "Generative data-map visualizations for urban planning teams.",
    tags: ["D3.js", "Python", "PostGIS"],
    year: "2023",
  },
];

function useTypewriter(words: string[], speed = 100, pause = 1800) {
  const [display, setDisplay] = useState("");
  const [wordIndex, setWordIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const current = words[wordIndex % words.length];
    const timeout = setTimeout(
      () => {
        if (!deleting) {
          setDisplay(current.slice(0, charIndex + 1));
          if (charIndex + 1 === current.length) {
            setTimeout(() => setDeleting(true), pause);
          } else {
            setCharIndex((c) => c + 1);
          }
        } else {
          setDisplay(current.slice(0, charIndex - 1));
          if (charIndex - 1 === 0) {
            setDeleting(false);
            setWordIndex((w) => w + 1);
            setCharIndex(0);
          } else {
            setCharIndex((c) => c - 1);
          }
        }
      },
      deleting ? speed / 2 : speed
    );
    return () => clearTimeout(timeout);
  }, [charIndex, deleting, wordIndex, words, speed, pause]);

  return display;
}

const VIDEO_SRC = "/aboutMeBg.mp4";
const FADE_DURATION = 1.8; // seconds — must match CSS transition

function useCrossfadeLoop(src: string, fadeDuration: number) {
  const refA = useRef<HTMLVideoElement>(null);
  const refB = useRef<HTMLVideoElement>(null);
  const [activeSlot, setActiveSlot] = useState<"a" | "b">("a");

  useEffect(() => {
    const vidA = refA.current;
    const vidB = refB.current;
    if (!vidA || !vidB) return;

    // Both load the same src; slot B starts paused at 0
    [vidA, vidB].forEach((v) => {
      v.src = src;
      v.muted = true;
      v.playsInline = true;
      v.preload = "auto";
    });

    let active = vidA;
    let standby = vidB;
    let slot: "a" | "b" = "a";
    let scheduleId: ReturnType<typeof setTimeout>;

    const scheduleTransition = (video: HTMLVideoElement) => {
      const remaining = (video.duration - video.currentTime - fadeDuration) * 1000;
      scheduleId = setTimeout(() => {
        // Prep standby: seek to 0 and start playing silently
        standby.currentTime = 0;
        standby.play().catch(() => {});

        // Swap visible slot
        slot = slot === "a" ? "b" : "a";
        setActiveSlot(slot);

        // After fade completes, pause the old active and swap refs
        setTimeout(() => {
          active.pause();
          active.currentTime = 0;
          [active, standby] = [standby, active];
          scheduleTransition(active);
        }, fadeDuration * 1000);
      }, Math.max(remaining, 0));
    };

    vidA.play().then(() => scheduleTransition(vidA)).catch(() => {});

    return () => clearTimeout(scheduleId);
  }, [src, fadeDuration]);

  return { refA, refB, activeSlot };
}

export default function About() {
  const role = useTypewriter(roles);
  const [activeProject, setActiveProject] = useState<number | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const heroRef = useRef<HTMLDivElement>(null);

  const { refA, refB, activeSlot } = useCrossfadeLoop(VIDEO_SRC, FADE_DURATION);
  const navigate = useNavigate();
  const handleLogin = () => {
	  navigate('/contact');
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="am-root">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@300;400;600;700&family=DM+Mono:wght@400;500&display=swap');

        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

        .am-root {
          --ink: #0d0c0a;
          --accent: #c84b2f;
          --muted: #8a8070;
          --rule: #d9d2c5;
          --card: #ede8df;
          color: var(--ink);
          min-height: 100vh;
          overflow-x: hidden;
        }

        /* ── NAV ── */
        .am-nav {
          position: fixed; top: 0; left: 0; right: 0; z-index: 100;
          display: flex; flex-direction: row-reverse; justify-content: flex-end; align-items: center; gap: 2rem;
          padding: 1.25rem 2.5rem;
          transition: background 0.3s, border-bottom 0.3s;
        }
        .am-nav.scrolled {
          background: rgba(245,240,232,0.92);
          backdrop-filter: blur(8px);
          border-bottom: 1px solid var(--rule);
        }
        .am-nav-logo {
          font-family: 'Rajdhani', sans-serif;
          font-size: 1.1rem;
          font-weight: 700;
          letter-spacing: -0.02em;
        }
        .am-nav-links { display: flex; gap: 2rem; list-style: none; }
        .am-nav-links a {
          text-decoration: none; color: var(--muted);
          font-size: 0.72rem; letter-spacing: 0.08em; text-transform: uppercase;
          transition: color 0.2s;
        }
        .am-nav-links a:hover { color: var(--ink); }

        /* ── HERO ── */
        .am-hero {
          min-height: 100vh;
          display: grid; grid-template-columns: 1fr 1fr;
          padding: 0 2.5rem;
          position: relative;
          overflow: hidden;
        }
        .am-hero-video {
          position: fixed; inset: 0;
          width: 100vw; height: 100vh;
          object-fit: cover;
          opacity: 0;
          z-index: -1;
          transition: opacity 1.8s ease;
          pointer-events: none;
        }
        .am-hero-video.visible {
          opacity: 0.22;
        }
        .am-hero-left {
          display: flex; align-items: center; justify-content: center;
          position: relative;
        }
        .am-eyebrow {
          font-size: 0.68rem; letter-spacing: 0.14em; text-transform: uppercase;
          color: var(--accent); margin-bottom: 1.25rem;
          animation: fadeUp 0.6s both;
        }
        .am-name {
          font-family: 'Rajdhani', sans-serif;
          font-size: clamp(3.5rem, 7vw, 6rem);
          font-weight: 700; line-height: 0.95;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          margin-bottom: 1rem;
          animation: fadeUp 0.6s 0.1s both;
        }
        .am-role-line {
          font-size: clamp(1rem, 2.2vw, 1.4rem);
          color: var(--muted);
          margin-bottom: 2.5rem;
          height: 2rem;
          animation: fadeUp 0.6s 0.2s both;
        }
        .am-role-cursor {
          display: inline-block; width: 2px; height: 1.1em;
          background: var(--accent); vertical-align: middle;
          margin-left: 2px; animation: blink 0.9s infinite;
        }
        .am-bio {
          max-width: 38ch; line-height: 1.75;
          color: var(--muted); font-size: 0.85rem;
          margin-bottom: 3rem;
          animation: fadeUp 0.6s 0.3s both;
        }
        .am-cta-row {
          display: flex; gap: 1rem; align-items: center;
          animation: fadeUp 0.6s 0.4s both;
        }
        .am-btn {
          font-family: 'DM Mono', monospace;
          font-size: 0.72rem; letter-spacing: 0.1em; text-transform: uppercase;
          padding: 0.8rem 1.8rem; cursor: pointer; border: none;
          transition: transform 0.15s, box-shadow 0.15s;
          text-decoration: none; display: inline-block;
        }
        .am-btn:hover { transform: translateY(-2px); }
        .am-btn-primary {
          background: var(--ink);
          box-shadow: 4px 4px 0 var(--accent);
        }
        .am-btn-primary:hover { box-shadow: 6px 6px 0 var(--accent); }
        .am-btn-ghost {
          background: transparent; color: var(--ink);
          border: 1px solid var(--rule);
        }
        .am-btn-ghost:hover { border-color: var(--ink); }

        .am-hero-right {
          display: flex; flex-direction: column; justify-content: center; align-items: center;
          padding-top: 6rem;
          z-index: 2;
        }
        .am-portrait-frame {
          position: relative; width: 340px; height: 420px;
          animation: fadeUp 0.8s 0.2s both;
        }
        .am-portrait-bg {
          position: absolute; inset: 0;
          background: var(--card);
          border: 1px solid var(--rule);
          transform: rotate(3deg);
        }
        .am-portrait-img {
          position: absolute; inset: 0;
          background: linear-gradient(135deg, #d4c9b8 0%, #bfb5a5 100%);
          display: flex; align-items: center; justify-content: center;
          overflow: hidden;
        }
        .am-portrait-placeholder {
          font-family: 'Rajdhani', sans-serif;
          font-size: 7rem; line-height: 1; color: rgba(0,0,0,0.12);
          font-style: italic;
          user-select: none;
        }
        .am-portrait-label {
          position: absolute; bottom: -1rem; left: -1rem;
          background: var(--accent); color: #fff;
          font-size: 0.65rem; letter-spacing: 0.12em; text-transform: uppercase;
          padding: 0.45rem 0.9rem;
        }
        .am-hero-grid {
          position: absolute; inset: 0; pointer-events: none; z-index: 0;
          background-image:
            linear-gradient(var(--rule) 1px, transparent 1px),
            linear-gradient(90deg, var(--rule) 1px, transparent 1px);
          background-size: 48px 48px;
          opacity: 0.4;
          mask-image: radial-gradient(ellipse 60% 80% at 70% 50%, black 30%, transparent 100%);
        }

        /* ── SECTION SHARED ── */
        .am-section {
          padding: 7rem 2.5rem;
          border-top: 1px solid var(--rule);
        }
        .am-section-label {
          font-size: 0.65rem; letter-spacing: 0.16em; text-transform: uppercase;
          color: var(--accent); margin-bottom: 0.6rem;
        }
        .am-section-title {
          font-family: 'Rajdhani', sans-serif;
          font-size: clamp(2rem, 4vw, 3.2rem);
          font-weight: 700; line-height: 1;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          margin-bottom: 3.5rem;
        }

        /* ── SKILLS ── */
        .am-skills-layout {
          display: grid; grid-template-columns: 1fr 1fr;
          gap: 4rem; align-items: start;
        }
        .am-skills-copy { color: var(--muted); line-height: 1.75; font-size: 0.85rem; }
        .am-skill-list { display: flex; flex-direction: column; gap: 1.4rem; }
        .am-skill-name {
          font-size: 0.75rem; letter-spacing: 0.06em;
          display: flex; justify-content: space-between;
          margin-bottom: 0.45rem;
        }
        .am-skill-pct { color: var(--accent); }
        .am-skill-track {
          height: 3px; background: var(--rule); position: relative; overflow: hidden;
        }
        .am-skill-fill {
          position: absolute; inset-block: 0; left: 0;
          background: var(--ink);
          transition: width 1.2s cubic-bezier(0.22, 1, 0.36, 1);
          width: 0;
        }
        .am-skill-fill.loaded { width: var(--w); }

        /* ── PROJECTS ── */
        .am-projects-grid {
          display: grid; grid-template-columns: repeat(3, 1fr);
          gap: 1px; border: 1px solid var(--rule);
        }
        .am-project-card {
          padding: 2rem;
          cursor: pointer; transition: background 0.2s;
          position: relative; overflow: hidden;
        }
        .am-project-card:hover, .am-project-card.active {
          background: var(--card);
        }
        .am-project-year {
          font-size: 0.65rem; color: var(--muted); letter-spacing: 0.1em;
          margin-bottom: 1rem;
        }
        .am-project-title {
          font-family: 'Rajdhani', sans-serif;
          font-size: 1.4rem; font-weight: 700;
          margin-bottom: 0.75rem; line-height: 1.1;
        }
        .am-project-desc {
          font-size: 0.78rem; color: var(--muted); line-height: 1.65;
          margin-bottom: 1.25rem;
        }
        .am-project-tags { display: flex; flex-wrap: wrap; gap: 0.4rem; }
        .am-tag {
          font-size: 0.62rem; letter-spacing: 0.08em; text-transform: uppercase;
          padding: 0.25rem 0.6rem;
          border: 1px solid var(--rule); color: var(--muted);
          transition: border-color 0.2s, color 0.2s;
        }
        .am-project-card:hover .am-tag, .am-project-card.active .am-tag {
          border-color: var(--ink); color: var(--ink);
        }
        .am-project-arrow {
          position: absolute; bottom: 1.5rem; right: 1.5rem;
          font-size: 1rem; opacity: 0; transform: translateX(-6px);
          transition: opacity 0.2s, transform 0.2s; color: var(--accent);
        }
        .am-project-card:hover .am-project-arrow,
        .am-project-card.active .am-project-arrow {
          opacity: 1; transform: translateX(0);
        }

        /* ── CONTACT ── */
        .am-contact-inner {
          display: flex; justify-content: space-between; align-items: flex-end;
          gap: 2rem;
        }
        .am-contact-email {
          font-family: 'Rajdhani', sans-serif;
          font-size: clamp(1.8rem, 4vw, 3rem);
          font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase;
          text-decoration: none; color: var(--ink);
          border-bottom: 2px solid var(--ink);
          transition: color 0.2s, border-color 0.2s;
        }
        .am-contact-email:hover { color: var(--accent); border-color: var(--accent); }
        .am-social-list { list-style: none; display: flex; flex-direction: column; gap: 0.5rem; text-align: right; }
        .am-social-list a {
          font-size: 0.72rem; letter-spacing: 0.1em; text-transform: uppercase;
          color: var(--muted); text-decoration: none; transition: color 0.2s;
        }
        .am-social-list a:hover { color: var(--ink); }

        /* ── FOOTER ── */
        .am-footer {
          border-top: 1px solid var(--rule);
          padding: 1.5rem 2.5rem;
          display: flex; justify-content: space-between; align-items: center;
          font-size: 0.65rem; letter-spacing: 0.08em; color: var(--muted);
          text-transform: uppercase;
        }

        /* ── ANIMATIONS ── */
        @keyframes fadeUp {
          from { opacity: 0; transform: translateY(18px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes blink {
          0%, 100% { opacity: 1; }
          50%       { opacity: 0; }
        }

        /* ── RESPONSIVE ── */
        @media (max-width: 768px) {
          .am-hero { grid-template-columns: 1fr; }
          .am-hero-left { display: none; }
          .am-skills-layout { grid-template-columns: 1fr; gap: 2rem; }
          .am-projects-grid { grid-template-columns: 1fr; }
          .am-contact-inner { flex-direction: column; align-items: flex-start; }
          .am-social-list { text-align: left; }
        }
      `}</style>

      {/* NAV */}
      <nav className={`am-nav ${scrolled ? "scrolled" : ""}`}>
        <span className="am-nav-logo">AJ</span>
        <ul className="am-nav-links">
          {["About", "Skills", "Projects", "Contact"].map((l) => (
            <li key={l}><a href={`#${l.toLowerCase()}`}>{l}</a></li>
          ))}
        </ul>
      </nav>

      {/* HERO */}
      <section id="about" className="am-hero" ref={heroRef}>
        {/* CROSSFADE BACKGROUND VIDEO */}
        <video ref={refA} className={`am-hero-video ${activeSlot === "a" ? "visible" : ""}`} />
        <video ref={refB} className={`am-hero-video ${activeSlot === "b" ? "visible" : ""}`} />
        <div className="am-hero-grid" />
        <div className="am-hero-left">
          <ElectricBorder
            color="#ffaf00"
            speed={1}
            chaos={0.15}
            style={{ borderRadius: 16 }}
          >
            <ProfileCard className="cursor-target"
              name="Stephen Siu"
              title="Just a guy with too many hobbies"
              handle="steefunshoe"
              status="I exist"
              contactText="Contact Me"
              avatarUrl="../../steefun.jpg"
              miniAvatarUrl="../../avatar.png"
              grainUrl="../../grain.jpg"
              behindGlowEnabled={false}
              showUserInfo
              enableTilt={true}
              enableMobileTilt={false}
              onContactClick={handleLogin}
              behindGlowColor="hsla(122, 100%, 70%, 0.6)"
              innerGradient="linear-gradient(145deg,hsla(122, 40%, 45%, 0.55) 0%,hsla(86, 60%, 70%, 0.27) 100%)"
            />
          </ElectricBorder>
          <div className="am-portrait-label">Est. 2018</div>
        </div>
        <div className="am-hero-right">
          <p className="am-eyebrow">Available for work · Based in SF</p>
          <h1 className="am-name">Stephen<br />Siu</h1>
          <p className="am-role-line">
            {role}<span className="am-role-cursor" />
          </p>
          <p className="am-bio">
		    <p>
			  <br/>
			  Yup. That's my name. Stephen Siu. Or Steve for short.
		    </p>
  			<p>
			  I'm a recent graduate from Drexel University stationed in Philadelphia. An atypical engineer, I love the programming a
			</p>
			<p>
			  I consider myself a Jack of all Trades. When I'm not making webpages or writing apps to control my house, you'll find
			</p>
			<p>
			  Here's a little more about me if you're interested in the nitty gritty details:<br/>
  			</p>
			<p>
			  Name: Stephen Siu<br/>
			  Education: Drexel University - B.S. in Computer Science<br/>
			  Skills:<br/>
			  &nbsp;&nbsp;&nbsp;&nbsp;Programming Skills:<br/>
			  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;C, C++, Java, Android, Python<br/>
			  &nbsp;&nbsp;&nbsp;&nbsp;Web Development Skills:<br/>
			  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;HTML, CSS, PHP, Javascript, Dreamweaver<br/>
			  &nbsp;&nbsp;&nbsp;&nbsp;OS Skills:<br/>
			  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Experienced in both Windows and Linux based operating systems<br/>
			  &nbsp;&nbsp;&nbsp;&nbsp;Office Skills:<br/>
			  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Microsoft Word, Excel, Powerpoint<br/>
			  &nbsp;&nbsp;&nbsp;&nbsp;Editing Software Skills:<br/>
			  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;After Effects, Audition, Dreamweaver, Fireworks, Illustrator, Photosho
			  &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;Premiere Pro, Sony Vegas Pro, Autodesk Maya, Mudbox<br/>
			</p>
			<p>
			  Feel free to browse through my portfolio or look through my projects, both past and in progress. If you would like to
			</p>
			<p>
			  If you would like to contact me regarding work (need a webpage, artwork/miscellaneous commisions, or long term work),
			</p>
          </p>
          <div className="am-cta-row">
            <a href="#projects" className="am-btn am-btn-primary">View Work</a>
            <a href="#contact" className="am-btn am-btn-ghost">Say Hello</a>
          </div>
        </div>
      </section>

      {/* SKILLS */}
      <section id="skills" className="am-section">
        <p className="am-section-label">What I bring</p>
        <h2 className="am-section-title">Craft & Tools</h2>
        <div className="am-skills-layout">
          <p className="am-skills-copy">
            I live at the intersection of design and engineering — comfortable in Figma and
            terminal alike. I care about the details others skip: motion timing, semantic HTML,
            accessible colour contrast, and the subtle feel of a well-tuned spring animation.
            <br /><br />
            When I'm not at the keyboard I'm usually hiking, reading architecture monographs,
            or trying to learn letterpress printing.
          </p>
          <SkillBars />
        </div>
      </section>

      {/* PROJECTS */}
      <section id="projects" className="am-section">
        <p className="am-section-label">Selected work</p>
        <h2 className="am-section-title">Projects</h2>
        <div className="am-projects-grid">
          {projects.map((p, i) => (
            <div
              key={p.title}
              className={`am-project-card ${activeProject === i ? "active" : ""}`}
              onClick={() => setActiveProject(activeProject === i ? null : i)}
            >
              <p className="am-project-year">{p.year}</p>
              <h3 className="am-project-title">{p.title}</h3>
              <p className="am-project-desc">{p.description}</p>
              <div className="am-project-tags">
                {p.tags.map((t) => <span key={t} className="am-tag">{t}</span>)}
              </div>
              <span className="am-project-arrow">→</span>
            </div>
          ))}
        </div>
      </section>

      {/* CONTACT */}
      <section id="contact" className="am-section">
        <p className="am-section-label">Let's talk</p>
        <h2 className="am-section-title">Get in Touch</h2>
        <div className="am-contact-inner">
          <a href="mailto:hello@alexjordan.design" className="am-contact-email">
            hello@alexjordan.design
          </a>
          <ul className="am-social-list">
            {["GitHub", "LinkedIn", "Dribbble", "Twitter"].map((s) => (
              <li key={s}><a href="#">{s}</a></li>
            ))}
          </ul>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="am-footer">
        <span>© 2025 Alex Jordan</span>
        <span>Designed & built with intention</span>
      </footer>
    </div>
  );
}

function SkillBars() {
  const [loaded, setLoaded] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setLoaded(true); },
      { threshold: 0.3 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="am-skill-list" ref={ref}>
      {skills.map((s, i) => (
        <div key={s.name} style={{ animationDelay: `${i * 0.1}s` }}>
          <div className="am-skill-name">
            <span>{s.name}</span>
            <span className="am-skill-pct">{s.level}%</span>
          </div>
          <div className="am-skill-track">
            <div
              className={`am-skill-fill ${loaded ? "loaded" : ""}`}
              style={{ "--w": `${s.level}%`, transitionDelay: `${i * 0.1}s` } as React.CSSProperties}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

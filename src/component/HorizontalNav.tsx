import { useState, useRef } from "react";
import Portfolio from '../pages/projects/Portfolio';
import QRForm from '../pages/projects/QRForm';
import Vesta from '../pages/projects/Vesta';
import ProjectPost from '../component/ProjectPost'; // adjust path to match your project structure

// ── Types ────────────────────────────────────────────────────────────────────

interface NavItem {
  title: string;
  body: React.ReactNode;
}

interface NavGroup {
  label: string;
  blurb: string;
  items: NavItem[];
}

// ── Content components ───────────────────────────────────────────────────────

function Prose({ title, text }: { title: string; text: string }) {
  return (
    <>
      <h2 className="hn-title">{title}</h2>
      <p className="hn-body">{text}</p>
    </>
  );
}

// ── Data ─────────────────────────────────────────────────────────────────────

const NAV_DATA: NavGroup[] = [
  {
    label: "Utilities",
    blurb: "Just an ever growing list of tools I've written to simplify my life",
    items: [
      {
        title: "Vestaboard Simulator",
        body: <Vesta />,
      },
      {
        title: "QR Code Generator",
        body: <QRForm />,
      },
    ],
  },
  {
    label: "Projects",
    blurb: "Interesting things I have made.",
    items: [
      {
        title: "Zenless Zone Zero PC",
        body: <ProjectPost slug="zenless-zone-zero-pc" />,
      },
      {
        title: "Yoko Littner PC",
        body: <ProjectPost slug="yoko-littner-pc" />,
      },
      {
        title: "Nezuko PC",
        body: <ProjectPost slug="nezuko-pc" />,
      },
      {
        title: "Smart Mirror",
        body: <ProjectPost slug="smart-mirror" />,
      },
    ],
  },
  {
    label: "Portfolio",
    blurb: "A collection of my art.",
    items: [
      {
        title: "Portfolio",
        body: <Portfolio />,
      },
    ],
  },
];

// ── Component ────────────────────────────────────────────────────────────────

export default function HorizontalNav() {
  const [activeGroup, setActiveGroup] = useState(() => {
    const saved = localStorage.getItem("hn-active-group");
    return saved !== null ? parseInt(saved, 10) : 0;
  });
  const [activeItem, setActiveItem] = useState(() => {
    const saved = localStorage.getItem("hn-active-item");
    return saved !== null ? parseInt(saved, 10) : 0;
  });
  const [animKey, setAnimKey] = useState(0);
  const prevSelection = useRef({ group: activeGroup, item: activeItem });

  const handleSelect = (groupIndex: number, itemIndex: number) => {
    const prev = prevSelection.current;
    if (prev.group === groupIndex && prev.item === itemIndex) return;
    prevSelection.current = { group: groupIndex, item: itemIndex };
    setActiveGroup(groupIndex);
    setActiveItem(itemIndex);
    setAnimKey((k) => k + 1);
    localStorage.setItem("hn-active-group", String(groupIndex));
    localStorage.setItem("hn-active-item", String(itemIndex));
  };

  const currentItem = NAV_DATA[activeGroup].items[activeItem];

  return (
    <div style={{ position: "fixed", top: "20px", left: "50%", transform: "translateX(-50%)", width: "80vw", zIndex: 1 }}>
      <style>{styles}</style>

      <nav className="hn-nav">
        {NAV_DATA.map((group, gi) => (
          <div key={group.label} className="hn-group">
            <button className={`cursor-target hn-top ${activeGroup === gi ? "active" : ""}`} onClick={() => handleSelect(gi, 0)}>
              {group.label} <span className="hn-chevron">›</span>
            </button>

            <div className="hn-dropdown">
              <p className="hn-blurb">{group.blurb}</p>
              <div className="hn-divider" />
              {group.items.map((item, ii) => (
                <button
                  key={item.title}
                  className={`cursor-target hn-sub ${activeGroup === gi && activeItem === ii ? "active" : ""}`}
                  onClick={() => handleSelect(gi, ii)}
                >
                  {item.title}
                </button>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div key={animKey} className="hn-content">
        {currentItem.body}
      </div>
    </div>
  );
}

// ── Styles ───────────────────────────────────────────────────────────────────

const styles = `
.hn-nav {
  border-bottom: 1px solid #765898;
  display: flex;
  justify-content: center;
  gap: 4px;
  position: relative;
}

.hn-group { position: relative; }

.hn-top {
  background: none;
  border: none;
  cursor: pointer;
  padding: 10px 14px;
  font-size: 32px;
  font-weight: 500;
  color: #8fd08f;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  transition: color 0.15s;
  display: flex;
  align-items: center;
  gap: 5px;
  transform: skewX(-4deg);
}

.hn-top:hover,
.hn-group:hover .hn-top { color: var(--red) }

.hn-top.active {
  color: var(--tertiary);
  border-bottom-color: var(--tertiary-lo);
}

.hn-chevron {
  font-size: 32px;
  color: var(--red);
  transition: transform 0.2s;
  display: inline-block;
}

.hn-group:hover .hn-chevron {
  transform: rotate(90deg);
  color: var(--tertiary);
}

.hn-dropdown {
  display: none;
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  background: var(--primary-hi);
  border: 1px solid var(--text);
  border-radius: 8px;
  padding: 4px;
  min-width: 180px;
  z-index: 10;
  overflow-y: auto;
  max-height: calc(5 * 36px + 8px + 43px);
}

.hn-dropdown::before {
  content: '';
  position: absolute;
  top: -8px;
  left: 0;
  right: 0;
  height: 8px;
}

.hn-group:hover .hn-dropdown { display: block; }

.hn-blurb {
  font-size: 12px;
  color: var(--text);
  line-height: 1.5;
  margin: 0;
  padding: 8px 12px 6px;
  white-space: normal;
  max-width: 200px;
  text-shadow: initial;
}

.hn-divider {
  height: 1px;
  background: var(--text);
  margin: 4px 0;
  text-shadow: initial;
}

.hn-sub {
  display: block;
  width: 100%;
  text-align: left;
  background: none;
  border: none;
  cursor: pointer;
  padding: 8px 12px;
  font-size: 13px;
  height: 36px;
  color: var(--text);
  border-radius: 6px;
  transition: background 0.12s, color 0.12s;
  white-space: nowrap;
  text-shadow: initial;
}

.hn-sub:hover { background: var(--text); color: var(--ink); }

.hn-sub.active {
  background: var(--secondary-hi);
  color: var(--ink);
  font-weight: 500;
}

.hn-content {
  padding: 2rem 0;
  min-height: 180px;
  max-height: calc(100vh - 80px);
  overflow-y: auto;
  animation: hn-fade 0.18s ease;
  text-align: center;
}

.hn-title {
  font-size: 24px;
  font-weight: 500;
  margin: 0 0 10px;
  color: var(--text);
}

.hn-body {
  font-size: 18px;
  color: var(--text);
  line-height: 1.7;
  margin: 0 auto;
  max-width: 560px;
}

@keyframes hn-fade {
  from { opacity: 0; transform: translateY(4px); }
  to   { opacity: 1; transform: translateY(0); }
}
`;

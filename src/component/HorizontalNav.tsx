import { useState, useRef } from "react";
import Portfolio from '../pages/projects/Portfolio';
import QRForm from '../pages/projects/QRForm';
import Vesta from '../pages/projects/Vesta';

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
		body: (
			<Vesta/>
		),
	  },
	  {
        title: "QR Code Generator",
        body: (
          <QRForm/>
        ),
      },
    ],
  },
  {
    label: "Projects",
    blurb: "Interesting things I have made.",
    items: [
      "Zenless Zone Zero PC", "Yoko Littner PC", "Nezuko PC", "Smart Mirror",
    ].map((title) => ({
      title,
      body: <Prose title={title} text={`Content for Projects › ${title}. This section contains detailed documentation.`} />,
    })),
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
.hn-group:hover .hn-top { color: #d54d38; }

.hn-top.active {
  color: #ffc851;
  border-bottom-color: #ffc851;
}

.hn-chevron {
  font-size: 32px;
  color: #d54d38;
  transition: transform 0.2s;
  display: inline-block;
}

.hn-group:hover .hn-chevron {
  transform: rotate(90deg);
  color: #ffaf00;
}

.hn-dropdown {
  display: none;
  position: absolute;
  top: 100%;
  left: 50%;
  transform: translateX(-50%);
  background: #765898;
  border: 1px solid #e5e7eb;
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
  color: #dadada;
  line-height: 1.5;
  margin: 0;
  padding: 8px 12px 6px;
  white-space: normal;
  max-width: 200px;
  text-shadow: initial;
}

.hn-divider {
  height: 1px;
  background: #e5e7eb;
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
  color: #bcbcbc;
  borer-radius: 6px;
  transition: background 0.12s, color 0.12s;
  white-space: nowrap;
  text-shadow: initial;
}

.hn-sub:hover { background: #f3f4f6; color: #111827; }

.hn-sub.active {
  background: #8fd08f;
  color: #111827;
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
  color: #cccccc;
}

.hn-body {
  font-size: 18px;
  color: #bcbcbc;
  line-height: 1.7;
  margin: 0 auto;
  max-width: 560px;
}

.hn-feature-grid { text-align: center; }

.hn-bullets {
  list-style: none;
  padding: 0;
  margin: 0 auto;
  display: inline-flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  max-width: 560px;
}

.hn-bullets li {
  background: #f3f4f6;
  color: #374151;
  font-size: 13px;
  padding: 5px 12px;
  border-radius: 20px;
}

.hn-pricing {
  display: flex;
  justify-content: center;
  gap: 16px;
  flex-wrap: wrap;
}

.hn-plan {
  border: 1px solid #e5e7eb;
  border-radius: 10px;
  padding: 20px;
  min-width: 160px;
  text-align: center;
}

.hn-plan-name {
  font-size: 13px;
  font-weight: 500;
  color: #6b7280;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 6px;
}

.hn-plan-price {
  font-size: 22px;
  font-weight: 600;
  color: #111827;
  margin-bottom: 12px;
}

.hn-plan-features {
  list-style: none;
  padding: 0;
  margin: 0;
  font-size: 13px;
  color: #6b7280;
  line-height: 2;
  text-align: left;
}

.hn-code {
  background: #f9fafb;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
  padding: 16px 20px;
  font-size: 13px;
  color: #111827;
  text-align: left;
  display: inline-block;
  margin: 0 auto;
  line-height: 1.7;
  max-width: 560px;
  width: 100%;
  overflow-x: auto;
  font-family: ui-monospace, monospace;
  white-space: pre;
}

.hn-team {
  display: flex;
  justify-content: center;
  gap: 24px;
  flex-wrap: wrap;
}

.hn-member { text-align: center; }

.hn-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: #e0e7ff;
  color: #4338ca;
  font-size: 14px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 8px;
}

.hn-member-name {
  font-size: 14px;
  font-weight: 500;
  color: #111827;
}

.hn-member-role {
  font-size: 12px;
  color: #9ca3af;
  margin-top: 2px;
}

@keyframes hn-fade {
  from { opacity: 0; transform: translateY(4px); }
  to   { opacity: 1; transform: translateY(0); }
}
`;

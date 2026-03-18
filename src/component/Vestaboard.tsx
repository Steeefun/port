import { useState, useEffect, useCallback, useRef } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

export type VestaColor =
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "blue"
  | "violet"
  | "white"
  | null;

export type DisplayMode = "clock" | "message" | "custom";

/**
 * A single character cell: a printable character and an optional color.
 * Pass color alone (char=" ") for a solid colored tile.
 */
export interface VestaboardCell {
  char: string;
  color?: VestaColor;
}

/**
 * One row of the board. Supply either:
 *   - `text` (string, max 22 chars) — each character gets the optional `color`
 *   - `cells` (VestaboardCell[]) — full per-character control
 */
export interface VestaboardLine {
  text?: string;
  cells?: VestaboardCell[];
  color?: VestaColor; // shorthand: tints every cell in this row
}

export interface VestaboardProps {
  /** Initial display mode */
  mode?: DisplayMode;
  /** Lines to show in "message" mode (max 6, 22 chars each) */
  lines?: VestaboardLine[];
  /** Custom async data source — called on mount and every `refreshInterval` ms */
  dataSource?: () => Promise<VestaboardLine[]>;
  /** How often to refresh data (ms). Default: 30000 */
  refreshInterval?: number;
  /** Show the control bar below the board. Default: true */
  showControls?: boolean;
  /** Location label shown in clock mode */
  locationLabel?: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const COLS = 22;
const ROWS = 6;

// All typeable QWERTY ASCII characters (space + printable 33-126), uppercased.
// 69 characters total — covers every key on a standard keyboard.
const CHARSET = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`{|}~";

// Official Vestaboard color tile hex values
const COLOR_STYLES: Record<NonNullable<VestaColor>, React.CSSProperties> = {
  red:    { background: "#ff4500", color: "#ff4500" },
  orange: { background: "#ff8c00", color: "#ff8c00" },
  yellow: { background: "#ffd700", color: "#ffd700" },
  green:  { background: "#00a550", color: "#00a550" },
  blue:   { background: "#0066cc", color: "#0066cc" },
  violet: { background: "#7b2fbe", color: "#7b2fbe" },
  white:  { background: "#f5f5f0", color: "#f5f5f0" },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function centerLine(text: string, width: number): string {
  const t = text.substring(0, width).toUpperCase();
  const pad = Math.floor((width - t.length) / 2);
  return " ".repeat(pad) + t;
}

function padLine(text: string): string {
  return text.toUpperCase().padEnd(COLS).substring(0, COLS);
}

function getClockLines(locationLabel: string): VestaboardLine[] {
  const now = new Date();
  const DAYS = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const h = now.getHours();
  const m = now.getMinutes();
  const s = now.getSeconds();
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 || 12;
  const timeStr = `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")} ${ampm}`;
  const dateStr = `${DAYS[now.getDay()]}  ${MONTHS[now.getMonth()]} ${now.getDate()} ${now.getFullYear()}`;
  return [
    { text: "" },
    { text: centerLine(timeStr, COLS) },
    { text: "" },
    { text: centerLine(dateStr, COLS) },
    { text: "" },
    { text: centerLine(locationLabel, COLS) },
  ];
}

function wrapTextToLines(text: string, color?: VestaColor): VestaboardLine[] {
  const words = text.toUpperCase().split(" ");
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= COLS) {
      current = candidate;
    } else {
      if (current) lines.push(centerLine(current, COLS));
      current = word.substring(0, COLS);
    }
  }
  if (current) lines.push(centerLine(current, COLS));
  const totalPad = Math.max(0, ROWS - lines.length);
  const padTop = Math.floor(totalPad / 2);
  const result: string[] = [
    ...Array(padTop).fill(""),
    ...lines,
    ...Array(ROWS).fill(""),
  ];
  return result.slice(0, ROWS).map((t) => ({ text: t, color }));
}

const COLOR_NAMES = ["red", "orange", "yellow", "green", "blue", "violet", "white"] as const;
const COLOR_TOKEN_RE = /\[(red|orange|yellow|green|blue|violet|white)\]/gi;

/**
 * Truncate a raw input string so that parseMessageToCells produces at most
 * `maxCells` cells. Respects multi-character tokens ([color] and \[ escapes)
 * so they are either included whole or excluded entirely — never split.
 */
function truncateInputToCells(input: string, maxCells: number): string {
  let cells = 0;
  let i = 0;
  while (i < input.length && cells < maxCells) {
    // Check for escape sequence \[ or \]
    if (input[i] === "\\" && (input[i + 1] === "[" || input[i + 1] === "]")) {
      cells += 1;
      i += 2;
      continue;
    }
    // Check for color token [colorname]
    const colorMatch = input.slice(i).match(/^\[(red|orange|yellow|green|blue|violet|white)\]/i);
    if (colorMatch) {
      cells += 1;
      i += colorMatch[0].length;
      continue;
    }
    // Plain character — only count non-space or spaces (spaces are cells too)
    cells += 1;
    i += 1;
  }
  return input.slice(0, i);
}

/**
 * Parse a message string with optional inline color tokens like [red] into
 * a flat array of VestaboardCells. Each [color] token becomes one colored tile.
 * Escape square brackets with a backslash: \[ and \] render as literal [ and ].
 */
function parseMessageToCells(input: string): VestaboardCell[] {
  const cells: VestaboardCell[] = [];
  const OPEN_SENTINEL  = "\x01";
  const CLOSE_SENTINEL = "\x02";
  // Replace \[ and \] with sentinels so they are not matched by COLOR_TOKEN_RE
  const escaped = input
    .replace(/\\\[/g, OPEN_SENTINEL)
    .replace(/\\\]/g, CLOSE_SENTINEL);

  let lastIndex = 0;
  let match: RegExpExecArray | null;
  COLOR_TOKEN_RE.lastIndex = 0;
  while ((match = COLOR_TOKEN_RE.exec(escaped)) !== null) {
    const plain = escaped
      .slice(lastIndex, match.index)
      .replace(new RegExp(OPEN_SENTINEL, "g"), "[")
      .replace(new RegExp(CLOSE_SENTINEL, "g"), "]")
      .toUpperCase();
    for (const ch of plain) cells.push({ char: ch });
    cells.push({ char: " ", color: match[1].toLowerCase() as VestaColor });
    lastIndex = match.index + match[0].length;
  }
  const tail = escaped
    .slice(lastIndex)
    .replace(new RegExp(OPEN_SENTINEL, "g"), "[")
    .replace(new RegExp(CLOSE_SENTINEL, "g"), "]")
    .toUpperCase();
  for (const ch of tail) cells.push({ char: ch });
  return cells;
}

/**
 * Wrap a flat cell array into ROWS x COLS lines with word-wrapping,
 * horizontal centering per row, and vertical centering of the block.
 */
function wrapCellsToLines(cells: VestaboardCell[]): VestaboardLine[] {
  // Split into words on spaces; hard-chunk words longer than COLS.
  // Spaces are NOT kept as words — they are re-inserted when packing rows.
  const words: VestaboardCell[][] = [];
  let word: VestaboardCell[] = [];
  for (const cell of cells) {
    if (cell.char === " " && !cell.color) {
      if (word.length) {
        for (let i = 0; i < word.length; i += COLS) words.push(word.slice(i, i + COLS));
        word = [];
      }
    } else {
      word.push(cell);
    }
  }
  if (word.length) {
    for (let i = 0; i < word.length; i += COLS) words.push(word.slice(i, i + COLS));
  }

  // Greedily pack words into rows, inserting a space between words on the same row.
  const rows: VestaboardCell[][] = [];
  let row: VestaboardCell[] = [];
  for (const w of words) {
    if (row.length === 0) {
      row.push(...w);
    } else if (row.length + 1 + w.length <= COLS) {
      row.push({ char: " " });
      row.push(...w);
    } else {
      rows.push(row);
      row = [...w];
    }
  }
  if (row.length) rows.push(row);

  // Center each row horizontally
  const centeredRows = rows.map((r) => {
    const pad = Math.floor((COLS - r.length) / 2);
    const full = [...Array(pad).fill({ char: " " }), ...r];
    while (full.length < COLS) full.push({ char: " " });
    return full.slice(0, COLS);
  });

  // Vertically center the content block
  const totalPad = Math.max(0, ROWS - centeredRows.length);
  const padTop    = Math.floor(totalPad / 2);
  const padBottom = totalPad - padTop;
  const result: VestaboardCell[][] = [
    ...Array.from({ length: padTop    }, () => Array(COLS).fill({ char: " " })),
    ...centeredRows,
    ...Array.from({ length: padBottom }, () => Array(COLS).fill({ char: " " })),
  ];
  return result.slice(0, ROWS).map((rowCells) => ({ cells: rowCells }));
}

// ─── SplitFlapBit ─────────────────────────────────────────────────────────────

interface BitProps {
  char: string;
  /** Per-cell color. When set, renders a solid color tile instead of a character. */
  color?: VestaColor;
  flipDelay?: number;
  /** Skip charset cycling and flip straight to target. Use for clock/live data. */
  direct?: boolean;
  /** Increment to force a fresh animation cycle even if char hasn't changed. */
  cycleKey?: number;
}

const bitStyle: React.CSSProperties = {
  position: "relative",
  aspectRatio: "0.72",
  perspective: "200px",
};

const bitInnerStyle: React.CSSProperties = {
  width: "100%",
  height: "100%",
  position: "relative",
  transformStyle: "preserve-3d",
};

const bitFaceBase: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  backfaceVisibility: "hidden",
  WebkitBackfaceVisibility: "hidden",
  borderRadius: 3,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontFamily: "'Courier New', Courier, monospace",
  fontWeight: 700,
  fontSize: "clamp(7px, 1.3vw, 13px)",
  userSelect: "none",
  border: "0.5px solid #3a3a3a",
};

const bitFrontDefault: React.CSSProperties = {
  ...bitFaceBase,
  background: "#2a2a2a",
  color: "#e8e0d0",
};

const bitBackDefault: React.CSSProperties = {
  ...bitFaceBase,
  background: "#222",
  color: "#e8e0d0",
  transform: "rotateX(180deg)",
};

const flipKeyframes = `
@keyframes vb-flip {
  0%   { transform: rotateX(0deg); }
  50%  { transform: rotateX(-90deg); }
  100% { transform: rotateX(0deg); }
}
`;

// Colors flashed mid-flip in cycling mode, sampled randomly each flip
const FLIP_COLORS: string[] = [
  "#ff4500", "#ff8c00", "#ffd700", "#00a550", "#0066cc", "#7b2fbe", "#f5f5f0",
];

function SplitFlapBit({ char, color, flipDelay = 0, direct = false, cycleKey = 0 }: BitProps) {
  // Refs track committed state synchronously — never stale
  const committedCharRef  = useRef(char.toUpperCase());
  const committedColorRef = useRef<VestaColor>(color ?? null);
  const desiredCharRef    = useRef(char.toUpperCase());
  const desiredColorRef   = useRef<VestaColor>(color ?? null);
  desiredCharRef.current  = char.toUpperCase();
  desiredColorRef.current = color ?? null;

  // Color tile faces stored in refs so we can set them before triggering
  // a single re-render — avoids React batching the setPending+setFlipping
  // into one frame where the back face never shows the intermediate state.
  const frontColorRef = useRef<VestaColor>(color ?? null);
  const backColorRef  = useRef<VestaColor>(color ?? null);

  // Single render trigger — increment to force a re-render with latest refs
  const [tick, setTick] = useState(0);
  const rerender = () => setTick(t => t + 1);

  const [displayed, setDisplayed] = useState(char.toUpperCase());
  const [isColorTile, setIsColorTile] = useState(color !== null && color !== undefined);
  const [flipping, setFlipping]   = useState(false);
  const [flashColor, setFlashColor] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const delayRef    = useRef<ReturnType<typeof setTimeout>  | null>(null);
  const rafRef      = useRef<number | null>(null);
  const prevCycleKeyRef = useRef(cycleKey);

  const cancelAll = () => {
    if (delayRef.current)    { clearTimeout(delayRef.current);   delayRef.current    = null; }
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    if (rafRef.current)      { cancelAnimationFrame(rafRef.current); rafRef.current  = null; }
    setFlipping(false);
    setFlashColor(null);
  };

  useEffect(() => {
    const targetChar  = char.toUpperCase();
    const targetColor = color ?? null;
    const cycleKeyChanged = cycleKey !== prevCycleKeyRef.current;
    prevCycleKeyRef.current = cycleKey;

    const charSame  = targetChar  === committedCharRef.current;
    const colorSame = targetColor === committedColorRef.current;
    if (!cycleKeyChanged && charSame && colorSame) return;

    // On cycleKey change, reset committed refs so color tiles animate
    // even when their target color hasn't changed.
    if (cycleKeyChanged) {
      committedCharRef.current  = "";
      committedColorRef.current = null;
      frontColorRef.current     = null;
    }

    cancelAll();

    // ── Anything → Color tile ───────────────────────────────────────────────
    // Run a full character cycle first (like any other cell), then flip to
    // the color at the end. This makes color cells animate identically to
    // character cells when switching modes.
    if (targetColor !== null) {
      const doColorFlip = () => {
        // Frame 1: char tile showing last cycled char, back will be color
        frontColorRef.current = null;
        backColorRef.current  = targetColor;
        rerender();
        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          setIsColorTile(true);
          setFlipping(true);
          setTimeout(() => {
            committedColorRef.current = targetColor;
            committedCharRef.current  = targetChar;
            frontColorRef.current     = targetColor;
            backColorRef.current      = targetColor;
            setFlipping(false);
            rerender();
          }, 180);
        });
      };

      // Cycle through chars first, then snap to color
      if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
      let localIdx = Math.max(0, CHARSET.indexOf(committedCharRef.current));
      const MAX_STEPS  = Math.floor(CHARSET.length / 4);
      let step = 0;
      delayRef.current = setTimeout(() => {
        intervalRef.current = setInterval(() => {
          setFlashColor(FLIP_COLORS[Math.floor(Math.random() * FLIP_COLORS.length)]);
          setFlipping(true);
          setTimeout(() => {
            step++;
            localIdx = (localIdx + 1) % CHARSET.length;
            committedCharRef.current = CHARSET[localIdx];
            setDisplayed(CHARSET[localIdx]);
            setFlipping(false);
            setFlashColor(null);
            if (step >= MAX_STEPS && intervalRef.current) {
              clearInterval(intervalRef.current);
              intervalRef.current = null;
              doColorFlip();
            }
          }, 90);
        }, 120);
      }, flipDelay);
      return cancelAll;
    }

    // ── Color tile → Character ───────────────────────────────────────────────
    if (committedColorRef.current !== null || isColorTile) {
      // Frame 1: paint faces (old color on front, dark on back)
      frontColorRef.current = committedColorRef.current;
      backColorRef.current  = null;
      rerender();
      // Frame 2: browser has painted — now start the flip
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = null;
        setFlipping(true);
        // After flip, switch to char render and run char animation
        setTimeout(() => {
          committedColorRef.current = null;
          committedCharRef.current  = " ";
          setIsColorTile(false);
          setDisplayed(" ");
          setFlipping(false);
          // Now animate to the actual target char
          if (cycleKeyChanged) committedCharRef.current = "";
          setTimeout(() => runCycleAfterColorClear(targetChar), 0);
        }, 180);
      });
      return cancelAll;
    }

    // ── Character → Character ───────────────────────────────────────────────
    if (cycleKeyChanged) committedCharRef.current = "";

    if (direct) {
      delayRef.current = setTimeout(() => {
        setFlipping(true);
        setTimeout(() => {
          committedCharRef.current = targetChar;
          setDisplayed(targetChar);
          setFlipping(false);
        }, 90);
      }, flipDelay);
      return cancelAll;
    }

    delayRef.current = setTimeout(() => runCycle(targetChar), flipDelay);
    return cancelAll;
  }, [char, color, cycleKey]);

  const runCycle = (target: string) => {
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    const targetIdx    = Math.max(0, CHARSET.indexOf(target));
    let localIdx       = Math.max(0, CHARSET.indexOf(committedCharRef.current));
    const naturalSteps = ((targetIdx - localIdx) + CHARSET.length) % CHARSET.length;
    if (naturalSteps === 0) { committedCharRef.current = target; setDisplayed(target); return; }
    const MAX_STEPS  = Math.floor(CHARSET.length / 4);
    const totalSteps = Math.min(naturalSteps, MAX_STEPS);
    if (naturalSteps > MAX_STEPS) {
      localIdx = ((targetIdx - MAX_STEPS) + CHARSET.length) % CHARSET.length;
      committedCharRef.current = CHARSET[localIdx];
      setDisplayed(CHARSET[localIdx]);
    }
    let step = 0;
    intervalRef.current = setInterval(() => {
      setFlashColor(FLIP_COLORS[Math.floor(Math.random() * FLIP_COLORS.length)]);
      setFlipping(true);
      setTimeout(() => {
        step++;
        localIdx = (localIdx + 1) % CHARSET.length;
        committedCharRef.current = CHARSET[localIdx];
        setDisplayed(CHARSET[localIdx]);
        setFlipping(false);
        setFlashColor(null);
        if (step >= totalSteps && intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
          const lChar  = desiredCharRef.current;
          const lColor = desiredColorRef.current;
          if (lColor !== null) {
            frontColorRef.current = committedColorRef.current;
            backColorRef.current  = lColor;
            committedColorRef.current = lColor;
            setIsColorTile(true);
            rerender();
          } else if (committedCharRef.current !== lChar) {
            runCycle(lChar);
          }
        }
      }, 90);
    }, 120);
  };

  // Alias so color→char path can call runCycle after the color flip clears
  const runCycleAfterColorClear = runCycle;

  // ── Render ────────────────────────────────────────────────────────────────

  if (isColorTile || (flipping && frontColorRef.current !== null)) {
    const frontBg = frontColorRef.current ? (COLOR_STYLES[frontColorRef.current].background as string) : "#2a2a2a";
    const backBg  = backColorRef.current  ? (COLOR_STYLES[backColorRef.current].background  as string) : "#2a2a2a";
    const tileInner: React.CSSProperties = {
      ...bitInnerStyle,
      animation: flipping ? `vb-flip 0.18s ease-in-out` : undefined,
    };
    const tileFront: React.CSSProperties = { ...bitFaceBase, background: frontBg, border: "0.5px solid #3a3a3a" };
    const tileBack:  React.CSSProperties = { ...bitFaceBase, background: backBg,  border: "0.5px solid #3a3a3a", transform: "rotateX(180deg)" };
    return (
      <div style={bitStyle}>
        <div style={tileInner}>
          <div style={tileFront} />
          <div style={tileBack} />
        </div>
      </div>
    );
  }

  const frontStyle: React.CSSProperties = {
    ...bitFrontDefault,
    ...(flipping && flashColor ? { background: flashColor, color: flashColor } : {}),
  };
  const backStyle: React.CSSProperties = {
    ...bitBackDefault,
    ...(flipping && flashColor ? { background: flashColor, color: flashColor } : {}),
  };
  const innerStyle: React.CSSProperties = {
    ...bitInnerStyle,
    animation: flipping ? `vb-flip 0.18s ease-in-out` : undefined,
  };

  return (
    <div style={bitStyle}>
      <div style={innerStyle}>
        <div style={frontStyle}>{displayed === " " ? "\u00A0" : displayed}</div>
        <div style={backStyle}>{char === " " ? "\u00A0" : char}</div>
      </div>
    </div>
  );
}

// ─── Vestaboard ───────────────────────────────────────────────────────────────

export default function Vestaboard({
  mode: initialMode = "clock",
  lines: propLines,
  dataSource,
  refreshInterval = 30000,
  showControls = true,
  locationLabel = "YOUR LOCATION",
}: VestaboardProps) {
  const [mode, setMode] = useState<DisplayMode>(initialMode);
  const [grid, setGrid] = useState<VestaboardCell[][]>(
    Array.from({ length: ROWS }, () => Array(COLS).fill({ char: " ", color: null }))
  );
  // Per-cell cycle keys and flip delays — only changed cells get a new key/delay
  const [cycleKeys, setCycleKeys] = useState<number[][]>(() =>
    Array.from({ length: ROWS }, () => Array(COLS).fill(0))
  );
  const [flipDelays, setFlipDelays] = useState<number[][]>(() =>
    Array.from({ length: ROWS }, () => Array(COLS).fill(0))
  );
  const prevGridRef = useRef<VestaboardCell[][]>(
    Array.from({ length: ROWS }, () => Array(COLS).fill({ char: " ", color: null }))
  );
  const [customText, setCustomText] = useState("");
  const [status, setStatus] = useState("Live clock mode");
  const [directFlip, setDirectFlip] = useState(initialMode === "clock");
  const clockRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const dataRef  = useRef<ReturnType<typeof setInterval> | null>(null);

  // Normalise any line format into a flat array of VestaboardCells
  const normaliseLines = useCallback((lines: VestaboardLine[]): VestaboardCell[][] => {
    return Array.from({ length: ROWS }, (_, i) => {
      const line = lines[i];
      if (!line) return Array(COLS).fill({ char: " ", color: null });
      if (line.cells) {
        const row = line.cells.slice(0, COLS);
        while (row.length < COLS) row.push({ char: " ", color: null });
        return row;
      }
      const text = padLine(line.text ?? "");
      return text.split("").map((char) => ({ char, color: line.color ?? null }));
    });
  }, []);

  const applyLines = useCallback((lines: VestaboardLine[]) => {
    const newGrid = normaliseLines(lines);
    const oldGrid = prevGridRef.current;
    prevGridRef.current = newGrid;
    setGrid(newGrid);
    // Only bump cycleKey for cells that actually changed — prevents clock
    // from re-animating every cell every second when most chars are the same.
    setCycleKeys(keys => keys.map((row, r) =>
      row.map((k, c) => {
        const prev = oldGrid[r]?.[c];
        const next = newGrid[r]?.[c];
        return (prev?.char !== next?.char || prev?.color !== next?.color) ? k + 1 : k;
      })
    ));
  }, [normaliseLines]);

  const startClock = useCallback(() => {
    if (clockRef.current) clearInterval(clockRef.current);
    setDirectFlip(true);
    applyLines(getClockLines(locationLabel));
    clockRef.current = setInterval(() => {
      applyLines(getClockLines(locationLabel));
    }, 1000);
    setStatus("Live clock mode");
  }, [applyLines, locationLabel]);

  const startDataSource = useCallback(async () => {
    if (!dataSource) return;
    if (dataRef.current) clearInterval(dataRef.current);
    setDirectFlip(true);
    setStatus("Fetching data...");
    try {
      const lines = await dataSource();
      applyLines(lines);
      setStatus("Live data feed");
    } catch (e) {
      setStatus(`Data fetch failed: ${e instanceof Error ? e.message : String(e)}`);
    }
    dataRef.current = setInterval(async () => {
      try {
        const lines = await dataSource();
        applyLines(lines);
      } catch {}
    }, refreshInterval);
  }, [dataSource, applyLines, refreshInterval]);

  useEffect(() => {
    if (clockRef.current) clearInterval(clockRef.current);
    if (dataRef.current)  clearInterval(dataRef.current);

    if (mode === "clock") {
      startClock();
    } else if (mode === "message" && propLines) {
      setDirectFlip(false);
      applyLines(propLines.map(line =>
        line.text !== undefined
          ? { ...line, text: centerLine(line.text, COLS) }
          : line
      ));
      setStatus(`${propLines.length} lines`);
    } else if (mode === "custom") {
      startDataSource();
    }

    return () => {
      if (clockRef.current) clearInterval(clockRef.current);
      if (dataRef.current)  clearInterval(dataRef.current);
    };
  }, [mode]);

  const handleCustomInput = (val: string) => {
    // We need to find the longest prefix of `val` whose wrapped grid fits
    // within ROWS * COLS cells. We can't simply count raw parsed cells because
    // spaces are collapsed and re-inserted by wrapCellsToLines, so raw cell
    // count doesn't match board cell count.
    //
    // Strategy: binary search on truncateInputToCells limit to find the largest
    // N where the wrapped grid is not overfull, then clamp to that.
    const MAX_CELLS = ROWS * COLS;

    // Count how many rows the content actually needs (ignoring padding).
    // A board is full when content requires more than ROWS rows.
    const countContentRows = (cells: VestaboardCell[]): number => {
      const words: VestaboardCell[][] = [];
      let word: VestaboardCell[] = [];
      for (const cell of cells) {
        if (cell.char === " " && !cell.color) {
          if (word.length) { for (let i = 0; i < word.length; i += COLS) words.push(word.slice(i, i + COLS)); word = []; }
        } else word.push(cell);
      }
      if (word.length) for (let i = 0; i < word.length; i += COLS) words.push(word.slice(i, i + COLS));
      let rows = 0, rowLen = 0;
      for (const w of words) {
        if (rowLen === 0) { rowLen = w.length; rows++; }
        else if (rowLen + 1 + w.length <= COLS) { rowLen += 1 + w.length; }
        else { rows++; rowLen = w.length; }
      }
      return rows;
    };

    // Quick check: does the full input fit within ROWS content rows?
    const fullParsed = parseMessageToCells(val || " ");
    let truncated: string;
    if (countContentRows(fullParsed) <= ROWS) {
      truncated = val;
    } else {
      // Binary search for the largest token-safe prefix that wraps into <= ROWS rows
      let lo = 0, hi = fullParsed.length;
      while (lo < hi) {
        const mid = Math.floor((lo + hi + 1) / 2);
        const candidate = truncateInputToCells(val, mid);
        const rows = countContentRows(parseMessageToCells(candidate));
        if (rows <= ROWS) lo = mid;
        else hi = mid - 1;
      }
      truncated = truncateInputToCells(val, lo);
    }

    // Block trailing spaces when the board is full. A space at the end of a
    // full board can never become visible content — it only gets stripped by
    // the word-wrapper — so reject it to prevent the illusion of extra input.
    if (
      countContentRows(parseMessageToCells(truncated)) >= ROWS &&
      truncated.length > customText.length &&
      /\s$/.test(truncated)
    ) return;

    const parsed    = parseMessageToCells(truncated || " ");
    const lines     = wrapCellsToLines(parsed);
    // Count non-space cells for the status display
    let cellCount = 0;
    for (const line of lines) for (const cell of (line.cells ?? [])) if (cell.char !== " " || cell.color) cellCount++;

    setDirectFlip(false);
    setCustomText(truncated);
    applyLines(lines);
    setStatus(`${cellCount} / ${MAX_CELLS} cells`);
    // Diff the new grid against the previous one — only changed cells get a
    // new cycleKey and a fresh random delay, everything else stays put.
    setGrid(newGrid => {
      setCycleKeys(keys => keys.map((row, r) =>
        row.map((k, c) => {
          const prev = prevGridRef.current[r]?.[c];
          const next = newGrid[r]?.[c];
          return (prev?.char !== next?.char || prev?.color !== next?.color) ? k + 1 : k;
        })
      ));
      setFlipDelays(delays => delays.map((row, r) =>
        row.map((d, c) => {
          const prev = prevGridRef.current[r]?.[c];
          const next = newGrid[r]?.[c];
          return (prev?.char !== next?.char || prev?.color !== next?.color)
            ? Math.floor(Math.random() * 300)
            : d;
        })
      ));
      prevGridRef.current = newGrid;
      return newGrid;
    });
  };

  // ─── Styles ───────────────────────────────────────────────────────────────

  const wrapStyle: React.CSSProperties = {
    background: "#1a1a1a",
    borderRadius: 12,
    padding: "20px 24px",
    fontFamily: "'Courier New', Courier, monospace",
    display: "inline-block",
    width: "100%",
    boxSizing: "border-box",
  };

  const boardStyle: React.CSSProperties = {
    display: "grid",
    gridTemplateRows: `repeat(${ROWS}, 1fr)`,
    gap: 4,
  };

  const rowStyle: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: `repeat(${COLS}, 1fr)`,
    gap: 3,
  };

  const separatorStyle: React.CSSProperties = {
    height: 2,
    background: "#111",
    margin: "12px 0 0",
    borderRadius: 1,
  };

  const controlsStyle: React.CSSProperties = {
    display: "flex",
    gap: 8,
    marginTop: 10,
    flexWrap: "wrap" as const,
    alignItems: "center",
  };

  const btnBase: React.CSSProperties = {
    fontSize: 12,
    padding: "6px 14px",
    cursor: "pointer",
    borderRadius: 6,
    border: "0.5px solid #555",
    background: "#2a2a2a",
    color: "#ccc",
    fontFamily: "inherit",
    transition: "background 0.15s",
  };

  const btnActive: React.CSSProperties = {
    ...btnBase,
    background: "#555",
    color: "#fff",
  };

  const inputStyle: React.CSSProperties = {
    flex: 1,
    minWidth: 120,
    fontSize: 12,
    padding: "6px 10px",
    borderRadius: 6,
    border: "0.5px solid #555",
    background: "#1e1e1e",
    color: "#ccc",
    fontFamily: "inherit",
    outline: "none",
  };

  const statusStyle: React.CSSProperties = {
    fontSize: 11,
    color: "#555",
    marginTop: 8,
    fontFamily: "inherit",
  };

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <>
      <style>{flipKeyframes}</style>
      <div style={wrapStyle}>
        <div style={boardStyle}>
          {grid.map((row, r) => (
            <div key={r} style={rowStyle}>
              {row.map((cell, c) => (
                <SplitFlapBit
                  key={c}
                  char={cell.char}
                  color={cell.color ?? null}
                  flipDelay={flipDelays[r]?.[c] ?? 0}
                  direct={directFlip}
                  cycleKey={cycleKeys[r]?.[c] ?? 0}
                />
              ))}
            </div>
          ))}
        </div>

        {showControls && (
          <>
            <div style={separatorStyle} />
            <div style={controlsStyle}>
              <button style={mode === "clock" ? btnActive : btnBase} onClick={() => setMode("clock")}>
                Clock
              </button>
              <button style={mode === "message" ? btnActive : btnBase} onClick={() => setMode("message")}>
                Message
              </button>
              {dataSource && (
                <button style={mode === "custom" ? btnActive : btnBase} onClick={() => setMode("custom")}>
                  Live data
                </button>
              )}
              <input
                type="text"
                placeholder="Type a message... use [red] for color tiles, \[ for literal ["
                value={customText}
                style={inputStyle}
                onChange={(e) => {
                  setMode("message");
                  handleCustomInput(e.target.value);
                }}
              />
            </div>
            <div style={statusStyle}>{status} &nbsp;|&nbsp; colors: [red] [orange] [yellow] [green] [blue] [violet] [white] &nbsp;|&nbsp; escape: \[</div>
          </>
        )}
      </div>
    </>
  );
}

// ─── Example data sources ─────────────────────────────────────────────────────

/**
 * Fetches current weather from Open-Meteo (no API key required).
 */
export async function weatherDataSource(
  lat: number,
  lon: number,
  locationName: string
): Promise<VestaboardLine[]> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code&temperature_unit=fahrenheit&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(data.reason ?? "Open-Meteo error");
  const temp = Math.round(data.current?.temperature_2m ?? data.current_weather?.temperature ?? 0);
  const WMO: Record<number, string> = {
    0: "CLEAR SKY",
    1: "MAINLY CLEAR", 2: "PARTLY CLOUDY", 3: "OVERCAST",
    45: "FOGGY", 48: "ICING FOG",
    51: "LIGHT DRIZZLE", 53: "DRIZZLE", 55: "HEAVY DRIZZLE",
    61: "LIGHT RAIN", 63: "RAIN", 65: "HEAVY RAIN",
    71: "LIGHT SNOW", 73: "SNOW", 75: "HEAVY SNOW",
    77: "SNOW GRAINS",
    80: "LIGHT SHOWERS", 81: "SHOWERS", 82: "HEAVY SHOWERS",
    85: "SNOW SHOWERS", 86: "HEAVY SNOW SHOWERS",
    95: "THUNDERSTORM",
    96: "THUNDERSTORM W/ HAIL", 99: "THUNDERSTORM W/ HAIL",
  };
  const code = (data.current?.weather_code ?? data.current_weather?.weathercode ?? 0) as number;
  const condition = WMO[code] ?? `CODE ${code}`;
  const loc = locationName.toUpperCase().substring(0, COLS);
  const weather = `${temp}F  ${condition}`.substring(0, COLS);
  return [
    { text: "" },
    { text: centerLine(loc, COLS) },
    { text: "" },
    { text: centerLine(weather, COLS) },
    { text: "" },
    { text: "" },
  ];
}

/**
 * Fetches live overhead flights from OpenSky Network (no API key required).
 *
 * Queries a bounding box around the given lat/lon and displays the closest
 * aircraft: callsign, origin country, altitude, and velocity.
 *
 * Refresh recommendation: no faster than every 2–3 minutes for anonymous
 * access (400 credits/day limit). Use 120000–180000 ms for refreshInterval.
 *
 * @param lat      Center latitude of the bounding box
 * @param lon      Center longitude of the bounding box
 * @param rangeKm  Radius in km to search (default: 150)
 */
export async function openSkyDataSource(
  lat: number,
  lon: number,
  rangeKm = 150
): Promise<VestaboardLine[]> {
  // Convert km radius to approximate degree offset
  const deg = rangeKm / 111;
  const lamin = (lat - deg).toFixed(4);
  const lamax = (lat + deg).toFixed(4);
  const lomin = (lon - deg).toFixed(4);
  const lomax = (lon + deg).toFixed(4);

  const url = `https://opensky-network.org/api/states/all?lamin=${lamin}&lomin=${lomin}&lamax=${lamax}&lomax=${lomax}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`OpenSky HTTP ${res.status}`);
  const data = await res.json();

  // OpenSky state vector indices:
  // [0] icao24, [1] callsign, [2] origin_country, [3] time_position,
  // [4] last_contact, [5] longitude, [6] latitude, [7] baro_altitude,
  // [8] on_ground, [9] velocity, [10] true_track (heading), ...
  const states: (string | number | boolean | null)[][] = data.states ?? [];

  // Filter airborne only, then sort by most recently updated
  const airborne = states.filter((s) => s[8] === false && s[6] != null && s[5] != null);

  if (airborne.length === 0) {
    return [
      { text: "" },
      { text: centerLine("NO TRAFFIC NEARBY", COLS) },
      { text: "" },
      { text: centerLine("SKIES ARE CLEAR", COLS) },
      { text: "" },
      { text: "" },
    ];
  }

  // Pick the aircraft closest to the center point
  function distDeg(s: (string | number | boolean | null)[]) {
    const dLat = (s[6] as number) - lat;
    const dLon = (s[5] as number) - lon;
    return Math.sqrt(dLat * dLat + dLon * dLon);
  }
  airborne.sort((a, b) => distDeg(a) - distDeg(b));
  const ac = airborne[0];

  const callsign = ((ac[1] as string) ?? "").trim().toUpperCase() || "UNKNOWN";
  const country  = ((ac[2] as string) ?? "").trim().toUpperCase() || "UNKNOWN";
  const altM     = ac[7] as number | null;
  const altFt    = altM != null ? Math.round(altM * 3.28084) : null;
  const velMs    = ac[9] as number | null;
  const velKts   = velMs != null ? Math.round(velMs * 1.94384) : null;

  const altStr = altFt != null ? `${altFt.toLocaleString()}FT` : "ALT N/A";
  const velStr = velKts != null ? `${velKts}KTS` : "SPD N/A";
  const countStr  = country.substring(0, COLS);
  const flightStr = `${callsign}  ${altStr}`.substring(0, COLS);
  const spdStr    = velStr.substring(0, COLS);

  // Show count of total traffic in the box as a subtle footer
  const totalStr = `${airborne.length} AIRCRAFT NEARBY`.substring(0, COLS);

  return [
    { text: centerLine("OVERHEAD TRAFFIC", COLS), color: "yellow" },
    { text: "" },
    { text: centerLine(flightStr, COLS) },
    { text: centerLine(countStr, COLS) },
    { text: centerLine(spdStr, COLS) },
    { text: centerLine(totalStr, COLS) },
  ];
}

/**
 * Rotates through a static list of messages, one per refresh cycle.
 */
export function rotatingMessagesSource(messages: string[]): () => Promise<VestaboardLine[]> {
  let idx = 0;
  return async () => {
    const msg = messages[idx % messages.length];
    idx++;
    return wrapTextToLines(msg);
  };
}

// ─── Usage example ────────────────────────────────────────────────────────────
//
// Basic clock:
//   <Vestaboard locationLabel="NEW YORK NY" />
//
// Static message:
//   <Vestaboard
//     mode="message"
//     lines={[{ text: "HELLO WORLD" }, { text: "WELCOME" }]}
//   />
//
// Live weather feed:
//   <Vestaboard
//     mode="custom"
//     dataSource={() => weatherDataSource(40.7128, -74.0060, "NEW YORK NY")}
//     refreshInterval={60000}
//     locationLabel="NEW YORK NY"
//   />
//
// Live overhead flight traffic (OpenSky, no key required):
//   <Vestaboard
//     mode="custom"
//     dataSource={() => openSkyDataSource(40.7128, -74.0060, 150)}
//     refreshInterval={120000}
//     locationLabel="NEW YORK NY"
//   />
//
// Color tiles via cells API (each cell is either a character OR a solid color tile):
//   <Vestaboard
//     mode="message"
//     lines={[
//       { text: "HELLO WORLD" },
//       { cells: [
//         { char: " " }, { char: " " }, { char: " " },
//         { char: " ", color: "red" },
//         { char: " ", color: "orange" },
//         { char: " ", color: "yellow" },
//         { char: " ", color: "green" },
//         { char: " ", color: "blue" },
//         { char: " ", color: "violet" },
//         { char: " ", color: "white" },
//       ]},
//     ]}
//   />
//
// Note: a cell with a color set renders as a solid color tile — the char
// value is ignored. To show a character, leave color unset (or null).

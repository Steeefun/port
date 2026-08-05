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
  /** Default lines to display when switching to message mode (e.g. from clock or live data).
   *  Enqueued on every switch to message. If customText is present it takes priority. */
  messageLines?: VestaboardLine[];
  /** Custom async data source — called on mount and every `refreshInterval` ms */
  dataSource?: () => Promise<VestaboardLine[]>;
  /** How often to refresh data (ms). Default: 30000 */
  refreshInterval?: number;
  /** Show the control bar below the board. Default: true */
  showControls?: boolean;
  /** Location label shown in clock mode */
  locationLabel?: string;
  /**
   * IANA timezone string for clock mode (e.g. "America/New_York", "Europe/London").
   * Defaults to the browser's local timezone when omitted.
   */
  timezone?: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const COLS = 22;
const ROWS = 6;

// All typeable QWERTY ASCII characters (space + printable 33-126), uppercased.
// 69 characters total — covers every key on a standard keyboard.
const CHARSET = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`{|}~";

// Vestaboard color tile values at 50% saturation
const COLOR_STYLES: Record<NonNullable<VestaColor>, React.CSSProperties> = {
  red:    { background: "#bf6240", color: "#bf6240" },
  orange: { background: "#bf8640", color: "#bf8640" },
  yellow: { background: "#bfab40", color: "#bfab40" },
  green:  { background: "#297c51", color: "#297c51" },
  blue:   { background: "#336699", color: "#336699" },
  violet: { background: "#79539a", color: "#79539a" },
  white:  { background: "#f4f4f1", color: "#f4f4f1" },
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

function getClockLines(locationLabel: string, timezone?: string): VestaboardLine[] {
  const now = new Date();
  // Resolve parts in the requested timezone (falls back to browser local when omitted)
  const tz = timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
    hour12: true,
  }).formatToParts(now);
  const get = (type: string) => parts.find(p => p.type === type)?.value ?? "";
  const h12raw = get("hour");
  const h12    = String(parseInt(h12raw, 10)).padStart(2, "0");
  const m      = get("minute");
  const s      = get("second");
  const ampm   = get("dayPeriod").toUpperCase();
  const timeStr = `${h12}:${m}:${s} ${ampm}`;
  const weekday = get("weekday").toUpperCase();
  const month   = get("month").toUpperCase();
  const day     = get("day");
  const year    = get("year");
  const dateStr = `${weekday}  ${month} ${day} ${year}`;
  return [
    { text: "" },
    { text: centerLine(timeStr, COLS) },
    { text: "" },
    { text: centerLine(dateStr, COLS) },
    { text: "" },
    { text: centerLine(locationLabel, COLS) },
  ];
}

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

// ─── Board queue ─────────────────────────────────────────────────────────────
// Pending animations are stored here. At most one "typing" and one "data"
// item exist at a time — new arrivals of the same kind replace the old one.

type QueueItemKind = "typing" | "data";

interface QueueItem {
  kind: QueueItemKind;
  lines: VestaboardLine[];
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
  /** Font size for the character. Computed from measured cell width by Vestaboard. */
  fontSize?: string;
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
  fontFamily: "'Share Tech Mono', 'Courier New', monospace",
  fontWeight: 400,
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
@import url('https://fonts.googleapis.com/css2?family=Share+Tech+Mono&display=swap');
@keyframes vb-flip {
  0%   { transform: rotateX(0deg); }
  50%  { transform: rotateX(-90deg); }
  100% { transform: rotateX(0deg); }
}
`;

// ─── Flap sound engine ────────────────────────────────────────────────────────
// Synthesises a mechanical click using Web Audio API — no audio files needed.
// AudioContext is created lazily on first user interaction to satisfy browser
// autoplay policy. Singleton across all SplitFlapBit instances.

let _audioCtx: AudioContext | null = null;
let _soundEnabled = false;

function getAudioCtx(): AudioContext | null {
  if (!_soundEnabled) return null;
  if (!_audioCtx) {
    try { _audioCtx = new AudioContext(); } catch { return null; }
  }
  if (_audioCtx.state === "suspended") {
    _audioCtx.resume().catch(() => {});
  }
  return _audioCtx;
}

/** Play a single flap click. Volume 0–1, default 0.18 (subtle). */
function playFlapClick(volume = 0.09) {
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;

  // White noise burst — the mechanical "thwack"
  const bufLen = Math.floor(ctx.sampleRate * 0.04); // 40 ms
  const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;

  const noise = ctx.createBufferSource();
  noise.buffer = buf;

  // Band-pass filter centres the click in the "plastic flap" frequency range
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 1800;
  filter.Q.value = 0.8;

  // Short exponential decay envelope
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.05);
}

/** Toggle sound on/off globally. Returns the new state. */
export function toggleFlapSound(enabled?: boolean): boolean {
  _soundEnabled = enabled !== undefined ? enabled : !_soundEnabled;
  return _soundEnabled;
}

// Colors flashed mid-flip in cycling mode, sampled randomly each flip
const FLIP_COLORS: string[] = [
  "#bf6240", "#bf8640", "#bfab40", "#297c51", "#336699", "#79539a", "#f4f4f1",
];

function SplitFlapBit({ char, color, flipDelay = 0, direct = false, cycleKey = 0, fontSize = 'clamp(7px, 1.3vw, 13px)' }: BitProps) {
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
  const [_tick,setTick] = useState(0);
  const rerender = () => setTick(t => t + 1);

  const [displayed, setDisplayedState] = useState(char.toUpperCase());
  // Track the last visually rendered char so cancelAll can snap to it correctly
  // even after committedCharRef has been reset to "".
  const snapCharRef = useRef(char.toUpperCase());
  const setDisplayed = (ch: string) => {
    snapCharRef.current = ch;
    setDisplayedState(ch);
  };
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
    // Snap display to last visually shown char so no mid-cycle char is left frozen.
    // Use snapCharRef not committedCharRef — committed may already be reset to "".
    setDisplayed(snapCharRef.current || " ");
    if (committedColorRef.current === null) setIsColorTile(false);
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
          playFlapClick();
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
        playFlapClick();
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
    const targetIdx = Math.max(0, CHARSET.indexOf(target));
    // If committedCharRef is "" the cell was just reset for a fresh animation
    // (cycleKey bumped). Treat it as mid-charset so space targets still get a
    // visible cycle rather than an instant skip to invisible.
    const fromChar = committedCharRef.current === ""
      ? CHARSET[Math.floor(CHARSET.length / 2)]
      : committedCharRef.current;
    if (committedCharRef.current === "") {
      committedCharRef.current = fromChar;
      setDisplayed(fromChar);
    }
    let localIdx = Math.max(0, CHARSET.indexOf(fromChar));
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
      playFlapClick();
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
    const tileFront: React.CSSProperties = { ...bitFaceBase, fontSize, background: frontBg, border: "0.5px solid #3a3a3a" };
    const tileBack:  React.CSSProperties = { ...bitFaceBase, fontSize, background: backBg,  border: "0.5px solid #3a3a3a", transform: "rotateX(180deg)" };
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
    fontSize,
    ...(flipping && flashColor ? { background: flashColor, color: flashColor } : {}),
  };
  const backStyle: React.CSSProperties = {
    ...bitBackDefault,
    fontSize,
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
  messageLines,
  dataSource,
  refreshInterval = 30000,
  showControls = true,
  locationLabel = "YOUR LOCATION",
  timezone,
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
  const [muted, setMuted] = useState(true);
  const boardRef  = useRef<HTMLDivElement>(null);
  const [fontSize, setFontSize] = useState("clamp(7px, 1.3vw, 13px)");

  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const compute = () => {
      const cellW = (el.clientWidth - 3 * (COLS - 1)) / COLS;
      const cellH = cellW / 0.72;
      const size  = Math.round(cellH * 0.55);
      setFontSize(`${Math.max(6, Math.min(size, 32))}px`);
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ── Queue refs ────────────────────────────────────────────────────────────
  // At most one "typing" and one "data" item in the queue at a time.
  // New arrivals of the same kind replace the previous pending item.
  const queueRef        = useRef<QueueItem[]>([]);
  const animBusyRef     = useRef(false);
  const animDoneAtRef   = useRef<number>(0);       // timestamp when current anim is expected done
  const lastActivityRef = useRef<number>(Date.now()); // timestamp of last user input
  const pollRef         = useRef<ReturnType<typeof setInterval> | null>(null);
  const typingDebounce  = useRef<ReturnType<typeof setTimeout> | null>(null);
  const IDLE_MS         = 1000;
  const POLL_MS         = 100;   // how often to check if we can dequeue

  const handleMuteToggle = () => {
    const next = toggleFlapSound();
    setMuted(!next);
  };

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

  const applyLines = useCallback((lines: VestaboardLine[], direct = false, stagger = false) => {
    const newGrid = normaliseLines(lines);
    const oldGrid = prevGridRef.current;
    prevGridRef.current = newGrid;
    setDirectFlip(direct);
    setGrid(newGrid);
    setCycleKeys(keys => keys.map((row, r) =>
      row.map((k, c) => {
        const prev = oldGrid[r]?.[c];
        const next = newGrid[r]?.[c];
        return (prev?.char !== next?.char || prev?.color !== next?.color) ? k + 1 : k;
      })
    ));
    // Stagger by row: each row starts ROW_STAGGER_MS later than the previous.
    // This spreads the JS timer load so all 132 intervals don't fire simultaneously,
    // and gives the board a natural top-to-bottom fill that matches real split-flap boards.
    const ROW_STAGGER_MS = stagger ? 80 : 0;
    setFlipDelays(Array.from({ length: ROWS }, (_, r) =>
      Array(COLS).fill(r * ROW_STAGGER_MS)
    ));
  }, [normaliseLines]);

  // Compute exact animation duration for a grid update.
  const computeAnimDuration = useCallback((lines: VestaboardLine[]): number => {
    const INTERVAL  = 120;
    const SETTLE    = 90;
    const COLOR_MS  = 180;
    const MAX_STEPS = Math.floor(CHARSET.length / 4);
    const newGrid   = normaliseLines(lines);
    const oldGrid   = prevGridRef.current;
    let hasChanges = false;
    let hasColor   = false;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const prev = oldGrid[r]?.[c];
        const next = newGrid[r]?.[c];
        if (prev?.char === next?.char && prev?.color === next?.color) continue;
        hasChanges = true;
        if (next?.color !== null && next?.color !== undefined) hasColor = true;
      }
    }
    if (!hasChanges) return 200;
    // Add (ROWS-1)*ROW_STAGGER_MS for the last row's delayed start
    const ROW_STAGGER_MS = 80;
    return (ROWS - 1) * ROW_STAGGER_MS + MAX_STEPS * INTERVAL + SETTLE + (hasColor ? COLOR_MS : 0) + 400;
  }, [normaliseLines]);

  // enqueue: add or replace an item of the given kind in the queue,
  // then mark user activity so the idle window resets.
  const enqueue = useCallback((kind: QueueItemKind, lines: VestaboardLine[]) => {
    const existing = queueRef.current.findIndex(i => i.kind === kind);
    if (existing >= 0) queueRef.current.splice(existing, 1);
    queueRef.current.push({ kind, lines });
    // Only reset the idle timer for user-driven typing — data source updates
    // should not be held back by the inactivity check.
    if (kind === "typing") lastActivityRef.current = Date.now();
  }, []);

  // Start a polling interval on mount that processes the queue.
  // Checks every POLL_MS whether conditions are met to dequeue:
  //   1. No animation currently running (animBusyRef false)
  //   2. At least IDLE_MS has passed since last user activity
  useEffect(() => {
    pollRef.current = setInterval(() => {
      if (queueRef.current.length === 0) return;
      if (animBusyRef.current) {
        // Release busy flag if anim timer has expired
        if (Date.now() >= animDoneAtRef.current) {
          animBusyRef.current = false;
        } else {
          return;
        }
      }
      // For typing items, enforce idle window so fast typing doesn't flood the board.
      // For data items, skip the idle check — they should display as soon as board is free.
      const hasData   = queueRef.current.some(i => i.kind === "data");
      const idleReady = Date.now() - lastActivityRef.current >= IDLE_MS;
      if (!hasData && !idleReady) return;

      // Prefer data items when they're ready; otherwise take typing if idle
      const idx = hasData
        ? queueRef.current.findIndex(i => i.kind === "data")
        : queueRef.current.findIndex(i => i.kind === "typing");
      const item = idx >= 0
        ? queueRef.current.splice(idx, 1)[0]
        : queueRef.current.shift();
      if (!item) return;

      const duration = computeAnimDuration(item.lines);
      animBusyRef.current  = true;
      animDoneAtRef.current = Date.now() + duration;
      applyLines(item.lines, false, true);
    }, POLL_MS);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [applyLines, computeAnimDuration]);

  // When true the clock tick is suppressed so live data can display uninterrupted.
  const clockPausedRef   = useRef(false);
  const clockResumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Cache the most recently fetched data lines so clicking "Live data" can replay them
  const lastDataRef = useRef<VestaboardLine[] | null>(null);

  const startClock = useCallback(() => {
    if (clockRef.current) clearInterval(clockRef.current);
    clockPausedRef.current = false;
    applyLines(getClockLines(locationLabel, timezone), true);
    clockRef.current = setInterval(() => {
      if (clockPausedRef.current) return; // suppressed while live data is showing
      // Mark busy briefly so the queue poller doesn't fire mid-clock-tick
      animBusyRef.current = true;
      animDoneAtRef.current = Date.now() + 200;
      applyLines(getClockLines(locationLabel, timezone), true);
    }, 1000);
    setStatus("Live clock mode");
  }, [applyLines, locationLabel, timezone]);



  // Mode effect: manages clock and display mode only.
  // Data source interval is managed separately so it runs regardless of mode.
  useEffect(() => {
    if (clockRef.current) clearInterval(clockRef.current);

    if (mode === "clock") {
      startClock();
    } else if (mode === "message") {
      // Priority: customText > messageLines > propLines
      if (customText) {
        const { lines: evalLines, cellCount } = evaluateInput(customText);
        setStatus(`${cellCount} / ${ROWS * COLS} cells`);
        enqueue("typing", evalLines);
      } else if (messageLines) {
        enqueue("typing", messageLines.map(line =>
          line.text !== undefined ? { ...line, text: centerLine(line.text, COLS) } : line
        ));
        setStatus("Message");
      } else if (propLines) {
        enqueue("typing", propLines.map(line =>
          line.text !== undefined ? { ...line, text: centerLine(line.text, COLS) } : line
        ));
        setStatus(`${propLines.length} lines`);
      }
    } else if (mode === "custom") {
      // Immediately replay the last fetched data if available
      if (lastDataRef.current) {
        enqueue("data", lastDataRef.current);
        setStatus("Live data feed");
      }
    }
    // Data source interval is always running independently of mode

    return () => {
      if (clockRef.current) clearInterval(clockRef.current);
    };
  }, [mode]);

  // Data source effect: always runs when a dataSource is provided, independent of mode.
  // This ensures live data fetches and enqueues even when in clock or message mode.
  useEffect(() => {
    if (!dataSource) return;
    if (dataRef.current) clearInterval(dataRef.current);

    const fetchAndEnqueue = async () => {
      try {
        const lines = await dataSource();
        lastDataRef.current = lines;
        if (clockRef.current) {
          clockPausedRef.current = true;
          if (clockResumeTimer.current) clearTimeout(clockResumeTimer.current);
          const animDuration = computeAnimDuration(lines);
          clockResumeTimer.current = setTimeout(() => {
            clockPausedRef.current = false;
            clockResumeTimer.current = null;
          }, animDuration + 5000);
        }
        enqueue("data", lines);
        setStatus("Live data feed");
      } catch (e) {
        setStatus(`Data fetch failed: ${e instanceof Error ? e.message : String(e)}`);
      }
    };

    fetchAndEnqueue();
    dataRef.current = setInterval(fetchAndEnqueue, refreshInterval);

    return () => {
      if (dataRef.current) clearInterval(dataRef.current);
    };
  }, [dataSource, refreshInterval]);

  // fitsOnBoard: true if the parsed cells wrap into at most ROWS content rows.
  // Uses wrapCellsToLines as the single oracle — same function used for display,
  // so capacity checks are always consistent with what actually renders.
  const fitsOnBoard = (cells: VestaboardCell[]): boolean => {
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
      if (rows > ROWS) return false; // early exit
    }
    return rows <= ROWS;
  };

  // evaluateInput: truncate val to what fits, wrap into lines, return metadata.
  const evaluateInput = (val: string): { lines: VestaboardLine[]; cellCount: number; truncated: string } => {
    const fullParsed = parseMessageToCells(val || " ");
    let truncated: string;
    if (fitsOnBoard(fullParsed)) {
      truncated = val;
    } else {
      // Binary search on token count for largest prefix that fits.
      let lo = 0, hi = fullParsed.length;
      while (lo < hi) {
        const mid = Math.floor((lo + hi + 1) / 2);
        const candidate = truncateInputToCells(val, mid);
        if (fitsOnBoard(parseMessageToCells(candidate))) lo = mid;
        else hi = mid - 1;
      }
      truncated = truncateInputToCells(val, lo);
    }
    const parsed = parseMessageToCells(truncated || " ");
    const lines  = wrapCellsToLines(parsed);
    let cellCount = 0;
    for (const line of lines) for (const cell of (line.cells ?? [])) if (cell.char !== " " || cell.color) cellCount++;
    return { lines, cellCount, truncated };
  };

  const handleCustomInput = (val: string) => {
    const { truncated, cellCount } = evaluateInput(val);

    // Block trailing spaces when board is full — a trailing space on a full board
    // will never become visible (word-wrapper strips it) so reject it.
    const isFull = !fitsOnBoard(parseMessageToCells((truncated || " ") + "X"));
    if (isFull && truncated.length > customText.length && /\s$/.test(truncated)) return;

    setCustomText(truncated);
    setStatus(`${cellCount} / ${ROWS * COLS} cells — waiting...`);

    // Mark activity on every keystroke so the poller knows user is still typing
    lastActivityRef.current = Date.now();

    // Debounce: evaluate and enqueue after 1s of no typing.
    // The poller will then wait for IDLE_MS + animation to finish before displaying.
    if (typingDebounce.current) clearTimeout(typingDebounce.current);
    typingDebounce.current = setTimeout(() => {
      typingDebounce.current = null;
      const { lines, cellCount: cc } = evaluateInput(truncated);
      setStatus(`${cc} / ${ROWS * COLS} cells`);
      enqueue("typing", lines);
    }, IDLE_MS);
  };

  // ─── Styles ───────────────────────────────────────────────────────────────

  const wrapStyle: React.CSSProperties = {
    background: "#1a1a1a",
    borderRadius: 12,
    padding: "20px 24px",
    fontFamily: "'Share Tech Mono', 'Courier New', monospace",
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
        <div ref={boardRef} style={boardStyle}>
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
                  fontSize={fontSize}
                />
              ))}
            </div>
          ))}
        </div>

        {showControls && (
          <>
            <div style={separatorStyle} />
            <div style={controlsStyle}>
              <button className="cursor-target"style={mode === "clock" ? btnActive : btnBase} onClick={() => setMode("clock")}>
                Clock
              </button>
              <button className="cursor-target"style={mode === "message" ? btnActive : btnBase} onClick={() => {
                setMode("message");
                // Priority: customText > messageLines > propLines
                if (customText) {
                  const { lines, cellCount } = evaluateInput(customText);
                  setStatus(`${cellCount} / ${ROWS * COLS} cells`);
                  enqueue("typing", lines);
                } else if (messageLines) {
                  enqueue("typing", messageLines.map(line =>
                    line.text !== undefined ? { ...line, text: centerLine(line.text, COLS) } : line
                  ));
                  setStatus("Message");
                } else if (propLines) {
                  enqueue("typing", propLines.map(line =>
                    line.text !== undefined ? { ...line, text: centerLine(line.text, COLS) } : line
                  ));
                  setStatus(`${propLines.length} lines`);
                }
              }}>
                Message
              </button>
              {dataSource && (
                <button className="cursor-target"style={mode === "custom" ? btnActive : btnBase} onClick={() => setMode("custom")}>
                  Live data
                </button>
              )}
              <button className="cursor-target"style={btnBase} onClick={handleMuteToggle} title="Toggle flap sound">
                {muted ? "🔇" : "🔊"}
              </button>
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
 * Fetches live overhead flights via your Flask proxy, which logs the call
 * and forwards to OpenSky Network. No API key required on the client.
 *
 * Refresh recommendation: no faster than every 2–3 minutes — OpenSky's
 * anonymous tier allows 400 credits/day, shared across all visitors through
 * the proxy. Use refreshInterval={180000} or higher.
 *
 * @param lat      Center latitude of the bounding box
 * @param lon      Center longitude of the bounding box
 * @param rangeKm  Radius in km to search (default: 150)
 * @param proxyUrl Your Flask proxy endpoint (default: "/api/opensky")
 */
export async function openSkyDataSource(
  lat: number,
  lon: number,
  rangeKm = 150,
  proxyUrl = "/api/opensky/"
): Promise<VestaboardLine[]> {
  const deg = rangeKm / 111;
  const lamin = (lat - deg).toFixed(4);
  const lamax = (lat + deg).toFixed(4);
  const lomin = (lon - deg).toFixed(4);
  const lomax = (lon + deg).toFixed(4);

  const url = `${proxyUrl}?lamin=${lamin}&lomin=${lomin}&lamax=${lamax}&lomax=${lomax}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`OpenSky proxy HTTP ${res.status}`);
  const data = await res.json();

  // OpenSky state vector indices:
  // [0] icao24, [1] callsign, [2] origin_country, [5] longitude,
  // [6] latitude, [7] baro_altitude, [8] on_ground, [9] velocity
  const states: (string | number | boolean | null)[][] = data.states ?? [];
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

  // Sort by distance to center, pick the closest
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

  const altStr    = altFt  != null ? `${altFt.toLocaleString()}FT` : "ALT N/A";
  const velStr    = velKts != null ? `${velKts}KTS`                : "SPD N/A";
  const flightStr = `${callsign}  ${altStr}`.substring(0, COLS);
  const totalStr  = `${airborne.length} AIRCRAFT NEARBY`.substring(0, COLS);

  return [
    { text: centerLine("OVERHEAD TRAFFIC", COLS), color: "yellow" },
    { text: "" },
    { text: centerLine(flightStr, COLS) },
    { text: centerLine(country.substring(0, COLS), COLS) },
    { text: centerLine(velStr, COLS) },
    { text: centerLine(totalStr, COLS) },
  ];
}

/**
 * Rotates through a static list of messages, one per refresh cycle.
 */
export function rotatingMessagesSource(messages: string[]): () => Promise<VestaboardLine[]> {
  let bag: string[] = [];

  function refill() {
    bag = [...messages];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
  }

  return async () => {
    if (bag.length === 0) refill();
    return wrapCellsToLines(parseMessageToCells(bag.pop()!));  // both accessible here
  };
}

// ─── Usage example ────────────────────────────────────────────────────────────
//
// Basic clock (browser local timezone):
//   <Vestaboard locationLabel="YOUR LOCATION" />
//
// Clock with explicit IANA timezone:
//   <Vestaboard locationLabel="NEW YORK NY" timezone="America/New_York" />
//   <Vestaboard locationLabel="LONDON UK"   timezone="Europe/London" />
//   <Vestaboard locationLabel="TOKYO JP"    timezone="Asia/Tokyo" />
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
// Live overhead flight traffic (via Flask proxy, no key required):
//   <Vestaboard
//     mode="custom"
//     dataSource={() => openSkyDataSource(40.7128, -74.0060, 150, "/api/opensky")}
//     refreshInterval={180000}
//     locationLabel="NEW YORK NY"
//   />
//
// Live data with a default message shown when switching to message mode:
//   <Vestaboard
//     mode="custom"
//     dataSource={() => openSkyDataSource(40.7128, -74.0060, 150, "/api/opensky")}
//     messageLines={[{ text: "FLIGHT TRACKER" }, { text: "CLICK LIVE DATA" }]}
//     refreshInterval={180000}
//     locationLabel="NEW YORK NY"
//   />
//
// messageLines priority when entering message mode:
//   1. Text currently in the input field (if any)
//   2. messageLines prop (if provided)
//   3. lines prop (if provided)
//
// Toggle sound programmatically (e.g. from a parent component):
//   import { toggleFlapSound } from "./Vestaboard";
//   toggleFlapSound(false); // mute
//   toggleFlapSound(true);  // unmute
//   toggleFlapSound();      // toggle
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

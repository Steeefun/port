import { useEffect, useRef } from 'react';

interface Props {
  playing: boolean;
  onComplete: () => void;
}

export default function TransitionOverlay({ playing, onComplete }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef  = useRef<number | null>(null);

  useEffect(() => {
    if (!playing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let frame = 0;
	
	const INTERNAL_WIDTH = 720;
	const INTERNAL_HEIGHT = 480;
	canvas.width  = INTERNAL_WIDTH;
    canvas.height = INTERNAL_HEIGHT;

function drawNoise(alpha: number) {
  if (!ctx || !canvas) return;

  // Use the FIXED internal dimensions, not the window size
  ctx.clearRect(0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT);
  const id = ctx.createImageData(INTERNAL_WIDTH, INTERNAL_HEIGHT);
  const d = id.data;

  for (let i = 0; i < d.length; i += 4) {
    const v = Math.random() > 0.5 ? 255 : 0;
    const c = Math.random() > 0.85
      ? [255, 0, 60]
      : Math.random() > 0.7
      ? [26, 255, 144]
      : [v, v, v];
    d[i] = c[0];
    d[i+1] = c[1];
    d[i+2] = c[2];
    d[i+3] = Math.random() < alpha ? 200 : 0;
  }

  ctx.putImageData(id, 0, 0);

  // Horizontal glitch slices now use the INTERNAL dimensions
  for (let s = 0; s < 4; s++) {
    const y = Math.random() * INTERNAL_HEIGHT;
    const h = Math.random() * 4 + 1;
    const shift = (Math.random() - 0.5) * 40;
    ctx.drawImage(canvas, 0, y, INTERNAL_WIDTH, h, shift, y, INTERNAL_WIDTH, h);
  }
}

    function tick() {
      frame++;
      if (frame < 6)       drawNoise(0.18);
      else if (frame < 14) drawNoise(0.55);
      else if (frame < 22) drawNoise(0.4 * (1 - (frame - 14) / 8));
      else {
        ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
        onComplete();
        return;
      }
      frameRef.current = requestAnimationFrame(tick);
    }

    frameRef.current = requestAnimationFrame(tick);
    return () => { if (frameRef.current) cancelAnimationFrame(frameRef.current); };
  }, [playing]);

  if (!playing) return null;

  return (
    <canvas
      ref={canvasRef}
      style={{ width: '100vw', height: '100vh', position: 'fixed', inset: 0, zIndex: 9999, pointerEvents: 'none' }}
    />
  );
}

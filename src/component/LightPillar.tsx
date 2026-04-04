import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import './LightPillar.css';

interface LightPillarProps {
  topColor?: string;
  bottomColor?: string;
  intensity?: number;
  rotationSpeed?: number;
  interactive?: boolean;
  className?: string;
  glowAmount?: number;
  pillarWidth?: number;
  pillarHeight?: number;
  noiseIntensity?: number;
  mixBlendMode?: React.CSSProperties['mixBlendMode'];
  pillarRotation?: number;
  // When set, skips probing and uses this quality directly.
  // Leave unset (or set to 'auto') to enable dynamic detection.
  quality?: 'low' | 'medium' | 'high' | 'auto';
}

type ResolvedQuality = 'low' | 'medium' | 'high';

const QUALITY_SETTINGS = {
  low:    { iterations: 24, waveIterations: 1, pixelRatio: 0.5,  precision: 'mediump', stepMultiplier: 1.5, targetFPS: 30 },
  medium: { iterations: 40, waveIterations: 2, pixelRatio: 0.65, precision: 'mediump', stepMultiplier: 1.2, targetFPS: 60 },
  high:   { iterations: 80, waveIterations: 4, pixelRatio: Math.min(typeof window !== 'undefined' ? window.devicePixelRatio : 1, 2), precision: 'highp', stepMultiplier: 1.0, targetFPS: 60 },
};

// Thresholds in ms per frame (measured at medium quality)
// < 20ms → upgrade to high
// > 40ms → downgrade to low
const PROBE_FAST_THRESHOLD = 20; // ms — capable of high
const PROBE_SLOW_THRESHOLD = 30; // ms — needs low
const PROBE_FRAME_COUNT    = 12; // frames to sample before deciding

// Simple persistent cache so we don't re-probe on every mount
let cachedQuality: ResolvedQuality | null = null;

const LightPillar: React.FC<LightPillarProps> = ({
  topColor = '#5227FF',
  bottomColor = '#FF9FFC',
  intensity = 1.0,
  rotationSpeed = 0.3,
  interactive = false,
  className = '',
  glowAmount = 0.005,
  pillarWidth = 3.0,
  pillarHeight = 0.4,
  noiseIntensity = 0.5,
  mixBlendMode = 'screen',
  pillarRotation = 0,
  quality: qualityProp = 'auto',
}) => {
  const containerRef  = useRef<HTMLDivElement>(null);
  const rafRef        = useRef<number | null>(null);
  const rendererRef   = useRef<THREE.WebGLRenderer | null>(null);
  const materialRef   = useRef<THREE.ShaderMaterial | null>(null);
  const sceneRef      = useRef<THREE.Scene | null>(null);
  const cameraRef     = useRef<THREE.OrthographicCamera | null>(null);
  const geometryRef   = useRef<THREE.PlaneGeometry | null>(null);
  const mouseRef      = useRef<THREE.Vector2>(new THREE.Vector2(0, 0));
  const timeRef       = useRef<number>(0);

  const [webGLSupported, setWebGLSupported] = useState(true);
  // null = still probing; a value = locked in
  const [resolvedQuality, setResolvedQuality] = useState<ResolvedQuality | null>(() => {
    if (qualityProp !== 'auto') return qualityProp as ResolvedQuality;
    return cachedQuality ?? null;
  });

  // ─── WebGL support check ───────────────────────────────────────────────────
  useEffect(() => {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!gl) setWebGLSupported(false);
  }, []);

  // ─── GPU probe ─────────────────────────────────────────────────────────────
  // Runs a short animation loop at medium quality, measures avg frame time,
  // then sets resolvedQuality and tears itself down.
  useEffect(() => {
    if (!webGLSupported) return;
    if (qualityProp !== 'auto') return;      // fixed quality, skip probing
    if (cachedQuality) {                     // already know from a previous mount
      setResolvedQuality(cachedQuality);
      return;
    }
    if (!containerRef.current) return;

    const probeSettings = QUALITY_SETTINGS.medium;
    const container     = containerRef.current;
    const width  = container.clientWidth  || 256;
    const height = container.clientHeight || 256;

    let probeRenderer: THREE.WebGLRenderer;
    try {
      probeRenderer = new THREE.WebGLRenderer({
        antialias: false, alpha: true,
        powerPreference: 'low-power',
        precision: 'mediump',
        stencil: false, depth: false,
      });
    } catch {
      setResolvedQuality('low');
      cachedQuality = 'low';
      return;
    }

    probeRenderer.setSize(width, height);
    probeRenderer.setPixelRatio(probeSettings.pixelRatio);

    const probeScene  = new THREE.Scene();
    const probeCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    // Minimal shader — same cost profile as the real one at medium
    const probeFragShader = `
      precision mediump float;
      uniform float uTime;
      uniform vec2 uResolution;
      varying vec2 vUv;
      const int MAX_ITER = ${probeSettings.iterations};
      void main() {
        vec2 uv = (vUv * 2.0 - 1.0) * vec2(uResolution.x / uResolution.y, 1.0);
        vec3 ro = vec3(0.0, 0.0, -10.0);
        vec3 rd = normalize(vec3(uv, 1.0));
        vec3 col = vec3(0.0);
        float t = 0.1;
        for(int i = 0; i < MAX_ITER; i++) {
          vec3 p = ro + rd * t;
          vec3 q = p;
          q.y = p.y * 0.4 + uTime;
          q += cos(q.zxy - uTime);
          float d = abs(length(cos(q.xz)) - 0.2) * 0.15 + 0.01;
          float grad = clamp((15.0 - p.y) / 30.0, 0.0, 1.0);
          col += mix(vec3(1.0,0.6,1.0), vec3(0.3,0.1,1.0), grad) / d;
          t += d * ${probeSettings.stepMultiplier.toFixed(1)};
          if(t > 50.0) break;
        }
        gl_FragColor = vec4(tanh(col * 0.005), 1.0);
      }
    `;
    const probeVertShader = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position, 1.0); }`;

    const probeMaterial = new THREE.ShaderMaterial({
      vertexShader: probeVertShader,
      fragmentShader: probeFragShader,
      uniforms: {
        uTime:       { value: 0 },
        uResolution: { value: new THREE.Vector2(width, height) },
      },
      transparent: true, depthWrite: false, depthTest: false,
    });

    const probeGeometry = new THREE.PlaneGeometry(2, 2);
    probeScene.add(new THREE.Mesh(probeGeometry, probeMaterial));

    let frameCount   = 0;
    let totalTime    = 0;
    let lastTime     = performance.now();
    let probeRafId: number;

    const probeFrame = () => {
      const now   = performance.now();
      const delta = now - lastTime;
      lastTime    = now;

      probeMaterial.uniforms.uTime.value += 0.016;
      probeRenderer.render(probeScene, probeCamera);

      // Skip first 2 frames (shader compile / warm-up spikes)
      if (frameCount >= 2) totalTime += delta;
      frameCount++;

      if (frameCount < PROBE_FRAME_COUNT + 2) {
        probeRafId = requestAnimationFrame(probeFrame);
        return;
      }

      // ── Decision ──────────────────────────────────────────────────────────
      const avgMs = totalTime / PROBE_FRAME_COUNT;
      let decided: ResolvedQuality;

      if (avgMs < PROBE_FAST_THRESHOLD)      decided = 'high';
      else if (avgMs > PROBE_SLOW_THRESHOLD) decided = 'low';
      else                                   decided = 'medium';

      cachedQuality = decided;
      setResolvedQuality(decided);

      // Tear down probe resources
      probeRenderer.dispose();
      probeRenderer.forceContextLoss();
      probeMaterial.dispose();
      probeGeometry.dispose();
    };

    probeRafId = requestAnimationFrame(probeFrame);
    return () => cancelAnimationFrame(probeRafId);
  }, [webGLSupported, qualityProp]);

  // ─── Main render loop ──────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current || !webGLSupported || !resolvedQuality) return;

    const container = containerRef.current;
    const width  = container.clientWidth;
    const height = container.clientHeight;
    const settings = QUALITY_SETTINGS[resolvedQuality];

    const scene  = new THREE.Scene();
    sceneRef.current = scene;
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    cameraRef.current = camera;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false, alpha: true,
        powerPreference: resolvedQuality === 'high' ? 'high-performance' : 'low-power',
        precision: settings.precision as 'highp' | 'mediump' | 'lowp',
        stencil: false, depth: false,
      });
    } catch {
      setWebGLSupported(false);
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(settings.pixelRatio);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const parseColor = (hex: string): THREE.Vector3 => {
      const c = new THREE.Color(hex);
      return new THREE.Vector3(c.r, c.g, c.b);
    };

    const vertexShader = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position, 1.0); }`;

    const fragmentShader = `
      precision ${settings.precision} float;
      uniform float uTime;
      uniform vec2 uResolution;
      uniform vec2 uMouse;
      uniform vec3 uTopColor;
      uniform vec3 uBottomColor;
      uniform float uIntensity;
      uniform bool uInteractive;
      uniform float uGlowAmount;
      uniform float uPillarWidth;
      uniform float uPillarHeight;
      uniform float uNoiseIntensity;
      uniform float uRotCos;
      uniform float uRotSin;
      uniform float uPillarRotCos;
      uniform float uPillarRotSin;
      uniform float uWaveSin;
      uniform float uWaveCos;
      varying vec2 vUv;

      const float STEP_MULT   = ${settings.stepMultiplier.toFixed(1)};
      const int   MAX_ITER    = ${settings.iterations};
      const int   WAVE_ITER   = ${settings.waveIterations};

      void main() {
        vec2 uv = (vUv * 2.0 - 1.0) * vec2(uResolution.x / uResolution.y, 1.0);
        uv = vec2(uPillarRotCos * uv.x - uPillarRotSin * uv.y,
                  uPillarRotSin * uv.x + uPillarRotCos * uv.y);

        vec3 ro = vec3(0.0, 0.0, -10.0);
        vec3 rd = normalize(vec3(uv, 1.0));

        float rotC = uRotCos;
        float rotS = uRotSin;
        if (uInteractive && (uMouse.x != 0.0 || uMouse.y != 0.0)) {
          float a = uMouse.x * 6.283185;
          rotC = cos(a);
          rotS = sin(a);
        }

        vec3 col = vec3(0.0);
        float t = 0.1;

        for (int i = 0; i < MAX_ITER; i++) {
          vec3 p = ro + rd * t;
          p.xz = vec2(rotC * p.x - rotS * p.z, rotS * p.x + rotC * p.z);

          vec3 q = p;
          q.y = p.y * uPillarHeight + uTime;

          float freq = 1.0;
          float amp  = 1.0;
          for (int j = 0; j < WAVE_ITER; j++) {
            q.xz = vec2(uWaveCos * q.x - uWaveSin * q.z,
                        uWaveSin * q.x + uWaveCos * q.z);
            q   += cos(q.zxy * freq - uTime * float(j) * 2.0) * amp;
            freq *= 2.0;
            amp  *= 0.5;
          }

          float d     = length(cos(q.xz)) - 0.2;
          float bound = length(p.xz) - uPillarWidth;
          float k     = 4.0;
          float h     = max(k - abs(d - bound), 0.0);
          d = max(d, bound) + h * h * 0.0625 / k;
          d = abs(d) * 0.15 + 0.01;

          float grad = clamp((15.0 - p.y) / 30.0, 0.0, 1.0);
          col += mix(uBottomColor, uTopColor, grad) / d;

          t += d * STEP_MULT;
          if (t > 50.0) break;
        }

        float widthNorm = uPillarWidth / 3.0;
        col = tanh(col * uGlowAmount / widthNorm);
        col -= fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453)
               / 15.0 * uNoiseIntensity;

        gl_FragColor = vec4(col * uIntensity, 1.0);
      }
    `;

    const pillarRotRad = (pillarRotation * Math.PI) / 180;

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime:          { value: 0 },
        uResolution:    { value: new THREE.Vector2(width, height) },
        uMouse:         { value: mouseRef.current },
        uTopColor:      { value: parseColor(topColor) },
        uBottomColor:   { value: parseColor(bottomColor) },
        uIntensity:     { value: intensity },
        uInteractive:   { value: interactive },
        uGlowAmount:    { value: glowAmount },
        uPillarWidth:   { value: pillarWidth },
        uPillarHeight:  { value: pillarHeight },
        uNoiseIntensity:{ value: noiseIntensity },
        uRotCos:        { value: 1.0 },
        uRotSin:        { value: 0.0 },
        uPillarRotCos:  { value: Math.cos(pillarRotRad) },
        uPillarRotSin:  { value: Math.sin(pillarRotRad) },
        uWaveSin:       { value: Math.sin(0.4) },
        uWaveCos:       { value: Math.cos(0.4) },
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
    });
    materialRef.current = material;

    const geometry = new THREE.PlaneGeometry(2, 2);
    geometryRef.current = geometry;
    scene.add(new THREE.Mesh(geometry, material));

    // Mouse handling
    let mouseMoveTimeout: number | null = null;
    const handleMouseMove = (e: MouseEvent) => {
      if (!interactive || mouseMoveTimeout) return;
      mouseMoveTimeout = window.setTimeout(() => { mouseMoveTimeout = null; }, 16);
      const rect = container.getBoundingClientRect();
      mouseRef.current.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
    };
    if (interactive) container.addEventListener('mousemove', handleMouseMove, { passive: true });

    // Render loop
    let lastFrameTime = performance.now();
    const frameTime   = 1000 / settings.targetFPS;

    const animate = (currentTime: number) => {
      if (!materialRef.current || !rendererRef.current || !sceneRef.current || !cameraRef.current) return;

      const delta = currentTime - lastFrameTime;
      if (delta >= frameTime) {
        timeRef.current += 0.016 * rotationSpeed;
        const t = timeRef.current;
        materialRef.current.uniforms.uTime.value    = t;
        materialRef.current.uniforms.uRotCos.value  = Math.cos(t * 0.3);
        materialRef.current.uniforms.uRotSin.value  = Math.sin(t * 0.3);
        rendererRef.current.render(sceneRef.current, cameraRef.current);
        lastFrameTime = currentTime - (delta % frameTime);
      }

      rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);

    // Resize
    let resizeTimeout: number | null = null;
    const handleResize = () => {
      if (resizeTimeout) clearTimeout(resizeTimeout);
      resizeTimeout = window.setTimeout(() => {
        if (!rendererRef.current || !materialRef.current || !containerRef.current) return;
        const w = containerRef.current.clientWidth;
        const h = containerRef.current.clientHeight;
        rendererRef.current.setSize(w, h);
        materialRef.current.uniforms.uResolution.value.set(w, h);
      }, 150);
    };
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      window.removeEventListener('resize', handleResize);
      if (interactive) container.removeEventListener('mousemove', handleMouseMove);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (rendererRef.current) {
        rendererRef.current.dispose();
        rendererRef.current.forceContextLoss();
        if (container.contains(rendererRef.current.domElement))
          container.removeChild(rendererRef.current.domElement);
      }
      materialRef.current?.dispose();
      geometryRef.current?.dispose();
      rendererRef.current = null;
      materialRef.current = null;
      sceneRef.current    = null;
      cameraRef.current   = null;
      geometryRef.current = null;
      rafRef.current      = null;
    };
  }, [
    resolvedQuality, webGLSupported,
    topColor, bottomColor, intensity, rotationSpeed,
    interactive, glowAmount, pillarWidth, pillarHeight,
    noiseIntensity, pillarRotation,
  ]);

  if (!webGLSupported) {
    return <div className={`light-pillar-fallback ${className}`} style={{ mixBlendMode }}>WebGL not supported</div>;
  }

  // Show nothing (or a placeholder) while the probe is running
  if (!resolvedQuality) {
    return <div ref={containerRef} className={`light-pillar-container ${className}`} style={{ mixBlendMode }} />;
  }

  return <div ref={containerRef} className={`light-pillar-container ${className}`} style={{ mixBlendMode }} />;
};

export default LightPillar;

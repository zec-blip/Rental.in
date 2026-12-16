'use client';

// Inspired by https://vercel.com/labs
import { useEffect, useRef, useState } from 'react';

import './ShapeWaves.css';

const SHAPE_MODES = { mixed: 0, squares: 1, circles: 2, triangles: 3 } as const;
const MAX_DPR = 1;
const NOISE_CELLS = 32;
const TIME_RATE = 0.14;
const SIMULATION_STEP = 1 / 60;
const WAVE_SPEED = 0.42;
const WAVE_FRICTION = 0.94;
const WAVE_DECAY = 0.972;
const SETTLED_THRESHOLD = 0.01;
const INTRO_END = 1.66;

const VERTEX_SHADER = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform vec2 uResolution;
uniform vec2 uOrigin;
uniform float uCellPx;
uniform float uCols;
uniform float uRows;
uniform float uDotSize;
uniform int uMode;
uniform float uFieldScale;
uniform float uBias;
uniform float uContrast;
uniform float uTime;
uniform vec2 uDrift;
uniform float uFade;
uniform float uIntro;
uniform vec3 uColor;
uniform vec3 uHoverColor;
uniform vec3 uBgColor;
uniform float uGlow;
uniform sampler2D uChargeTex;

in vec2 vUv;
out vec4 outColor;

vec3 mod289v3(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289v4(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289v4(((x * 34.0) + 10.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
vec3 fadeCurve(vec3 t) { return t * t * t * (t * (t * 6.0 - 15.0) + 10.0); }

float cnoise(vec3 P) {
  vec3 Pi0 = floor(P);
  vec3 Pi1 = Pi0 + vec3(1.0);
  Pi0 = mod289v3(Pi0);
  Pi1 = mod289v3(Pi1);
  vec3 Pf0 = fract(P);
  vec3 Pf1 = Pf0 - vec3(1.0);
  vec4 ix = vec4(Pi0.x, Pi1.x, Pi0.x, Pi1.x);
  vec4 iy = vec4(Pi0.yy, Pi1.yy);
  vec4 iz0 = Pi0.zzzz;
  vec4 iz1 = Pi1.zzzz;

  vec4 ixy = permute(permute(ix) + iy);
  vec4 ixy0 = permute(ixy + iz0);
  vec4 ixy1 = permute(ixy + iz1);

  vec4 gx0 = ixy0 * (1.0 / 7.0);
  vec4 gy0 = fract(floor(gx0) * (1.0 / 7.0)) - 0.5;
  gx0 = fract(gx0);
  vec4 gz0 = vec4(0.5) - abs(gx0) - abs(gy0);
  vec4 sz0 = step(gz0, vec4(0.0));
  gx0 -= sz0 * (step(vec4(0.0), gx0) - 0.5);
  gy0 -= sz0 * (step(vec4(0.0), gy0) - 0.5);

  vec4 gx1 = ixy1 * (1.0 / 7.0);
  vec4 gy1 = fract(floor(gx1) * (1.0 / 7.0)) - 0.5;
  gx1 = fract(gx1);
  vec4 gz1 = vec4(0.5) - abs(gx1) - abs(gy1);
  vec4 sz1 = step(gz1, vec4(0.0));
  gx1 -= sz1 * (step(vec4(0.0), gx1) - 0.5);
  gy1 -= sz1 * (step(vec4(0.0), gy1) - 0.5);

  vec3 g000 = vec3(gx0.x, gy0.x, gz0.x);
  vec3 g100 = vec3(gx0.y, gy0.y, gz0.y);
  vec3 g010 = vec3(gx0.z, gy0.z, gz0.z);
  vec3 g110 = vec3(gx0.w, gy0.w, gz0.w);
  vec3 g001 = vec3(gx1.x, gy1.x, gz1.x);
  vec3 g101 = vec3(gx1.y, gy1.y, gz1.y);
  vec3 g011 = vec3(gx1.z, gy1.z, gz1.z);
  vec3 g111 = vec3(gx1.w, gy1.w, gz1.w);

  vec4 norm0 = taylorInvSqrt(vec4(dot(g000, g000), dot(g010, g010), dot(g100, g100), dot(g110, g110)));
  g000 *= norm0.x; g010 *= norm0.y; g100 *= norm0.z; g110 *= norm0.w;
  vec4 norm1 = taylorInvSqrt(vec4(dot(g001, g001), dot(g011, g011), dot(g101, g101), dot(g111, g111)));
  g001 *= norm1.x; g011 *= norm1.y; g101 *= norm1.z; g111 *= norm1.w;

  float n000 = dot(g000, Pf0);
  float n100 = dot(g100, vec3(Pf1.x, Pf0.yz));
  float n010 = dot(g010, vec3(Pf0.x, Pf1.y, Pf0.z));
  float n110 = dot(g110, vec3(Pf1.xy, Pf0.z));
  float n001 = dot(g001, vec3(Pf0.xy, Pf1.z));
  float n101 = dot(g101, vec3(Pf1.x, Pf0.y, Pf1.z));
  float n011 = dot(g011, vec3(Pf0.x, Pf1.yz));
  float n111 = dot(g111, Pf1);

  vec3 f = fadeCurve(Pf0);
  vec4 nz = mix(vec4(n000, n100, n010, n110), vec4(n001, n101, n011, n111), f.z);
  vec2 ny = mix(nz.xy, nz.zw, f.y);
  return 2.2 * mix(ny.x, ny.y, f.x);
}

float fbm(vec3 p) {
  float total = 0.0;
  float amplitude = 1.0;
  float weight = 0.0;
  float frequency = 1.0;
  for (int i = 0; i < 2; i++) {
    total += amplitude * cnoise(p * frequency);
    weight += amplitude;
    amplitude *= 0.5;
    frequency *= 2.0;
  }
  return total / weight;
}

float sdIsoscelesTriangle(vec2 point, vec2 q) {
  vec2 p = vec2(abs(point.x), point.y);
  vec2 a = p - q * clamp(dot(p, q) / dot(q, q), 0.0, 1.0);
  vec2 b = p - q * vec2(clamp(p.x / q.x, 0.0, 1.0), 1.0);
  float s = -sign(q.y);
  vec2 d = min(vec2(dot(a, a), s * (p.x * q.y - p.y * q.x)), vec2(dot(b, b), s * (p.y - q.y)));
  return -sqrt(d.x) * sign(d.y);
}

float shapeDistance(vec2 p, int shape, float c) {
  if (shape == 0) return max(abs(p.x), abs(p.y)) - c;
  if (shape == 1) return length(p) - c;
  return sdIsoscelesTriangle(vec2(p.x, p.y + c), vec2(c, 2.0 * c));
}

float hash21(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 pixel = uv * uResolution;
  vec2 cell = floor((pixel - uOrigin) / uCellPx);

  if (cell.y < 0.0 || cell.y >= uRows || cell.x < 0.0 || cell.x >= uCols) {
    outColor = vec4(uBgColor, 1.0);
    return;
  }

  vec2 center = uOrigin + (cell + 0.5) * uCellPx;
  vec2 local = (pixel - center) / (uCellPx * 0.5);
  vec2 cellUv = center / uResolution;

  float level = 1.0;
  if (uFade > 0.0) {
    vec2 q = abs(uv * 2.0 - 1.0);
    float radius = pow(pow(q.x, 2.5) + pow(q.y, 2.5), 1.0 / 2.5) / pow(2.0, 1.0 / 2.5);
    level = 1.0 - smoothstep(max(0.0, 1.0 - uFade * 2.2), 1.0, radius);
  }

  float n = fbm(vec3((center + uDrift) / uFieldScale + vec2(12.9898, 78.233), uTime));
  float tone = clamp((n * 0.5 + 0.5 - uBias) * uContrast + 0.5, 0.0, 1.0);
  int band = int(min(tone, 0.999999) * 3.0);

  vec2 chargeUv = (cell + 0.5) / vec2(uCols, uRows);
  float charge = texture(uChargeTex, chargeUv).r;
  int stepped = (band + int(clamp(charge, 0.0, 0.999) * 3.0)) % 3;

  int shape = 2 - stepped;
  float size = uDotSize;
  if (uMode != 0) {
    shape = uMode - 1;
    size = uDotSize * mix(0.45, 1.0, float(stepped) / 2.0);
  }

  float front = 0.0;
  if (uIntro < ${INTRO_END.toFixed(2)}) {
    float radial = length((center - uResolution * 0.5) / (uResolution * 0.5)) * 0.70710678;
    float warp = cnoise(vec3(cellUv * vec2(3.2, 2.4) + vec2(12.9898, 78.233), 4.7)) * 0.30;
    float jitter = hash21(cell) * 0.16;
    float spread = radial + warp + jitter + 0.30;
    float bandW = 0.20 * (0.6 + 0.8 * hash21(cell + vec2(17.0, 9.0)));
    float t = clamp((uIntro - spread) / bandW, 0.0, 1.0);
    if (t <= 0.0) {
      outColor = vec4(uBgColor, 1.0);
      return;
    }
    float back = t - 1.0;
    size = max(size * (1.0 + 2.70158 * back * back * back + 1.70158 * back * back), 0.02);
    front = 1.0 - smoothstep(0.0, 1.0, abs(uIntro - spread) / bandW);
  }

  float aa = 2.0 / uCellPx;
  float d = shapeDistance(local, shape, size);
  float coverage = smoothstep(aa, -aa, d);

  float chargeMix = max(smoothstep(0.15, 0.85, charge), front * 0.35);
  vec3 tint = mix(uColor, uHoverColor, chargeMix);
  float bloom = exp(-max(d, 0.0) * 2.5) * uGlow * (0.25 + 0.75 * chargeMix) * level;

  vec3 rgb = mix(uBgColor, tint, coverage * level) + tint * bloom * (1.0 - coverage);
  outColor = vec4(clamp(rgb, 0.0, 1.0), 1.0);
}`;

const parseColor = (value: string, fallback: string): [number, number, number] => {
  const source = typeof value === 'string' ? value.trim() : '';
  const match = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(source) || /^#?([\da-f]{6})$/i.exec(fallback);
  let hex = match ? match[1] : '000000';
  if (hex.length === 3) hex = hex.replace(/./g, char => char + char);
  return [
    parseInt(hex.slice(0, 2), 16) / 255,
    parseInt(hex.slice(2, 4), 16) / 255,
    parseInt(hex.slice(4, 6), 16) / 255
  ];
};

export interface ShapeWavesProps {
  text?: string;
  fontFamily?: string;
  fontWeight?: string | number;
  textSize?: number;
  shapes?: 'mixed' | 'squares' | 'circles' | 'triangles';
  cellSize?: number;
  dotSize?: number;
  color?: string;
  hoverColor?: string;
  backgroundColor?: string;
  speed?: number;
  scale?: number;
  contrast?: number;
  brightness?: number;
  flow?: number;
  direction?: number;
  fade?: number;
  interactive?: boolean;
  splashRadius?: number;
  splashStrength?: number;
  glow?: number;
  intro?: boolean;
  introDuration?: number;
  introKey?: string | number;
  paused?: boolean;
  onError?: (error: Error) => void;
  className?: string;
}

export default function ShapeWaves({
  shapes = 'mixed',
  cellSize = 10,
  dotSize = 0.75,
  color = '#929292',
  hoverColor = '#ffffff',
  backgroundColor = '#000000',
  speed = 1,
  scale = 1,
  contrast = 1,
  brightness = 0.4,
  flow = 0,
  direction = 0,
  fade = 0.25,
  interactive = true,
  splashRadius = 40,
  splashStrength = 0.4,
  glow = 0.35,
  intro = true,
  introDuration = 1.6,
  introKey = 0,
  paused = false,
  onError,
  className = ''
}: ShapeWavesProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  const settings = {
    shapes,
    cellSize: Math.max(2, cellSize),
    dotSize,
    color,
    hoverColor,
    backgroundColor,
    speed,
    scale: Math.max(0.05, scale),
    contrast,
    brightness,
    flow,
    direction,
    fade,
    interactive,
    splashRadius,
    splashStrength,
    glow,
    intro,
    introDuration: Math.max(0.1, introDuration),
    paused
  };

  const configKey = `${shapes}|${cellSize}|${dotSize}|${color}|${hoverColor}|${backgroundColor}|${speed}|${scale}|${contrast}|${brightness}|${flow}|${direction}|${fade}|${interactive}|${splashRadius}|${splashStrength}|${glow}|${intro}|${introDuration}|${paused}`;
  const settingsRef = useRef(settings);
  const onErrorRef = useRef(onError);
  const wakeRef = useRef<() => void>(() => {});
  const replayRef = useRef<() => void>(() => {});
  const configureRef = useRef<() => void>(() => {});

  useEffect(() => {
    settingsRef.current = settings;
    onErrorRef.current = onError;
    configureRef.current();
    wakeRef.current();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configKey]);

  useEffect(() => {
    if (introKey) replayRef.current();
  }, [introKey]);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return undefined;

    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
    if (!gl) {
      onErrorRef.current?.(new Error('WebGL2 unavailable'));
      return undefined;
    }

    const compile = (type: number, src: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, src);
      gl.compileShader(shader);
      return shader;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) return undefined;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return undefined;
    }

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');

    const chargeTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, chargeTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    const loc = {
      uResolution: gl.getUniformLocation(prog, 'uResolution'),
      uOrigin: gl.getUniformLocation(prog, 'uOrigin'),
      uCellPx: gl.getUniformLocation(prog, 'uCellPx'),
      uCols: gl.getUniformLocation(prog, 'uCols'),
      uRows: gl.getUniformLocation(prog, 'uRows'),
      uDotSize: gl.getUniformLocation(prog, 'uDotSize'),
      uMode: gl.getUniformLocation(prog, 'uMode'),
      uFieldScale: gl.getUniformLocation(prog, 'uFieldScale'),
      uBias: gl.getUniformLocation(prog, 'uBias'),
      uContrast: gl.getUniformLocation(prog, 'uContrast'),
      uTime: gl.getUniformLocation(prog, 'uTime'),
      uDrift: gl.getUniformLocation(prog, 'uDrift'),
      uFade: gl.getUniformLocation(prog, 'uFade'),
      uIntro: gl.getUniformLocation(prog, 'uIntro'),
      uColor: gl.getUniformLocation(prog, 'uColor'),
      uHoverColor: gl.getUniformLocation(prog, 'uHoverColor'),
      uBgColor: gl.getUniformLocation(prog, 'uBgColor'),
      uGlow: gl.getUniformLocation(prog, 'uGlow'),
      uChargeTex: gl.getUniformLocation(prog, 'uChargeTex')
    };

    let disposed = false;
    let frameId = 0;
    let lastFrameTime = 0;
    let time = 0;
    let drift: [number, number] = [0, 0];
    let dpr = 1;
    let visible = true;
    let presented = false;
    let cols = 1;
    let rows = 1;
    let cellPx = 10;
    let gridOrigin: [number, number] = [0, 0];
    let charges = new Float32Array(1);
    let heights = new Float32Array(1);
    let previousHeights = new Float32Array(1);
    let chargeBytes = new Uint8Array(1);
    let simulationBacklog = 0;
    let introStart = 0;
    let introProgress = settingsRef.current.intro ? 0 : INTRO_END;
    let introArmed = settingsRef.current.intro;
    let chargesActive = false;
    let bounds: DOMRect | null = null;
    let cBase = parseColor(settingsRef.current.color, '#929292');
    let cHover = parseColor(settingsRef.current.hoverColor, '#ffffff');
    let cBg = parseColor(settingsRef.current.backgroundColor, '#000000');
    let colorCacheKey = `${settingsRef.current.color}|${settingsRef.current.hoverColor}|${settingsRef.current.backgroundColor}`;
    const pointer = { x: 0, y: 0, at: 0, inside: false };
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const uploadCharges = () => {
      for (let i = 0; i < charges.length; i++) {
        chargeBytes[i] = Math.min(255, Math.max(0, Math.round(charges[i] * 255)));
      }
      gl.bindTexture(gl.TEXTURE_2D, chargeTex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, cols, rows, 0, gl.RED, gl.UNSIGNED_BYTE, chargeBytes);
    };

    const configureGrid = () => {
      const s = settingsRef.current;
      const width = canvas.width;
      const height = canvas.height;
      const nextCols = Math.max(1, Math.round(width / (s.cellSize * dpr)));
      cellPx = width / nextCols;
      const nextRows = Math.max(1, Math.floor(height / cellPx));
      gridOrigin = [0, (height - nextRows * cellPx) / 2];
      if (nextCols === cols && nextRows === rows && charges.length === cols * rows) return;
      cols = nextCols;
      rows = nextRows;
      charges = new Float32Array(cols * rows);
      heights = new Float32Array(cols * rows);
      previousHeights = new Float32Array(cols * rows);
      chargeBytes = new Uint8Array(cols * rows);
      chargesActive = false;
      uploadCharges();
    };

    configureRef.current = configureGrid;

    const resize = () => {
      bounds = null;
      dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const w = Math.max(1, Math.round(root.clientWidth * dpr));
      const h = Math.max(1, Math.round(root.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      configureGrid();
      wakeRef.current();
    };

    const splash = (x: number, y: number, strength: number) => {
      const s = settingsRef.current;
      const sigma = Math.max(0.5, ((s.splashRadius * dpr) / cellPx) * 0.5);
      const reach = Math.ceil(sigma * 2.5);
      const centerCol = (x * dpr - gridOrigin[0]) / cellPx - 0.5;
      const centerRow = (y * dpr - gridOrigin[1]) / cellPx - 0.5;
      const minRow = Math.max(0, Math.floor(centerRow - reach));
      const maxRow = Math.min(rows - 1, Math.ceil(centerRow + reach));
      const minCol = Math.max(0, Math.floor(centerCol - reach));
      const maxCol = Math.min(cols - 1, Math.ceil(centerCol + reach));
      for (let row = minRow; row <= maxRow; row++) {
        const dy = row - centerRow;
        for (let col = minCol; col <= maxCol; col++) {
          const dx = col - centerCol;
          const bump = strength * Math.exp(-(dx * dx + dy * dy) / (2 * sigma * sigma));
          const index = row * cols + col;
          heights[index] = Math.min(1.2, heights[index] + bump);
        }
      }
      chargesActive = true;
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!visible || document.hidden || !settingsRef.current.interactive) return;
      if (!bounds) bounds = root.getBoundingClientRect();
      const now = performance.now();
      const x = event.clientX - bounds.left;
      const y = event.clientY - bounds.top;
      const inside = x >= 0 && y >= 0 && x <= bounds.width && y <= bounds.height;
      if (inside) {
        const elapsed = pointer.inside ? Math.max(8, now - pointer.at) : 16;
        const travelled = pointer.inside ? Math.hypot(x - pointer.x, y - pointer.y) : 0;
        const moveSpeed = (travelled / elapsed) * 1000;
        splash(x, y, Math.min(1, 0.22 + moveSpeed * 0.0006) * settingsRef.current.splashStrength);
        wakeRef.current();
      }
      pointer.x = x;
      pointer.y = y;
      pointer.at = now;
      pointer.inside = inside;
    };

    const stepRipples = () => {
      const lastCol = cols - 1;
      const lastRow = rows - 1;
      let peak = 0;
      for (let row = 0; row < rows; row++) {
        const up = (row === 0 ? row : row - 1) * cols;
        const down = (row === lastRow ? row : row + 1) * cols;
        const base = row * cols;
        for (let col = 0; col < cols; col++) {
          const index = base + col;
          const left = base + (col === 0 ? col : col - 1);
          const right = base + (col === lastCol ? col : col + 1);
          const height = heights[index];
          const laplacian = heights[left] + heights[right] + heights[up + col] + heights[down + col] - 4 * height;
          const velocity = (height - previousHeights[index]) * WAVE_FRICTION;
          const next = (height + velocity + WAVE_SPEED * laplacian) * WAVE_DECAY;
          previousHeights[index] = next;
          const charge = Math.min(1, Math.max(0, next));
          charges[index] = charge;
          if (charge > peak) peak = charge;
        }
      }
      const swap = heights;
      heights = previousHeights;
      previousHeights = swap;
      return peak;
    };

    const updateCharges = (deltaSeconds: number) => {
      if (!chargesActive) return false;
      simulationBacklog = Math.min(simulationBacklog + deltaSeconds, SIMULATION_STEP * 4);
      let peak = 1;
      while (simulationBacklog >= SIMULATION_STEP) {
        simulationBacklog -= SIMULATION_STEP;
        peak = stepRipples();
      }
      if (peak < SETTLED_THRESHOLD) {
        heights.fill(0);
        previousHeights.fill(0);
        charges.fill(0);
        chargesActive = false;
      }
      uploadCharges();
      return chargesActive;
    };

    const isAnimating = () => {
      const s = settingsRef.current;
      return visible && !document.hidden && !s.paused && s.speed > 0 && !reduceMotion.matches;
    };

    const render = (now: number) => {
      frameId = 0;
      if (disposed || !visible || document.hidden) return;
      const s = settingsRef.current;
      const introPlaying = introProgress < INTRO_END;
      if (lastFrameTime && !chargesActive && !introPlaying && now - lastFrameTime < 30) {
        frameId = requestAnimationFrame(render);
        return;
      }
      const deltaSeconds = lastFrameTime ? Math.min(0.1, (now - lastFrameTime) / 1000) : 0;
      lastFrameTime = now;

      const animating = isAnimating();
      if (animating) {
        time += deltaSeconds * TIME_RATE * s.speed;
        const angle = (s.direction * Math.PI) / 180;
        const distance = s.flow * cellPx * deltaSeconds;
        drift = [drift[0] + Math.cos(angle) * distance, drift[1] + Math.sin(angle) * distance];
      }

      const hovering = visible && !document.hidden && updateCharges(deltaSeconds);
      if (introArmed) {
        introArmed = false;
        introStart = now;
        introProgress = 0;
      }
      if (introPlaying) {
        introProgress = Math.min(INTRO_END, ((now - introStart) / 1000 / s.introDuration) * INTRO_END);
      }

      const nextColorKey = `${s.color}|${s.hoverColor}|${s.backgroundColor}`;
      if (nextColorKey !== colorCacheKey) {
        colorCacheKey = nextColorKey;
        cBase = parseColor(s.color, '#929292');
        cHover = parseColor(s.hoverColor, '#ffffff');
        cBg = parseColor(s.backgroundColor, '#000000');
      }

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, chargeTex);
      gl.uniform1i(loc.uChargeTex, 0);

      gl.uniform2f(loc.uResolution, canvas.width, canvas.height);
      gl.uniform2f(loc.uOrigin, gridOrigin[0], gridOrigin[1]);
      gl.uniform1f(loc.uCellPx, cellPx);
      gl.uniform1f(loc.uCols, cols);
      gl.uniform1f(loc.uRows, rows);
      gl.uniform1f(loc.uDotSize, Math.min(1, Math.max(0.1, s.dotSize)));
      gl.uniform1i(loc.uMode, SHAPE_MODES[s.shapes] ?? 0);
      gl.uniform1f(loc.uFieldScale, NOISE_CELLS * cellPx * s.scale);
      gl.uniform1f(loc.uBias, 0.5 - (s.brightness - 0.5) * 0.4);
      gl.uniform1f(loc.uContrast, 2.8 * s.contrast);
      gl.uniform1f(loc.uTime, time);
      gl.uniform2f(loc.uDrift, drift[0], drift[1]);
      gl.uniform1f(loc.uFade, s.fade);
      gl.uniform1f(loc.uIntro, reduceMotion.matches || !s.intro ? INTRO_END : introProgress);
      gl.uniform3f(loc.uColor, cBase[0], cBase[1], cBase[2]);
      gl.uniform3f(loc.uHoverColor, cHover[0], cHover[1], cHover[2]);
      gl.uniform3f(loc.uBgColor, cBg[0], cBg[1], cBg[2]);
      gl.uniform1f(loc.uGlow, s.glow);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      if (!presented) {
        presented = true;
        setReady(true);
      }
      if (animating || hovering || introPlaying) {
        frameId = requestAnimationFrame(render);
      } else {
        lastFrameTime = 0;
      }
    };

    wakeRef.current = () => {
      if (disposed || frameId) return;
      frameId = requestAnimationFrame(render);
    };
    replayRef.current = () => {
      if (disposed || !settingsRef.current.intro || reduceMotion.matches) return;
      introArmed = true;
      wakeRef.current();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(root);
    const visibilityObserver = new IntersectionObserver(
      entries => {
        visible = entries.some(entry => entry.isIntersecting);
        if (visible) wakeRef.current();
      },
      { threshold: 0 }
    );
    visibilityObserver.observe(root);
    const handleWake = () => wakeRef.current();
    const invalidateBounds = () => {
      bounds = null;
    };

    document.addEventListener('visibilitychange', handleWake);
    reduceMotion.addEventListener('change', handleWake);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', invalidateBounds, { capture: true, passive: true });

    resize();

    return () => {
      disposed = true;
      wakeRef.current = () => {};
      replayRef.current = () => {};
      configureRef.current = () => {};
      document.removeEventListener('visibilitychange', handleWake);
      reduceMotion.removeEventListener('change', handleWake);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', invalidateBounds, { capture: true });
      resizeObserver.disconnect();
      visibilityObserver.disconnect();
      if (frameId) cancelAnimationFrame(frameId);
      gl.deleteTexture(chargeTex);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className={`shape-waves ${className}`.trim()}
      data-ready={ready}
      style={{ backgroundColor }}
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="shape-waves__canvas" />
    </div>
  );
}

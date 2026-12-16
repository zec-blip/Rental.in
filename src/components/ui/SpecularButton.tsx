'use client';

import Link from 'next/link';
import {
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useRef
} from 'react';

import './SpecularButton.css';

const VERTEX = `#version 300 es
in vec2 aPos;
out vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform float uTime;
uniform vec2 uPointer;
uniform float uHover;
uniform vec3 uAccent;
uniform float uRadius;
uniform float uBorder;
in vec2 vUv;
out vec4 outColor;

float sdRoundRect(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}

void main() {
  vec2 px = vUv * uSize;
  vec2 halfSize = uSize * 0.5;
  float r = min(uRadius, min(halfSize.x, halfSize.y));
  float d = sdRoundRect(px - halfSize, halfSize - 0.5, r);

  float rim = 1.0 - smoothstep(0.0, max(uBorder * 1.4, 2.0), abs(d));

  vec2 norm = normalize(px - halfSize + 0.0001);
  float angle = atan(norm.y, norm.x);
  float sweep = pow(0.5 + 0.5 * cos(angle - uTime * 1.35), 4.0);
  float sweep2 = pow(0.5 + 0.5 * cos(angle - uTime * 1.35 + 3.14159), 5.0);

  vec2 pointerPx = uPointer * uSize;
  float pDist = length(px - pointerPx);
  float spot = exp(-pDist * pDist / (uSize.x * uSize.x * 0.18)) * uHover;

  float spec = clamp(sweep * 0.55 + sweep2 * 0.25 + spot * 1.15, 0.0, 1.0);
  vec3 col = mix(uAccent, vec3(1.0), 0.55 * spec);
  float alpha = rim * (0.22 + 0.78 * spec);

  outColor = vec4(col * alpha, alpha);
}`;

const hexToRgb01 = (hex: string): [number, number, number] => {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map(c => c + c)
          .join('')
      : clean.slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return [0.22, 0.74, 0.97];
  return [((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255];
};

export interface SpecularButtonProps {
  children: ReactNode;
  href?: string;
  onClick?: (e: MouseEvent<HTMLElement>) => void;
  accentColor?: string;
  radius?: number;
  borderWidth?: number;
  className?: string;
  style?: CSSProperties;
  type?: 'button' | 'submit' | 'reset';
}

export function SpecularButton({
  children,
  href,
  onClick,
  accentColor = '#38BDF8',
  radius = 999,
  borderWidth = 1.6,
  className = '',
  style,
  type = 'button'
}: SpecularButtonProps) {
  const hostRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ x: 0.5, y: 0.5, hover: 0, targetHover: 0 });

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: true });
    if (!gl) return;

    const compile = (typeShader: number, src: string) => {
      const s = gl.createShader(typeShader);
      if (!s) return null;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT);
    const prog = gl.createProgram();
    if (!vs || !fs || !prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');

    const uSize = gl.getUniformLocation(prog, 'uSize');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uPointer = gl.getUniformLocation(prog, 'uPointer');
    const uHover = gl.getUniformLocation(prog, 'uHover');
    const uAccent = gl.getUniformLocation(prog, 'uAccent');
    const uRadius = gl.getUniformLocation(prog, 'uRadius');
    const uBorder = gl.getUniformLocation(prog, 'uBorder');
    const rgb = hexToRgb01(accentColor);

    const resize = () => {
      const rect = host.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      canvas.height = Math.max(1, Math.round(rect.height * dpr));
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(host);

    let raf = 0;
    const start = performance.now();

    const render = (now: number) => {
      const p = pointerRef.current;
      p.hover += (p.targetHover - p.hover) * 0.12;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

      gl.uniform2f(uSize, canvas.width, canvas.height);
      gl.uniform1f(uTime, (now - start) * 0.001);
      gl.uniform2f(uPointer, p.x, 1 - p.y);
      gl.uniform1f(uHover, p.hover);
      gl.uniform3f(uAccent, rgb[0], rgb[1], rgb[2]);
      gl.uniform1f(uRadius, radius * Math.min(window.devicePixelRatio || 1, 2));
      gl.uniform1f(uBorder, borderWidth * Math.min(window.devicePixelRatio || 1, 2));

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [accentColor, radius, borderWidth]);

  const handleMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / Math.max(1, rect.width);
    const y = (e.clientY - rect.top) / Math.max(1, rect.height);
    pointerRef.current.x = x;
    pointerRef.current.y = y;
    e.currentTarget.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    e.currentTarget.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
  };

  const handleEnter = () => {
    pointerRef.current.targetHover = 1;
  };

  const handleLeave = () => {
    pointerRef.current.targetHover = 0;
  };

  const customStyle = {
    '--sb-radius': `${radius}px`,
    ...style
  } as unknown as CSSProperties;

  const inner = (
    <>
      <canvas ref={canvasRef} className="specular-btn-canvas" aria-hidden="true" />
      <span className="specular-btn-sheen" aria-hidden="true" />
      <span className="specular-btn-label">{children}</span>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        ref={el => {
          hostRef.current = el;
        }}
        className={`specular-btn ${className}`}
        style={customStyle}
        onMouseMove={handleMove}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
        onClick={onClick}
      >
        {inner}
      </Link>
    );
  }

  return (
    <button
      type={type}
      ref={el => {
        hostRef.current = el;
      }}
      className={`specular-btn ${className}`}
      style={customStyle}
      onMouseMove={handleMove}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      onClick={onClick}
    >
      {inner}
    </button>
  );
}

export default SpecularButton;

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Stars, Sparkles } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import "./App.css";

/* ------------------------------------------------------------------ */
/*  Timeline (seconds). Everything in the scene is a pure function of  */
/*  one master time value, so skipping / replaying is trivial.         */
/* ------------------------------------------------------------------ */
const T = {
  assembleStart: 1.0,
  assembleEnd: 5.2,
  popStart: 4.8, // solid phone fades in while components vanish
  popEnd: 5.6,
  closeStart: 5.8,
  closeEnd: 7.2,
  openStart: 8.0,
  openEnd: 9.4,
  flatStart: 9.4,
  flatEnd: 10.6,
  shatter: 10.9,
  textStart: 11.4,
  textEnd: 14.2,
  finalAt: 14.0,
  comingAt: 15.2,
};

const PHONE_SCALE = 0.95;

/* Android GPUs (Mali/Adreno) render bloom + additive particles much hotter than iOS,
   so mobile gets a lighter effects budget. */
const UA = typeof navigator !== "undefined" ? navigator.userAgent : "";
const IS_ANDROID = /Android/i.test(UA);
const IS_MOBILE = IS_ANDROID || /iPhone|iPad|iPod/i.test(UA) || (typeof window !== "undefined" && window.innerWidth < 768);
const TEXT_WORD = "KADAMBA";

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => {
  v = clamp01(v);
  return v * v * (3 - 2 * v);
};
const ramp = (t, a, b) => smooth((t - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
const rand = (a, b) => a + Math.random() * (b - a);

const phaseAt = (t) =>
  t < T.closeStart ? 0 : t < T.shatter ? 1 : t < T.finalAt ? 2 : t < T.comingAt ? 3 : 4;

/* Fold angle of the top half: 0 = flat, PI = closed. */
function foldAngle(t) {
  let a = mix(0, Math.PI, ramp(t, T.closeStart, T.closeEnd));
  a = mix(a, 1.2, ramp(t, T.openStart, T.openEnd));
  a = mix(a, 0, ramp(t, T.flatStart, T.flatEnd));
  return a;
}

/* ------------------------------------------------------------------ */
/*  Geometry / texture helpers                                         */
/* ------------------------------------------------------------------ */
function roundedRectShape(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

function makeBodyGeometry(w, h, d, r) {
  const depth = d - 0.02;
  const g = new THREE.ExtrudeGeometry(roundedRectShape(w, h, r), {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 3,
    curveSegments: 20,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

function makeScreenGeometry(w, h, r, v0, vs) {
  const g = new THREE.ShapeGeometry(roundedRectShape(w, h, r), 20);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    uv.setXY(i, p.getX(i) / w + 0.5, v0 + (p.getY(i) / h + 0.5) * vs);
  }
  return g;
}

function drawScreen(canvas) {
  const W = canvas.width;
  const H = canvas.height;
  const g = canvas.getContext("2d");

  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#071433");
  bg.addColorStop(0.5, "#1d2f80");
  bg.addColorStop(1, "#5b2bb8");
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);

  const glow = (x, y, r, c) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, c);
    rg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, W, H);
  };
  glow(W * 0.75, H * 0.28, 330, "rgba(120,180,255,0.55)");
  glow(W * 0.2, H * 0.78, 380, "rgba(170,110,255,0.5)");

  g.textAlign = "center";
  g.fillStyle = "#ffffff";
  g.font = "800 150px Orbitron, Inter, sans-serif";
  g.fillText("09:41", W / 2, 330);
  g.font = "500 28px Inter, sans-serif";
  g.fillStyle = "rgba(255,255,255,0.7)";
  g.fillText("MONDAY · 30 NOVEMBER", W / 2, 392);

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const x = 56 + col * 112;
      const y = 640 + row * 120;
      g.fillStyle = `rgba(255,255,255,${0.12 + 0.05 * ((row + col) % 3)})`;
      g.beginPath();
      g.roundRect(x, y, 84, 84, 24);
      g.fill();
    }
  }

  g.fillStyle = "rgba(255,255,255,0.85)";
  g.font = "700 30px Orbitron, Inter, sans-serif";
  g.fillText("KADAMBA", W / 2, 960);
}

function useScreenTexture() {
  return useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 1024;
    drawScreen(canvas);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        drawScreen(canvas);
        tex.needsUpdate = true;
      });
    }
    return tex;
  }, []);
}

function makeGlowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const gr = g.createRadialGradient(256, 256, 0, 256, 256, 256);
  gr.addColorStop(0, "rgba(40,100,255,0.55)");
  gr.addColorStop(0.5, "rgba(70,40,170,0.18)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* Sample the word as a point cloud (centered, ~6.4 units wide). */
async function computeTextTargets(count) {
  try {
    await Promise.race([
      document.fonts.load("900 200px Orbitron"),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  } catch (e) {
    /* fall back to system font */
  }
  const cw = 1700;
  const ch = 360;
  const canvas = document.createElement("canvas");
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext("2d");
  ctx.font = "900 200px Orbitron, Inter, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if ("letterSpacing" in ctx) ctx.letterSpacing = "16px";
  ctx.fillStyle = "#fff";
  ctx.fillText(TEXT_WORD, cw / 2 + 8, ch / 2);

  const img = ctx.getImageData(0, 0, cw, ch).data;
  const pts = [];
  let minX = 1e9, maxX = -1, minY = 1e9, maxY = -1;
  for (let y = 0; y < ch; y += 2) {
    for (let x = 0; x < cw; x += 2) {
      if (img[(y * cw + x) * 4 + 3] > 128) {
        pts.push(x, y);
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const n = pts.length / 2;
  if (!n) return null;

  const scale = 6.4 / (maxX - minX);
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const j = Math.floor(Math.random() * n);
    out[i * 3] = (pts[j * 2] - cx) * scale + rand(-0.01, 0.01);
    out[i * 3 + 1] = -(pts[j * 2 + 1] - cy) * scale + rand(-0.01, 0.01);
    out[i * 3 + 2] = rand(-0.04, 0.04);
  }
  return out;
}

function samplePhone() {
  const W = 1.25, H = 2.5, D = 0.16;
  const k = Math.random();
  if (k < 0.4) {
    // glowing outline
    const per = 2 * (W + H);
    const d = Math.random() * per;
    let x, y;
    if (d < W) { x = -W / 2 + d; y = H / 2; }
    else if (d < W + H) { x = W / 2; y = H / 2 - (d - W); }
    else if (d < 2 * W + H) { x = W / 2 - (d - W - H); y = -H / 2; }
    else { x = -W / 2; y = -H / 2 + (d - 2 * W - H); }
    return [x, y, (Math.random() - 0.5) * D];
  }
  if (k < 0.5) return [(Math.random() - 0.5) * W, 0, (Math.random() - 0.5) * D]; // hinge seam
  if (k < 0.85) return [(Math.random() - 0.5) * W * 0.95, (Math.random() - 0.5) * H * 0.95, D / 2];
  return [(Math.random() - 0.5) * W, (Math.random() - 0.5) * H, -D / 2];
}

function buildParticleData(count) {
  const start = new Float32Array(count * 3);
  const phone = new Float32Array(count * 3);
  const text = new Float32Array(count * 3);
  const dir = new Float32Array(count * 3);
  const rnd = new Float32Array(count);
  const size = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const u = Math.random() * 2 - 1;
    const th = Math.random() * Math.PI * 2;
    const r = rand(4, 11);
    const s = Math.sqrt(1 - u * u);
    start.set([r * s * Math.cos(th), r * u * 0.7, r * s * Math.sin(th)], i * 3);

    phone.set(samplePhone(), i * 3);

    // placeholder until the font is ready
    const u2 = Math.random() * 2 - 1;
    const th2 = Math.random() * Math.PI * 2;
    const s2 = Math.sqrt(1 - u2 * u2);
    text.set([3 * s2 * Math.cos(th2), 3 * u2, 3 * s2 * Math.sin(th2)], i * 3);

    const d = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
      .normalize()
      .multiplyScalar(rand(0.5, 1.3));
    dir.set([d.x, d.y, d.z], i * 3);

    rnd[i] = Math.random();
    size[i] = rand(1.4, 3.4) * (Math.random() > 0.97 ? 2 : 1);
  }
  return { start, phone, text, dir, rnd, size };
}

/* ------------------------------------------------------------------ */
/*  Controller: master clock + camera choreography                     */
/* ------------------------------------------------------------------ */
function Controller({ state, onPhase, flashRef, progressRef }) {
  const { camera, pointer } = useThree();
  const last = useRef(-1);
  const cam = useRef({ x: 0, y: 0 });

  useFrame((_, dt) => {
    const s = state.current;
    s.t += Math.min(dt, 0.05);
    const t = s.t;

    const phase = phaseAt(t);
    if (phase !== last.current) {
      last.current = phase;
      onPhase(phase);
    }

    const closed = foldAngle(t) / Math.PI;
    const textR = ramp(t, T.textStart, T.textEnd);
    let z = mix(11, 7.8, ramp(t, 0, 3.2));
    z -= 1.6 * closed;
    z = mix(z, 9.2, ramp(t, T.shatter, T.shatter + 0.9));
    z = mix(z, 8.4, textR);

    const k = Math.min(1, dt * 3);
    cam.current.x += (Math.sin(t * 0.3) * 0.5 * (1 - textR * 0.8) + pointer.x * 0.6 - cam.current.x) * k;
    cam.current.y += (Math.sin(t * 0.23) * 0.15 + pointer.y * 0.35 - cam.current.y) * k;

    const shake = t >= T.shatter ? Math.exp(-(t - T.shatter) * 5) * 0.14 : 0;
    camera.position.set(
      cam.current.x + (Math.random() - 0.5) * shake,
      cam.current.y + (Math.random() - 0.5) * shake,
      z
    );
    camera.lookAt(0, 0, 0);

    if (flashRef.current) {
      const bump = Math.exp(-Math.pow((t - 5.35) / 0.18, 2)) * 0.25;
      const boom = t >= T.shatter ? Math.exp(-(t - T.shatter) * 5) * 0.95 : 0;
      flashRef.current.style.opacity = String(Math.min(1, bump + boom));
    }
    if (progressRef.current) {
      progressRef.current.style.transform = `scaleX(${Math.min(1, t / T.comingAt)})`;
    }
  });
  return null;
}

/* ------------------------------------------------------------------ */
/*  Particle field: one GPU system that morphs                         */
/*  scattered -> phone hologram -> explosion -> KADAMBA                */
/* ------------------------------------------------------------------ */
const particleVertex = /* glsl */ `
  uniform float uTime, uAssemble, uBurst, uText, uPixelRatio, uOpacity;
  uniform float uTextScale, uTextY, uPhoneScale;
  attribute vec3 aStart, aPhone, aText, aDir;
  attribute float aRand, aSize;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float a = smoothstep(aRand * 0.35, aRand * 0.35 + 0.65, uAssemble);
    float t = smoothstep(aRand * 0.35, aRand * 0.35 + 0.65, uText);

    vec3 s = aStart;
    float ang = uTime * 0.25 * (1.0 - a) * (0.5 + aRand);
    float c = cos(ang);
    float sn = sin(ang);
    s.xz = mat2(c, -sn, sn, c) * s.xz;

    vec3 p = mix(s, aPhone * uPhoneScale, a);
    p += aDir * uBurst * 3.5;

    vec3 target = vec3(aText.xy * uTextScale, aText.z) + vec3(0.0, uTextY, 0.0);
    p = mix(p, target, t);

    p += 0.012 * vec3(
      sin(uTime * 2.0 + aRand * 40.0),
      cos(uTime * 1.7 + aRand * 31.0),
      sin(uTime * 1.3 + aRand * 17.0)
    ) * (0.3 + t);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixelRatio * (8.0 / -mv.z);

    vec3 cool = vec3(0.30, 0.62, 1.0);
    vec3 violet = vec3(0.62, 0.40, 1.0);
    vColor = mix(cool, violet, aRand * aRand);
    vColor = mix(vColor, vec3(0.85, 0.93, 1.0), t * 0.7 + step(0.93, aRand) * 0.5);
    vAlpha = uOpacity * (0.5 + 0.5 * aRand);
  }
`;

const particleFragment = /* glsl */ `
  uniform float uGain;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float k = smoothstep(0.5, 0.0, d);
    gl_FragColor = vec4(vColor * (0.6 + k * 1.2) * uGain, k * k * vAlpha * 1.5 * uGain);
  }
`;

function ParticleField({ state, count }) {
  const mat = useRef();
  const geom = useRef();
  const data = useMemo(() => buildParticleData(count), [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uAssemble: { value: 0 },
      uBurst: { value: 0 },
      uText: { value: 0 },
      uOpacity: { value: 1 },
      uTextScale: { value: 1 },
      uTextY: { value: 0.65 },
      uPhoneScale: { value: PHONE_SCALE },
      uGain: { value: IS_ANDROID ? 0.5 : IS_MOBILE ? 0.7 : 1 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    }),
    []
  );

  useEffect(() => {
    let alive = true;
    computeTextTargets(count).then((out) => {
      if (!alive || !out || !geom.current) return;
      const attr = geom.current.attributes.aText;
      attr.array.set(out);
      attr.needsUpdate = true;
    });
    return () => {
      alive = false;
    };
  }, [count]);

  useFrame((rs) => {
    if (!mat.current) return;
    const t = state.current.t;
    const u = mat.current.uniforms;
    u.uTime.value = t;
    u.uAssemble.value = ramp(t, T.assembleStart, T.assembleEnd);
    const b = clamp01((t - T.shatter) / 1.1);
    u.uBurst.value = t < T.shatter ? 0 : 1 - Math.pow(1 - b, 3);
    u.uText.value = ramp(t, T.textStart, T.textEnd);
    const dim = mix(1, 0.03, ramp(t, T.popStart, T.popEnd));
    u.uOpacity.value = mix(dim, 1, ramp(t, T.shatter - 0.05, T.shatter + 0.1));
    const aspect = rs.size.width / rs.size.height;
    u.uTextScale.value = Math.min(1, 0.846 * aspect);
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geom}>
        <bufferAttribute attach="attributes-position" args={[data.start, 3]} />
        <bufferAttribute attach="attributes-aStart" args={[data.start, 3]} />
        <bufferAttribute attach="attributes-aPhone" args={[data.phone, 3]} />
        <bufferAttribute attach="attributes-aText" args={[data.text, 3]} />
        <bufferAttribute attach="attributes-aDir" args={[data.dir, 3]} />
        <bufferAttribute attach="attributes-aRand" args={[data.rnd, 1]} />
        <bufferAttribute attach="attributes-aSize" args={[data.size, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        vertexShader={particleVertex}
        fragmentShader={particleFragment}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}

/* ------------------------------------------------------------------ */
/*  Metal components that fly in and snap into place                   */
/* ------------------------------------------------------------------ */
function Components({ state, count = 170 }) {
  const ref = useRef();
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const data = useMemo(
    () =>
      Array.from({ length: count }, () => {
        const u = Math.random() * 2 - 1;
        const th = Math.random() * Math.PI * 2;
        const r = rand(3.5, 8);
        const s = Math.sqrt(1 - u * u);
        return {
          start: [r * s * Math.cos(th), r * u * 0.7, r * s * Math.sin(th)],
          target: [
            rand(-0.55, 0.55) * PHONE_SCALE,
            rand(-1.15, 1.15) * PHONE_SCALE,
            rand(-0.07, 0.07),
          ],
          size: [rand(0.05, 0.16), rand(0.03, 0.1), rand(0.015, 0.04)],
          rot: [rand(-1, 1), rand(-1, 1), rand(-1, 1)],
          delay: Math.random() * 0.5,
          r: Math.random(),
        };
      }),
    [count]
  );

  useEffect(() => {
    if (!ref.current) return;
    const palette = ["#c6d2e7", "#8fa6c8", "#4f72ac", "#a9b9d2", "#d9b36a"].map(
      (c) => new THREE.Color(c)
    );
    data.forEach((_, i) => ref.current.setColorAt(i, palette[i % palette.length]));
    ref.current.instanceColor.needsUpdate = true;
  }, [data]);

  useFrame(() => {
    const m = ref.current;
    if (!m) return;
    const t = state.current.t;
    const gone = 1 - ramp(t, T.popStart + 0.1, T.popEnd + 0.3);
    m.visible = gone > 0.001;
    if (!m.visible) return;

    data.forEach((d, i) => {
      const k = smooth((t - T.assembleStart - d.delay) / (T.assembleEnd - T.assembleStart - 0.8));
      const ang = t * 0.25 * (1 - k) * (0.5 + d.r);
      const c = Math.cos(ang);
      const s = Math.sin(ang);
      const sx = d.start[0] * c - d.start[2] * s;
      const sz = d.start[0] * s + d.start[2] * c;
      dummy.position.set(
        mix(sx, d.target[0], k),
        mix(d.start[1], d.target[1], k),
        mix(sz, d.target[2], k)
      );
      const spin = (1 - k) * 6 + t * 0.1;
      dummy.rotation.set(d.rot[0] * spin, d.rot[1] * spin, d.rot[2] * spin);
      dummy.scale.set(d.size[0] * gone, d.size[1] * gone, d.size[2] * gone);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[null, null, count]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial metalness={0.9} roughness={0.25} emissive="#4f72ac" emissiveIntensity={0.15} />
    </instancedMesh>
  );
}

/* ------------------------------------------------------------------ */
/*  The foldable                                                       */
/* ------------------------------------------------------------------ */
function Lens({ position }) {
  return (
    <group position={position} rotation={[Math.PI / 2, 0, 0]}>
      <mesh>
        <cylinderGeometry args={[0.085, 0.085, 0.03, 32]} />
        <meshStandardMaterial color="#080a11" metalness={0.9} roughness={0.15} />
      </mesh>
      <mesh position={[0, -0.018, 0]}>
        <cylinderGeometry args={[0.056, 0.056, 0.02, 32]} />
        <meshPhysicalMaterial color="#14305e" metalness={0.8} roughness={0.05} clearcoat={1} emissive="#1b4d91" emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

function Phone({ state }) {
  const root = useRef();
  const top = useRef();
  const scrTop = useRef();
  const scrBot = useRef();

  const bodyGeo = useMemo(() => makeBodyGeometry(1.25, 1.25, 0.16, 0.14), []);
  const scrGeoTop = useMemo(() => makeScreenGeometry(1.13, 1.13, 0.09, 0.5, 0.5), []);
  const scrGeoBot = useMemo(() => makeScreenGeometry(1.13, 1.13, 0.09, 0, 0.5), []);
  const tex = useScreenTexture();

  useFrame(() => {
    const r = root.current;
    if (!r) return;
    const t = state.current.t;
    const visible = t >= T.popStart && t < T.shatter;
    r.visible = visible;
    if (!visible) return;

    const a = foldAngle(t);
    const closed = a / Math.PI;
    const pop = ramp(t, T.popStart, T.popEnd);
    const sc = PHONE_SCALE * mix(0.8, 1, pop);

    top.current.rotation.x = a;
    top.current.position.z = 0.17 * Math.pow(closed, 4);

    r.scale.setScalar(sc);
    r.position.y = 0.625 * closed * sc;
    r.rotation.y = 0.6 * (ramp(t, 6.2, 7.2) - ramp(t, 7.4, 8.4)) + 0.12 * Math.sin(t * 0.8);
    r.rotation.x = 0.06 * Math.sin(t * 0.5);

    const on = clamp01(1 - ramp(t, 5.8, 6.6) + ramp(t, 8.1, 9.0));
    const lvl = on * 0.85 * pop;
    scrTop.current.material.color.setScalar(lvl);
    scrBot.current.material.color.setScalar(lvl);
  });

  const bodyMat = (
    <meshPhysicalMaterial color="#7d8ab0" metalness={0.85} roughness={0.4} clearcoat={0.3} envMapIntensity={0.8} />
  );

  return (
    <group ref={root} visible={false}>
      {/* bottom half */}
      <group position={[0, -0.625, 0]}>
        <mesh geometry={bodyGeo}>{bodyMat}</mesh>
        <mesh ref={scrBot} geometry={scrGeoBot} position={[0, 0, 0.082]}>
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
      </group>

      {/* hinge */}
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.07, 0.07, 1.2, 24]} />
        <meshStandardMaterial color="#d7dcea" metalness={1} roughness={0.25} />
      </mesh>

      {/* top half (rotates around the hinge) */}
      <group ref={top}>
        <group position={[0, 0.625, 0]}>
          <mesh geometry={bodyGeo}>{bodyMat}</mesh>
          <mesh ref={scrTop} geometry={scrGeoTop} position={[0, 0, 0.082]}>
            <meshBasicMaterial map={tex} toneMapped={false} />
          </mesh>
          {/* camera module on the back */}
          <group position={[0, 0.33, -0.09]}>
            <mesh>
              <boxGeometry args={[0.62, 0.3, 0.02]} />
              <meshStandardMaterial color="#232a3a" metalness={0.9} roughness={0.3} />
            </mesh>
            <Lens position={[-0.17, 0, -0.02]} />
            <Lens position={[0.17, 0, -0.02]} />
          </group>
        </group>
      </group>
    </group>
  );
}

function Shockwave({ state }) {
  const ref = useRef();
  useFrame(() => {
    const m = ref.current;
    if (!m) return;
    const t = state.current.t - T.shatter;
    if (t < 0 || t > 1.6) {
      m.visible = false;
      return;
    }
    const k = t / 1.6;
    m.visible = true;
    m.scale.setScalar(0.2 + k * 9);
    m.material.opacity = (1 - k) * 0.8;
  });
  return (
    <mesh ref={ref} visible={false}>
      <ringGeometry args={[0.96, 1, 128]} />
      <meshBasicMaterial
        color="#7fb2ff"
        transparent
        toneMapped={false}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

function BackdropGlow({ state }) {
  const tex = useMemo(() => makeGlowTexture(), []);
  const mat = useRef();
  useFrame(() => {
    if (mat.current) {
      mat.current.opacity = 0.5 + 0.4 * ramp(state.current.t, T.textStart, T.textEnd);
    }
  });
  return (
    <mesh position={[0, 0, -14]}>
      <planeGeometry args={[34, 34]} />
      <meshBasicMaterial
        ref={mat}
        map={tex}
        transparent
        depthWrite={false}
        toneMapped={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

/* ------------------------------------------------------------------ */
/*  Scene                                                              */
/* ------------------------------------------------------------------ */
function Scene({ state, onPhase, flashRef, progressRef }) {
  const count = useMemo(() => (IS_ANDROID ? 3000 : IS_MOBILE ? 4500 : 8000), []);

  return (
    <>
      <color attach="background" args={["#03050c"]} />
      <Controller state={state} onPhase={onPhase} flashRef={flashRef} progressRef={progressRef} />

      <ambientLight intensity={0.25} />
      <pointLight position={[-4, 2, 3]} intensity={8} color="#8c54ff" />
      <pointLight position={[4, 2, 3]} intensity={10} color="#367fff" />
      <spotLight position={[0, 5, 5]} intensity={20} color="#80baff" angle={0.6} penumbra={1} />

      {/* offline-safe studio lighting (no HDR download) */}
      <Environment resolution={256}>
        <Lightformer form="rect" intensity={1.5} color="#9fc4ff" position={[0, 6, 4]} scale={[10, 3, 1]} onUpdate={(s) => s.lookAt(0, 0, 0)} />
        <Lightformer form="rect" intensity={1.2} color="#9b6bff" position={[-6, 0, 3]} scale={[3, 8, 1]} onUpdate={(s) => s.lookAt(0, 0, 0)} />
        <Lightformer form="rect" intensity={1.2} color="#3f86ff" position={[6, 0, 3]} scale={[3, 8, 1]} onUpdate={(s) => s.lookAt(0, 0, 0)} />
        <Lightformer form="ring" intensity={1} color="#ffffff" position={[0, -3, 6]} scale={4} onUpdate={(s) => s.lookAt(0, 0, 0)} />
      </Environment>

      <BackdropGlow state={state} />
      <Stars radius={60} depth={50} count={1500} factor={3} fade speed={0.6} />
      <Sparkles count={100} scale={12} size={2} speed={0.3} color="#83baff" />

      <Components state={state} />
      <Phone state={state} />
      <ParticleField state={state} count={count} />
      <Shockwave state={state} />

      <EffectComposer multisampling={IS_MOBILE ? 0 : 4}>
        {!IS_ANDROID ? (
          <Bloom intensity={IS_MOBILE ? 0.35 : 0.6} luminanceThreshold={0.85} luminanceSmoothing={0.3} mipmapBlur />
        ) : (
          <></>
        )}
        <Vignette eskil={false} offset={0.2} darkness={0.9} />
      </EffectComposer>
    </>
  );
}

/* ------------------------------------------------------------------ */
/*  UI                                                                 */
/* ------------------------------------------------------------------ */
const COPY = [
  { eyebrow: "KADAMBA MOBILES", title: ["EVERY MOBILE.", "EVERY ACCESSORY."] },
  { eyebrow: "YOUR NEXT UPGRADE", title: ["THE LATEST PHONES.", "ALL IN ONE PLACE."] },
];

function Experience({ onReplay }) {
  const state = useRef({ t: 0 });
  const flashRef = useRef();
  const progressRef = useRef();
  const [phase, setPhase] = useState(0);

  const copy = COPY[Math.min(phase, 1)];
  const skip = () => {
    state.current.t = Math.max(state.current.t, T.comingAt);
  };

  return (
    <main className="experience">
      <Canvas dpr={IS_MOBILE ? [1, 1.5] : [1, 2]} camera={{ position: [0, 0, 11], fov: 42 }}>
        <Suspense fallback={null}>
          <Scene state={state} onPhase={setPhase} flashRef={flashRef} progressRef={progressRef} />
        </Suspense>
      </Canvas>

      <div className="flash" ref={flashRef} />

      <header className="topbar">
        <div className="brand-small">
          KADAMBA <span>MOBILES.COM</span>
        </div>
        <div className="top-status">OUR STORE IS OPENING SOON</div>
      </header>

      <section key={Math.min(phase, 1)} className={`headline ${phase >= 2 ? "out" : ""}`}>
        <span>{copy.eyebrow}</span>
        <h1>
          {copy.title[0]}
          <br />
          {copy.title[1]}
        </h1>
      </section>

      <section className={`final-brand ${phase >= 3 ? "visible" : ""}`}>
        <div className="final-line" />
        <div className="final-subtitle">MOBILES &amp; ACCESSORIES</div>
        <div className={`coming ${phase >= 4 ? "show" : ""}`}>LAUNCHING SOON</div>
      </section>

      <button className="ctrl" onClick={phase >= 4 ? onReplay : skip}>
        {phase >= 4 ? "↻ REPLAY" : "SKIP ›"}
      </button>

      <footer className="footer">
        <span>© 2026 KADAMBA MOBILES</span>
        <span>PHONES · CASES · CHARGERS · AUDIO</span>
      </footer>

      <div className="progress-track">
        <div className="progress-fill" ref={progressRef} />
      </div>
    </main>
  );
}

export default function App() {
  const [run, setRun] = useState(0);
  return <Experience key={run} onReplay={() => setRun((r) => r + 1)} />;
}
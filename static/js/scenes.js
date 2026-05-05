/**
 * Three.js scenes used across the portfolio. Each scene is initialized
 * lazily (only when its container enters the viewport) and renders only
 * while it is visible. Particle / segment counts scale by device tier.
 */

import * as THREE from "three";
import {
  getDeviceTier,
  prefersReducedMotion,
  makeVisibilityGate,
  onceVisible,
} from "./utils.js";

const TIER_PARTICLES = { low: 220, medium: 380, high: 520 };
const TIER_DPR_CAP = { low: 1, medium: 1.5, high: 2 };

function makeRenderer(canvas, tier) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: tier !== "low",
    alpha: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, TIER_DPR_CAP[tier]));
  renderer.setClearColor(0x000000, 0);
  return renderer;
}

function fitToContainer(renderer, camera, canvas) {
  const parent = canvas.parentElement;
  const w = parent ? parent.clientWidth : window.innerWidth;
  const h = parent ? parent.clientHeight : window.innerHeight;
  renderer.setSize(w, h, false);
  if (camera.isPerspectiveCamera) {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
}

/* =========================================================
   Hero scene: floating "code particles" + a slow rotating
   low-poly icosahedron wireframe in the center.
   ========================================================= */
export function initHero(canvas) {
  if (!canvas) return;
  const tier = getDeviceTier();
  const reduced = prefersReducedMotion();

  const renderer = makeRenderer(canvas, tier);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 100);
  camera.position.set(0, 0, 10);
  fitToContainer(renderer, camera, canvas);

  // Core wireframe shape — gives the hero a focal "object".
  const geo = new THREE.IcosahedronGeometry(2.4, 1);
  const wire = new THREE.LineSegments(
    new THREE.WireframeGeometry(geo),
    new THREE.LineBasicMaterial({ color: 0x6aa9ff, transparent: true, opacity: 0.55 })
  );
  scene.add(wire);

  // Inner glow shell.
  const inner = new THREE.Mesh(
    new THREE.IcosahedronGeometry(2.2, 0),
    new THREE.MeshBasicMaterial({
      color: 0x1a2a55,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    })
  );
  scene.add(inner);

  // Floating particles cloud.
  const count = TIER_PARTICLES[tier];
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const r = 4 + Math.random() * 6;
    const t = Math.random() * Math.PI * 2;
    const p = Math.acos(2 * Math.random() - 1);
    positions[i * 3 + 0] = r * Math.sin(p) * Math.cos(t);
    positions[i * 3 + 1] = r * Math.sin(p) * Math.sin(t);
    positions[i * 3 + 2] = r * Math.cos(p);
    speeds[i] = 0.0008 + Math.random() * 0.0016;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0x9bb6ff,
    size: tier === "low" ? 0.05 : 0.04,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const points = new THREE.Points(pGeo, pMat);
  scene.add(points);

  // Mouse parallax target.
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  const onMove = (e) => {
    const x = (e.clientX / window.innerWidth) * 2 - 1;
    const y = (e.clientY / window.innerHeight) * 2 - 1;
    mouse.tx = x;
    mouse.ty = y;
  };
  if (!reduced && tier !== "low") {
    window.addEventListener("pointermove", onMove, { passive: true });
  }

  const onResize = () => fitToContainer(renderer, camera, canvas);
  window.addEventListener("resize", onResize);

  const gate = makeVisibilityGate(canvas, { rootMargin: "0px" });
  let raf = 0;
  const tick = () => {
    raf = requestAnimationFrame(tick);
    if (!gate.isVisible()) return;

    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;

    wire.rotation.x += reduced ? 0 : 0.0015;
    wire.rotation.y += reduced ? 0 : 0.0022;
    inner.rotation.copy(wire.rotation);

    points.rotation.y += reduced ? 0 : 0.0006;

    camera.position.x = mouse.x * 0.6;
    camera.position.y = -mouse.y * 0.4;
    camera.lookAt(0, 0, 0);

    renderer.render(scene, camera);
  };
  tick();

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("resize", onResize);
    gate.dispose();
    renderer.dispose();
    pGeo.dispose();
    pMat.dispose();
    geo.dispose();
  };
}

/* =========================================================
   About scene: small spinning torus knot used as a portrait
   stand-in. Cheap and decorative.
   ========================================================= */
export function initAbout(canvas) {
  if (!canvas) return;
  const tier = getDeviceTier();
  const reduced = prefersReducedMotion();

  const renderer = makeRenderer(canvas, tier);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
  camera.position.set(0, 0, 6);
  fitToContainer(renderer, camera, canvas);

  const geo = new THREE.TorusKnotGeometry(1.4, 0.42, tier === "low" ? 80 : 140, tier === "low" ? 12 : 18);
  const mat = new THREE.MeshNormalMaterial({ wireframe: false, flatShading: true });
  const mesh = new THREE.Mesh(geo, mat);
  scene.add(mesh);

  const onResize = () => fitToContainer(renderer, camera, canvas);
  window.addEventListener("resize", onResize);

  const gate = makeVisibilityGate(canvas);
  let raf = 0;
  const tick = () => {
    raf = requestAnimationFrame(tick);
    if (!gate.isVisible()) return;
    if (!reduced) {
      mesh.rotation.x += 0.004;
      mesh.rotation.y += 0.006;
    }
    renderer.render(scene, camera);
  };
  tick();

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", onResize);
    gate.dispose();
    renderer.dispose();
    geo.dispose();
    mat.dispose();
  };
}

/* =========================================================
   Skills scene: a sphere of points + a few highlighted nodes
   that orbit. Drag to rotate, scroll-wheel to zoom (only when
   pointer is over the canvas).
   ========================================================= */
export function initSkills(canvas) {
  if (!canvas) return;
  const tier = getDeviceTier();
  const reduced = prefersReducedMotion();

  const renderer = makeRenderer(canvas, tier);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 7);
  fitToContainer(renderer, camera, canvas);

  // Tighter point cloud arranged on a sphere.
  const count = Math.round(TIER_PARTICLES[tier] * 0.7);
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 2.4;
    const t = Math.random() * Math.PI * 2;
    const p = Math.acos(2 * Math.random() - 1);
    positions[i * 3 + 0] = r * Math.sin(p) * Math.cos(t);
    positions[i * 3 + 1] = r * Math.sin(p) * Math.sin(t);
    positions[i * 3 + 2] = r * Math.cos(p);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0xb8a4ff,
    size: 0.035,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const points = new THREE.Points(pGeo, pMat);
  scene.add(points);

  // Highlighted "skill" nodes orbiting on different planes.
  const nodes = new THREE.Group();
  const nodeCount = 12;
  for (let i = 0; i < nodeCount; i++) {
    const m = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.09, 0),
      new THREE.MeshBasicMaterial({ color: i % 2 ? 0x6aa9ff : 0x4be0c1 })
    );
    const r = 2.6;
    const t = (i / nodeCount) * Math.PI * 2;
    const tilt = (i % 3) * 0.6;
    m.userData.t = t;
    m.userData.tilt = tilt;
    m.position.set(r * Math.cos(t), Math.sin(t) * tilt, r * Math.sin(t));
    nodes.add(m);
  }
  scene.add(nodes);

  // Interaction state.
  const drag = { active: false, x: 0, y: 0, rx: 0, ry: 0, vx: 0, vy: 0 };
  const onDown = (e) => {
    drag.active = true;
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  const onMove = (e) => {
    if (!drag.active) return;
    drag.vx = (e.clientX - drag.x) * 0.005;
    drag.vy = (e.clientY - drag.y) * 0.005;
    drag.x = e.clientX;
    drag.y = e.clientY;
  };
  const onUp = () => {
    drag.active = false;
  };
  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);

  const onResize = () => fitToContainer(renderer, camera, canvas);
  window.addEventListener("resize", onResize);

  const gate = makeVisibilityGate(canvas);
  let raf = 0;
  const tick = (time) => {
    raf = requestAnimationFrame(tick);
    if (!gate.isVisible()) return;

    if (!reduced) {
      points.rotation.y += drag.vx + 0.0015;
      points.rotation.x += drag.vy + 0.0008;
      nodes.rotation.copy(points.rotation);

      // Orbit the nodes.
      const t = (time || 0) * 0.0006;
      nodes.children.forEach((n, i) => {
        const a = n.userData.t + t * (1 + i * 0.05);
        const r = 2.6 + Math.sin(a * 2) * 0.05;
        n.position.set(r * Math.cos(a), Math.sin(a) * (n.userData.tilt + 0.4), r * Math.sin(a));
      });

      // Damp velocity.
      drag.vx *= 0.92;
      drag.vy *= 0.92;
    }

    renderer.render(scene, camera);
  };
  tick();

  return () => {
    cancelAnimationFrame(raf);
    canvas.removeEventListener("pointerdown", onDown);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("resize", onResize);
    gate.dispose();
    renderer.dispose();
    pGeo.dispose();
    pMat.dispose();
  };
}

/* =========================================================
   Background canvas: a 2D starfield (no Three.js) — extremely
   cheap, always visible, runs even when the WebGL scenes are
   not in view. Skipped entirely on prefers-reduced-motion.
   ========================================================= */
export function initBackgroundStars(canvas) {
  if (!canvas) return;
  const reduced = prefersReducedMotion();
  if (reduced) return;

  const ctx = canvas.getContext("2d", { alpha: true });
  const tier = getDeviceTier();
  const baseCount = { low: 60, medium: 120, high: 180 }[tier];

  const stars = [];
  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars.length = 0;
    for (let i = 0; i < baseCount; i++) {
      stars.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: Math.random() * 1.2 + 0.2,
        a: Math.random() * 0.6 + 0.2,
        s: Math.random() * 0.4 + 0.2,
      });
    }
  }
  resize();
  window.addEventListener("resize", resize);

  let raf = 0;
  let last = 0;
  const tick = (t) => {
    raf = requestAnimationFrame(tick);
    if (t - last < 33) return; // cap ~30fps for the background
    last = t;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (const s of stars) {
      s.y += s.s * 0.2;
      if (s.y > window.innerHeight) {
        s.y = -2;
        s.x = Math.random() * window.innerWidth;
      }
      ctx.globalAlpha = s.a * (0.5 + 0.5 * Math.sin(t * 0.001 + s.x));
      ctx.fillStyle = "#aab8ff";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  tick(0);

  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
  };
}

/* =========================================================
   Entry-point helper: wire each canvas up *lazily* so we don't
   boot every WebGL context on first paint.
   ========================================================= */
export function bootScenes() {
  const bg = document.getElementById("bg-canvas");
  initBackgroundStars(bg);

  const hero = document.getElementById("hero-canvas");
  if (hero) initHero(hero); // hero is above the fold — boot immediately

  const about = document.getElementById("about-canvas");
  if (about) onceVisible(about, () => initAbout(about));

  const skills = document.getElementById("skills-canvas");
  if (skills) onceVisible(skills, () => initSkills(skills));
}

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { JULIO_LARA_AVATAR_URL } from '../data/jjmCatalog';

export type AvatarMood = 'saludo' | 'alegria' | 'explicando' | 'cotizando' | 'escuchando' | 'empatico';

interface Chatbot3DAvatarProps {
  speakingAmplitude: number;
  isSpeaking: boolean;
  isListening?: boolean;
  mood?: AvatarMood | string;
  size?: 'icon' | 'stage';
}

function normalizeMood(raw?: string): AvatarMood {
  const lower = (raw || '').toLowerCase();
  if (lower.includes('alegr') || lower.includes('feliz') || lower.includes('sonr')) return 'alegria';
  if (lower.includes('salud') || lower.includes('buenos')) return 'saludo';
  if (lower.includes('cotiz') || lower.includes('contrat')) return 'cotizando';
  if (lower.includes('escuch')) return 'escuchando';
  if (lower.includes('empat')) return 'empatico';
  return 'explicando';
}

/**
 * Flood-fills white studio backdrop starting from perimeter edges so the CEO's
 * face, glasses, hair, and light-blue shirt remain 100% opaque and crisp.
 */
function buildTransparentPortraitCanvas(img: HTMLImageElement): HTMLCanvasElement {
  const maxDim = 960;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1024, img.naturalHeight || 1536));
  const w = Math.max(64, Math.round((img.naturalWidth || 1024) * scale));
  const h = Math.max(64, Math.round((img.naturalHeight || 1536) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const visited = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let sp = 0;

  const isBgPixel = (idx: number) => {
    const p = idx * 4;
    const r = data[p];
    const g = data[p + 1];
    const b = data[p + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    return minC >= 224 && maxC - minC <= 22;
  };

  const pushIfBg = (x: number, y: number) => {
    const idx = y * w + x;
    if (!visited[idx] && isBgPixel(idx)) {
      visited[idx] = 1;
      stack[sp++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    pushIfBg(x, 0);
    pushIfBg(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    pushIfBg(0, y);
    pushIfBg(w - 1, y);
  }

  while (sp > 0) {
    const idx = stack[--sp];
    data[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) pushIfBg(x - 1, y);
    if (x + 1 < w) pushIfBg(x + 1, y);
    if (y > 0) pushIfBg(x, y - 1);
    if (y + 1 < h) pushIfBg(x, y + 1);
  }

  // Soft 1px perimeter anti-aliasing for silky hair & suit edges
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (data[idx * 4 + 3] > 0) {
        const borderCount =
          (data[(idx - 1) * 4 + 3] === 0 ? 1 : 0) +
          (data[(idx + 1) * 4 + 3] === 0 ? 1 : 0) +
          (data[(idx - w) * 4 + 3] === 0 ? 1 : 0) +
          (data[(idx + w) * 4 + 3] === 0 ? 1 : 0);
        if (borderCount > 0 && isBgPixel(idx)) {
          data[idx * 4 + 3] = Math.max(0, 170 - borderCount * 42);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

export const Chatbot3DAvatar: React.FC<Chatbot3DAvatarProps> = ({
  speakingAmplitude,
  isSpeaking,
  isListening = false,
  mood = 'alegria',
  size = 'stage',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const ampRef = useRef(speakingAmplitude);
  const speakingRef = useRef(isSpeaking);
  const listeningRef = useRef(isListening);
  const moodRef = useRef<AvatarMood>(normalizeMood(mood));

  useEffect(() => {
    ampRef.current = speakingAmplitude;
    speakingRef.current = isSpeaking;
    listeningRef.current = isListening;
    moodRef.current = normalizeMood(mood);
  }, [speakingAmplitude, isSpeaking, isListening, mood]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = size === 'icon' ? 60 : container.clientWidth || 320;
    const height = size === 'icon' ? 60 : container.clientHeight || 240;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(size === 'icon' ? 30 : 34, width / height, 0.05, 50);

    // Exact close-up face & upper-chest camera framing so facial features & expressions are 100% visible
    if (size === 'icon') {
      camera.position.set(0, 0.145, 0.88);
      camera.lookAt(0, 0.135, 0);
    } else {
      camera.position.set(0, 0.04, 1.32);
      camera.lookAt(0, 0.04, 0);
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const gl = renderer.getContext();
    const dbgInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const gpuStr = dbgInfo ? String(gl.getParameter(dbgInfo.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoftwareGl = /SwiftShader|llvmpipe|Software/i.test(gpuStr);

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Warm 3-Point Studio Portrait Lighting (illuminates face, cheeks, and joyful eyes clearly)
    const ambient = new THREE.AmbientLight(0xffffff, 1.35);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 0.85);
    keyLight.position.set(1.5, 2.2, 3.0);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.75);
    rimLight.position.set(-2.0, 1.2, -1.8);
    scene.add(rimLight);

    // Pivot centered near the upper torso / neck so head turns & joyful leaning pivot naturally
    const bodyPivot = new THREE.Group();
    bodyPivot.position.set(0, 0, 0);
    scene.add(bodyPivot);

    // Portrait Plane (exact 2:3 ratio matching 1024x1536 asset)
    // Positioned at y = -0.82 so face (top 7%-16%) sits cleanly at world Y = +0.02..+0.28
    const planeWidth = 1.6;
    const planeHeight = 2.4;
    const segX = 32;
    const segY = 48;

    const portraitGeo = new THREE.PlaneGeometry(planeWidth, planeHeight, segX, segY);
    const posAttr = portraitGeo.attributes.position as THREE.BufferAttribute;

    // Carve convex 3D volumetric facial & upper-body relief into the mesh vertices
    // Face center in local plane coordinates is roughly (0, +0.92), chest ~(0, +0.42)
    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vy = posAttr.getY(i);
      // Normalized distance from face oval (vy ~ 0.92)
      const fdx = vx / 0.22;
      const fdy = (vy - 0.92) / 0.24;
      const faceDistSq = fdx * fdx + fdy * fdy;
      const faceBulge = faceDistSq < 1.2 ? Math.max(0, 1 - faceDistSq * 0.75) * 0.14 : 0;

      // Upper torso shoulder curvature (vy ~ 0.2..0.7)
      const tdx = vx / 0.55;
      const tdy = (vy - 0.35) / 0.45;
      const torsoDistSq = tdx * tdx + tdy * tdy;
      const torsoBulge = torsoDistSq < 1.3 ? Math.max(0, 1 - torsoDistSq * 0.65) * 0.08 : 0;

      const gentleEdgeCurve = -0.04 * (vx * vx);
      posAttr.setZ(i, faceBulge + torsoBulge + gentleEdgeCurve);
    }
    portraitGeo.computeVertexNormals();

    // Save rest vertex positions for dynamic real-time mouth, cheek smile & brow articulation
    const basePositions = new Float32Array(posAttr.array as Float32Array);

    const portraitMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.72,
      metalness: 0.03,
      transparent: true,
      alphaTest: 0.03,
      side: THREE.DoubleSide,
    });

    const portraitMesh = new THREE.Mesh(portraitGeo, portraitMat);
    portraitMesh.position.set(0, -0.82, 0);
    bodyPivot.add(portraitMesh);

    // Warm Golden-Cyan Radiant Halo Ring placed cleanly BEHIND the head (zero face obstruction!)
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    });
    const haloRing = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.34, 48), haloMat);
    haloRing.position.set(0, 0.14, -0.18);
    bodyPivot.add(haloRing);

    const innerAuraMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
    });
    const innerAura = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.39, 48), innerAuraMat);
    innerAura.position.set(0, 0.14, -0.2);
    bodyPivot.add(innerAura);

    // Subtle Voice Equalizer Arc positioned BELOW the chest/collar (never blocking face!)
    const eqGroup = new THREE.Group();
    eqGroup.position.set(0, -0.32, 0.12);
    if (size === 'icon') eqGroup.visible = false;
    bodyPivot.add(eqGroup);

    const eqBars: THREE.Mesh[] = [];
    const eqMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.85,
    });
    const eqGeo = new THREE.BoxGeometry(0.022, 0.045, 0.012);
    for (let i = -3; i <= 3; i++) {
      const bar = new THREE.Mesh(eqGeo, eqMat);
      bar.position.set(i * 0.042, 0, 0);
      eqBars.push(bar);
      eqGroup.add(bar);
    }

    // Load CEO PNG & Chroma-Key White Backdrop
    let loadedTexture: THREE.CanvasTexture | null = null;
    let disposed = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (disposed) return;
      const canvas = buildTransparentPortraitCanvas(img);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy
        ? Math.min(8, renderer.capabilities.getMaxAnisotropy())
        : 1;
      tex.needsUpdate = true;
      loadedTexture = tex;
      portraitMat.map = tex;
      portraitMat.needsUpdate = true;
    };
    img.src = JULIO_LARA_AVATAR_URL;

    let lastTime = performance.now();
    let frameId = 0;

    const animate = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const t = now * 0.001;

      const speaking = speakingRef.current;
      const listening = listeningRef.current;
      const mood = moodRef.current;
      const rawAmp = speaking ? Math.max(0.26, ampRef.current) : 0.02;

      // Expressive Head & Body Pose Congruency
      let targetRotY = Math.sin(t * 0.85) * 0.09;
      let targetRotX = 0;
      let targetTiltZ = Math.sin(t * 0.7) * 0.028;
      let targetPosY = Math.sin(t * 1.9) * 0.012;
      let smileLift = 0.45; // Always warm & approachable baseline smile
      let browEnergy = 0.25;

      if (listening) {
        targetRotY = 0.14;
        targetRotX = 0.05;
        targetTiltZ = -0.055;
        smileLift = 0.55;
        browEnergy = 0.65;
        haloMat.color.setHex(0xf43f5e);
        eqMat.color.setHex(0xf43f5e);
      } else if (mood === 'alegria' || mood === 'saludo') {
        // Radiant joyful bounce, warm greeting nod & dynamic smile/brow sparkle
        targetRotY = Math.sin(t * 1.35) * 0.16;
        targetRotX = -0.02 + Math.sin(t * 2.6) * 0.045;
        targetTiltZ = Math.sin(t * 1.8) * 0.06;
        targetPosY = Math.sin(t * 2.8) * 0.018 + 0.008;
        smileLift = 1.0;
        browEnergy = 0.85 + Math.abs(Math.sin(t * 2.2)) * 0.3;
        haloMat.color.setHex(0xfbbf24);
        eqMat.color.setHex(0x34d399);
      } else if (mood === 'cotizando') {
        targetRotY = Math.sin(t * 1.1) * 0.13;
        targetRotX = -0.025 + Math.sin(t * 3.0) * 0.03 * rawAmp;
        targetTiltZ = Math.sin(t * 1.5) * 0.04;
        smileLift = 0.82;
        browEnergy = 0.65;
        haloMat.color.setHex(0x34d399);
        eqMat.color.setHex(0xfbbf24);
      } else if (mood === 'empatico') {
        targetRotY = Math.sin(t * 0.7) * 0.1;
        targetRotX = 0.03;
        targetTiltZ = 0.05;
        smileLift = 0.72;
        browEnergy = 0.45;
        haloMat.color.setHex(0xa78bfa);
        eqMat.color.setHex(0xa78bfa);
      } else {
        // 'explicando'
        targetRotY = Math.sin(t * 1.05) * (speaking ? 0.16 : 0.09);
        targetRotX = speaking ? Math.sin(t * 4.2) * 0.045 * rawAmp : Math.sin(t * 1.2) * 0.02;
        targetTiltZ = speaking ? Math.sin(t * 2.1) * 0.05 : Math.sin(t * 0.8) * 0.025;
        smileLift = speaking ? 0.78 : 0.55;
        browEnergy = speaking ? 0.6 + Math.abs(Math.sin(t * 3.1)) * 0.4 : 0.3;
        haloMat.color.setHex(speaking ? 0x34d399 : 0x38bdf8);
        eqMat.color.setHex(0x34d399);
      }

      bodyPivot.rotation.y = THREE.MathUtils.damp(bodyPivot.rotation.y, targetRotY, 6, dt);
      bodyPivot.rotation.x = THREE.MathUtils.damp(bodyPivot.rotation.x, targetRotX, 6, dt);
      bodyPivot.rotation.z = THREE.MathUtils.damp(bodyPivot.rotation.z, targetTiltZ, 6, dt);
      bodyPivot.position.y = THREE.MathUtils.damp(bodyPivot.position.y, targetPosY, 7, dt);

      // Dynamic Real-Time 3D Facial Feature Mesh Articulation (Jaw speech + joyful cheek/smile lift + lively brows)
      const speechPulse = speaking ? Math.abs(Math.sin(t * 13.5)) * rawAmp : 0;
      const arr = posAttr.array as Float32Array;
      for (let i = 0; i < posAttr.count; i++) {
        const idx = i * 3;
        const bx = basePositions[idx];
        const by = basePositions[idx + 1];
        const bz = basePositions[idx + 2];

        let ny = by;
        let nz = bz;

        // Mouth & lower jaw region on portrait plane: y ~ [0.82 .. 0.90], |x| < 0.12
        if (by >= 0.80 && by <= 0.91 && Math.abs(bx) <= 0.13) {
          const distX = 1 - Math.abs(bx) / 0.13;
          const mouthCornerWeight = Math.max(0, Math.abs(bx) / 0.085);
          // Joyful cheek/smile corner uplift
          ny += smileLift * 0.008 * mouthCornerWeight;
          // Lip/jaw vertical articulation synced to speech waveform
          if (by < 0.885) {
            ny -= speechPulse * 0.015 * distX;
            nz += speechPulse * 0.01 * distX;
          }
        }

        // Upper cheek warmth (under glasses: y ~ [0.91 .. 0.98])
        if (by > 0.91 && by <= 0.98 && Math.abs(bx) <= 0.14) {
          ny += smileLift * 0.005;
          nz += smileLift * 0.006;
        }

        // Eyebrows & forehead expression (y ~ [1.01 .. 1.09])
        if (by >= 1.01 && by <= 1.10 && Math.abs(bx) <= 0.14) {
          const distX = 1 - Math.abs(bx) / 0.14;
          ny += browEnergy * 0.007 * distX;
        }

        arr[idx + 1] = ny;
        arr[idx + 2] = nz;
      }
      posAttr.needsUpdate = true;

      // Halo & chest equalizer energy
      haloMat.opacity = speaking ? 0.3 + rawAmp * 0.25 : 0.18;
      haloRing.scale.setScalar(1 + (speaking ? rawAmp * 0.12 : Math.sin(t * 2) * 0.03));
      innerAura.scale.setScalar(1 + (speaking ? rawAmp * 0.16 : Math.cos(t * 1.6) * 0.04));

      eqMat.opacity = speaking ? 0.92 : 0.3;
      eqBars.forEach((bar, idx) => {
        const distCenter = 1 - Math.abs(idx - 3) * 0.18;
        const targetScale = speaking
          ? 0.45 + Math.abs(Math.sin(t * 14 + idx * 1.05)) * rawAmp * 2.2 * distCenter
          : 0.22 + Math.sin(t * 2.4 + idx) * 0.06;
        bar.scale.y = THREE.MathUtils.damp(bar.scale.y, Math.max(0.18, targetScale), 14, dt);
      });

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };

    frameId = requestAnimationFrame(animate);

    const handleResize = () => {
      if (!container || size === 'icon') return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 240;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      if (loadedTexture) loadedTexture.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [size]);

  return (
    <div
      ref={containerRef}
      className={
        size === 'icon'
          ? 'w-[60px] h-[60px] rounded-full bg-gradient-to-br from-[#0B2347] via-[#00355F] to-[#0E3F73] border-2 border-sky-300/80 overflow-hidden shrink-0 shadow-lg'
          : 'w-full h-60 bg-gradient-to-b from-[#06152E] via-[#0A2752] to-[#0E3870] border border-sky-400/50 overflow-hidden relative'
      }
      aria-label="Agente J2M · Rostro y Expresiones en Vivo 3D"
    />
  );
};

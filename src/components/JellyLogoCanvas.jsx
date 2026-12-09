import { Component, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import nuranovaMark from "../assets/nuranova-mark.png";
import { NURANOVA_MARK_CONTOURS } from "../data/nuranovaMarkPaths";
import "./JellyLogoCanvas.css";

const HOLD_BLAST_SECONDS = 1.6;
const DRAG_BLAST_SECONDS = 3.0;
const DRAG_THRESHOLD_PX = 14;
const INHALE_SECONDS = 0.055;
const BLAST_SECONDS = 1.05;
const REFORM_SECONDS = 1.45;
const ZONE_COUNT = 8;
const BASE_ROT_Y = 0.27; // sculptural 3/4 angle showcasing the metallic beveled left wall
const BASE_ROT_X = -0.04;
const RING_RADIUS = 27;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

// =============================================================================
// SHADER 1: Solid 3D Extruded Brushed-Cobalt "N" with Localized Organic Dissolve
// =============================================================================
const SOLID_N_VERTEX_SHADER = /* glsl */ `
  varying vec3 vLocalPos;
  varying vec3 vLocalNormal;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  void main() {
    vLocalPos = position;
    vLocalNormal = normalize(normal);
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SOLID_N_FRAGMENT_SHADER = /* glsl */ `
  uniform float uDark;
  uniform float uTime;
  uniform float uGlobalDissolve;
  uniform float uCharge;
  uniform float uEntrance;
  uniform vec2 uCursorLocal;
  uniform float uCursorActive;
  uniform vec4 uZones[8]; // xy = local pos, z = radius, w = strength (0..1)

  varying vec3 vLocalPos;
  varying vec3 vLocalNormal;
  varying vec3 vNormalView;
  varying vec3 vViewDir;

  float sq(float x) {
    return x * x;
  }

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm2(vec2 p) {
    float v = 0.0;
    v += 0.56 * noise2(p);
    v += 0.28 * noise2(p * 2.13 + vec2(1.7, 9.2));
    v += 0.16 * noise2(p * 4.21 + vec2(8.3, 2.8));
    return v;
  }

  void main() {
    if (uGlobalDissolve > 0.96) discard;

    vec2 p2 = vLocalPos.xy;
    float orgNoise = fbm2(p2 * 13.5 + vec2(uTime * 0.35, -uTime * 0.28));
    float microBubble = noise2(p2 * 28.0 - vec2(uTime * 0.6, uTime * 0.45));

    // Combine localized cursor-wake dissolve zones
    float zoneField = 0.0;
    for (int i = 0; i < 8; i++) {
      vec4 z = uZones[i];
      if (z.w > 0.004 && z.z > 0.001) {
        float d = length(p2 - z.xy);
        // Organic bubbly melt boundary around each cursor point
        float edgeDistort = (orgNoise - 0.5) * 0.48 + (microBubble - 0.5) * 0.18;
        float nd = d / z.z + edgeDistort;
        float contrib = smoothstep(1.18, 0.22, nd) * z.w;
        zoneField = max(zoneField, contrib);
      }
    }

    // Smooth global dissolve (when shaking, dragging hard, charging long-press, or blasting)
    float diag = clamp((p2.x + 0.38) * 0.72 + (0.52 - p2.y) * 0.42, 0.0, 1.0);
    float globalNoise = orgNoise * 0.62 + microBubble * 0.2 + diag * 0.18;
    float globalField = smoothstep(globalNoise - 0.24, globalNoise + 0.12, uGlobalDissolve * 1.18);

    float dissolve = max(zoneField, globalField);

    // Subtle boot entrance reveal wave
    float entranceCut = smoothstep(0.0, 1.0, uEntrance);
    if (entranceCut < 0.995) {
      float rev = smoothstep(diag - 0.25, diag + 0.1, entranceCut * 1.25 - 0.1);
      if (rev < 0.05) discard;
    }

    // Carve out solid mesh where glossy jelly particles take over
    if (dissolve > 0.54) discard;

    vec3 N = normalize(vNormalView);
    if (!gl_FrontFacing) N = -N;
    vec3 V = normalize(vViewDir);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 2.35);

    float absNZ = abs(vLocalNormal.z);
    float isFront = smoothstep(0.72, 0.96, absNZ);
    float isSide = 1.0 - smoothstep(0.08, 0.36, absNZ);
    float isBevel = clamp(1.0 - isFront - isSide, 0.0, 1.0);

    // Rich sapphire / cobalt-indigo to electric-blue gradient matching the prototype
    float gx = clamp((p2.x + 0.36) / 0.72, 0.0, 1.0);
    float gy = clamp((p2.y + 0.52) / 1.04, 0.0, 1.0);

    vec3 deepNavy = mix(vec3(0.06, 0.14, 0.52), vec3(0.02, 0.07, 0.30), uDark);
    vec3 royalBlue = mix(vec3(0.11, 0.28, 0.86), vec3(0.05, 0.20, 0.72), uDark);
    vec3 electricBlue = mix(vec3(0.04, 0.48, 1.0), vec3(0.03, 0.44, 0.99), uDark);
    vec3 brightCyan = vec3(0.32, 0.78, 1.0);

    vec3 baseCol = mix(royalBlue, electricBlue, smoothstep(0.12, 0.92, gx * 0.78 + (1.0 - gy) * 0.22));
    baseCol = mix(deepNavy, baseCol, 0.45 + 0.55 * smoothstep(-0.35, 0.4, p2.x * 0.6 + p2.y * 0.4));

    // Brushed anisotropic metallic diagonal sheen across the front face
    vec2 brushCoord = vec2(
      dot(p2, vec2(0.84, 0.54)) * 95.0,
      dot(p2, vec2(-0.54, 0.84)) * 9.0
    );
    float brushGrain = noise2(brushCoord) * 0.65 + noise2(brushCoord * 2.4) * 0.35;
    float sheenAxis = dot(p2, vec2(0.74, 0.67));
    float sheenShift = sin(uTime * 0.55) * 0.06 + (uCursorActive > 0.01 ? uCursorLocal.x * 0.22 : 0.0);
    float mainBand = exp(-sq((sheenAxis - (0.04 + sheenShift)) * 4.8));
    float subBand = exp(-sq((sheenAxis + 0.24 - sheenShift * 0.6) * 7.2));
    float upperFinBand = exp(-sq((sheenAxis - 0.36) * 5.6));

    // Studio key lights
    vec3 L1 = normalize(vec3(-0.58, 0.66, 0.78));
    vec3 L2 = normalize(vec3(0.76, 0.44, 0.56));
    vec3 L3 = normalize(vec3(0.15, -0.82, 0.45));
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);

    float diff1 = clamp(dot(N, L1) * 0.55 + 0.45, 0.0, 1.0);
    float spec1 = pow(clamp(dot(N, H1), 0.0, 1.0), 34.0);
    float spec2 = pow(clamp(dot(N, H2), 0.0, 1.0), 46.0);

    // Front brushed metallic face shading
    vec3 frontCol = baseCol * (0.52 + 0.68 * diff1);
    frontCol *= (0.90 + 0.18 * brushGrain);
    frontCol += mix(vec3(0.16, 0.52, 1.0), vec3(0.55, 0.82, 1.0), mainBand) * mainBand * (0.48 + 0.28 * brushGrain);
    frontCol += vec3(0.10, 0.42, 0.96) * subBand * 0.28;
    frontCol += vec3(0.18, 0.60, 1.0) * upperFinBand * 0.38;
    frontCol += vec3(0.86, 0.95, 1.0) * (spec1 * 0.34 + spec2 * 0.42);

    // Subtle dark shadow trough in the lower fold of the N for dramatic sculptural depth
    float foldShadow = exp(-sq(length(p2 - vec2(-0.08, 0.08)) * 3.8));
    frontCol *= mix(1.0, mix(0.82, 0.58, uDark), foldShadow * 0.65);

    // Interactive soft specular spot following cursor even slightly outside the particle radius
    if (uCursorActive > 0.01) {
      float cd = length(p2 - uCursorLocal);
      float cursorGlow = exp(-cd * cd * 22.0) * uCursorActive;
      frontCol += vec3(0.24, 0.78, 1.0) * cursorGlow * 0.34;
    }

    // Thick extruded brushed-chrome-cobalt side wall shading (prototype's gleaming left edge!)
    float sideStripe = 0.5 + 0.5 * sin(p2.y * 14.5 + vLocalPos.z * 9.0 + 0.9);
    float sideHighlight = exp(-sq((p2.y - 0.19) * 5.2)) + exp(-sq((p2.y + 0.22) * 6.5)) * 0.45;
    float sideGrain = noise2(vec2(vLocalPos.z * 85.0, p2.y * 18.0));
    vec3 sideBase = mix(vec3(0.09, 0.20, 0.54), vec3(0.04, 0.10, 0.30), uDark);
    vec3 sideChrome = mix(vec3(0.52, 0.76, 1.0), vec3(0.74, 0.89, 1.0), uDark);
    vec3 sideCol = mix(sideBase, sideChrome, clamp(sideHighlight * 0.78 + sideStripe * 0.22, 0.0, 1.0));
    sideCol *= (0.86 + 0.24 * sideGrain);
    sideCol += vec3(0.85, 0.94, 1.0) * (spec1 * 0.65 + pow(clamp(dot(N, L3), 0.0, 1.0), 4.0) * 0.25);

    // Luminous beveled rim highlight outlining the entire N contour & diagonal gap
    float topRimBoost = smoothstep(-0.35, 0.48, p2.y) * 0.55 + 0.45;
    vec3 bevelCol = mix(electricBlue * 1.25, vec3(0.68, 0.92, 1.0), clamp(0.45 + fresnel * 0.55, 0.0, 1.0));
    bevelCol *= mix(1.05, 1.48, uDark) * (0.65 + 0.55 * topRimBoost + spec1 * 0.5 + spec2 * 0.6);

    vec3 col = frontCol * isFront + sideCol * isSide + bevelCol * isBevel;

    // Crisp Fresnel rim glow around edges
    col += brightCyan * fresnel * mix(0.32, 0.76, uDark);

    // Charge tint shift during long-press / continuous drag
    col = mix(col, col + vec3(0.16, 0.76, 1.0) * 0.65, clamp(uCharge * 0.85, 0.0, 1.0));

    // Molten glowing electric-cyan liquid rim right where solid N turns into jelly particles!
    float meltRim = smoothstep(0.28, 0.52, dissolve) * (1.0 - smoothstep(0.52, 0.55, dissolve));
    vec3 moltenColor = mix(vec3(0.22, 0.84, 1.0), vec3(0.82, 0.97, 1.0), smoothstep(0.42, 0.53, dissolve));
    col += moltenColor * meltRim * mix(0.95, 1.55, uDark);

    // Soft opacity feather right on the carved micro-edge for buttery fusion
    float alpha = 1.0 - smoothstep(0.49, 0.54, dissolve);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
  }
`;

// =============================================================================
// SHADER 2: Glossy 3D Translucent Jelly Particles (emerge from dissolved areas!)
// =============================================================================
const JELLY_VERTEX_SHADER = /* glsl */ `
  attribute float aEnergy;

  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vColor;
  varying float vEnergy;

  mat3 cofactorMat3(mat3 m) {
    vec3 c0 = cross(m[1], m[2]);
    vec3 c1 = cross(m[2], m[0]);
    vec3 c2 = cross(m[0], m[1]);
    return mat3(c0, c1, c2);
  }

  void main() {
    #ifdef USE_INSTANCING
      mat4 localToWorld = modelMatrix * instanceMatrix;
      mat3 mv3 = mat3(viewMatrix * localToWorld);
      float invScale = 1.0 / max(length(mv3[0]), 0.0001);
      mat3 normalMat = cofactorMat3(mv3 * invScale);
      vec4 mvPosition = viewMatrix * localToWorld * vec4(position, 1.0);
    #else
      mat3 normalMat = normalMatrix;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    #endif

    vNormalView = normalize(normalMat * normal);
    vViewDir = normalize(-mvPosition.xyz);

    #ifdef USE_INSTANCING_COLOR
      vColor = instanceColor;
    #else
      vColor = vec3(0.10, 0.44, 0.98);
    #endif

    vEnergy = aEnergy;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const JELLY_FRAGMENT_SHADER = /* glsl */ `
  uniform float uDark;

  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vColor;
  varying float vEnergy;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewDir);

    vec3 L1 = normalize(vec3(-0.54, 0.72, 0.84));
    vec3 L2 = normalize(vec3(0.68, -0.52, 0.54));
    vec3 H1 = normalize(L1 + V);
    vec3 H2 = normalize(L2 + V);

    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float wrapDiffuse = clamp((dot(N, L1) + 0.62) / 1.62, 0.0, 1.0);
    float coreTransmission = pow(ndotv, 1.4);
    float fresnel = pow(1.0 - ndotv, 2.2);

    float energyClamp = clamp(vEnergy, 0.0, 1.5);
    vec3 hotCyan = vec3(0.24, 0.88, 1.0);
    vec3 deepTint = vColor * mix(vec3(0.50, 0.56, 0.86), vec3(0.36, 0.46, 0.88), uDark);
    vec3 brightCore = mix(vColor * 1.18 + vec3(0.03, 0.12, 0.24), vColor * 1.38 + vec3(0.05, 0.20, 0.36), uDark);

    vec3 body = mix(deepTint, brightCore, wrapDiffuse * 0.66 + coreTransmission * 0.34);

    // Subsurface cyan caustic bounce
    float bounce = pow(clamp(dot(N, L2) * 0.5 + 0.5, 0.0, 1.0), 3.0);
    vec3 causticColor = mix(vec3(0.14, 0.76, 0.99), vec3(0.26, 0.90, 1.0), uDark);
    body += causticColor * bounce * mix(0.24, 0.38, uDark);

    // Energy / charge glow boost
    body = mix(body, mix(body + hotCyan * 0.44, hotCyan, 0.34), clamp(energyClamp * 0.68, 0.0, 0.88));

    float specSharp = pow(clamp(dot(N, H1), 0.0, 1.0), 54.0);
    float specSoft = pow(clamp(dot(N, H1), 0.0, 1.0), 12.0);
    float specBounce = pow(clamp(dot(N, H2), 0.0, 1.0), 22.0);

    vec3 rimColor = mix(vec3(0.52, 0.88, 1.0), vec3(0.36, 0.90, 1.0), uDark);
    vec3 finalColor = body;
    finalColor += vec3(0.92, 0.97, 1.0) * specSoft * mix(0.24, 0.30, uDark);
    finalColor += vec3(1.0) * specSharp * mix(0.98, 1.12, uDark);
    finalColor += causticColor * specBounce * 0.28;
    finalColor += rimColor * fresnel * mix(0.46, 0.84, uDark);
    finalColor += vec3(0.68, 0.96, 1.0) * energyClamp * (0.22 + fresnel * 0.48);

    float alpha = mix(0.91, 0.99, clamp(coreTransmission * 0.42 + fresnel * 0.66 + specSharp, 0.0, 1.0));
    gl_FragColor = vec4(finalColor, clamp(alpha, 0.0, 0.995));
  }
`;

// =============================================================================
// SHADER 3: Ambient Backdrop Halo, Floor Reflection Pools & Blast Shockwave
// =============================================================================
const QUAD_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const AURA_FRAGMENT_SHADER = /* glsl */ `
  uniform float uDark;
  uniform float uCharge;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float d = length(p);
    float falloff = exp(-d * d * 3.4);
    vec3 leftCol = vec3(0.10, 0.22, 0.72);
    vec3 rightCol = vec3(0.03, 0.48, 0.98);
    vec3 col = mix(leftCol, rightCol, clamp(vUv.x, 0.0, 1.0));
    col = mix(col, vec3(0.18, 0.84, 1.0), uCharge * 0.55);

    float baseAlpha = mix(0.085, 0.28, uDark) + uCharge * mix(0.10, 0.20, uDark);
    float alpha = falloff * baseAlpha;
    if (alpha <= 0.002) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

const FLOOR_GLOW_FRAGMENT_SHADER = /* glsl */ `
  uniform float uDark;
  uniform float uStrength;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    // Left base reflection pool + right needle-tip reflection hotspot (matches prototype floor!)
    vec2 dLeft = (p - vec2(-0.24, 0.0)) * vec2(1.55, 2.9);
    vec2 dTip = (p - vec2(0.42, -0.02)) * vec2(2.6, 3.6);
    vec2 dWide = (p - vec2(0.05, 0.02)) * vec2(0.95, 2.3);

    float glowLeft = exp(-dot(dLeft, dLeft) * 2.6);
    float glowTip = exp(-dot(dTip, dTip) * 3.2);
    float glowWide = exp(-dot(dWide, dWide) * 1.9);

    vec3 deepBlue = mix(vec3(0.12, 0.36, 0.88), vec3(0.06, 0.36, 0.96), uDark);
    vec3 hotTip = mix(vec3(0.22, 0.58, 1.0), vec3(0.48, 0.88, 1.0), uDark);
    vec3 col = deepBlue * (glowWide * 0.55 + glowLeft * 0.95) + hotTip * (glowTip * 1.15 + glowLeft * 0.32);

    float intensity = glowWide * 0.32 + glowLeft * 0.58 + glowTip * 0.68;
    float alpha = clamp(intensity * uStrength * mix(0.22, 0.56, uDark), 0.0, 0.78);
    if (alpha <= 0.002) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

const SHOCKWAVE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uProgress;
  uniform float uOpacity;
  uniform float uDark;
  varying vec2 vUv;

  void main() {
    vec2 p = vUv * 2.0 - 1.0;
    float d = length(p);
    float ringPos = mix(0.08, 0.92, uProgress);
    float thickness = mix(0.10, 0.032, uProgress);
    float ring = smoothstep(thickness, 0.0, abs(d - ringPos));
    float innerGlow = smoothstep(ringPos, ringPos * 0.55, d) * (1.0 - uProgress) * 0.14;

    vec3 col = mix(vec3(0.12, 0.48, 0.99), vec3(0.22, 0.90, 1.0), clamp(uProgress * 1.15, 0.0, 1.0));
    if (uDark > 0.5) {
      col = mix(vec3(0.32, 0.64, 1.0), vec3(0.34, 0.94, 1.0), uProgress);
    }

    float a = (ring * 0.76 + innerGlow) * uOpacity * (1.0 - smoothstep(0.88, 1.0, d));
    if (a <= 0.002) discard;
    gl_FragColor = vec4(col, a);
  }
`;

function seededHash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function enrichJellyColor(r, g, b, nx) {
  const color = new THREE.Color(r / 255, g / 255, b / 255);
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);
  const rightBias = THREE.MathUtils.clamp((nx + 0.36) / 0.72, 0, 1);
  color.setHSL(
    THREE.MathUtils.lerp(hsl.h, 0.585, rightBias * 0.22),
    Math.min(1, hsl.s * 1.12 + 0.08),
    THREE.MathUtils.clamp(hsl.l * 1.06 + rightBias * 0.06, 0.28, 0.60)
  );
  return color;
}

function buildExtrudedLogoGeometry() {
  const shapes = NURANOVA_MARK_CONTOURS.map((pts) => {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) {
      shape.lineTo(pts[i][0], pts[i][1]);
    }
    shape.closePath();
    return shape;
  });

  const depth = 0.132;
  const geom = new THREE.ExtrudeGeometry(shapes, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.019,
    bevelSize: 0.0062,
    bevelOffset: 0,
    bevelSegments: 5,
    curveSegments: 1,
  });
  geom.translate(0, 0, -depth * 0.5);
  geom.computeVertexNormals();
  return geom;
}

function sampleLogoParticles(image, targetCount) {
  const gridW = 192;
  const gridH = Math.round((image.naturalHeight / image.naturalWidth) * gridW);
  const canvas = document.createElement("canvas");
  canvas.width = gridW;
  canvas.height = gridH;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return [];

  ctx.clearRect(0, 0, gridW, gridH);
  ctx.drawImage(image, 0, 0, gridW, gridH);
  const { data } = ctx.getImageData(0, 0, gridW, gridH);

  const isOpaque = (x, y) => {
    if (x < 0 || y < 0 || x >= gridW || y >= gridH) return false;
    return data[(y * gridW + x) * 4 + 3] > 110;
  };

  let minX = gridW;
  let maxX = 0;
  let minY = gridH;
  let maxY = 0;
  let opaquePixels = 0;

  for (let y = 0; y < gridH; y += 1) {
    for (let x = 0; x < gridW; x += 1) {
      if (isOpaque(x, y)) {
        opaquePixels += 1;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (opaquePixels === 0 || maxX <= minX || maxY <= minY) return [];

  const boxW = maxX - minX;
  const boxH = maxY - minY;
  const scaleNorm = 1 / Math.max(boxW, boxH);
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;

  const edgeClearance = (x, y) => {
    const radii = [1, 2, 4, 6, 9];
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [0.7, 0.7],
      [-0.7, 0.7],
      [0.7, -0.7],
      [-0.7, -0.7],
    ];
    for (let rIdx = 0; rIdx < radii.length; rIdx += 1) {
      const r = radii[rIdx];
      for (let dIdx = 0; dIdx < dirs.length; dIdx += 1) {
        const sx = Math.round(x + dirs[dIdx][0] * r);
        const sy = Math.round(y + dirs[dIdx][1] * r);
        if (!isOpaque(sx, sy)) return rIdx / radii.length;
      }
    }
    return 1;
  };

  const particles = [];
  const occupied = [];
  const stepBase = Math.sqrt(opaquePixels / (targetCount * 0.92));

  const tryAdd = (px, py, clearance, minDist, radiusFactor, seedIdx) => {
    const ix = Math.round(px);
    const iy = Math.round(py);
    if (!isOpaque(ix, iy)) return false;

    const minDistSq = minDist * minDist;
    for (let i = 0; i < occupied.length; i += 2) {
      const dx = occupied[i] - px;
      const dy = occupied[i + 1] - py;
      if (dx * dx + dy * dy < minDistSq) return false;
    }

    occupied.push(px, py);
    const offset = (iy * gridW + ix) * 4;
    const nx = (px - cx) * scaleNorm;
    const ny = -(py - cy) * scaleNorm;
    const color = enrichJellyColor(data[offset], data[offset + 1], data[offset + 2], nx);

    const isTail = px > minX + boxW * 0.66 && py > minY + boxH * 0.68;
    // Match solid 3D extruded thickness (z in [-0.072, +0.072])
    const layerPick = (seededHash(seedIdx * 3.1 + 1) - 0.36) * 0.125;
    const domeZ = layerPick * (isTail ? 0.55 : 0.7 + clearance * 0.35);

    const sizeJitter = 0.84 + seededHash(seedIdx * 2.7 + 3) * 0.34;
    const baseRadius =
      stepBase * scaleNorm * radiusFactor * sizeJitter * (isTail ? 0.72 : 1.0);

    const diagPhase = THREE.MathUtils.clamp(
      ((px - minX) / boxW) * 0.58 + ((py - minY) / boxH) * 0.42,
      0,
      1
    );

    const mass = THREE.MathUtils.clamp(0.54 + clearance * 0.68 + (sizeJitter - 1) * 0.28, 0.45, 1.45);

    particles.push({
      homeX: nx,
      homeY: ny,
      homeZ: domeZ,
      baseRadius,
      mass,
      clearance,
      diagPhase,
      seed: seededHash(seedIdx * 5.3 + 11) * Math.PI * 2,
      r: color.r,
      g: color.g,
      b: color.b,
    });
    return true;
  };

  let seedCounter = 1;

  // Pass 1: crisp rim & tapered tail droplets
  const edgeStep = Math.max(1.45, stepBase * 0.66);
  for (let y = minY; y <= maxY; y += edgeStep) {
    const rowShift = (Math.floor(y / edgeStep) % 2) * (edgeStep * 0.5);
    for (let x = minX; x <= maxX; x += edgeStep) {
      const px = x + rowShift + (seededHash(seedCounter++) - 0.5) * edgeStep * 0.28;
      const py = y + (seededHash(seedCounter++) - 0.5) * edgeStep * 0.28;
      const ix = Math.round(px);
      const iy = Math.round(py);
      if (!isOpaque(ix, iy)) continue;

      const clearance = edgeClearance(ix, iy);
      if (clearance <= 0.22) {
        const isTail = px > minX + boxW * 0.66 && py > minY + boxH * 0.68;
        const minDist = stepBase * (isTail ? 0.54 : 0.72);
        tryAdd(px, py, clearance, minDist, isTail ? 0.44 : 0.48, seedCounter);
      }
    }
  }

  // Pass 2: plump interior jelly beads
  const bodyStep = stepBase * 0.90;
  const rowStep = bodyStep * 0.866;
  let rowIndex = 0;
  for (let y = minY; y <= maxY; y += rowStep) {
    const shift = (rowIndex % 2) * (bodyStep * 0.5);
    rowIndex += 1;
    for (let x = minX; x <= maxX; x += bodyStep) {
      const px = x + shift + (seededHash(seedCounter++) - 0.5) * bodyStep * 0.34;
      const py = y + (seededHash(seedCounter++) - 0.5) * rowStep * 0.34;
      const ix = Math.round(px);
      const iy = Math.round(py);
      if (!isOpaque(ix, iy)) continue;

      const clearance = edgeClearance(ix, iy);
      const radiusFactor = 0.52 + clearance * 0.24;
      tryAdd(px, py, clearance, stepBase * 0.78, radiusFactor, seedCounter);
    }
  }

  return particles;
}

class CanvasErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    this.props.onError?.();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function HybridJellyLogoScene({
  particles,
  theme,
  bootReady,
  isMobile,
  layoutRef,
  interactionRef,
  onFirstInteract,
  onChargeUi,
}) {
  const { camera, size } = useThree();
  const solidRef = useRef(null);
  const floorRef = useRef(null);
  const auraRef = useRef(null);
  const shockwaveRef = useRef(null);
  const meshRef = useRef(null);

  const count = particles.length;

  // Geometries
  const solidGeometry = useMemo(() => buildExtrudedLogoGeometry(), []);
  const sphereGeometry = useMemo(
    () => new THREE.SphereGeometry(1, isMobile ? 12 : 16, isMobile ? 9 : 12),
    [isMobile]
  );

  useEffect(() => () => solidGeometry.dispose(), [solidGeometry]);
  useEffect(() => () => sphereGeometry.dispose(), [sphereGeometry]);

  const energyArray = useMemo(() => new Float32Array(Math.max(1, count)), [count]);

  const zoneUniforms = useMemo(
    () => Array.from({ length: ZONE_COUNT }, () => new THREE.Vector4(10, 10, 0.01, 0)),
    []
  );

  // Materials
  const solidMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SOLID_N_VERTEX_SHADER,
        fragmentShader: SOLID_N_FRAGMENT_SHADER,
        uniforms: {
          uDark: { value: theme === "dark" ? 1 : 0 },
          uTime: { value: 0 },
          uGlobalDissolve: { value: 0 },
          uCharge: { value: 0 },
          uEntrance: { value: bootReady ? 1 : 0 },
          uCursorLocal: { value: new THREE.Vector2(10, 10) },
          uCursorActive: { value: 0 },
          uZones: { value: zoneUniforms },
        },
        transparent: true,
        depthWrite: true,
        depthTest: true,
        side: THREE.DoubleSide,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [zoneUniforms]
  );

  const jellyMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: JELLY_VERTEX_SHADER,
        fragmentShader: JELLY_FRAGMENT_SHADER,
        uniforms: {
          uDark: { value: theme === "dark" ? 1 : 0 },
        },
        transparent: true,
        depthWrite: true,
        depthTest: true,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const auraMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: QUAD_VERTEX_SHADER,
        fragmentShader: AURA_FRAGMENT_SHADER,
        uniforms: {
          uDark: { value: theme === "dark" ? 1 : 0 },
          uCharge: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const floorMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: QUAD_VERTEX_SHADER,
        fragmentShader: FLOOR_GLOW_FRAGMENT_SHADER,
        uniforms: {
          uDark: { value: theme === "dark" ? 1 : 0 },
          uStrength: { value: 1 },
        },
        transparent: true,
        depthWrite: false,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const shockwaveMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: QUAD_VERTEX_SHADER,
        fragmentShader: SHOCKWAVE_FRAGMENT_SHADER,
        uniforms: {
          uProgress: { value: 0 },
          uOpacity: { value: 0 },
          uDark: { value: theme === "dark" ? 1 : 0 },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  useEffect(
    () => () => {
      solidMaterial.dispose();
      jellyMaterial.dispose();
      auraMaterial.dispose();
      floorMaterial.dispose();
      shockwaveMaterial.dispose();
    },
    [auraMaterial, floorMaterial, jellyMaterial, shockwaveMaterial, solidMaterial]
  );

  // Simulation typed arrays & cursor-wake zone state
  const sim = useMemo(() => {
    return {
      pos: new Float32Array(count * 3),
      vel: new Float32Array(count * 3),
      activation: new Float32Array(count), // 0 = inside solid N, 1 = popped glossy jelly droplet
      zones: Array.from({ length: ZONE_COUNT }, () => ({
        x: 10,
        y: 10,
        radius: 0.01,
        strength: 0,
      })),
      nextTrailSlot: 1,
      trailTimer: 0,
      initialized: false,
      entered: false,
      entranceProgress: bootReady ? 0.15 : 0,
      mode: "idle", // idle | inhale | blasted | reforming
      modeTime: 0,
      blastOriginX: 0,
      blastOriginY: 0,
      shockwaveActive: false,
      shockwaveTime: 0,
      tiltX: BASE_ROT_X,
      tiltY: BASE_ROT_Y,
      smoothDragX: 0,
      smoothDragY: 0,
      bodyOffX: 0,
      bodyOffY: 0,
      bodyVelX: 0,
      bodyVelY: 0,
      prevMouseWX: 0,
      prevMouseWY: 0,
      prevDirX: 0,
      prevDirY: 0,
      mouseVelX: 0,
      mouseVelY: 0,
      mouseSpeedSmooth: 0,
      cursorActiveSmooth: 0,
      shakeEnergy: 0,
      globalDissolve: 0,
      chargeLevel: 0,
      darkBlend: theme === "dark" ? 1 : 0,
      hasNotifiedHover: false,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  // Apply instance colors & dynamic aEnergy attribute
  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || count === 0) return;

    const color = new THREE.Color();
    for (let i = 0; i < count; i += 1) {
      const p = particles[i];
      color.setRGB(p.r, p.g, p.b);
      mesh.setColorAt(i, color);
      energyArray[i] = 0;
    }
    if (mesh.instanceColor) {
      mesh.instanceColor.needsUpdate = true;
    }
    jellyMaterial.needsUpdate = true;

    const attr = new THREE.InstancedBufferAttribute(energyArray, 1);
    attr.setUsage(THREE.DynamicDrawUsage);
    mesh.geometry.setAttribute("aEnergy", attr);
    sim.initialized = false;
  }, [count, energyArray, jellyMaterial, particles, sim]);

  // Zero-allocation math scratch objects
  const scratch = useMemo(
    () => ({
      matrix: new THREE.Matrix4(),
      quat: new THREE.Quaternion(),
      posVec: new THREE.Vector3(),
      scaleVec: new THREE.Vector3(),
      velDir: new THREE.Vector3(),
      upVec: new THREE.Vector3(0, 1, 0),
      tiltEuler: new THREE.Euler(),
      tiltQuat: new THREE.Quaternion(),
      invTiltQuat: new THREE.Quaternion(),
      homeVec: new THREE.Vector3(),
      localCursor: new THREE.Vector3(),
      rayDir: new THREE.Vector3(),
      planeNormal: new THREE.Vector3(),
      planePoint: new THREE.Vector3(),
      camOrigin: new THREE.Vector3(),
      zeroScale: new THREE.Vector3(0, 0, 0),
    }),
    []
  );

  const pixelToWorld = useCallback(
    (px, py, worldW, worldH) => {
      const heroW = Math.max(1, size.width);
      const heroH = Math.max(1, size.height);
      return [(px / heroW - 0.5) * worldW, -(py / heroH - 0.5) * worldH];
    },
    [size.height, size.width]
  );

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    const solid = solidRef.current;
    if (!solid) return;

    const dt = Math.min(delta, 0.032);
    const t = state.clock.elapsedTime;

    const dist = camera.position.z;
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const worldH = 2 * Math.tan(vFov * 0.5) * dist;
    const worldW = worldH * (Math.max(1, size.width) / Math.max(1, size.height));

    const layout = layoutRef.current;
    if (!layout.ready) return;

    const [anchorX, anchorY] = pixelToWorld(layout.cx, layout.cy, worldW, worldH);
    const logoScale = (layout.size / Math.max(1, size.height)) * worldH * 0.90;

    // Gentle vertical float + breathing for sculptural rest look
    const floatY = Math.sin(t * 1.15) * logoScale * 0.014;
    const breath = 1 + Math.sin(t * 1.6) * 0.008;

    // Smooth entrance sweep synced with AppBootOverlay
    if (bootReady) {
      sim.entered = true;
    }
    if (sim.entered) {
      sim.entranceProgress = Math.min(1, sim.entranceProgress + dt * 1.45);
    }
    const entranceEase = 1 - Math.pow(1 - sim.entranceProgress, 3);

    // Smooth theme blend
    const targetDark = theme === "dark" ? 1 : 0;
    sim.darkBlend += (targetDark - sim.darkBlend) * Math.min(1, dt * 8);
    solidMaterial.uniforms.uDark.value = sim.darkBlend;
    solidMaterial.uniforms.uTime.value = t;
    solidMaterial.uniforms.uEntrance.value = entranceEase;
    jellyMaterial.uniforms.uDark.value = sim.darkBlend;
    auraMaterial.uniforms.uDark.value = sim.darkBlend;
    floorMaterial.uniforms.uDark.value = sim.darkBlend;
    shockwaveMaterial.uniforms.uDark.value = sim.darkBlend;

    // Global 3D tilt smoothly responding to cursor position around the prototype 3/4 pose
    const inter = interactionRef.current;
    const [mouseWX, mouseWY] = pixelToWorld(inter.mouseX, inter.mouseY, worldW, worldH);
    const [grabStartWX, grabStartWY] = pixelToWorld(inter.downX, inter.downY, worldW, worldH);

    const normMX = THREE.MathUtils.clamp(inter.mouseX / Math.max(1, size.width) - 0.5, -0.5, 0.5);
    const normMY = THREE.MathUtils.clamp(inter.mouseY / Math.max(1, size.height) - 0.5, -0.5, 0.5);
    const goalTiltY =
      BASE_ROT_Y +
      (1 - entranceEase) * 0.35 +
      (inter.mouseInside ? normMX * 0.28 : Math.sin(t * 0.45) * 0.055);
    const goalTiltX =
      BASE_ROT_X + (inter.mouseInside ? normMY * 0.22 : Math.cos(t * 0.38) * 0.035);
    sim.tiltX += (goalTiltX - sim.tiltX) * Math.min(1, dt * 5.0);
    sim.tiltY += (goalTiltY - sim.tiltY) * Math.min(1, dt * 5.0);

    scratch.tiltEuler.set(sim.tiltX, sim.tiltY, Math.sin(t * 0.55) * 0.012);
    scratch.tiltQuat.setFromEuler(scratch.tiltEuler);
    scratch.invTiltQuat.copy(scratch.tiltQuat).invert();

    // Cursor velocity & direction-reversal SHAKE detection
    let instantSpeed = 0;
    if (inter.mouseInside && dt > 0.0001) {
      const rawVX = THREE.MathUtils.clamp((mouseWX - sim.prevMouseWX) / dt, -36, 36);
      const rawVY = THREE.MathUtils.clamp((mouseWY - sim.prevMouseWY) / dt, -36, 36);
      sim.mouseVelX += (rawVX - sim.mouseVelX) * 0.34;
      sim.mouseVelY += (rawVY - sim.mouseVelY) * 0.34;
      instantSpeed = Math.hypot(rawVX, rawVY);
    } else {
      sim.mouseVelX *= 0.82;
      sim.mouseVelY *= 0.82;
    }
    sim.prevMouseWX = mouseWX;
    sim.prevMouseWY = mouseWY;
    sim.mouseSpeedSmooth += (instantSpeed - sim.mouseSpeedSmooth) * Math.min(1, dt * 10);

    // Exact 3D ray-plane intersection from perspective camera onto the tilted solid N plane
    const centerWX = anchorX + sim.bodyOffX + sim.smoothDragX;
    const centerWY = anchorY + floatY + sim.bodyOffY + sim.smoothDragY;
    const activeScale = Math.max(0.001, logoScale * breath * (0.94 + 0.06 * entranceEase));

    scratch.camOrigin.set(0, 0, dist);
    scratch.rayDir.set(mouseWX, mouseWY, -dist).normalize();
    scratch.planeNormal.set(0, 0, 1).applyQuaternion(scratch.tiltQuat);
    scratch.planePoint.set(centerWX, centerWY, 0.05 * activeScale);

    const denom = scratch.rayDir.dot(scratch.planeNormal);
    if (Math.abs(denom) > 0.0001) {
      const tHit =
        scratch.localCursor.subVectors(scratch.planePoint, scratch.camOrigin).dot(scratch.planeNormal) /
        denom;
      scratch.localCursor
        .copy(scratch.camOrigin)
        .addScaledVector(scratch.rayDir, tHit)
        .sub(scratch.planePoint)
        .divideScalar(activeScale)
        .applyQuaternion(scratch.invTiltQuat);
    } else {
      scratch.localCursor
        .set((mouseWX - centerWX) / activeScale, (mouseWY - centerWY) / activeScale, 0)
        .applyQuaternion(scratch.invTiltQuat);
    }
    const curLX = scratch.localCursor.x;
    const curLY = scratch.localCursor.y;

    const cursorOverLogo =
      inter.mouseInside &&
      Math.abs(curLX) < 0.46 &&
      Math.abs(curLY) < 0.58;

    // Detect vigorous cursor shaking over / close to the logo -> expands dissolve across whole N!
    if (cursorOverLogo && sim.mode === "idle" && instantSpeed > 5.8) {
      const dirX = sim.mouseVelX / (Math.hypot(sim.mouseVelX, sim.mouseVelY) + 0.001);
      const dirY = sim.mouseVelY / (Math.hypot(sim.mouseVelX, sim.mouseVelY) + 0.001);
      const dotDir = dirX * sim.prevDirX + dirY * sim.prevDirY;
      sim.prevDirX = dirX;
      sim.prevDirY = dirY;

      const reversalBoost = dotDir < 0.25 ? 2.4 : 0.72;
      const speedFactor = THREE.MathUtils.clamp((instantSpeed - 5.5) / 14, 0, 1.5);
      sim.shakeEnergy = Math.min(1, sim.shakeEnergy + dt * speedFactor * reversalBoost * 1.15);
    } else {
      sim.shakeEnergy = Math.max(0, sim.shakeEnergy - dt * 0.78);
    }

    // Keyboard blast accessibility (Enter / Space)
    if (inter.pendingKeyBlast) {
      inter.pendingKeyBlast = false;
      if (sim.mode === "idle") {
        sim.mode = "inhale";
        sim.modeTime = 0;
        sim.globalDissolve = 1;
        sim.blastOriginX = centerWX;
        sim.blastOriginY = centerWY;
        onFirstInteract();
      }
    }

    // Pointer hold (1.6s) & continuous drag (3.0s) blast mechanics
    let targetCharge = 0;
    let isChargingHold = false;
    let isDragging = false;
    let dragDeltaX = 0;
    let dragDeltaY = 0;

    if (inter.isDown && sim.mode === "idle") {
      inter.elapsedDown += dt;

      if (inter.hasDragged) {
        inter.elapsedDrag += dt;
        isDragging = true;
        targetCharge = THREE.MathUtils.clamp(inter.elapsedDrag / DRAG_BLAST_SECONDS, 0, 1);

        const maxPullX = worldW * 0.34;
        const maxPullY = worldH * 0.30;
        dragDeltaX = THREE.MathUtils.clamp(mouseWX - grabStartWX, -maxPullX, maxPullX);
        dragDeltaY = THREE.MathUtils.clamp(mouseWY - grabStartWY, -maxPullY, maxPullY);

        if (inter.elapsedDrag >= DRAG_BLAST_SECONDS) {
          inter.isDown = false;
          inter.justTriggeredBlast = true;
          isDragging = false;
          targetCharge = 0;
          sim.mode = "inhale";
          sim.modeTime = 0;
          sim.globalDissolve = 1;
          sim.blastOriginX = anchorX + sim.smoothDragX * 0.85;
          sim.blastOriginY = anchorY + floatY + sim.smoothDragY * 0.85;
          onFirstInteract();
        }
      } else {
        isChargingHold = true;
        targetCharge = THREE.MathUtils.clamp(inter.elapsedDown / HOLD_BLAST_SECONDS, 0, 1);

        if (inter.elapsedDown >= HOLD_BLAST_SECONDS) {
          inter.isDown = false;
          inter.justTriggeredBlast = true;
          isChargingHold = false;
          targetCharge = 0;
          sim.mode = "inhale";
          sim.modeTime = 0;
          sim.globalDissolve = 1;
          sim.blastOriginX = mouseWX;
          sim.blastOriginY = mouseWY;
          onFirstInteract();
        }
      }
    }

    // Early release: quick tap localized splash, charge recoil, or drag slingshot!
    if (inter.pendingRelease) {
      const { wasDragged, charge: relCharge, x: relPX, y: relPY } = inter.pendingRelease;
      const [relWX, relWY] = pixelToWorld(relPX, relPY, worldW, worldH);
      inter.pendingRelease = null;

      if (sim.mode === "idle" && count > 0) {
        if (wasDragged) {
          sim.bodyVelX -= sim.smoothDragX * 8.5;
          sim.bodyVelY -= sim.smoothDragY * 8.5;
          sim.shakeEnergy = Math.max(sim.shakeEnergy, 0.72);
          for (let i = 0; i < count; i += 1) {
            const p = particles[i];
            const kick = (1.6 + relCharge * 3.4) / p.mass;
            sim.activation[i] = 1;
            sim.vel[i * 3] += -sim.smoothDragX * 3.6 + Math.cos(p.seed + t) * kick * 0.5;
            sim.vel[i * 3 + 1] += -sim.smoothDragY * 3.6 + Math.sin(p.seed + t) * kick * 0.5;
            sim.vel[i * 3 + 2] += (seededHash(i * 9.1) - 0.5) * kick * 1.1;
          }
          onFirstInteract();
        } else {
          // Localized jelly splash right around the tap/press point!
          const zSlot = sim.zones[sim.nextTrailSlot];
          sim.nextTrailSlot = 1 + (sim.nextTrailSlot % (ZONE_COUNT - 1));
          zSlot.x = curLX;
          zSlot.y = curLY;
          zSlot.radius = 0.22 + relCharge * 0.28;
          zSlot.strength = 1.0;

          const splashRadiusW = logoScale * (0.30 + relCharge * 0.42);
          for (let i = 0; i < count; i += 1) {
            const idx = i * 3;
            const p = particles[i];
            const dx = sim.pos[idx] - relWX;
            const dy = sim.pos[idx + 1] - relWY;
            const d = Math.hypot(dx, dy) + 0.04;
            if (d < splashRadiusW) {
              const fall = 1 - d / splashRadiusW;
              sim.activation[i] = Math.max(sim.activation[i], fall * 1.2);
              const push = (3.4 + relCharge * 9.5) * fall / p.mass;
              sim.vel[idx] += (dx / d) * push;
              sim.vel[idx + 1] += (dy / d) * push;
              sim.vel[idx + 2] += (0.4 + seededHash(i * 3.3) * 0.6) * push * 0.55;
            }
          }
          onFirstInteract();
        }
      }
    }

    onChargeUi(
      (isChargingHold || isDragging) && targetCharge > 0.04,
      targetCharge,
      inter.mouseX,
      inter.mouseY
    );

    // Update localized cursor-wake dissolve zones (ONLY around the cursor!)
    const z0 = sim.zones[0];
    if (cursorOverLogo && sim.mode === "idle") {
      if (!sim.hasNotifiedHover && sim.mouseSpeedSmooth > 1.2) {
        sim.hasNotifiedHover = true;
      }
      const speedNorm = THREE.MathUtils.clamp(sim.mouseSpeedSmooth / 15, 0, 1);
      // Cursor-sensitive radius: small intimate melt when still/slow, larger wake when sweeping fast
      const goalRadius = isChargingHold
        ? 0.17 + targetCharge * 0.55
        : 0.145 + speedNorm * 0.115;

      z0.x += (curLX - z0.x) * Math.min(1, dt * 26);
      z0.y += (curLY - z0.y) * Math.min(1, dt * 26);
      z0.radius += (goalRadius - z0.radius) * Math.min(1, dt * 11);
      z0.strength += (1.0 - z0.strength) * Math.min(1, dt * 18);

      // Drop trailing melt pockets behind moving cursor so swept strokes slowly re-solidify
      sim.trailTimer += dt;
      if (instantSpeed > 0.65 && sim.trailTimer >= 0.042) {
        sim.trailTimer = 0;
        const slot = sim.zones[sim.nextTrailSlot];
        sim.nextTrailSlot = 1 + (sim.nextTrailSlot % (ZONE_COUNT - 1));
        slot.x = curLX;
        slot.y = curLY;
        slot.radius = 0.125 + speedNorm * 0.095;
        slot.strength = 0.88;
      }
    } else {
      z0.strength = Math.max(0, z0.strength - dt * 2.4);
    }

    for (let k = 1; k < ZONE_COUNT; k += 1) {
      const zk = sim.zones[k];
      if (zk.strength > 0) {
        zk.strength = Math.max(0, zk.strength - dt * 1.45);
        zk.radius = Math.max(0.03, zk.radius - dt * 0.055);
      }
    }

    for (let k = 0; k < ZONE_COUNT; k += 1) {
      const zk = sim.zones[k];
      zoneUniforms[k].set(zk.x, zk.y, zk.radius, zk.strength);
    }

    sim.cursorActiveSmooth += ((cursorOverLogo ? 1 : 0) - sim.cursorActiveSmooth) * Math.min(1, dt * 10);
    solidMaterial.uniforms.uCursorLocal.value.set(curLX, curLY);
    solidMaterial.uniforms.uCursorActive.value = sim.cursorActiveSmooth;

    // Smooth global dissolve target:
    // 0 at rest & gentle localized hover -> rises toward 1 ONLY when shaking vigorously, dragging, charging heavily, or blasting!
    let goalGlobal = 0;
    if (sim.mode === "inhale" || sim.mode === "blasted") {
      goalGlobal = 1.0;
    } else if (sim.mode === "reforming") {
      // Hold dissolved until wave curls back, then smoothly fuse solid again!
      const fuseT = THREE.MathUtils.clamp((sim.modeTime - 0.58) / (REFORM_SECONDS - 0.58), 0, 1);
      goalGlobal = 1 - Math.pow(fuseT, 1.5);
    } else if (isDragging) {
      // Smoothly liquefy entire logo into stretchy jelly taffy when user drags it
      goalGlobal = THREE.MathUtils.clamp(0.45 + inter.elapsedDrag * 2.4, 0.45, 1.0);
    } else if (isChargingHold) {
      goalGlobal = THREE.MathUtils.smoothstep(targetCharge, 0.12, 0.82);
    } else if (sim.shakeEnergy > 0.22) {
      goalGlobal = THREE.MathUtils.smoothstep(sim.shakeEnergy, 0.22, 0.88);
    }

    const globalLerp = goalGlobal > sim.globalDissolve ? Math.min(1, dt * 12) : Math.min(1, dt * 4.2);
    sim.globalDissolve += (goalGlobal - sim.globalDissolve) * globalLerp;
    if (sim.globalDissolve < 0.002) sim.globalDissolve = 0;
    solidMaterial.uniforms.uGlobalDissolve.value = sim.globalDissolve;

    // Smooth drag & collective jelly recoil offset
    const dragLerp = isDragging ? Math.min(1, dt * 15) : Math.min(1, dt * 10);
    sim.smoothDragX += (dragDeltaX - sim.smoothDragX) * dragLerp;
    sim.smoothDragY += (dragDeltaY - sim.smoothDragY) * dragLerp;

    sim.bodyVelX += (-sim.bodyOffX * 82 - sim.bodyVelX * 4.8) * dt;
    sim.bodyVelY += (-sim.bodyOffY * 82 - sim.bodyVelY * 4.8) * dt;
    sim.bodyOffX += sim.bodyVelX * dt;
    sim.bodyOffY += sim.bodyVelY * dt;

    // Blast state machine
    sim.modeTime += dt;
    if (sim.mode === "inhale" && sim.modeTime >= INHALE_SECONDS) {
      sim.mode = "blasted";
      sim.modeTime = 0;
      sim.smoothDragX = 0;
      sim.smoothDragY = 0;
      sim.shakeEnergy = 0;
      sim.shockwaveActive = true;
      sim.shockwaveTime = 0;

      const ox = sim.blastOriginX;
      const oy = sim.blastOriginY;
      for (let i = 0; i < count; i += 1) {
        const idx = i * 3;
        const p = particles[i];
        sim.activation[i] = 1;
        let dx = sim.pos[idx] - ox;
        let dy = sim.pos[idx + 1] - oy;
        const d = Math.hypot(dx, dy);
        if (d < 0.04) {
          dx = Math.cos(p.seed);
          dy = Math.sin(p.seed);
        } else {
          dx /= d;
          dy /= d;
        }
        const swirlDir = i % 2 === 0 ? 1 : -1;
        const swirl = (0.28 + seededHash(i * 11.3) * 0.32) * swirlDir;
        const vxDir = dx - dy * swirl * 0.55;
        const vyDir = dy + dx * swirl * 0.55;
        const speedBase =
          ((isMobile ? 6.2 : 10.2) * (0.68 + seededHash(i * 7.9) * 0.95)) /
          Math.pow(p.mass, 0.78);
        const edgeBoost = 1 + (1 - p.clearance) * 0.4;

        sim.vel[idx] = vxDir * speedBase * edgeBoost;
        sim.vel[idx + 1] = vyDir * speedBase * edgeBoost + (seededHash(i * 2.3) - 0.42) * 2.0;
        sim.vel[idx + 2] = ((seededHash(i * 5.7) - 0.45) * 6.8) / p.mass;
      }
    } else if (sim.mode === "blasted" && sim.modeTime >= BLAST_SECONDS) {
      sim.mode = "reforming";
      sim.modeTime = 0;
    } else if (sim.mode === "reforming" && sim.modeTime >= REFORM_SECONDS) {
      sim.mode = "idle";
      sim.modeTime = 0;
    }

    // Charge luminance smoothing
    const auraGoal =
      sim.mode === "inhale"
        ? 1.35
        : sim.mode === "blasted"
          ? Math.max(0, 1 - sim.modeTime * 1.35)
          : Math.max(targetCharge, sim.shakeEnergy * 0.55);
    sim.chargeLevel += (auraGoal - sim.chargeLevel) * Math.min(1, dt * 11);
    solidMaterial.uniforms.uCharge.value = THREE.MathUtils.clamp(sim.chargeLevel, 0, 1.2);
    auraMaterial.uniforms.uCharge.value = THREE.MathUtils.clamp(sim.chargeLevel, 0, 1.2);

    // Position Solid 3D N mesh
    const solidJitter =
      (isChargingHold || isDragging ? Math.pow(targetCharge, 2.2) : sim.shakeEnergy * 0.25) *
      logoScale *
      0.016;
    const jx = solidJitter > 0.0001 ? Math.sin(t * 58) * solidJitter : 0;
    const jy = solidJitter > 0.0001 ? Math.cos(t * 64) * solidJitter : 0;

    solid.visible = sim.globalDissolve < 0.96 && entranceEase > 0.02;
    solid.position.set(centerWX + jx, centerWY + jy, 0);
    solid.quaternion.copy(scratch.tiltQuat);
    const solidScale = logoScale * breath * (0.94 + 0.06 * entranceEase);
    solid.scale.setScalar(solidScale);

    // Position ambient cobalt backdrop glow
    if (auraRef.current) {
      const auraPulse = 1 + Math.sin(t * 1.5) * 0.035 + sim.chargeLevel * 0.14;
      auraRef.current.position.set(
        anchorX + sim.smoothDragX * 0.5,
        anchorY + sim.smoothDragY * 0.5,
        -1.4
      );
      auraRef.current.scale.set(logoScale * 1.65 * auraPulse, logoScale * 1.72 * auraPulse, 1);
    }

    // Position soft studio floor reflection pools beneath left foot & bottom-right needle tip
    if (floorRef.current) {
      const dragDist = Math.hypot(sim.smoothDragX, sim.smoothDragY);
      const floorStrength =
        entranceEase *
        THREE.MathUtils.clamp(1 - dragDist * 0.25, 0.25, 1) *
        (sim.mode === "blasted" ? 0.28 : 1 - sim.globalDissolve * 0.32);
      floorMaterial.uniforms.uStrength.value = floorStrength;
      floorRef.current.position.set(anchorX + sim.bodyOffX * 0.3, anchorY - logoScale * 0.535, -0.35);
      floorRef.current.scale.set(logoScale * 1.18, logoScale * 0.26, 1);
    }

    // Update shockwave ring on detonation
    if (shockwaveRef.current) {
      if (sim.shockwaveActive) {
        sim.shockwaveTime += dt;
        const p = sim.shockwaveTime / 0.80;
        if (p >= 1) {
          sim.shockwaveActive = false;
          shockwaveRef.current.visible = false;
        } else {
          shockwaveRef.current.visible = true;
          const eased = 1 - Math.pow(1 - p, 3);
          const ringScale = logoScale * (0.52 + eased * (isMobile ? 2.6 : 3.5));
          shockwaveRef.current.position.set(sim.blastOriginX, sim.blastOriginY, -0.25);
          shockwaveRef.current.scale.set(ringScale, ringScale, 1);
          shockwaveMaterial.uniforms.uProgress.value = eased;
          shockwaveMaterial.uniforms.uOpacity.value = Math.pow(1 - p, 1.55);
        }
      } else {
        shockwaveRef.current.visible = false;
      }
    }

    // Initialize particles snapped tightly inside the solid N at rest
    if (!mesh || count === 0) return;

    if (!sim.initialized) {
      for (let i = 0; i < count; i += 1) {
        const p = particles[i];
        scratch.homeVec.set(p.homeX * logoScale, p.homeY * logoScale, p.homeZ * logoScale);
        scratch.homeVec.applyQuaternion(scratch.tiltQuat);
        sim.pos[i * 3] = anchorX + scratch.homeVec.x;
        sim.pos[i * 3 + 1] = anchorY + floatY + scratch.homeVec.y;
        sim.pos[i * 3 + 2] = scratch.homeVec.z;
        sim.vel[i * 3] = 0;
        sim.vel[i * 3 + 1] = 0;
        sim.vel[i * 3 + 2] = 0;
        sim.activation[i] = 0;
      }
      sim.initialized = true;
    }

    // Per-particle localized jelly simulation
    const halfW = worldW * 0.485;
    const halfH = worldH * 0.475;
    const chargeJitter = Math.pow(targetCharge, 2.2) * logoScale * 0.042;
    const shakeJitter = sim.shakeEnergy * sim.shakeEnergy * logoScale * 0.025;
    const energyAttr = mesh.geometry.getAttribute("aEnergy");
    let anyVisible = false;

    for (let i = 0; i < count; i += 1) {
      const idx = i * 3;
      const p = particles[i];

      // Compute exact world home point matching the rotated solid 3D N
      scratch.homeVec.set(
        p.homeX * solidScale,
        p.homeY * solidScale,
        p.homeZ * solidScale
      );
      scratch.homeVec.applyQuaternion(scratch.tiltQuat);

      let tx = anchorX + scratch.homeVec.x + sim.bodyOffX;
      let ty = anchorY + floatY + scratch.homeVec.y + sim.bodyOffY;
      let tz = scratch.homeVec.z;

      // Determine localized activation target from our 8 cursor-wake zones + globalDissolve
      let localInfluence = 0;
      for (let k = 0; k < ZONE_COUNT; k += 1) {
        const zk = sim.zones[k];
        if (zk.strength > 0.008) {
          const dLocal = Math.hypot(p.homeX - zk.x, p.homeY - zk.y);
          const rEff = zk.radius * 1.18;
          if (dLocal < rEff) {
            const c = THREE.MathUtils.clamp((1 - dLocal / rEff) * 1.65, 0, 1) * zk.strength;
            if (c > localInfluence) localInfluence = c;
          }
        }
      }

      const targetAct =
        sim.mode === "inhale" || sim.mode === "blasted"
          ? 1
          : sim.mode === "reforming"
            ? THREE.MathUtils.clamp(sim.globalDissolve * 1.25 + 0.15, 0, 1)
            : Math.max(localInfluence, sim.globalDissolve);

      let act = sim.activation[i];
      const prevAct = act;
      const actRate = targetAct > act ? 18 : 5.2;
      act += (targetAct - act) * Math.min(1, dt * actRate);

      let px = sim.pos[idx];
      let py = sim.pos[idx + 1];
      let pz = sim.pos[idx + 2];
      let vx = sim.vel[idx];
      let vy = sim.vel[idx + 1];
      let vz = sim.vel[idx + 2];
      let energy = 0;

      // Keep dormant particles parked right inside their solid-N spot (zero CPU/GPU noise!)
      const distHome = Math.hypot(px - tx, py - ty, pz - tz);
      const speedNow = Math.hypot(vx, vy, vz);
      if (act < 0.015 && targetAct < 0.015 && distHome < 0.012 && speedNow < 0.06 && sim.mode === "idle") {
        sim.activation[i] = 0;
        sim.pos[idx] = tx;
        sim.pos[idx + 1] = ty;
        sim.pos[idx + 2] = tz;
        sim.vel[idx] = 0;
        sim.vel[idx + 1] = 0;
        sim.vel[idx + 2] = 0;
        energyArray[i] = 0;
        scratch.matrix.compose(scratch.posVec.set(tx, ty, tz), scratch.quat.identity(), scratch.zeroScale);
        mesh.setMatrixAt(i, scratch.matrix);
        continue;
      }

      anyVisible = true;

      // Subtle playful pop impulse right when a solid-N spot turns into a fresh jelly droplet!
      if (prevAct < 0.08 && act >= 0.08 && sim.mode === "idle" && !isDragging) {
        const popDx = px - mouseWX;
        const popDy = py - mouseWY;
        const popD = Math.hypot(popDx, popDy) + 0.06;
        const popAmp = (0.85 + Math.min(sim.mouseSpeedSmooth * 0.18, 2.4)) / p.mass;
        vx += (popDx / popD) * popAmp + sim.mouseVelX * 0.22;
        vy += (popDy / popD) * popAmp + sim.mouseVelY * 0.22;
        vz += (0.55 + seededHash(i * 6.3) * 0.9) * popAmp * 0.65;
      }

      if (sim.mode === "inhale") {
        const k = 155;
        vx += (sim.blastOriginX - px) * k * dt;
        vy += (sim.blastOriginY - py) * k * dt;
        vz += (-0.35 - pz) * 60 * dt;
        px += vx * dt * 0.65;
        py += vy * dt * 0.65;
        pz += vz * dt * 0.65;
        energy = 1.45;
        act = 1;
      } else if (sim.mode === "blasted") {
        const drag = Math.exp(-dt * (1.28 + (1 - p.clearance) * 0.22));
        vx *= drag;
        vy *= drag;
        vz *= Math.exp(-dt * 1.9);

        vx += Math.sin(t * 3.8 + p.seed + py * 0.9) * 0.55 * dt;
        vy += (Math.cos(t * 3.2 + p.seed + px * 0.9) * 0.55 - 0.34) * dt;

        px += vx * dt;
        py += vy * dt;
        pz += vz * dt;

        if (px < -halfW) {
          px = -halfW;
          vx = Math.abs(vx) * 0.58;
        } else if (px > halfW) {
          px = halfW;
          vx = -Math.abs(vx) * 0.58;
        }
        if (py < -halfH) {
          py = -halfH;
          vy = Math.abs(vy) * 0.58;
        } else if (py > halfH) {
          py = halfH;
          vy = -Math.abs(vy) * 0.58;
        }
        pz = THREE.MathUtils.clamp(pz, -2.4, 2.6);
        energy = Math.max(0, (1 - sim.modeTime / BLAST_SECONDS) * 1.15);
        act = 1;
      } else if (sim.mode === "reforming") {
        const delay = p.diagPhase * 0.40 + (p.seed / (Math.PI * 2)) * 0.12;
        const localT = Math.max(0, sim.modeTime - delay);
        if (localT <= 0) {
          vx *= Math.exp(-dt * 2.2);
          vy *= Math.exp(-dt * 2.2);
          vz *= Math.exp(-dt * 2.4);
          px += vx * dt;
          py += vy * dt;
          pz += vz * dt;
          energy = 0.24;
          act = 1;
        } else {
          const ramp = Math.min(1, localT * 1.95);
          const dx = tx - px;
          const dy = ty - py;
          const dz = tz - pz;
          const dHome = Math.hypot(dx, dy);

          const swirlAmp = (1 - ramp) * Math.min(dHome, 2.2) * 14.0 * (i % 2 === 0 ? 1 : -1);
          const invD = dHome > 0.001 ? 1 / dHome : 0;

          const k = (38 + ramp * 68) / (0.75 + p.mass * 0.25);
          const damp = 4.6 + ramp * 1.25;

          vx += (dx * k - dy * invD * swirlAmp - vx * damp) * dt;
          vy += (dy * k + dx * invD * swirlAmp - vy * damp) * dt;
          vz += (dz * k * 1.15 - vz * (damp + 0.4)) * dt;

          px += vx * dt;
          py += vy * dt;
          pz += vz * dt;

          energy = Math.min(0.68, dHome * 0.18 * (1 - ramp * 0.45));
          // Keep droplet visible until it physically arrives back inside the re-solidifying N!
          act = Math.max(sim.globalDissolve, THREE.MathUtils.clamp(dHome * 3.8, 0, 1));
        }
      } else {
        // IDLE LOCALIZED CURSOR HOVER / SHAKE / HOLD CHARGE / TAFFY DRAG
        if (isDragging) {
          const distToGrab = Math.hypot(
            anchorX + scratch.homeVec.x - grabStartWX,
            anchorY + floatY + scratch.homeVec.y - grabStartWY
          );
          const proximity = Math.exp(-distToGrab / (logoScale * 0.52));
          const follow = THREE.MathUtils.clamp(
            0.34 + proximity * 0.66 - (1 - p.clearance) * 0.12,
            0.22,
            1.02
          );
          tx += sim.smoothDragX * follow;
          ty += sim.smoothDragY * follow;
          tz += proximity * 0.20 * (0.4 + targetCharge * 0.8);

          if (chargeJitter > 0.0001) {
            tx += Math.sin(t * 48 + p.seed * 7.0) * chargeJitter;
            ty += Math.cos(t * 53 + p.seed * 5.0) * chargeJitter;
            tz += Math.sin(t * 41 + p.seed * 3.0) * chargeJitter * 0.5;
          }
          energy = targetCharge * (0.45 + proximity * 0.65);
        } else if (isChargingHold) {
          const dx = mouseWX - tx;
          const dy = mouseWY - ty;
          const d = Math.hypot(dx, dy);
          const pinchZone = Math.exp(-d / (logoScale * 0.68));
          const pinchStrength = targetCharge * (0.24 + pinchZone * 0.36);
          tx += dx * pinchStrength;
          ty += dy * pinchStrength;
          tz += pinchZone * targetCharge * logoScale * 0.14;

          if (chargeJitter > 0.0001) {
            tx += Math.sin(t * 52 + p.seed * 9.0) * chargeJitter * 1.1;
            ty += Math.cos(t * 58 + p.seed * 6.0) * chargeJitter * 1.1;
          }
          const ripple = 0.5 + 0.5 * Math.sin(t * 14 - d * 6.0);
          energy = targetCharge * (0.45 + pinchZone * 0.45 + ripple * 0.25);
        } else {
          // Localized cursor brush repulsion + viscous jelly drag
          if (inter.mouseInside) {
            const brushR = logoScale * (z0.radius * 1.38 + sim.shakeEnergy * 0.22);
            const dx = px - mouseWX;
            const dy = py - mouseWY;
            const dSq = dx * dx + dy * dy;
            if (dSq < brushR * brushR && dSq > 0.00001) {
              const d = Math.sqrt(dSq);
              const fall = 1 - d / brushR;
              const sf = fall * fall;
              const push = ((isMobile ? 22 : 34) + sim.mouseSpeedSmooth * 2.2) * sf / p.mass;
              vx += (dx / d) * push * dt;
              vy += (dy / d) * push * dt;
              vz += sf * 10.5 * dt;

              // Viscous gelatin pull along cursor velocity
              vx += sim.mouseVelX * sf * 3.4 * dt;
              vy += sim.mouseVelY * sf * 3.4 * dt;

              sim.bodyVelX += sim.mouseVelX * sf * 0.0008 * dt;
              sim.bodyVelY += sim.mouseVelY * sf * 0.0008 * dt;

              energy = sf * 0.52;
            }
          }

          if (shakeJitter > 0.0001) {
            tx += Math.sin(t * 28 + p.seed * 5.0) * shakeJitter;
            ty += Math.cos(t * 31 + p.seed * 4.0) * shakeJitter;
            tz += Math.sin(t * 24 + p.seed * 3.0) * shakeJitter * 1.4;
            energy = Math.max(energy, sim.shakeEnergy * 0.42);
          }
        }

        // Underdamped spring physics (true juicy gelatin wobble!)
        const stiffness = (isDragging ? 54 : 76) / (0.72 + p.mass * 0.28);
        const damping = isDragging ? 4.8 : 4.4;
        vx += ((tx - px) * stiffness - vx * damping) * dt;
        vy += ((ty - py) * stiffness - vy * damping) * dt;
        vz += ((tz - pz) * (stiffness * 1.08) - vz * (damping + 0.45)) * dt;

        px += vx * dt;
        py += vy * dt;
        pz += vz * dt;

        // Keep displaced droplets visible until they settle back into the solid surface
        const curErr = Math.hypot(px - tx, py - ty);
        act = Math.max(act, THREE.MathUtils.clamp(curErr * 5.5, 0, 1));
        // Extra liquid edge sparkle as droplet emerges or merges back!
        const transitionRim = 4 * act * (1 - act);
        energy = Math.max(energy, transitionRim * 0.42);
      }

      sim.activation[i] = THREE.MathUtils.clamp(act, 0, 1);
      sim.pos[idx] = px;
      sim.pos[idx + 1] = py;
      sim.pos[idx + 2] = pz;
      sim.vel[idx] = vx;
      sim.vel[idx + 1] = vy;
      sim.vel[idx + 2] = vz;
      energyArray[i] = energy;

      // Elastic pop-in scale curve + volume-preserving 3D velocity squash & stretch
      const popScale =
        act < 0.01 ? 0 : Math.min(1.12, act * 1.18 - act * act * 0.18 + Math.sin(act * Math.PI) * 0.14);
      const r =
        p.baseRadius *
        logoScale *
        popScale *
        (1 + (energy > 0.5 ? (energy - 0.5) * 0.14 : 0));

      const spd = Math.hypot(vx, vy, vz);
      if (r <= 0.0005) {
        scratch.scaleVec.set(0, 0, 0);
        scratch.quat.identity();
      } else if (spd > 0.18) {
        const stretch = 1 + Math.min(spd * 0.072, 0.70);
        const squash = 1 / Math.sqrt(stretch);
        scratch.velDir.set(vx / spd, vy / spd, vz / spd);
        scratch.quat.setFromUnitVectors(scratch.upVec, scratch.velDir);
        scratch.scaleVec.set(r * squash, r * stretch, r * squash);
      } else {
        const sq = 1 + Math.sin(t * 3.1 + p.seed) * 0.04;
        scratch.quat.identity();
        scratch.scaleVec.set(r * sq, r / sq, r);
      }

      scratch.posVec.set(px, py, pz);
      scratch.matrix.compose(scratch.posVec, scratch.quat, scratch.scaleVec);
      mesh.setMatrixAt(i, scratch.matrix);
    }

    mesh.visible = anyVisible;
    if (anyVisible) {
      mesh.instanceMatrix.needsUpdate = true;
      if (energyAttr) energyAttr.needsUpdate = true;
    }
  });

  return (
    <>
      <mesh ref={auraRef} material={auraMaterial} position={[0, 0, -1.4]} renderOrder={0}>
        <planeGeometry args={[1, 1]} />
      </mesh>

      <mesh ref={floorRef} material={floorMaterial} position={[0, -2, -0.35]} renderOrder={0}>
        <planeGeometry args={[1, 1]} />
      </mesh>

      <mesh ref={solidRef} geometry={solidGeometry} material={solidMaterial} visible={false} renderOrder={1} />

      <mesh ref={shockwaveRef} material={shockwaveMaterial} visible={false} renderOrder={2}>
        <planeGeometry args={[1, 1]} />
      </mesh>

      <instancedMesh
        key={count}
        ref={meshRef}
        args={[sphereGeometry, jellyMaterial, Math.max(1, count)]}
        visible={false}
        frustumCulled={false}
        renderOrder={3}
      />
    </>
  );
}

export function JellyLogoOverlay({
  heroRef,
  anchorRef,
  theme = "dark",
  bootReady = true,
  interactionRef,
  onFirstInteract,
  onWebGLFallback,
  chargeRingRef,
  chargeArcRef,
}) {
  const [particles, setParticles] = useState([]);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );
  const [webglFailed, setWebglFailed] = useState(false);

  const layoutRef = useRef({ cx: 0, cy: 0, size: 420, ready: false });
  const canvasCleanupRef = useRef(null);

  useEffect(
    () => () => {
      canvasCleanupRef.current?.();
      canvasCleanupRef.current = null;
    },
    []
  );

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    const updateLayout = () => {
      const hero = heroRef.current;
      const anchor = anchorRef.current;
      if (!hero || !anchor) return;
      const heroRect = hero.getBoundingClientRect();
      const anchorRect = anchor.getBoundingClientRect();
      if (anchorRect.width < 10 || anchorRect.height < 10) return;

      layoutRef.current = {
        cx: anchorRect.left - heroRect.left + anchorRect.width * 0.5,
        cy: anchorRect.top - heroRect.top + anchorRect.height * 0.5,
        size: Math.min(anchorRect.width, anchorRect.height),
        ready: true,
      };
    };

    updateLayout();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateLayout) : null;
    if (heroRef.current) ro?.observe(heroRef.current);
    if (anchorRef.current) ro?.observe(anchorRef.current);
    window.addEventListener("resize", updateLayout);
    window.addEventListener("scroll", updateLayout, { passive: true });
    const rafId = requestAnimationFrame(updateLayout);

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener("resize", updateLayout);
      window.removeEventListener("scroll", updateLayout);
    };
  }, [anchorRef, heroRef]);

  useEffect(() => {
    if (reducedMotion || webglFailed) return undefined;

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = nuranovaMark;

    const process = () => {
      if (cancelled || !img.naturalWidth) return;
      const targetCount = isMobile ? 400 : 860;
      const sampled = sampleLogoParticles(img, targetCount);
      if (!cancelled) setParticles(sampled);
    };

    if (img.complete && img.naturalWidth) {
      process();
    } else {
      img.onload = process;
      img.onerror = () => {
        if (!cancelled) {
          setWebglFailed(true);
          onWebGLFallback?.(true);
        }
      };
    }

    return () => {
      cancelled = true;
    };
  }, [isMobile, onWebGLFallback, reducedMotion, webglFailed]);

  useEffect(() => {
    const handleMove = (event) => {
      const hero = heroRef.current;
      if (!hero) return;
      const rect = hero.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const inter = interactionRef.current;
      inter.mouseX = x;
      inter.mouseY = y;
      inter.mouseInside = x >= -40 && y >= -40 && x <= rect.width + 40 && y <= rect.height + 40;

      if (inter.isDown && !inter.hasDragged) {
        const dist = Math.hypot(x - inter.downX, y - inter.downY);
        if (dist >= DRAG_THRESHOLD_PX) {
          inter.hasDragged = true;
          inter.elapsedDrag = Math.min(inter.elapsedDown * 0.35, 0.4);
        }
      }
    };

    const handleLeave = () => {
      const inter = interactionRef.current;
      if (!inter.isDown) {
        inter.mouseInside = false;
      }
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    document.addEventListener("pointerleave", handleLeave);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      document.removeEventListener("pointerleave", handleLeave);
    };
  }, [heroRef, interactionRef]);

  const handleChargeUi = useCallback(
    (visible, progress, x, y) => {
      const ring = chargeRingRef.current;
      const arc = chargeArcRef.current;
      if (!ring || !arc) return;

      if (visible) {
        ring.classList.add("is-visible");
        ring.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${0.92 + progress * 0.24})`;
        arc.style.strokeDashoffset = `${RING_CIRCUMFERENCE * (1 - progress)}`;
      } else {
        ring.classList.remove("is-visible");
      }
    },
    [chargeArcRef, chargeRingRef]
  );

  const handleError = useCallback(() => {
    setWebglFailed(true);
    onWebGLFallback?.(true);
  }, [onWebGLFallback]);

  useEffect(() => {
    if (reducedMotion) onWebGLFallback?.(true);
  }, [onWebGLFallback, reducedMotion]);

  if (reducedMotion || webglFailed) {
    return null;
  }

  return (
    <>
      <div className="jelly-stage-layer" aria-hidden="true">
        <CanvasErrorBoundary onError={handleError}>
          <Canvas
            className="jelly-stage-canvas"
            camera={{ position: [0, 0, 10], fov: 36, near: 0.1, far: 40 }}
            dpr={[1, 2]}
            gl={{
              alpha: true,
              antialias: true,
              powerPreference: "high-performance",
            }}
            onCreated={({ gl }) => {
              canvasCleanupRef.current?.();
              const canvasEl = gl.domElement;
              const onLost = (event) => {
                event.preventDefault();
                handleError();
              };
              canvasEl.addEventListener("webglcontextlost", onLost, false);
              canvasCleanupRef.current = () => {
                canvasEl.removeEventListener("webglcontextlost", onLost, false);
              };
            }}
            style={{ pointerEvents: "none" }}
          >
            <HybridJellyLogoScene
              particles={particles}
              theme={theme}
              bootReady={bootReady}
              isMobile={isMobile}
              layoutRef={layoutRef}
              interactionRef={interactionRef}
              onFirstInteract={onFirstInteract}
              onChargeUi={handleChargeUi}
            />
          </Canvas>
        </CanvasErrorBoundary>
      </div>

      <div ref={chargeRingRef} className="jelly-charge-ring" aria-hidden="true">
        <svg viewBox="0 0 68 68">
          <defs>
            <linearGradient id="jellyChargeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1d4ed8" />
              <stop offset="55%" stopColor="#22d3ee" />
              <stop offset="100%" stopColor="#93c5fd" />
            </linearGradient>
          </defs>
          <circle className="jelly-charge-track" cx="34" cy="34" r={RING_RADIUS} />
          <circle
            ref={chargeArcRef}
            className="jelly-charge-arc"
            cx="34"
            cy="34"
            r={RING_RADIUS}
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={RING_CIRCUMFERENCE}
          />
        </svg>
      </div>
    </>
  );
}

export function JellyLogoHitbox({
  heroRef,
  anchorRef,
  interactionRef,
  showFallback,
  hintDismissed,
}) {
  const [isPressed, setIsPressed] = useState(false);

  const getHeroPoint = useCallback(
    (clientX, clientY) => {
      const hero = heroRef.current;
      if (!hero) return [0, 0];
      const rect = hero.getBoundingClientRect();
      return [clientX - rect.left, clientY - rect.top];
    },
    [heroRef]
  );

  const handlePointerDown = useCallback(
    (event) => {
      if (showFallback) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture?.(event.pointerId);

      const [x, y] = getHeroPoint(event.clientX, event.clientY);
      const inter = interactionRef.current;
      inter.isDown = true;
      inter.pointerId = event.pointerId;
      inter.downX = x;
      inter.downY = y;
      inter.mouseX = x;
      inter.mouseY = y;
      inter.mouseInside = true;
      inter.hasDragged = false;
      inter.elapsedDown = 0;
      inter.elapsedDrag = 0;
      inter.justTriggeredBlast = false;
      inter.pendingRelease = null;
      setIsPressed(true);
    },
    [getHeroPoint, interactionRef, showFallback]
  );

  const finishPress = useCallback(
    (event) => {
      const inter = interactionRef.current;
      if (inter.pointerId !== null && event.pointerId !== inter.pointerId) return;

      if (inter.isDown && !inter.justTriggeredBlast) {
        const [x, y] = getHeroPoint(event.clientX, event.clientY);
        const charge = inter.hasDragged
          ? THREE.MathUtils.clamp(inter.elapsedDrag / DRAG_BLAST_SECONDS, 0, 1)
          : THREE.MathUtils.clamp(inter.elapsedDown / HOLD_BLAST_SECONDS, 0, 1);

        inter.pendingRelease = {
          wasDragged: inter.hasDragged,
          charge,
          x,
          y,
        };
      }

      inter.isDown = false;
      inter.pointerId = null;
      inter.hasDragged = false;
      inter.elapsedDown = 0;
      inter.elapsedDrag = 0;
      if (event.pointerType === "touch") {
        inter.mouseInside = false;
      }
      setIsPressed(false);
    },
    [getHeroPoint, interactionRef]
  );

  useEffect(() => {
    if (!isPressed) return undefined;
    const handleBlur = () => {
      const inter = interactionRef.current;
      inter.isDown = false;
      inter.pointerId = null;
      inter.hasDragged = false;
      inter.elapsedDown = 0;
      inter.elapsedDrag = 0;
      inter.mouseInside = false;
      setIsPressed(false);
    };
    window.addEventListener("blur", handleBlur);
    const id = window.setInterval(() => {
      if (!interactionRef.current.isDown) {
        setIsPressed(false);
      }
    }, 80);
    return () => {
      window.removeEventListener("blur", handleBlur);
      window.clearInterval(id);
    };
  }, [interactionRef, isPressed]);

  const handleKeyDown = useCallback(
    (event) => {
      if (showFallback) return;
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        interactionRef.current.pendingKeyBlast = true;
      }
    },
    [interactionRef, showFallback]
  );

  return (
    <div
      ref={anchorRef}
      className={`jelly-hitbox ${isPressed ? "is-active" : ""} ${showFallback ? "is-static" : ""}`}
      role={showFallback ? "img" : "button"}
      tabIndex={showFallback ? undefined : 0}
      aria-label="Interactive 3D NuraNova N logo. Move cursor over the logo to melt nearby areas into jelly particles, shake or drag to dissolve completely, hold 1.6s or drag 3s to blast, or press Enter."
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerUp={finishPress}
      onPointerCancel={finishPress}
      onContextMenu={(event) => event.preventDefault()}
    >
      {showFallback ? (
        <img src={nuranovaMark} alt="NuraNova Solutions N mark" className="jelly-fallback-img" />
      ) : (
        <span className={`jelly-hint ${hintDismissed ? "is-hidden" : ""}`}>
          <span className="jelly-hint-dot" aria-hidden="true" />
          Hover · shake · drag · hold
        </span>
      )}
    </div>
  );
}

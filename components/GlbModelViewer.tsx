"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { createProceduralModel, type ProceduralModelId } from "./proceduralModels";

THREE.Cache.enabled = true;

const sharedGltfLoader = new GLTFLoader();
const gltfPromiseCache = new Map<string, Promise<GLTF>>();

const PRELOAD_GLB_URLS = [
  "/3D%20model/jellyfish_3d_model.glb",
  "/3D%20model/orange_cat_textured.glb",
  "/3D%20model/doraemon.glb",
  "/3D%20model/courage_smiling_textured.glb",
  "/3D%20model/courage_the_cowardly_dog.glb",
];

function cloneGltfScene(gltf: GLTF): THREE.Group {
  const cloned = gltf.scene.clone(true);
  cloned.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.userData.isCachedGlb = true;
      if (Array.isArray(child.material)) {
        child.material = child.material.map((m) => (m ? m.clone() : m));
      } else if (child.material) {
        child.material = child.material.clone();
      }
    }
  });
  return cloned;
}

function loadGlbCached(
  url: string,
  onProgress?: (pct: number) => void
): Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }> {
  let promise = gltfPromiseCache.get(url);
  if (!promise) {
    promise = new Promise<GLTF>((resolve, reject) => {
      sharedGltfLoader.load(
        url,
        (gltf) => resolve(gltf),
        (progressEvent) => {
          if (onProgress && progressEvent.total > 0) {
            onProgress(
              Math.min(100, Math.round((progressEvent.loaded / progressEvent.total) * 100))
            );
          }
        },
        (err) => {
          gltfPromiseCache.delete(url);
          reject(err);
        }
      );
    });
    gltfPromiseCache.set(url, promise);
  }
  return promise.then((gltf) => ({
    scene: cloneGltfScene(gltf),
    animations: gltf.animations ?? [],
  }));
}

export type RenderMode = "PBR" | "Hologram" | "Particles";
export type ParticleStyle = "Sand" | "Mist" | "Spark";
export type ClimateMode = "COOL" | "WIND" | "RAIN" | "SAKURA";

type GlbModelViewerProps = {
  modelId: string;
  modelUrl: string;
  autoRotate: boolean;
  animationsEnabled?: boolean;
  renderMode: RenderMode;
  particleStyle: ParticleStyle;
  modelColor: string | null;
  texturePreset: string | null;
  ambience: number;
  ambienceColor: string;
  temperature: number;
  climateMode: ClimateMode;
  resetSignal: number;
};

const DEFAULT_CAMERA_POS = new THREE.Vector3(0, 0.35, 3.8);
const DEFAULT_TARGET = new THREE.Vector3(0, 0, 0);

type OrigMatState = {
  color: THREE.Color;
  emissive: THREE.Color;
  emissiveIntensity: number;
  metalness: number;
  roughness: number;
  transparent: boolean;
  opacity: number;
  bumpMap: THREE.Texture | null;
  bumpScale: number;
  envMapIntensity: number;
};

const proceduralBumpCache: Partial<Record<"brushed" | "frost" | "obsidian", THREE.CanvasTexture>> = {};

function getProceduralBumpMap(kind: "brushed" | "frost" | "obsidian"): THREE.CanvasTexture {
  const cached = proceduralBumpCache[kind];
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    if (kind === "brushed") {
      ctx.fillStyle = "#808080";
      ctx.fillRect(0, 0, size, size);
      for (let y = 0; y < size; y++) {
        const shade = Math.floor(105 + Math.random() * 50);
        ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
        ctx.fillRect(0, y, size, 1);
      }
      for (let i = 0; i < 420; i++) {
        const y = Math.floor(Math.random() * size);
        const x = Math.floor(Math.random() * size);
        const w = 24 + Math.floor(Math.random() * 90);
        const v = Math.random() > 0.5 ? 195 : 65;
        ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
        ctx.fillRect(x, y, w, 1);
      }
    } else if (kind === "frost") {
      ctx.fillStyle = "#7a7a7a";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 1800; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const r = 0.8 + Math.random() * 2.2;
        const v = Math.floor(85 + Math.random() * 145);
        ctx.fillStyle = `rgba(${v},${v},${v},0.45)`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillStyle = "#707070";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 2400; i++) {
        const x = Math.random() * size;
        const y = Math.random() * size;
        const s = 1 + Math.random() * 3;
        const v = Math.floor(55 + Math.random() * 150);
        ctx.fillStyle = `rgba(${v},${v},${v},0.5)`;
        ctx.fillRect(x, y, s, s);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  proceduralBumpCache[kind] = tex;
  return tex;
}

function createParticleTexture(kind: "Soft Glow" | "Crisp Dot"): THREE.Texture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      0,
      size / 2,
      size / 2,
      size / 2
    );
    if (kind === "Soft Glow") {
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.35, "rgba(255,255,255,0.65)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
    } else {
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.6, "rgba(255,255,255,0.85)");
      grad.addColorStop(1, "rgba(255,255,255,0)");
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createSnowCrystalTexture(): THREE.Texture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.translate(size / 2, size / 2);
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -24);
      ctx.moveTo(0, -14);
      ctx.lineTo(-6, -19);
      ctx.moveTo(0, -14);
      ctx.lineTo(6, -19);
      ctx.stroke();
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createRainStreakTexture(): THREE.Texture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 4, 0, size - 4);
    grad.addColorStop(0, "rgba(186,230,253,0)");
    grad.addColorStop(0.5, "rgba(186,230,253,0.95)");
    grad.addColorStop(1, "rgba(255,255,255,0.1)");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(size / 2, 6);
    ctx.lineTo(size / 2, size - 6);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createWindStreakTexture(): THREE.Texture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(4, 0, size - 4, 0);
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(0.5, "rgba(255,255,255,0.85)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(6, size / 2);
    ctx.quadraticCurveTo(size / 2, size / 2 - 6, size - 6, size / 2);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createCherryBlossomTexture(): THREE.Texture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.translate(size / 2, size / 2);
    ctx.rotate(-0.35);
    const grad = ctx.createRadialGradient(0, 6, 2, 0, -4, 24);
    grad.addColorStop(0, "#f472b6");
    grad.addColorStop(0.55, "#fbcfe8");
    grad.addColorStop(1, "#fff1f2");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 20);
    ctx.bezierCurveTo(-18, 10, -20, -14, -5, -20);
    ctx.lineTo(0, -13);
    ctx.lineTo(5, -20);
    ctx.bezierCurveTo(20, -14, 18, 10, 0, 20);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function buildParticleCloud(
  root: THREE.Group,
  style: ParticleStyle,
  modelColor: string | null
): THREE.Points {
  const sampled: number[] = [];
  const colors: number[] = [];
  const tempVec = new THREE.Vector3();
  const tempNorm = new THREE.Vector3();
  const normMatrix = new THREE.Matrix3();
  const keyDir = new THREE.Vector3(0.45, 0.72, 0.55).normalize();
  const tempCol = new THREE.Color();
  const primaryCol = new THREE.Color(modelColor ?? "#0ea5e9");
  const accentColA = new THREE.Color(modelColor ? "#e0f2fe" : "#7c3aed");
  const accentColB = new THREE.Color(modelColor ?? "#22d3ee");
  root.updateMatrixWorld(true);

  let totalVerts = 0;
  root.traverse((child) => {
    if (child instanceof THREE.Mesh && child.geometry?.attributes.position) {
      totalVerts += child.geometry.attributes.position.count;
    }
  });
  const targetPoints = 10000;
  const globalStep = Math.max(1, Math.floor(totalVerts / targetPoints));

  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh) || !child.geometry) return;
    const pos = child.geometry.attributes.position;
    if (!pos) return;
    const normAttr = child.geometry.attributes.normal;
    const colAttr = child.geometry.attributes.color;
    const uvAttr = child.geometry.attributes.uv;
    normMatrix.getNormalMatrix(child.matrixWorld);

    // Sample diffuse texture map if present and no custom modelColor override
    let texPixels: Uint8ClampedArray | null = null;
    let texW = 0;
    let texH = 0;
    const origMat = child.userData.origMaterial ?? child.material;
    const firstMat = Array.isArray(origMat) ? origMat[0] : origMat;
    if (
      !modelColor &&
      firstMat &&
      "map" in firstMat &&
      (firstMat as THREE.MeshStandardMaterial).map?.image
    ) {
      const img = (firstMat as THREE.MeshStandardMaterial).map!.image as
        | HTMLImageElement
        | HTMLCanvasElement
        | ImageBitmap;
      const w = (img as HTMLImageElement).width || 0;
      const h = (img as HTMLImageElement).height || 0;
      if (w > 0 && h > 0) {
        try {
          const c = document.createElement("canvas");
          texW = Math.min(256, w);
          texH = Math.min(256, h);
          c.width = texW;
          c.height = texH;
          const ctx = c.getContext("2d");
          if (ctx) {
            ctx.drawImage(img as CanvasImageSource, 0, 0, texW, texH);
            texPixels = ctx.getImageData(0, 0, texW, texH).data;
          }
        } catch {
          texPixels = null;
        }
      }
    }

    const matColor =
      !modelColor && firstMat && "color" in firstMat
        ? (firstMat as THREE.MeshStandardMaterial).color
        : null;

    for (let i = 0; i < pos.count; i += globalStep) {
      tempVec.fromBufferAttribute(pos, i).applyMatrix4(child.matrixWorld);
      sampled.push(tempVec.x, tempVec.y, tempVec.z);

      let shade = 1.0;
      if (normAttr) {
        tempNorm.fromBufferAttribute(normAttr, i).applyMatrix3(normMatrix).normalize();
        const ndotl = Math.max(0, tempNorm.dot(keyDir));
        shade = 0.55 + ndotl * 0.55;
      }

      if (!modelColor && texPixels && uvAttr) {
        const u = ((uvAttr.getX(i) % 1) + 1) % 1;
        const v = ((uvAttr.getY(i) % 1) + 1) % 1;
        const px = Math.min(texW - 1, Math.floor(u * texW));
        const py = Math.min(texH - 1, Math.floor((1 - v) * texH));
        const idx = (py * texW + px) * 4;
        tempCol.setRGB(
          texPixels[idx] / 255,
          texPixels[idx + 1] / 255,
          texPixels[idx + 2] / 255,
          THREE.SRGBColorSpace
        );
        tempCol.multiplyScalar(shade);
        colors.push(
          Math.min(1, tempCol.r),
          Math.min(1, tempCol.g),
          Math.min(1, tempCol.b)
        );
      } else if (!modelColor && colAttr) {
        tempCol.fromBufferAttribute(colAttr, i);
        tempCol.multiplyScalar(shade * 1.08);
        colors.push(
          Math.min(1, tempCol.r),
          Math.min(1, tempCol.g),
          Math.min(1, tempCol.b)
        );
      } else if (matColor && !modelColor) {
        tempCol.copy(matColor).multiplyScalar(shade);
        colors.push(
          Math.min(1, tempCol.r),
          Math.min(1, tempCol.g),
          Math.min(1, tempCol.b)
        );
      } else {
        const hNorm = Math.max(0, Math.min(1, (tempVec.y + 1.1) / 2.2));
        const rNorm = Math.max(0, Math.min(1, Math.hypot(tempVec.x, tempVec.z) / 1.1));
        tempCol
          .copy(primaryCol)
          .lerp(accentColB, hNorm * 0.6)
          .lerp(accentColA, rNorm * (modelColor ? 0.25 : 0.4))
          .multiplyScalar(shade);
        colors.push(
          Math.min(1, tempCol.r),
          Math.min(1, tempCol.g),
          Math.min(1, tempCol.b)
        );
      }
    }
  });

  const positions = new Float32Array(sampled);
  const basePositions = new Float32Array(sampled);
  const velocities = new Float32Array(sampled.length);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geo.userData.basePositions = basePositions;
  geo.userData.velocities = velocities;

  const sprite = createParticleTexture(style === "Sand" ? "Crisp Dot" : "Soft Glow");
  const mat = new THREE.PointsMaterial({
    size: style === "Sand" ? 0.028 : 0.034,
    map: sprite,
    vertexColors: true,
    transparent: false,
    alphaTest: 0.25,
    depthWrite: true,
  });

  const pts = new THREE.Points(geo, mat);
  pts.userData.sprite = sprite;
  return pts;
}

type JellyfishSwimUniforms = {
  uSwimTime: { value: number };
  uPulseAmp: { value: number };
  uCurrentDrift: { value: number };
  uBioGlow: { value: number };
};

function attachJellyfishSwimShader(
  mat: THREE.Material,
  uniforms: JellyfishSwimUniforms
) {
  mat.customProgramCacheKey = () => "jellyfish-swim-v3";
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSwimTime = uniforms.uSwimTime;
    shader.uniforms.uPulseAmp = uniforms.uPulseAmp;
    shader.uniforms.uCurrentDrift = uniforms.uCurrentDrift;
    shader.uniforms.uBioGlow = uniforms.uBioGlow;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uSwimTime;
uniform float uPulseAmp;
uniform float uCurrentDrift;
varying vec3 vJellyPos;

vec3 calcJellyfishSwimPos(vec3 pos) {
  float cycle = fract(uSwimTime * 0.42);
  float pulse = sin(cycle * 6.2831853 - 0.5 * sin(cycle * 6.2831853)) * uPulseAmp;

  float bellMask = smoothstep(-0.20, 0.35, pos.z);
  float rimFactor = smoothstep(1.36, 0.18, pos.z);
  float radialScale = 1.0 - 0.13 * pulse * bellMask * rimFactor;

  vec3 outPos = pos;
  outPos.xy *= radialScale;
  outPos.z += 0.085 * pulse * bellMask;

  float tentacleDist = max(0.0, 0.18 - pos.z);
  float tentacleMask = smoothstep(0.0, 0.35, tentacleDist);
  if (tentacleMask > 0.0001) {
    float phase = atan(pos.y, pos.x) * 2.0 + pos.x * 1.7 - pos.y * 1.3;
    float amp = (0.16 + 0.06 * uPulseAmp) * tentacleMask * (0.4 + 0.6 * min(1.0, tentacleDist / 2.2));
    float w1 = sin(uSwimTime * 2.4 - tentacleDist * 2.3 + phase);
    float w2 = cos(uSwimTime * 1.9 - tentacleDist * 1.8 + phase * 0.7);
    outPos.x += w1 * amp + uCurrentDrift * 0.28 * tentacleMask * (0.3 + tentacleDist * 0.45);
    outPos.y += w2 * amp;

    float billow = sin(uSwimTime * 2.6389 - tentacleDist * 1.2) * 0.08 * uPulseAmp * tentacleMask;
    float rLen = length(outPos.xy);
    if (rLen > 0.001) {
      outPos.xy += (outPos.xy / rLen) * billow;
    }
  }
  return outPos;
}`
      )
      .replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
{
  float cycle = fract(uSwimTime * 0.42);
  float pulse = sin(cycle * 6.2831853 - 0.5 * sin(cycle * 6.2831853)) * uPulseAmp;
  float bellMask = smoothstep(-0.20, 0.35, position.z);
  float tentacleDist = max(0.0, 0.18 - position.z);
  float tentacleMask = smoothstep(0.0, 0.35, tentacleDist);
  if (bellMask > 0.001) {
    objectNormal.xy *= (1.0 + 0.10 * pulse * bellMask);
    objectNormal = normalize(objectNormal);
  }
  if (tentacleMask > 0.001) {
    float phase = atan(position.y, position.x) * 2.0 + position.x * 1.7 - position.y * 1.3;
    objectNormal.x += cos(uSwimTime * 2.4 - tentacleDist * 2.3 + phase) * 0.12 * tentacleMask;
    objectNormal.y -= sin(uSwimTime * 1.9 - tentacleDist * 1.8 + phase * 0.7) * 0.12 * tentacleMask;
    objectNormal = normalize(objectNormal);
  }
}`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vJellyPos = position;
transformed = calcJellyfishSwimPos(transformed);`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uSwimTime;
uniform float uBioGlow;
varying vec3 vJellyPos;`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
{
  vec3 jp = vJellyPos;
  float r = length(jp.xy);
  float angle = atan(jp.y, jp.x);

  // Bell (z > 0.18) vs inner oral core vs trailing tentacles (z < 0.18)
  float bellMask = smoothstep(0.10, 0.30, jp.z);
  float domeHeight = clamp((jp.z - 0.18) / 1.18, 0.0, 1.0);
  float rimBand = (1.0 - smoothstep(0.0, 0.28, abs(jp.z - 0.24))) * smoothstep(0.65, 1.05, r);

  // Outer bell: deep sapphire-indigo dome -> electric cyan -> neon magenta rim
  vec3 domeTop = vec3(0.20, 0.18, 0.65);
  vec3 domeMid = vec3(0.05, 0.68, 0.92);
  vec3 rimPink = vec3(0.95, 0.35, 0.85);
  float veins = 0.5 + 0.5 * sin(angle * 8.0 + jp.z * 3.0);
  vec3 bellCol = mix(domeMid, domeTop, pow(domeHeight, 0.75));
  bellCol = mix(bellCol, vec3(0.25, 0.92, 0.98), veins * 0.35 * (1.0 - domeHeight * 0.6));
  bellCol = mix(bellCol, rimPink, rimBand * 0.85);

  // Inner bell / oral core: glowing violet-magenta
  float coreMask = (1.0 - smoothstep(0.55, 0.82, r)) * (1.0 - smoothstep(0.35, 0.60, jp.z)) * smoothstep(-0.35, -0.05, jp.z);
  vec3 coreCol = mix(vec3(0.66, 0.25, 0.95), vec3(0.96, 0.40, 0.75), 0.5 + 0.5 * sin(jp.z * 8.0));

  // Tentacles: cyan-violet base -> neon pink mid -> luminous aqua-mint tips
  float tDist = clamp((0.18 - jp.z) / 2.64, 0.0, 1.0);
  vec3 tentCol = mix(vec3(0.45, 0.35, 0.96), vec3(0.94, 0.42, 0.78), smoothstep(0.0, 0.52, tDist));
  tentCol = mix(tentCol, vec3(0.25, 0.95, 0.85), smoothstep(0.45, 1.0, tDist));

  // Traveling bioluminescent pulse along tentacles
  float bioWave = pow(0.5 + 0.5 * sin(uSwimTime * 2.6 + jp.z * 2.4 + angle), 4.0);
  tentCol += vec3(0.18, 0.45, 0.55) * bioWave;

  vec3 jellyCol = mix(tentCol, bellCol, bellMask);
  jellyCol = mix(jellyCol, coreCol, coreMask * 0.85);

  diffuseColor.rgb *= jellyCol;
}`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
{
  float bioPulse = 0.22 + uBioGlow + 0.18 * pow(0.5 + 0.5 * sin(uSwimTime * 2.4 + vJellyPos.z * 2.2), 3.0);
  totalEmissiveRadiance += diffuseColor.rgb * bioPulse;
}`
      );
  };
  mat.needsUpdate = true;
}

const CAT_BEHAVIORS = [
  { id: "ear_twitch", label: "Ear Movements" },
  { id: "tail_flick", label: "Tail Sway & Flick" },
  { id: "zoomies", label: "Sudden Zoomies" },
  { id: "sit_down", label: "Sitting Down" },
] as const;

type CatBehaviorId = (typeof CAT_BEHAVIORS)[number]["id"];

const ASTRONAUT_BEHAVIORS = [
  { id: "zero_g_float", label: "Zero-G Float" },
  { id: "orbital_scan", label: "Orbital Scan" },
  { id: "thruster_glide", label: "Thruster Glide" },
  { id: "space_roll", label: "Zero-G Drift Roll" },
] as const;

type AstronautBehaviorId = (typeof ASTRONAUT_BEHAVIORS)[number]["id"];

const JELLYFISH_BEHAVIORS = [
  { id: "graceful_swim", label: "Graceful Swim" },
  { id: "spiral_ascent", label: "Spiral Ascent" },
  { id: "bio_pulse", label: "Bioluminescent Pulse" },
  { id: "current_drift", label: "Ocean Current Drift" },
] as const;

type JellyfishBehaviorId = (typeof JELLYFISH_BEHAVIORS)[number]["id"];

const COURAGE_BEHAVIORS = [
  { id: "gentle_idle", label: "Gentle Breathing" },
  { id: "brave_pose", label: "Brave Guard" },
  { id: "double_take", label: "Cartoon Double-Take" },
  { id: "happy_groove", label: "Tail-Wag Groove" },
] as const;

type CourageBehaviorId = (typeof COURAGE_BEHAVIORS)[number]["id"];

const DORAEMON_BEHAVIORS = [
  { id: "takecopter_hover", label: "Take-Copter Hover" },
  { id: "bell_bounce", label: "Happy Bounce" },
  { id: "pocket_search", label: "4D Pocket Search" },
  { id: "lucky_wave", label: "Friendly Sway" },
] as const;

type DoraemonBehaviorId = (typeof DORAEMON_BEHAVIORS)[number]["id"];

type CatAnimUniforms = {
  uCatTime: { value: number };
  uEarTwitchL: { value: number };
  uEarTwitchR: { value: number };
  uTailAmp: { value: number };
  uHeadYaw: { value: number };
  uHeadPitch: { value: number };
  uMeowOpen: { value: number };
  uKneadPhase: { value: number };
  uKneadAmp: { value: number };
};

function attachOrangeCatAnimShader(
  mat: THREE.Material,
  uniforms: CatAnimUniforms
) {
  mat.customProgramCacheKey = () => "orange-cat-anim-v1";
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCatTime = uniforms.uCatTime;
    shader.uniforms.uEarTwitchL = uniforms.uEarTwitchL;
    shader.uniforms.uEarTwitchR = uniforms.uEarTwitchR;
    shader.uniforms.uTailAmp = uniforms.uTailAmp;
    shader.uniforms.uHeadYaw = uniforms.uHeadYaw;
    shader.uniforms.uHeadPitch = uniforms.uHeadPitch;
    shader.uniforms.uMeowOpen = uniforms.uMeowOpen;
    shader.uniforms.uKneadPhase = uniforms.uKneadPhase;
    shader.uniforms.uKneadAmp = uniforms.uKneadAmp;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uCatTime;
uniform float uEarTwitchL;
uniform float uEarTwitchR;
uniform float uTailAmp;
uniform float uHeadYaw;
uniform float uHeadPitch;
uniform float uMeowOpen;
uniform float uKneadPhase;
uniform float uKneadAmp;

vec3 catRotZ(vec3 v, float a) {
  float c = cos(a); float s = sin(a);
  return vec3(v.x * c - v.y * s, v.x * s + v.y * c, v.z);
}
vec3 catRotX(vec3 v, float a) {
  float c = cos(a); float s = sin(a);
  return vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c);
}`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
{
  // Note: orange_cat_textured.glb mesh space has y = forward, z = -up
  vec3 p = transformed;

  // 1. Tail sway, curl & flick (back region: y < -0.38)
  float tailDist = max(0.0, -0.38 - p.y);
  float tailMask = smoothstep(0.0, 0.25, tailDist);
  if (tailMask > 0.001) {
    float sway = sin(uCatTime * (2.6 + uTailAmp * 2.4) - tailDist * 3.5) * (0.06 + uTailAmp * 0.14);
    float flick = pow(max(0.0, sin(uCatTime * 1.9)), 6.0) * uTailAmp * 0.14;
    p.x += (sway + flick) * tailMask * (0.4 + tailDist);
    p.z -= sin(uCatTime * 2.2 - tailDist * 3.0) * (0.03 + uTailAmp * 0.06) * tailMask;
  }

  // 2. Front paws kneading / making biscuits (front bottom: y > 0.28, z > 0.20)
  if (uKneadAmp > 0.001) {
    float pawMask = smoothstep(0.25, 0.45, p.y) * smoothstep(0.18, 0.36, p.z);
    if (pawMask > 0.001) {
      float sidePhase = p.x < 0.0 ? sin(uKneadPhase) : -sin(uKneadPhase);
      p.z += sidePhase * 0.085 * uKneadAmp * pawMask;
      p.y += max(0.0, sidePhase) * 0.045 * uKneadAmp * pawMask;
    }
  }

  // 3. Head look / yaw & pitch (head region: y > 0.10, z < -0.10)
  float headMask = smoothstep(0.08, 0.28, p.y) * smoothstep(-0.08, -0.28, p.z);
  if (headMask > 0.001) {
    vec3 headPivot = vec3(0.0, 0.35, -0.25);
    vec3 hp = p - headPivot;
    hp = catRotZ(hp, uHeadYaw * headMask);
    hp = catRotX(hp, uHeadPitch * headMask);
    p = hp + headPivot;

    // 4. Ear twitching (only the left & right ear tips: z < -0.42, |x| > 0.11)
    float earMask = smoothstep(-0.42, -0.54, p.z) * smoothstep(0.11, 0.22, abs(p.x));
    if (earMask > 0.001) {
      float twitch = p.x < 0.0 ? uEarTwitchL : uEarTwitchR;
      p.x += (p.x < 0.0 ? -1.0 : 1.0) * twitch * 0.055 * earMask;
      p.z += abs(twitch) * 0.038 * earMask;
    }

    // 5. Meowing lower jaw open (front-bottom muzzle: y > 0.62, z in [-0.26, -0.02])
    if (uMeowOpen > 0.001) {
      float jawMask = smoothstep(0.58, 0.74, p.y)
                    * smoothstep(-0.28, -0.14, p.z)
                    * (1.0 - smoothstep(-0.06, 0.04, p.z))
                    * (1.0 - smoothstep(0.14, 0.26, abs(p.x)));
      p.z += uMeowOpen * 0.075 * jawMask;
    }
  }

  transformed = p;
}`
      );
  };
  mat.needsUpdate = true;
}

function attachLuckyDoraemonColorBoostShader(mat: THREE.Material) {
  mat.customProgramCacheKey = () => "lucky-doraemon-boost-v1";
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
{
  // Boost vibrancy & saturation while preserving clean whites
  float luma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
  vec3 saturated = mix(vec3(luma), diffuseColor.rgb, 1.42);
  vec3 contrasted = clamp((saturated - 0.5) * 1.12 + 0.52, 0.0, 1.0);
  diffuseColor.rgb = contrasted;
}`
    );
  };
  mat.needsUpdate = true;
}

function attachHoloWireframeShader(
  mat: THREE.MeshStandardMaterial,
  wireUniforms: { uWireTime: { value: number } },
  swimUniforms?: { uSwimTime: { value: number } }
) {
  mat.customProgramCacheKey = () =>
    swimUniforms ? "holo-wire-jellyfish-v1" : "holo-wire-v1";
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWireTime = wireUniforms.uWireTime;
    if (swimUniforms) {
      shader.uniforms.uSwimTime = swimUniforms.uSwimTime;
    }

    const swimCommon = swimUniforms
      ? `uniform float uSwimTime;
vec3 calcJellyfishSwimPos(vec3 pos) {
  float cycle = fract(uSwimTime * 0.42);
  float pulse = sin(cycle * 6.2831853 - 0.5 * sin(cycle * 6.2831853));
  float bellMask = smoothstep(-0.20, 0.35, pos.z);
  float rimFactor = smoothstep(1.36, 0.18, pos.z);
  float radialScale = 1.0 - 0.13 * pulse * bellMask * rimFactor;
  vec3 outPos = pos;
  outPos.xy *= radialScale;
  outPos.z += 0.085 * pulse * bellMask;
  float tentacleDist = max(0.0, 0.18 - pos.z);
  float tentacleMask = smoothstep(0.0, 0.35, tentacleDist);
  if (tentacleMask > 0.0001) {
    float phase = atan(pos.y, pos.x) * 2.0 + pos.x * 1.7 - pos.y * 1.3;
    float amp = 0.16 * tentacleMask * (0.4 + 0.6 * min(1.0, tentacleDist / 2.2));
    outPos.x += sin(uSwimTime * 2.4 - tentacleDist * 2.3 + phase) * amp;
    outPos.y += cos(uSwimTime * 1.9 - tentacleDist * 1.8 + phase * 0.7) * amp;
    float billow = sin(uSwimTime * 2.6389 - tentacleDist * 1.2) * 0.08 * tentacleMask;
    float rLen = length(outPos.xy);
    if (rLen > 0.001) outPos.xy += (outPos.xy / rLen) * billow;
  }
  return outPos;
}`
      : "";

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uWireTime;
varying vec3 vHoloWorldPos;
varying vec3 vHoloViewNormal;
${swimCommon}`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
${swimUniforms ? "transformed = calcJellyfishSwimPos(transformed);" : ""}
{
  vec4 wp = modelMatrix * vec4(transformed, 1.0);
  float glitchGate = pow(max(0.0, sin(uWireTime * 1.4)), 18.0);
  float glitchBand = smoothstep(0.0, 0.08, 0.08 - abs(fract(wp.y * 0.8 - uWireTime * 0.6) - 0.5));
  transformed.x += sin(uWireTime * 60.0 + wp.y * 40.0) * 0.018 * glitchGate * glitchBand;
  vHoloWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
  vHoloViewNormal = normalize(normalMatrix * objectNormal);
}`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uWireTime;
varying vec3 vHoloWorldPos;
varying vec3 vHoloViewNormal;`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
{
  float ndotv = clamp(abs(vHoloViewNormal.z), 0.0, 1.0);
  float fresnel = pow(1.0 - ndotv, 1.85);
  float fineScan = 0.68 + 0.32 * smoothstep(-0.3, 0.8, sin(vHoloWorldPos.y * 78.0 - uWireTime * 5.5));
  float sweepBeam = pow(0.5 + 0.5 * sin(vHoloWorldPos.y * 3.6 - uWireTime * 2.1), 12.0);
  float contourY = 1.0 - smoothstep(0.0, 0.075, abs(fract(vHoloWorldPos.y * 10.0) - 0.5));
  float contourX = 1.0 - smoothstep(0.0, 0.075, abs(fract(vHoloWorldPos.x * 10.0) - 0.5));
  float holoGrid = max(contourY, contourX) * 0.36;
  float flicker = 0.93 + 0.07 * sin(uWireTime * 22.0 + vHoloWorldPos.y * 8.0);

  vec3 coreGlow = totalEmissiveRadiance * 0.42;
  vec3 rimGlow = mix(totalEmissiveRadiance, vec3(0.06, 0.48, 0.78), 0.45) * (fresnel * 1.6 + sweepBeam * 1.15 + holoGrid);
  totalEmissiveRadiance = (coreGlow + rimGlow) * fineScan * flicker;
  diffuseColor.a = clamp(0.45 + fresnel * 0.52 + sweepBeam * 0.25 + holoGrid * 0.30, 0.40, 0.96);
}`
      );
  };
  mat.needsUpdate = true;
}

function applyMaterialOverrides(
  root: THREE.Group,
  wireframe: boolean,
  modelColor: string | null,
  texturePreset: string | null,
  wireUniforms: { uWireTime: { value: number } }
) {
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;

    if (!child.userData.origMaterial) {
      child.userData.origMaterial = child.material;
    }

    if (wireframe) {
      let wireMat = child.userData.wireMaterial as
        | THREE.MeshStandardMaterial
        | undefined;
      const baseWireHex = modelColor ?? "#082f49";
      const glowWireHex = modelColor ?? "#0369a1";
      if (!wireMat) {
        wireMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(baseWireHex),
          emissive: new THREE.Color(glowWireHex),
          emissiveIntensity: 0.95,
          roughness: 0.25,
          metalness: 0.2,
          wireframe: false,
          transparent: true,
          opacity: 0.94,
          depthWrite: false,
          side: THREE.DoubleSide,
          blending: THREE.NormalBlending,
        });
        const swimUniforms = child.userData.jellyfishSwimUniforms as
          | JellyfishSwimUniforms
          | undefined;
        attachHoloWireframeShader(wireMat, wireUniforms, swimUniforms);
        child.userData.wireMaterial = wireMat;
      } else {
        wireMat.color.set(baseWireHex);
        wireMat.emissive.set(glowWireHex);
      }
      child.material = wireMat;
      return;
    }

    child.material = child.userData.origMaterial as THREE.Material | THREE.Material[];
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    mats.forEach((mat, idx) => {
      if (!mat) return;
      const key = `origMat_${idx}`;
      if (!child.userData[key] && "color" in mat) {
        const std = mat as THREE.MeshStandardMaterial;
        child.userData[key] = {
          color: std.color.clone(),
          emissive: std.emissive ? std.emissive.clone() : new THREE.Color(0x000000),
          emissiveIntensity: typeof std.emissiveIntensity === "number" ? std.emissiveIntensity : 1,
          metalness: typeof std.metalness === "number" ? std.metalness : 0.5,
          roughness: typeof std.roughness === "number" ? std.roughness : 0.4,
          transparent: std.transparent,
          opacity: std.opacity,
          bumpMap: std.bumpMap ?? null,
          bumpScale: typeof std.bumpScale === "number" ? std.bumpScale : 0,
          envMapIntensity: typeof std.envMapIntensity === "number" ? std.envMapIntensity : 1,
        } satisfies OrigMatState;
      }

      const orig = child.userData[key] as OrigMatState | undefined;
      if ("wireframe" in mat) {
        mat.wireframe = false;
      }

      if (orig && "color" in mat) {
        const std = mat as THREE.MeshStandardMaterial;
        std.color.copy(modelColor ? new THREE.Color(modelColor) : orig.color);
        std.emissive.copy(orig.emissive);
        std.emissiveIntensity = orig.emissiveIntensity;
        std.bumpMap = orig.bumpMap;
        std.bumpScale = orig.bumpScale;
        std.envMapIntensity = orig.envMapIntensity;

        if (texturePreset === "Iridescent Glass") {
          std.metalness = 0.22;
          std.roughness = 0.05;
          std.transparent = true;
          std.opacity = 0.78;
          std.envMapIntensity = 1.85;
          std.emissive.set(modelColor ?? "#a855f7");
          std.emissiveIntensity = 0.22;
        } else if (texturePreset === "Brushed Titanium") {
          std.metalness = 0.94;
          std.roughness = 0.24;
          std.transparent = orig.transparent;
          std.opacity = orig.opacity;
          std.bumpMap = getProceduralBumpMap("brushed");
          std.bumpScale = 0.016;
          std.envMapIntensity = 1.65;
        } else if (texturePreset === "Frosted Quartz") {
          std.metalness = 0.08;
          std.roughness = 0.42;
          std.transparent = true;
          std.opacity = 0.86;
          std.bumpMap = getProceduralBumpMap("frost");
          std.bumpScale = 0.014;
          std.envMapIntensity = 1.35;
        } else if (texturePreset === "Matte Obsidian") {
          if (!modelColor) {
            std.color.set("#18181b");
          }
          std.metalness = 0.14;
          std.roughness = 0.84;
          std.transparent = orig.transparent;
          std.opacity = orig.opacity;
          std.bumpMap = getProceduralBumpMap("obsidian");
          std.bumpScale = 0.022;
          std.envMapIntensity = 0.85;
        } else if (texturePreset === "Liquid Chrome") {
          if (!modelColor) {
            std.color.set("#f1f5f9");
          }
          std.metalness = 1.0;
          std.roughness = 0.02;
          std.transparent = orig.transparent;
          std.opacity = orig.opacity;
          std.envMapIntensity = 2.2;
        } else {
          std.metalness = orig.metalness;
          std.roughness = orig.roughness;
          std.transparent = orig.transparent;
          std.opacity = orig.opacity;
        }
        std.needsUpdate = true;
      }
    });
  });
}

export default function GlbModelViewer({
  modelId,
  modelUrl,
  autoRotate,
  animationsEnabled = true,
  renderMode,
  particleStyle,
  modelColor,
  texturePreset,
  ambience,
  ambienceColor,
  temperature,
  climateMode,
  resetSignal,
}: GlbModelViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [loadProgress, setLoadProgress] = useState<number>(0);
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [courageStage, setCourageStage] = useState<0 | 1 | 2>(0);
  const [anywhereDoorOpen, setAnywhereDoorOpen] = useState<boolean>(false);
  const [catBehaviorLabel, setCatBehaviorLabel] = useState<string>(CAT_BEHAVIORS[0].label);
  const [astroBehaviorLabel, setAstroBehaviorLabel] = useState<string>(
    ASTRONAUT_BEHAVIORS[0].label
  );
  const [jellyBehaviorLabel, setJellyBehaviorLabel] = useState<string>(
    JELLYFISH_BEHAVIORS[0].label
  );
  const [courageBehaviorLabel, setCourageBehaviorLabel] = useState<string>(
    COURAGE_BEHAVIORS[0].label
  );
  const [doraemonBehaviorLabel, setDoraemonBehaviorLabel] = useState<string>(
    DORAEMON_BEHAVIORS[0].label
  );
  const [oiiaAudioPlaying, setOiiaAudioPlaying] = useState<boolean>(false);

  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const modelRootRef = useRef<THREE.Group | null>(null);
  const meshGroupRef = useRef<THREE.Group | null>(null);
  const pointsRef = useRef<THREE.Points | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const bounceLightRef = useRef<THREE.PointLight | null>(null);
  const keyLightRef = useRef<THREE.DirectionalLight | null>(null);
  const fillLightRef = useRef<THREE.DirectionalLight | null>(null);
  const ambientLightRef = useRef<THREE.AmbientLight | null>(null);
  const rimLightRef = useRef<THREE.DirectionalLight | null>(null);
  const climatePointsRef = useRef<THREE.Points | null>(null);
  const holoBaseRef = useRef<THREE.Group | null>(null);
  const anywhereDoorGroupRef = useRef<THREE.Group | null>(null);
  const anywhereDoorPopStartRef = useRef<number | null>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);
  const oiiaAudioRef = useRef<HTMLAudioElement | null>(null);
  const oiiaAudioCtxRef = useRef<AudioContext | null>(null);
  const oiiaAnalyserRef = useRef<AnalyserNode | null>(null);
  const oiiaFreqDataRef = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const oiiaBeatRef = useRef<number>(0);
  const climateGlowSpriteRef = useRef<THREE.Texture | null>(null);
  const snowCrystalSpriteRef = useRef<THREE.Texture | null>(null);
  const rainStreakSpriteRef = useRef<THREE.Texture | null>(null);
  const windStreakSpriteRef = useRef<THREE.Texture | null>(null);
  const sakuraPetalSpriteRef = useRef<THREE.Texture | null>(null);

  const autoRotateRef = useRef<boolean>(autoRotate);
  const animationsEnabledRef = useRef<boolean>(animationsEnabled);
  const renderModeRef = useRef<RenderMode>(renderMode);
  const particleStyleRef = useRef<ParticleStyle>(particleStyle);
  const modelColorRef = useRef<string | null>(modelColor);
  const texturePresetRef = useRef<string | null>(texturePreset);
  const ambienceRef = useRef<number>(ambience);
  const ambienceColorRef = useRef<string>(ambienceColor);
  const temperatureRef = useRef<number>(temperature);
  const climateModeRef = useRef<ClimateMode>(climateMode);
  const styleAnimStartRef = useRef<number | null>(null);
  const jellyfishSwimUniformsRef = useRef<JellyfishSwimUniforms>({
    uSwimTime: { value: 0 },
    uPulseAmp: { value: 1 },
    uCurrentDrift: { value: 0 },
    uBioGlow: { value: 0 },
  });
  const jellyBehaviorRef = useRef<{
    id: JellyfishBehaviorId;
    nextSwitchAt: number;
    startedAt: number;
  }>({
    id: "graceful_swim",
    nextSwitchAt: 0,
    startedAt: 0,
  });
  const courageBehaviorRef = useRef<{
    id: CourageBehaviorId;
    nextSwitchAt: number;
    startedAt: number;
  }>({
    id: "gentle_idle",
    nextSwitchAt: 0,
    startedAt: 0,
  });
  const doraemonBehaviorRef = useRef<{
    id: DoraemonBehaviorId;
    nextSwitchAt: number;
    startedAt: number;
  }>({
    id: "takecopter_hover",
    nextSwitchAt: 0,
    startedAt: 0,
  });
  const catAnimUniformsRef = useRef<CatAnimUniforms>({
    uCatTime: { value: 0 },
    uEarTwitchL: { value: 0 },
    uEarTwitchR: { value: 0 },
    uTailAmp: { value: 0.35 },
    uHeadYaw: { value: 0 },
    uHeadPitch: { value: 0 },
    uMeowOpen: { value: 0 },
    uKneadPhase: { value: 0 },
    uKneadAmp: { value: 0 },
  });
  const catBehaviorRef = useRef<{
    id: CatBehaviorId;
    nextSwitchAt: number;
    startedAt: number;
  }>({
    id: "ear_twitch",
    nextSwitchAt: 0,
    startedAt: 0,
  });
  const astroBehaviorRef = useRef<{
    id: AstronautBehaviorId;
    nextSwitchAt: number;
    startedAt: number;
  }>({
    id: "zero_g_float",
    nextSwitchAt: 0,
    startedAt: 0,
  });
  const wireUniformsRef = useRef<{ uWireTime: { value: number } }>({
    uWireTime: { value: 0 },
  });
  const prevCourageStageRef = useRef<0 | 1 | 2>(0);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const hasMountedStyleRef = useRef<boolean>(false);
  const isLoadedRef = useRef<boolean>(false);
  const pointerNdcRef = useRef<THREE.Vector2>(new THREE.Vector2());
  const pointerActiveRef = useRef<boolean>(false);
  const lastBrushHitRef = useRef<THREE.Vector3 | null>(null);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    animationsEnabledRef.current = animationsEnabled;
  }, [animationsEnabled]);

  useEffect(() => {
    ambienceRef.current = ambience;
    ambienceColorRef.current = ambienceColor;
    const norm = Math.max(0, Math.min(1, ambience / 100));
    const bounceCol = new THREE.Color(ambienceColor);
    const softTint = new THREE.Color("#ffffff").lerp(bounceCol, 0.35);

    if (ambientLightRef.current) {
      ambientLightRef.current.color.copy(softTint);
      ambientLightRef.current.intensity = 0.15 + norm * 0.95;
    }
    if (hemiLightRef.current) {
      hemiLightRef.current.groundColor.copy(bounceCol);
      hemiLightRef.current.intensity = 0.2 + norm * 1.45;
    }
    if (keyLightRef.current) {
      keyLightRef.current.intensity = 0.65 + norm * 1.45;
    }
    if (fillLightRef.current) {
      fillLightRef.current.color.copy(softTint);
      fillLightRef.current.intensity = 0.25 + norm * 1.45;
    }
    if (rimLightRef.current) {
      rimLightRef.current.color.copy(bounceCol);
      rimLightRef.current.intensity = 0.4 + norm * 2.2;
    }
    if (bounceLightRef.current) {
      bounceLightRef.current.color.copy(bounceCol);
      bounceLightRef.current.intensity = norm * 3.2;
    }
    if (sceneRef.current) {
      sceneRef.current.environmentIntensity = 0.28 + norm * 1.32;
    }
    if (rendererRef.current) {
      rendererRef.current.toneMappingExposure = 0.8 + norm * 0.48;
    }
  }, [ambience, ambienceColor]);

  useEffect(() => {
    temperatureRef.current = temperature;
    climateModeRef.current = climateMode;

    const pts = climatePointsRef.current;
    if (!pts) return;
    const mat = pts.material as THREE.PointsMaterial;
    if (climateMode === "COOL") {
      mat.color.set("#ffffff");
      mat.size = 0.145;
      mat.map = snowCrystalSpriteRef.current ?? climateGlowSpriteRef.current;
    } else if (climateMode === "RAIN") {
      mat.color.set("#bae6fd");
      mat.size = 0.24;
      mat.map = rainStreakSpriteRef.current ?? climateGlowSpriteRef.current;
    } else if (climateMode === "SAKURA") {
      mat.color.set("#ffffff");
      mat.size = 0.2;
      mat.map = sakuraPetalSpriteRef.current ?? climateGlowSpriteRef.current;
    } else {
      mat.color.set("#14b8a6");
      mat.size = 0.22;
      mat.map = windStreakSpriteRef.current ?? climateGlowSpriteRef.current;
    }
    mat.needsUpdate = true;
  }, [temperature, climateMode]);

  useEffect(() => {
    if (resetSignal === 0) return;
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.copy(DEFAULT_CAMERA_POS);
      controlsRef.current.target.copy(DEFAULT_TARGET);
      controlsRef.current.update();
    }
  }, [resetSignal]);

  useEffect(() => {
    renderModeRef.current = renderMode;
    particleStyleRef.current = particleStyle;
    modelColorRef.current = modelColor;
    texturePresetRef.current = texturePreset;

    const pivot = modelRootRef.current;
    const meshGroup = meshGroupRef.current;
    if (!pivot || !meshGroup || !isLoaded) return;

    applyMaterialOverrides(
      meshGroup,
      renderMode === "Hologram",
      modelColor,
      texturePreset,
      wireUniformsRef.current
    );
    meshGroup.visible = renderMode !== "Particles";

    if (pointsRef.current) {
      pivot.remove(pointsRef.current);
      pointsRef.current.geometry.dispose();
      (pointsRef.current.userData.sprite as THREE.Texture | undefined)?.dispose();
      (pointsRef.current.material as THREE.PointsMaterial).dispose();
      pointsRef.current = null;
    }

    if (holoBaseRef.current) {
      holoBaseRef.current.visible = renderMode === "Hologram";
      const ringColor = modelColor ?? "#0369a1";
      holoBaseRef.current.traverse((c) => {
        if (c instanceof THREE.Mesh && c.material instanceof THREE.MeshBasicMaterial) {
          c.material.color.set(ringColor);
        }
      });
    }

    if (renderMode === "Particles") {
      const cloud = buildParticleCloud(meshGroup, particleStyle, modelColor);
      pivot.add(cloud);
      pointsRef.current = cloud;
    }

    if (hasMountedStyleRef.current) {
      styleAnimStartRef.current = performance.now();
    } else {
      hasMountedStyleRef.current = true;
    }
  }, [renderMode, particleStyle, modelColor, texturePreset, isLoaded]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    setIsLoaded(false);
    isLoadedRef.current = false;
    setLoadProgress(0);
    setLoadError(null);
    hasMountedStyleRef.current = false;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const scene = new THREE.Scene();
    sceneRef.current = scene;
    const initNorm = Math.max(0, Math.min(1, ambienceRef.current / 100));
    scene.environmentIntensity = 0.28 + initNorm * 1.32;
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 100);
    camera.position.copy(DEFAULT_CAMERA_POS);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.8 + initNorm * 0.48;
    rendererRef.current = renderer;

    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const initBounceCol = new THREE.Color(ambienceColorRef.current);
    const initSoftTint = new THREE.Color("#ffffff").lerp(initBounceCol, 0.35);

    const ambientLight = new THREE.AmbientLight(initSoftTint, 0.15 + initNorm * 0.95);
    scene.add(ambientLight);
    ambientLightRef.current = ambientLight;

    const hemiLight = new THREE.HemisphereLight(
      0xffffff,
      initBounceCol,
      0.2 + initNorm * 1.45
    );
    scene.add(hemiLight);
    hemiLightRef.current = hemiLight;

    const keyLight = new THREE.DirectionalLight(0xffffff, 0.65 + initNorm * 1.45);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);
    keyLightRef.current = keyLight;

    const fillLight = new THREE.DirectionalLight(initSoftTint, 0.25 + initNorm * 1.45);
    fillLight.position.set(-5, 2, 3);
    scene.add(fillLight);
    fillLightRef.current = fillLight;

    const rimLight = new THREE.DirectionalLight(initBounceCol, 0.4 + initNorm * 2.2);
    rimLight.position.set(0, 3, -5);
    scene.add(rimLight);
    rimLightRef.current = rimLight;

    const bounceLight = new THREE.PointLight(initBounceCol, initNorm * 3.2, 8, 1.5);
    bounceLight.position.set(0, -1.6, 1.4);
    scene.add(bounceLight);
    bounceLightRef.current = bounceLight;

    const climateCount = 160;
    const climatePositions = new Float32Array(climateCount * 3);
    for (let i = 0; i < climateCount; i++) {
      climatePositions[i * 3] = (Math.random() - 0.5) * 6;
      climatePositions[i * 3 + 1] = (Math.random() - 0.5) * 4.5;
      climatePositions[i * 3 + 2] = (Math.random() - 0.5) * 4.5;
    }
    const climateGeo = new THREE.BufferGeometry();
    climateGeo.setAttribute("position", new THREE.BufferAttribute(climatePositions, 3));
    const climateSprite = createParticleTexture("Soft Glow");
    const snowCrystalSprite = createSnowCrystalTexture();
    const rainStreakSprite = createRainStreakTexture();
    const windStreakSprite = createWindStreakTexture();
    const sakuraPetalSprite = createCherryBlossomTexture();
    climateGlowSpriteRef.current = climateSprite;
    snowCrystalSpriteRef.current = snowCrystalSprite;
    rainStreakSpriteRef.current = rainStreakSprite;
    windStreakSpriteRef.current = windStreakSprite;
    sakuraPetalSpriteRef.current = sakuraPetalSprite;

    const initMode = climateModeRef.current;
    const climateMat = new THREE.PointsMaterial({
      color: new THREE.Color(
        initMode === "COOL"
          ? "#ffffff"
          : initMode === "WIND"
            ? "#14b8a6"
            : initMode === "SAKURA"
              ? "#ffffff"
              : "#bae6fd"
      ),
      size:
        initMode === "COOL"
          ? 0.145
          : initMode === "WIND"
            ? 0.22
            : initMode === "SAKURA"
              ? 0.2
              : 0.24,
      map:
        initMode === "COOL"
          ? snowCrystalSprite
          : initMode === "RAIN"
            ? rainStreakSprite
            : initMode === "SAKURA"
              ? sakuraPetalSprite
              : windStreakSprite,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const climatePoints = new THREE.Points(climateGeo, climateMat);
    scene.add(climatePoints);
    climatePointsRef.current = climatePoints;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 2.0;
    controls.maxDistance = 7.0;
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 2.2;
    controls.target.copy(DEFAULT_TARGET);
    controls.update();
    controlsRef.current = controls;

    const raycaster = new THREE.Raycaster();
    const hitPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const planeNormal = new THREE.Vector3();
    const hitWorld = new THREE.Vector3();
    const hitLocal = new THREE.Vector3();
    const brushVel = new THREE.Vector3();

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerNdcRef.current.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -(((clientY - rect.top) / rect.height) * 2 - 1)
      );
      pointerActiveRef.current = true;
    };

    const onPointerMove = (e: PointerEvent) => updatePointerNdc(e.clientX, e.clientY);

    const tryToggleCourage = (clientX: number, clientY: number) => {
      if (modelId !== "Courage" || !meshGroupRef.current) return;
      updatePointerNdc(clientX, clientY);
      raycaster.setFromCamera(pointerNdcRef.current, camera);
      const hitMesh =
        meshGroupRef.current.visible &&
        raycaster.intersectObjects(meshGroupRef.current.children, true).length > 0;
      const hitParticles =
        !meshGroupRef.current.visible &&
        raycaster.ray.distanceToPoint(DEFAULT_TARGET) < 1.5;
      if (hitMesh || hitParticles) {
        setCourageStage((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
      }
    };

    const tryToggleDoraemonDoor = (clientX: number, clientY: number) => {
      if (modelId !== "Doraemon" || !meshGroupRef.current) return;
      updatePointerNdc(clientX, clientY);
      raycaster.setFromCamera(pointerNdcRef.current, camera);
      const hitMesh =
        meshGroupRef.current.visible &&
        raycaster.intersectObjects(meshGroupRef.current.children, true).length > 0;
      const hitParticles =
        !meshGroupRef.current.visible &&
        raycaster.ray.distanceToPoint(DEFAULT_TARGET) < 1.5;
      if (hitMesh || hitParticles) {
        setAnywhereDoorOpen((prev) => !prev);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      updatePointerNdc(e.clientX, e.clientY);
      if (e.pointerType !== "mouse") {
        const now = performance.now();
        const prev = lastTapRef.current;
        if (
          prev &&
          now - prev.time < 340 &&
          Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 30
        ) {
          lastTapRef.current = null;
          tryToggleCourage(e.clientX, e.clientY);
          tryToggleDoraemonDoor(e.clientX, e.clientY);
        } else {
          lastTapRef.current = { time: now, x: e.clientX, y: e.clientY };
        }
      }
    };
    const onDblClick = (e: MouseEvent) => {
      tryToggleCourage(e.clientX, e.clientY);
      tryToggleDoraemonDoor(e.clientX, e.clientY);
    };
    const onPointerLeave = () => {
      pointerActiveRef.current = false;
      lastBrushHitRef.current = null;
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("dblclick", onDblClick);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);

    const modelPivot = new THREE.Group();
    scene.add(modelPivot);
    modelRootRef.current = modelPivot;

    // Hologram projector rings beneath the model (visible in Wireframe / Hologram mode)
    const holoBase = new THREE.Group();
    holoBase.position.set(0, -1.24, 0);
    holoBase.visible = renderModeRef.current === "Hologram";
    const ringHex = modelColorRef.current ?? "#0369a1";
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.98, 1.04, 64),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(ringHex),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
      })
    );
    outerRing.rotation.x = -Math.PI / 2;
    holoBase.add(outerRing);

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.66, 64),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(ringHex),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
      })
    );
    innerRing.rotation.x = -Math.PI / 2;
    holoBase.add(innerRing);

    const holoDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.98, 48),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(ringHex),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.12,
      })
    );
    holoDisc.rotation.x = -Math.PI / 2;
    holoBase.add(holoDisc);
    scene.add(holoBase);
    holoBaseRef.current = holoBase;

    const meshGroup = new THREE.Group();
    modelPivot.add(meshGroup);
    meshGroupRef.current = meshGroup;

    let disposed = false;
    const isOiiaCat =
      modelId === "Orange Cat" && modelUrl.includes("oiiaioooooiai_cat");

    const startOiiaAudio = () => {
      if (!isOiiaCat || disposed) return;
      if (!oiiaAudioRef.current) {
        const audio = new Audio("/audio/oiia_cat.mp3");
        audio.loop = true;
        audio.preload = "auto";
        oiiaAudioRef.current = audio;

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const source = ctx.createMediaElementSource(audio);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          analyser.smoothingTimeConstant = 0.65;
          source.connect(analyser);
          analyser.connect(ctx.destination);
          oiiaAudioCtxRef.current = ctx;
          oiiaAnalyserRef.current = analyser;
          oiiaFreqDataRef.current = new Uint8Array(analyser.frequencyBinCount);
        }
      }
      if (oiiaAudioCtxRef.current?.state === "suspended") {
        void oiiaAudioCtxRef.current.resume();
      }
      oiiaAudioRef.current
        .play()
        .then(() => {
          if (!disposed) setOiiaAudioPlaying(true);
        })
        .catch(() => {
          if (!disposed) setOiiaAudioPlaying(false);
        });
    };

    if (isOiiaCat) {
      startOiiaAudio();
    } else {
      setOiiaAudioPlaying(false);
    }

    const mountNormalizedModel = (object: THREE.Group) => {
      const box = new THREE.Box3().setFromObject(object);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const targetSize = modelId === "Astronaut" ? 2.75 : 2.25;
      const scale = targetSize / maxDim;

      object.scale.setScalar(scale);
      object.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
      meshGroup.add(object);

      applyMaterialOverrides(
        meshGroup,
        renderModeRef.current === "Hologram",
        modelColorRef.current,
        texturePresetRef.current,
        wireUniformsRef.current
      );
      meshGroup.visible = renderModeRef.current !== "Particles";
      if (renderModeRef.current === "Particles") {
        const cloud = buildParticleCloud(
          meshGroup,
          particleStyleRef.current,
          modelColorRef.current
        );
        modelPivot.add(cloud);
        pointsRef.current = cloud;
      }

      isLoadedRef.current = true;
      setIsLoaded(true);
    };

    if (
      modelId === "Astronaut" ||
      modelId === "Bio Jellyfish" ||
      modelId === "Orange Cat" ||
      modelId === "Doraemon" ||
      (modelId === "Courage" && prevCourageStageRef.current !== 2)
    ) {
      const targetLoadUrl =
        modelId === "Courage" && prevCourageStageRef.current === 1
          ? "/3D%20model/courage_the_cowardly_dog.glb"
          : modelUrl;
      loadGlbCached(targetLoadUrl, (pct) => {
        if (!disposed) setLoadProgress(pct);
      })
        .then((gltf) => {
          if (disposed) return;
          if (modelId === "Orange Cat" && !isOiiaCat) {
            const catUniforms = catAnimUniformsRef.current;
            catUniforms.uCatTime.value = 0;
            gltf.scene.traverse((child) => {
              if (child instanceof THREE.Mesh) {
                const mats = Array.isArray(child.material)
                  ? child.material
                  : [child.material];
                mats.forEach((m) => {
                  if (m) attachOrangeCatAnimShader(m, catUniforms);
                });
              }
            });
          }
          if (gltf.animations && gltf.animations.length > 0) {
            const mixer = new THREE.AnimationMixer(gltf.scene);
            gltf.animations.forEach((clip) => {
              mixer.clipAction(clip).play();
            });
            mixerRef.current = mixer;
          }
          if (modelId === "Doraemon" && modelUrl.includes("doraemon_lucky_cat")) {
            gltf.scene.traverse((child) => {
              if (child instanceof THREE.Mesh) {
                const mats = Array.isArray(child.material)
                  ? child.material
                  : [child.material];
                mats.forEach((m) => {
                  if (m && "color" in m) {
                    const std = m as THREE.MeshStandardMaterial;
                    std.color.set("#ffffff");
                    std.roughness = 0.28;
                    std.metalness = 0.08;
                    attachLuckyDoraemonColorBoostShader(std);
                  }
                });
              }
            });
          }
          if (modelId === "Bio Jellyfish") {
            const swimUniforms = jellyfishSwimUniformsRef.current;
            swimUniforms.uSwimTime.value = 0;
            gltf.scene.traverse((child) => {
              if (child instanceof THREE.Mesh) {
                child.userData.jellyfishSwimUniforms = swimUniforms;
                const mats = Array.isArray(child.material)
                  ? child.material
                  : [child.material];
                mats.forEach((m) => {
                  if (m) {
                    if ("roughness" in m) {
                      (m as THREE.MeshStandardMaterial).roughness = 0.18;
                      (m as THREE.MeshStandardMaterial).metalness = 0.08;
                      (m as THREE.MeshStandardMaterial).transparent = true;
                      (m as THREE.MeshStandardMaterial).opacity = 0.9;
                    }
                    attachJellyfishSwimShader(m, swimUniforms);
                  }
                });
              }
            });
          }
          mountNormalizedModel(gltf.scene);
        })
        .catch((err) => {
          if (disposed) return;
          console.error("Failed to load GLB model:", err);
          setLoadError("Unable to load 3D model");
        });
    } else {
      const procedural = createProceduralModel(modelId as ProceduralModelId, {
        courageScared: modelId === "Courage" ? prevCourageStageRef.current === 2 : false,
      });
      mountNormalizedModel(procedural);
    }

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nextW = entry.contentRect.width;
        const nextH = entry.contentRect.height;
        if (nextW > 0 && nextH > 0) {
          camera.aspect = nextW / nextH;
          camera.updateProjectionMatrix();
          renderer.setSize(nextW, nextH);
        }
      }
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let inViewport = true;

    const visObserver =
      "IntersectionObserver" in window
        ? new IntersectionObserver(
          (entries) => {
            const visible = entries.some((e) => e.isIntersecting);
            if (visible && !inViewport && !disposed) {
              inViewport = true;
              clock.getDelta();
              frameId = requestAnimationFrame(animate);
            } else if (!visible) {
              inViewport = false;
            }
          },
          { rootMargin: "150px" }
        )
        : null;
    visObserver?.observe(container);

    const animate = () => {
      if (!inViewport || disposed) return;
      frameId = requestAnimationFrame(animate);
      const delta = clock.getDelta();
      const elapsed = clock.elapsedTime;
      wireUniformsRef.current.uWireTime.value = elapsed;

      const animOn = animationsEnabledRef.current;

      if (isOiiaCat && isLoadedRef.current) {
        if (!animOn) {
          meshGroup.position.y = THREE.MathUtils.lerp(meshGroup.position.y, 0, 0.12);
          meshGroup.rotation.z = THREE.MathUtils.lerp(meshGroup.rotation.z, 0, 0.12);
        } else {
        let rawEnergy = 0;
        const analyser = oiiaAnalyserRef.current;
        const freqData = oiiaFreqDataRef.current;
        const audioEl = oiiaAudioRef.current;
        if (analyser && freqData && audioEl && !audioEl.paused) {
          analyser.getByteFrequencyData(freqData);
          let sum = 0;
          const bins = Math.min(28, freqData.length);
          for (let i = 0; i < bins; i++) {
            sum += freqData[i];
          }
          rawEnergy = Math.min(1, sum / (bins * 180));
        } else if (audioEl && !audioEl.paused) {
          // Fallback beat envelope synced to audio currentTime if Web Audio unavailable
          const t = audioEl.currentTime;
          rawEnergy = Math.pow(Math.max(0, Math.sin(t * Math.PI * 3.8)), 2);
        }

        const prevBeat = oiiaBeatRef.current;
        const rate = rawEnergy > prevBeat ? 0.48 : 0.16;
        const beat = prevBeat + (rawEnergy - prevBeat) * rate;
        oiiaBeatRef.current = beat;

        const spinSpeed = beat > 0.12 ? 3.5 + beat * 28.0 : 0.4;
        meshGroup.rotation.y += delta * spinSpeed;
        meshGroup.position.y =
          beat * 0.09 + Math.sin(elapsed * 22.0) * beat * 0.045;
        meshGroup.rotation.z = Math.sin(elapsed * 18.0) * beat * 0.085;

        if (mixerRef.current) {
          mixerRef.current.timeScale = 0.25 + beat * 2.5;
        }
        }
      }

      if (animOn) {
        mixerRef.current?.update(delta);
      }

      if (holoBaseRef.current && holoBaseRef.current.visible) {
        holoBaseRef.current.rotation.y = elapsed * 0.45;
        const pulseScale = 1 + Math.sin(elapsed * 2.4) * 0.03;
        holoBaseRef.current.scale.set(pulseScale, 1, pulseScale);
      }

      if (modelPivot && autoRotateRef.current) {
        modelPivot.position.y = Math.sin(elapsed * 1.4) * 0.04;
      }

      if (!animOn && isLoadedRef.current && !isOiiaCat) {
        meshGroup.position.x = THREE.MathUtils.lerp(meshGroup.position.x, 0, 0.1);
        meshGroup.position.y = THREE.MathUtils.lerp(meshGroup.position.y, 0, 0.1);
        meshGroup.position.z = THREE.MathUtils.lerp(meshGroup.position.z, 0, 0.1);
        meshGroup.rotation.x = THREE.MathUtils.lerp(meshGroup.rotation.x, 0, 0.1);
        meshGroup.rotation.y = THREE.MathUtils.lerp(meshGroup.rotation.y, 0, 0.1);
        meshGroup.rotation.z = THREE.MathUtils.lerp(meshGroup.rotation.z, 0, 0.1);
        meshGroup.scale.set(1, 1, 1);
        const cu = catAnimUniformsRef.current;
        cu.uEarTwitchL.value = THREE.MathUtils.lerp(cu.uEarTwitchL.value, 0, 0.15);
        cu.uEarTwitchR.value = THREE.MathUtils.lerp(cu.uEarTwitchR.value, 0, 0.15);
        cu.uTailAmp.value = THREE.MathUtils.lerp(cu.uTailAmp.value, 0, 0.1);
        cu.uHeadYaw.value = THREE.MathUtils.lerp(cu.uHeadYaw.value, 0, 0.12);
        cu.uHeadPitch.value = THREE.MathUtils.lerp(cu.uHeadPitch.value, 0, 0.12);
        cu.uMeowOpen.value = THREE.MathUtils.lerp(cu.uMeowOpen.value, 0, 0.15);
        cu.uKneadAmp.value = THREE.MathUtils.lerp(cu.uKneadAmp.value, 0, 0.12);
      }

      if (animOn && modelId === "Bio Jellyfish" && isLoadedRef.current) {
        const nowMs = performance.now();
        const jb = jellyBehaviorRef.current;
        if (jb.nextSwitchAt === 0) {
          jb.startedAt = nowMs;
          jb.nextSwitchAt = nowMs + 7000;
        } else if (nowMs >= jb.nextSwitchAt) {
          const candidates = JELLYFISH_BEHAVIORS.filter((b) => b.id !== jb.id);
          const pick = candidates[Math.floor(Math.random() * candidates.length)];
          jb.id = pick.id;
          jb.startedAt = nowMs;
          jb.nextSwitchAt = nowMs + 7000;
          setJellyBehaviorLabel(pick.label);
        }

        const u = jellyfishSwimUniformsRef.current;
        let speedMul = 1.0;
        let tPulseAmp = 1.0;
        let tCurrentDrift = 0.0;
        let tBioGlow = 0.08;
        let tPosX = 0;
        let tPosY = 0;
        let tPosZ = 0;
        let tRotX = Math.sin(elapsed * 0.7) * 0.06;
        let tRotY = Math.cos(elapsed * 0.55) * 0.08;
        let tRotZ = 0;

        const cycle = (u.uSwimTime.value * 0.42) % 1;
        const surge = Math.sin(cycle * Math.PI * 2 - 0.5 * Math.sin(cycle * Math.PI * 2));

        switch (jb.id) {
          case "graceful_swim":
            tPosZ = surge * 0.09;
            tPosY = Math.sin(elapsed * 0.9) * 0.06;
            break;
          case "spiral_ascent":
            speedMul = 1.45;
            tPulseAmp = 1.25;
            tPosX = Math.sin(elapsed * 1.1) * 0.22;
            tPosY = Math.cos(elapsed * 1.1) * 0.14;
            tPosZ = surge * 0.12;
            tRotY = elapsed * 0.65;
            tRotZ = Math.cos(elapsed * 1.1) * 0.14;
            break;
          case "bio_pulse":
            speedMul = 0.85;
            tPulseAmp = 1.45;
            tPosZ = surge * 0.12;
            tBioGlow = 0.12 + Math.max(0, surge) * 0.55;
            break;
          case "current_drift":
            speedMul = 0.7;
            tPulseAmp = 0.65;
            tCurrentDrift = Math.sin(elapsed * 0.9) * 1.1;
            tPosX = Math.sin(elapsed * 0.7) * 0.18;
            tRotZ = -tCurrentDrift * 0.18;
            tRotX = Math.sin(elapsed * 0.5) * 0.1;
            break;
        }

        u.uSwimTime.value += delta * speedMul;
        u.uPulseAmp.value = THREE.MathUtils.lerp(u.uPulseAmp.value, tPulseAmp, 0.06);
        u.uCurrentDrift.value = THREE.MathUtils.lerp(u.uCurrentDrift.value, tCurrentDrift, 0.05);
        u.uBioGlow.value = THREE.MathUtils.lerp(u.uBioGlow.value, tBioGlow, 0.08);

        const lerpF = 0.06;
        meshGroup.position.x = THREE.MathUtils.lerp(meshGroup.position.x, tPosX, lerpF);
        meshGroup.position.y = THREE.MathUtils.lerp(meshGroup.position.y, tPosY, lerpF);
        meshGroup.position.z = THREE.MathUtils.lerp(meshGroup.position.z, tPosZ, lerpF);
        meshGroup.rotation.x = THREE.MathUtils.lerp(meshGroup.rotation.x, tRotX, lerpF);
        meshGroup.rotation.y = THREE.MathUtils.lerp(meshGroup.rotation.y, tRotY, lerpF);
        meshGroup.rotation.z = THREE.MathUtils.lerp(meshGroup.rotation.z, tRotZ, lerpF);
      }

      if (animOn && modelId === "Courage" && isLoadedRef.current) {
        meshGroup.scale.set(1, 1, 1);
        if (prevCourageStageRef.current === 2) {
          // Smooth startled levitation & dramatic lean-back
          meshGroup.position.x = THREE.MathUtils.lerp(meshGroup.position.x, 0, 0.08);
          meshGroup.position.y = THREE.MathUtils.lerp(
            meshGroup.position.y,
            0.09 + Math.sin(elapsed * 3.6) * 0.05,
            0.08
          );
          meshGroup.position.z = THREE.MathUtils.lerp(meshGroup.position.z, 0, 0.08);
          meshGroup.rotation.x = THREE.MathUtils.lerp(meshGroup.rotation.x, -0.16, 0.08);
          meshGroup.rotation.y = THREE.MathUtils.lerp(
            meshGroup.rotation.y,
            Math.sin(elapsed * 1.9) * 0.14,
            0.08
          );
          meshGroup.rotation.z = THREE.MathUtils.lerp(
            meshGroup.rotation.z,
            Math.sin(elapsed * 3.6) * 0.04,
            0.08
          );
        } else {
          const nowMs = performance.now();
          const cb = courageBehaviorRef.current;
          if (cb.nextSwitchAt === 0) {
            cb.startedAt = nowMs;
            cb.nextSwitchAt = nowMs + 7000;
          } else if (nowMs >= cb.nextSwitchAt) {
            const candidates = COURAGE_BEHAVIORS.filter((b) => b.id !== cb.id);
            const pick = candidates[Math.floor(Math.random() * candidates.length)];
            cb.id = pick.id;
            cb.startedAt = nowMs;
            cb.nextSwitchAt = nowMs + 7000;
            setCourageBehaviorLabel(pick.label);
          }

          const localT = (nowMs - cb.startedAt) / 1000;
          let tPosX = 0;
          let tPosY = 0;
          let tPosZ = 0;
          let tRotX = 0;
          let tRotY = 0;
          let tRotZ = 0;

          switch (cb.id) {
            case "gentle_idle":
              tPosY = Math.sin(elapsed * 1.8) * 0.035;
              tRotX = Math.sin(elapsed * 1.8) * 0.025;
              tRotY = Math.sin(elapsed * 0.7) * 0.14;
              break;
            case "brave_pose":
              tPosY = 0.04 + Math.sin(elapsed * 1.5) * 0.025;
              tRotX = -0.06;
              tRotY = Math.sin(elapsed * 0.85) * 0.34;
              break;
            case "double_take": {
              const phase = (localT % 3.5) / 3.5;
              if (phase < 0.35) {
                tRotY = -0.34;
                tPosY = 0.02;
              } else if (phase < 0.7) {
                tRotY = 0.36;
                tPosY = 0.07;
                tRotX = -0.05;
              } else {
                tRotY = 0;
                tPosY = 0;
              }
              break;
            }
            case "happy_groove":
              tRotY = Math.sin(elapsed * 2.2) * 0.18;
              tRotZ = Math.sin(elapsed * 2.2) * 0.045;
              tPosY = Math.sin(elapsed * 4.4) * 0.025;
              break;
          }

          const lerpF = 0.07;
          meshGroup.position.x = THREE.MathUtils.lerp(meshGroup.position.x, tPosX, lerpF);
          meshGroup.position.y = THREE.MathUtils.lerp(meshGroup.position.y, tPosY, lerpF);
          meshGroup.position.z = THREE.MathUtils.lerp(meshGroup.position.z, tPosZ, lerpF);
          meshGroup.rotation.x = THREE.MathUtils.lerp(meshGroup.rotation.x, tRotX, lerpF);
          meshGroup.rotation.y = THREE.MathUtils.lerp(meshGroup.rotation.y, tRotY, lerpF);
          meshGroup.rotation.z = THREE.MathUtils.lerp(meshGroup.rotation.z, tRotZ, lerpF);
        }
      }

      if (animOn && modelId === "Doraemon" && isLoadedRef.current) {
        const nowMs = performance.now();
        const db = doraemonBehaviorRef.current;
        if (db.nextSwitchAt === 0) {
          db.startedAt = nowMs;
          db.nextSwitchAt = nowMs + 7000;
        } else if (nowMs >= db.nextSwitchAt) {
          const candidates = DORAEMON_BEHAVIORS.filter((b) => b.id !== db.id);
          const pick = candidates[Math.floor(Math.random() * candidates.length)];
          db.id = pick.id;
          db.startedAt = nowMs;
          db.nextSwitchAt = nowMs + 7000;
          setDoraemonBehaviorLabel(pick.label);
        }

        const localT = (nowMs - db.startedAt) / 1000;
        let tPosX = 0;
        let tPosY = 0;
        let tRotX = 0;
        let tRotY = 0;
        let tRotZ = 0;
        let tScaleX = 1;
        let tScaleY = 1;

        switch (db.id) {
          case "takecopter_hover":
            tPosY = 0.14 + Math.sin(elapsed * 2.4) * 0.08;
            tPosX = Math.sin(elapsed * 1.1) * 0.12;
            tRotX = 0.1;
            tRotZ = Math.cos(elapsed * 1.1) * 0.09;
            tRotY = Math.sin(elapsed * 0.8) * 0.16;
            break;
          case "bell_bounce": {
            const hop = Math.abs(Math.sin(elapsed * 4.8));
            tPosY = hop * 0.14;
            tRotZ = Math.sin(elapsed * 2.4) * 0.1;
            tScaleY = 0.93 + hop * 0.11;
            tScaleX = 1.05 - hop * 0.05;
            break;
          }
          case "pocket_search": {
            const pop = Math.pow(Math.max(0, Math.sin((localT / 7.0) * Math.PI * 2)), 4);
            tRotX = 0.16 * (1 - pop);
            tPosX = Math.sin(elapsed * 14.0) * 0.025 * (1 - pop);
            tPosY = pop * 0.16;
            tRotY = Math.sin(elapsed * 2.2) * 0.18;
            tScaleY = 1 + pop * 0.08;
            break;
          }
          case "lucky_wave":
            tRotZ = Math.sin(elapsed * 2.8) * 0.12;
            tRotY = Math.sin(elapsed * 1.4) * 0.24;
            tPosY = Math.abs(Math.sin(elapsed * 2.8)) * 0.05;
            break;
        }

        const lerpF = 0.08;
        meshGroup.position.x = THREE.MathUtils.lerp(meshGroup.position.x, tPosX, lerpF);
        meshGroup.position.y = THREE.MathUtils.lerp(meshGroup.position.y, tPosY, lerpF);
        meshGroup.rotation.x = THREE.MathUtils.lerp(meshGroup.rotation.x, tRotX, lerpF);
        meshGroup.rotation.y = THREE.MathUtils.lerp(meshGroup.rotation.y, tRotY, lerpF);
        meshGroup.rotation.z = THREE.MathUtils.lerp(meshGroup.rotation.z, tRotZ, lerpF);
        meshGroup.scale.x = THREE.MathUtils.lerp(meshGroup.scale.x, tScaleX, lerpF);
        meshGroup.scale.y = THREE.MathUtils.lerp(meshGroup.scale.y, tScaleY, lerpF);
      }

      if (animOn && modelId === "Astronaut" && isLoadedRef.current) {
        const nowMs = performance.now();
        const ab = astroBehaviorRef.current;
        if (ab.nextSwitchAt === 0) {
          ab.startedAt = nowMs;
          ab.nextSwitchAt = nowMs + 7000;
        } else if (nowMs >= ab.nextSwitchAt) {
          const candidates = ASTRONAUT_BEHAVIORS.filter((b) => b.id !== ab.id);
          const pick = candidates[Math.floor(Math.random() * candidates.length)];
          ab.id = pick.id;
          ab.startedAt = nowMs;
          ab.nextSwitchAt = nowMs + 7000;
          setAstroBehaviorLabel(pick.label);
        }

        const localT = (nowMs - ab.startedAt) / 1000;
        let tPosX = Math.cos(elapsed * 0.65) * 0.05;
        let tPosY = Math.sin(elapsed * 1.15) * 0.1;
        let tPosZ = Math.sin(elapsed * 0.75) * 0.05;
        let tRotX = Math.sin(elapsed * 0.85) * 0.08;
        let tRotY = Math.cos(elapsed * 0.55) * 0.12;
        let tRotZ = Math.sin(elapsed * 0.7) * 0.07;

        switch (ab.id) {
          case "zero_g_float":
            tPosY = Math.sin(elapsed * 1.1) * 0.12;
            tRotZ = Math.sin(elapsed * 0.65) * 0.1;
            tRotX = Math.cos(elapsed * 0.8) * 0.08;
            break;
          case "orbital_scan":
            tPosY = Math.sin(elapsed * 1.0) * 0.06;
            tRotY = Math.sin(elapsed * 0.95) * 0.48;
            tRotZ = Math.sin(elapsed * 0.95) * 0.09;
            tRotX = -0.05 + Math.cos(elapsed * 1.3) * 0.06;
            break;
          case "thruster_glide": {
            const p = Math.sin((localT / 7.0) * Math.PI * 2);
            tPosZ = p * 0.24;
            tPosY = Math.abs(p) * 0.14 + Math.sin(elapsed * 3.0) * 0.02;
            tRotX = -0.18 * Math.max(0, p) + 0.08 * Math.max(0, -p);
            tRotZ = Math.sin(elapsed * 1.4) * 0.06;
            break;
          }
          case "space_roll": {
            const rollProgress = Math.min(1, localT / 5.5);
            const easedRoll =
              rollProgress < 0.5
                ? 2 * rollProgress * rollProgress
                : 1 - Math.pow(-2 * rollProgress + 2, 2) / 2;
            tPosY = Math.sin(rollProgress * Math.PI) * 0.14;
            tRotZ = easedRoll * Math.PI * 2;
            tRotX = Math.sin(rollProgress * Math.PI) * 0.16;
            break;
          }
        }

        const lerpF = 0.06;
        meshGroup.position.x = THREE.MathUtils.lerp(meshGroup.position.x, tPosX, lerpF);
        meshGroup.position.y = THREE.MathUtils.lerp(meshGroup.position.y, tPosY, lerpF);
        meshGroup.position.z = THREE.MathUtils.lerp(meshGroup.position.z, tPosZ, lerpF);
        meshGroup.rotation.x = THREE.MathUtils.lerp(meshGroup.rotation.x, tRotX, lerpF);
        meshGroup.rotation.y = THREE.MathUtils.lerp(meshGroup.rotation.y, tRotY, lerpF);
        meshGroup.rotation.z = THREE.MathUtils.lerp(meshGroup.rotation.z, tRotZ, lerpF);
      }

      if (animOn && modelId === "Courage" && isLoadedRef.current) {
        meshGroup.scale.set(1, 1, 1);
        if (prevCourageStageRef.current === 2) {
          // Smooth startled levitation & dramatic lean-back
          meshGroup.position.x = THREE.MathUtils.lerp(meshGroup.position.x, 0, 0.08);
          meshGroup.position.y = THREE.MathUtils.lerp(
            meshGroup.position.y,
            0.09 + Math.sin(elapsed * 3.6) * 0.05,
            0.08
          );
          meshGroup.position.z = THREE.MathUtils.lerp(meshGroup.position.z, 0, 0.08);
          meshGroup.rotation.x = THREE.MathUtils.lerp(meshGroup.rotation.x, -0.16, 0.08);
          meshGroup.rotation.y = THREE.MathUtils.lerp(
            meshGroup.rotation.y,
            Math.sin(elapsed * 1.9) * 0.14,
            0.08
          );
          meshGroup.rotation.z = THREE.MathUtils.lerp(
            meshGroup.rotation.z,
            Math.sin(elapsed * 3.6) * 0.04,
            0.08
          );
        } else {
          const nowMs = performance.now();
          const cb = courageBehaviorRef.current;
          if (cb.nextSwitchAt === 0) {
            cb.startedAt = nowMs;
            cb.nextSwitchAt = nowMs + 7000;
          } else if (nowMs >= cb.nextSwitchAt) {
            const candidates = COURAGE_BEHAVIORS.filter((b) => b.id !== cb.id);
            const pick = candidates[Math.floor(Math.random() * candidates.length)];
            cb.id = pick.id;
            cb.startedAt = nowMs;
            cb.nextSwitchAt = nowMs + 7000;
            setCourageBehaviorLabel(pick.label);
          }

          const localT = (nowMs - cb.startedAt) / 1000;
          let tPosX = 0;
          let tPosY = 0;
          let tPosZ = 0;
          let tRotX = 0;
          let tRotY = 0;
          let tRotZ = 0;

          switch (cb.id) {
            case "gentle_idle":
              tPosY = Math.sin(elapsed * 1.8) * 0.035;
              tRotX = Math.sin(elapsed * 1.8) * 0.025;
              tRotY = Math.sin(elapsed * 0.7) * 0.14;
              break;
            case "brave_pose":
              tPosY = 0.04 + Math.sin(elapsed * 1.5) * 0.025;
              tRotX = -0.06;
              tRotY = Math.sin(elapsed * 0.85) * 0.34;
              break;
            case "double_take": {
              const phase = (localT % 3.5) / 3.5;
              if (phase < 0.35) {
                tRotY = -0.34;
                tPosY = 0.02;
              } else if (phase < 0.7) {
                tRotY = 0.36;
                tPosY = 0.07;
                tRotX = -0.05;
              } else {
                tRotY = 0;
                tPosY = 0;
              }
              break;
            }
            case "happy_groove":
              tRotY = Math.sin(elapsed * 2.2) * 0.18;
              tRotZ = Math.sin(elapsed * 2.2) * 0.045;
              tPosY = Math.sin(elapsed * 4.4) * 0.025;
              break;
          }

          const lerpF = 0.07;
          meshGroup.position.x = THREE.MathUtils.lerp(meshGroup.position.x, tPosX, lerpF);
          meshGroup.position.y = THREE.MathUtils.lerp(meshGroup.position.y, tPosY, lerpF);
          meshGroup.position.z = THREE.MathUtils.lerp(meshGroup.position.z, tPosZ, lerpF);
          meshGroup.rotation.x = THREE.MathUtils.lerp(meshGroup.rotation.x, tRotX, lerpF);
          meshGroup.rotation.y = THREE.MathUtils.lerp(meshGroup.rotation.y, tRotY, lerpF);
          meshGroup.rotation.z = THREE.MathUtils.lerp(meshGroup.rotation.z, tRotZ, lerpF);
        }
      }

      if (animOn && modelId === "Doraemon" && isLoadedRef.current) {
        const nowMs = performance.now();
        const db = doraemonBehaviorRef.current;
        if (db.nextSwitchAt === 0) {
          db.startedAt = nowMs;
          db.nextSwitchAt = nowMs + 7000;
        } else if (nowMs >= db.nextSwitchAt) {
          const candidates = DORAEMON_BEHAVIORS.filter((b) => b.id !== db.id);
          const pick = candidates[Math.floor(Math.random() * candidates.length)];
          db.id = pick.id;
          db.startedAt = nowMs;
          db.nextSwitchAt = nowMs + 7000;
          setDoraemonBehaviorLabel(pick.label);
        }

        const localT = (nowMs - db.startedAt) / 1000;
        let tPosX = 0;
        let tPosY = 0;
        let tRotX = 0;
        let tRotY = 0;
        let tRotZ = 0;
        let tScaleX = 1;
        let tScaleY = 1;

        switch (db.id) {
          case "takecopter_hover":
            tPosY = 0.14 + Math.sin(elapsed * 2.4) * 0.08;
            tPosX = Math.sin(elapsed * 1.1) * 0.12;
            tRotX = 0.1;
            tRotZ = Math.cos(elapsed * 1.1) * 0.09;
            tRotY = Math.sin(elapsed * 0.8) * 0.16;
            break;
          case "bell_bounce": {
            const hop = Math.abs(Math.sin(elapsed * 4.8));
            tPosY = hop * 0.14;
            tRotZ = Math.sin(elapsed * 2.4) * 0.1;
            tScaleY = 0.93 + hop * 0.11;
            tScaleX = 1.05 - hop * 0.05;
            break;
          }
          case "pocket_search": {
            const pop = Math.pow(Math.max(0, Math.sin((localT / 7.0) * Math.PI * 2)), 4);
            tRotX = 0.16 * (1 - pop);
            tPosX = Math.sin(elapsed * 14.0) * 0.025 * (1 - pop);
            tPosY = pop * 0.16;
            tRotY = Math.sin(elapsed * 2.2) * 0.18;
            tScaleY = 1 + pop * 0.08;
            break;
          }
          case "lucky_wave":
            tRotZ = Math.sin(elapsed * 2.8) * 0.12;
            tRotY = Math.sin(elapsed * 1.4) * 0.24;
            tPosY = Math.abs(Math.sin(elapsed * 2.8)) * 0.05;
            break;
        }

        const lerpF = 0.08;
        meshGroup.position.x = THREE.MathUtils.lerp(meshGroup.position.x, tPosX, lerpF);
        meshGroup.position.y = THREE.MathUtils.lerp(meshGroup.position.y, tPosY, lerpF);
        meshGroup.rotation.x = THREE.MathUtils.lerp(meshGroup.rotation.x, tRotX, lerpF);
        meshGroup.rotation.y = THREE.MathUtils.lerp(meshGroup.rotation.y, tRotY, lerpF);
        meshGroup.rotation.z = THREE.MathUtils.lerp(meshGroup.rotation.z, tRotZ, lerpF);
        meshGroup.scale.x = THREE.MathUtils.lerp(meshGroup.scale.x, tScaleX, lerpF);
        meshGroup.scale.y = THREE.MathUtils.lerp(meshGroup.scale.y, tScaleY, lerpF);
      }

      if (animOn && modelId === "Orange Cat" && !isOiiaCat && isLoadedRef.current) {
        const nowMs = performance.now();
        const cb = catBehaviorRef.current;
        if (cb.nextSwitchAt === 0) {
          cb.startedAt = nowMs;
          cb.nextSwitchAt = nowMs + 7000;
        } else if (nowMs >= cb.nextSwitchAt) {
          const candidates = CAT_BEHAVIORS.filter((b) => b.id !== cb.id);
          const pick = candidates[Math.floor(Math.random() * candidates.length)];
          cb.id = pick.id;
          cb.startedAt = nowMs;
          cb.nextSwitchAt = nowMs + 7000;
          setCatBehaviorLabel(pick.label);
        }

        const localT = (nowMs - cb.startedAt) / 1000;
        const u = catAnimUniformsRef.current;
        u.uCatTime.value = elapsed;

        // Defaults (smoothly lerped)
        let targetPosX = 0;
        let targetPosY = 0;
        let targetPosZ = 0;
        let targetRotX = 0;
        let targetRotY = 0;
        let targetRotZ = 0;
        let targetEarL = Math.pow(Math.max(0, Math.sin(elapsed * 3.1)), 14) * 0.45;
        let targetEarR = Math.pow(Math.max(0, Math.sin(elapsed * 2.7 + 1.4)), 14) * 0.45;
        let targetTailAmp = 0.35;
        let targetHeadYaw = 0;
        let targetHeadPitch = 0;
        let targetMeow = 0;
        let targetKneadAmp = 0;

        switch (cb.id) {
          case "ear_twitch":
            targetEarL = Math.pow(Math.max(0, Math.sin(elapsed * 5.2)), 8) * (Math.sin(elapsed * 1.9) >= 0 ? 1 : -1);
            targetEarR = Math.pow(Math.max(0, Math.sin(elapsed * 4.7 + 1.8)), 8) * (Math.cos(elapsed * 2.3) >= 0 ? 1 : -1);
            break;
          case "tail_flick":
            targetTailAmp = 1.15;
            targetRotY = Math.sin(elapsed * 1.3) * 0.12;
            break;
          case "zoomies": {
            const zAngle = localT * 4.4;
            targetPosX = Math.sin(zAngle) * 0.48;
            targetPosZ = Math.sin(zAngle * 2) * 0.24;
            targetPosY = Math.abs(Math.sin(localT * 11.0)) * 0.18;
            targetRotY = Math.cos(zAngle) * 0.65;
            targetRotX = -0.14;
            targetTailAmp = 1.0;
            break;
          }
          case "sit_down":
            targetPosY = -0.16;
            targetRotX = -0.2;
            targetHeadPitch = 0.12;
            targetTailAmp = 0.55;
            break;
        }

        const lerpF = 0.09;
        meshGroup.position.x = THREE.MathUtils.lerp(meshGroup.position.x, targetPosX, lerpF);
        meshGroup.position.y = THREE.MathUtils.lerp(meshGroup.position.y, targetPosY, lerpF);
        meshGroup.position.z = THREE.MathUtils.lerp(meshGroup.position.z, targetPosZ, lerpF);
        meshGroup.rotation.x = THREE.MathUtils.lerp(meshGroup.rotation.x, targetRotX, lerpF);
        meshGroup.rotation.y = THREE.MathUtils.lerp(meshGroup.rotation.y, targetRotY, lerpF);
        meshGroup.rotation.z = THREE.MathUtils.lerp(meshGroup.rotation.z, targetRotZ, lerpF);

        u.uEarTwitchL.value = THREE.MathUtils.lerp(u.uEarTwitchL.value, targetEarL, 0.22);
        u.uEarTwitchR.value = THREE.MathUtils.lerp(u.uEarTwitchR.value, targetEarR, 0.22);
        u.uTailAmp.value = THREE.MathUtils.lerp(u.uTailAmp.value, targetTailAmp, 0.08);
        u.uHeadYaw.value = THREE.MathUtils.lerp(u.uHeadYaw.value, targetHeadYaw, 0.12);
        u.uHeadPitch.value = THREE.MathUtils.lerp(u.uHeadPitch.value, targetHeadPitch, 0.12);
        u.uMeowOpen.value = THREE.MathUtils.lerp(u.uMeowOpen.value, targetMeow, 0.25);
        u.uKneadAmp.value = THREE.MathUtils.lerp(u.uKneadAmp.value, targetKneadAmp, 0.12);
      }

      if (anywhereDoorGroupRef.current && anywhereDoorPopStartRef.current !== null) {
        const p = Math.min(1, (performance.now() - anywhereDoorPopStartRef.current) / 420);
        const overshoot = 1 - Math.pow(1 - p, 3) + Math.sin(p * Math.PI) * 0.1;
        anywhereDoorGroupRef.current.scale.setScalar(Math.max(0.01, overshoot));
        if (p >= 1) {
          anywhereDoorGroupRef.current.scale.setScalar(1);
          anywhereDoorPopStartRef.current = null;
        }
      }

      if (modelPivot && styleAnimStartRef.current !== null) {
        const durationMs = 700;
        const progress = Math.min(
          1,
          (performance.now() - styleAnimStartRef.current) / durationMs
        );
        const eased = 1 - Math.pow(1 - progress, 3);

        modelPivot.rotation.y = eased * Math.PI * 2;
        modelPivot.rotation.z = Math.sin(progress * Math.PI * 2) * 0.06 * (1 - progress);
        const popScale = 1 + Math.sin(progress * Math.PI) * 0.12 - (1 - eased) * 0.08;
        modelPivot.scale.setScalar(popScale);

        if (progress >= 1) {
          modelPivot.rotation.set(0, 0, 0);
          modelPivot.scale.setScalar(1);
          styleAnimStartRef.current = null;
        }
      }

      const pts = pointsRef.current;
      if (pts && pts.visible) {
        const posAttr = pts.geometry.attributes.position as THREE.BufferAttribute;
        const base = pts.geometry.userData.basePositions as Float32Array | undefined;
        const vel = pts.geometry.userData.velocities as Float32Array | undefined;

        if (particleStyleRef.current === "Sand" && base && vel) {
          let hasBrush = false;
          if (pointerActiveRef.current) {
            camera.getWorldDirection(planeNormal);
            hitPlane.setFromNormalAndCoplanarPoint(planeNormal.negate(), DEFAULT_TARGET);
            raycaster.setFromCamera(pointerNdcRef.current, camera);
            if (raycaster.ray.intersectPlane(hitPlane, hitWorld)) {
              hitLocal.copy(hitWorld);
              modelPivot.worldToLocal(hitLocal);
              if (lastBrushHitRef.current) {
                brushVel.subVectors(hitLocal, lastBrushHitRef.current).clampLength(0, 0.25);
              } else {
                brushVel.set(0, 0, 0);
              }
              if (!lastBrushHitRef.current) {
                lastBrushHitRef.current = new THREE.Vector3();
              }
              lastBrushHitRef.current.copy(hitLocal);
              hasBrush = true;
            }
          }

          const arr = posAttr.array as Float32Array;
          for (let i = 0; i < arr.length; i += 3) {
            if (hasBrush) {
              const dx = arr[i] - hitLocal.x;
              const dy = arr[i + 1] - hitLocal.y;
              const dz = arr[i + 2] - hitLocal.z;
              const distSq = dx * dx + dy * dy + dz * dz;
              if (distSq < 0.28) {
                const force = (1 - Math.sqrt(distSq) / 0.53) * 0.035;
                vel[i] += dx * force + brushVel.x * 0.2;
                vel[i + 1] += dy * force + brushVel.y * 0.2;
                vel[i + 2] += dz * force + brushVel.z * 0.2;
              }
            }
            const driftX = Math.sin(elapsed * 2.1 + i * 0.17) * 0.005;
            const driftY = Math.cos(elapsed * 1.8 + i * 0.23) * 0.005;
            const driftZ = Math.sin(elapsed * 2.4 + i * 0.11) * 0.005;
            vel[i] = (vel[i] + (base[i] + driftX - arr[i]) * 0.065) * 0.85;
            vel[i + 1] = (vel[i + 1] + (base[i + 1] + driftY - arr[i + 1]) * 0.065) * 0.85;
            vel[i + 2] = (vel[i + 2] + (base[i + 2] + driftZ - arr[i + 2]) * 0.065) * 0.85;
            arr[i] += vel[i];
            arr[i + 1] += vel[i + 1];
            arr[i + 2] += vel[i + 2];
          }
          posAttr.needsUpdate = true;
        }
      }

      const cPts = climatePointsRef.current;
      if (cPts) {
        const cPos = cPts.geometry.attributes.position as THREE.BufferAttribute;
        const cArr = cPos.array as Float32Array;
        const mode = climateModeRef.current;
        for (let i = 0; i < cArr.length; i += 3) {
          if (mode === "COOL") {
            cArr[i + 1] -= 0.008;
            cArr[i] += Math.sin(elapsed + i) * 0.002;
          } else if (mode === "RAIN") {
            cArr[i + 1] -= 0.045;
          } else if (mode === "SAKURA") {
            cArr[i + 1] -= 0.011;
            cArr[i] += Math.sin(elapsed * 1.4 + i * 0.7) * 0.0055 + 0.002;
            cArr[i + 2] += Math.cos(elapsed * 1.1 + i * 0.5) * 0.003;
          } else {
            cArr[i] += 0.025;
            cArr[i + 1] += Math.sin(elapsed * 2 + i) * 0.003;
          }
          if (cArr[i + 1] < -2.3) cArr[i + 1] = 2.3;
          if (cArr[i] > 3.1) cArr[i] = -3.1;
          if (cArr[i] < -3.1) cArr[i] = 3.1;
        }
        cPos.needsUpdate = true;
      }

      controls.update();
      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      visObserver?.disconnect();
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("dblclick", onDblClick);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      controls.dispose();
      envTarget.dispose();
      mixerRef.current?.stopAllAction();
      mixerRef.current = null;
      if (oiiaAudioRef.current) {
        oiiaAudioRef.current.pause();
        oiiaAudioRef.current.src = "";
        oiiaAudioRef.current = null;
      }
      if (oiiaAudioCtxRef.current) {
        void oiiaAudioCtxRef.current.close();
        oiiaAudioCtxRef.current = null;
      }
      oiiaAnalyserRef.current = null;
      oiiaFreqDataRef.current = null;
      oiiaBeatRef.current = 0;

      climateGlowSpriteRef.current?.dispose();
      snowCrystalSpriteRef.current?.dispose();
      rainStreakSpriteRef.current?.dispose();
      windStreakSpriteRef.current?.dispose();
      sakuraPetalSpriteRef.current?.dispose();
      climateGeo.dispose();
      climateMat.dispose();

      if (holoBaseRef.current) {
        holoBaseRef.current.traverse((c) => {
          if (c instanceof THREE.Mesh) {
            c.geometry.dispose();
            if (c.material instanceof THREE.Material) c.material.dispose();
          }
        });
        holoBaseRef.current = null;
      }

      if (pointsRef.current) {
        pointsRef.current.geometry.dispose();
        (pointsRef.current.userData.sprite as THREE.Texture | undefined)?.dispose();
        (pointsRef.current.material as THREE.PointsMaterial).dispose();
        pointsRef.current = null;
      }

      meshGroup.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          if (!child.userData.isCachedGlb) {
            child.geometry?.dispose();
          }
          const wireMat = child.userData.wireMaterial as THREE.Material | undefined;
          wireMat?.dispose();
          const origMat = (child.userData.origMaterial ?? child.material) as
            | THREE.Material
            | THREE.Material[];
          const mats = Array.isArray(origMat) ? origMat : [origMat];
          mats.forEach((mat) => {
            if (!mat) return;
            if (!child.userData.isCachedGlb) {
              Object.values(mat).forEach((val) => {
                if (val instanceof THREE.Texture) {
                  val.dispose();
                }
              });
            }
            mat.dispose();
          });
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [modelId, modelUrl]);

  // Background warm-up of other GLB models once initial model is loaded (skip on mobile to save data)
  useEffect(() => {
    if (!isLoaded) return;
    if (typeof window !== "undefined" && window.innerWidth < 768) return;
    let cancelled = false;
    let idx = 0;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const preloadNext = () => {
      if (cancelled || idx >= PRELOAD_GLB_URLS.length) return;
      const url = PRELOAD_GLB_URLS[idx++];
      if (!gltfPromiseCache.has(url)) {
        loadGlbCached(url).catch(() => { });
      }
      timer = setTimeout(preloadNext, 900);
    };
    timer = setTimeout(preloadNext, 900);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [isLoaded]);

  useEffect(() => {
    setCourageStage(0);
    setAnywhereDoorOpen(false);
    prevCourageStageRef.current = 0;
    catBehaviorRef.current = {
      id: "ear_twitch",
      nextSwitchAt: 0,
      startedAt: 0,
    };
    setCatBehaviorLabel(CAT_BEHAVIORS[0].label);
    astroBehaviorRef.current = {
      id: "zero_g_float",
      nextSwitchAt: 0,
      startedAt: 0,
    };
    setAstroBehaviorLabel(ASTRONAUT_BEHAVIORS[0].label);
    jellyBehaviorRef.current = {
      id: "graceful_swim",
      nextSwitchAt: 0,
      startedAt: 0,
    };
    setJellyBehaviorLabel(JELLYFISH_BEHAVIORS[0].label);
    courageBehaviorRef.current = {
      id: "gentle_idle",
      nextSwitchAt: 0,
      startedAt: 0,
    };
    setCourageBehaviorLabel(COURAGE_BEHAVIORS[0].label);
    doraemonBehaviorRef.current = {
      id: "takecopter_hover",
      nextSwitchAt: 0,
      startedAt: 0,
    };
    setDoraemonBehaviorLabel(DORAEMON_BEHAVIORS[0].label);
  }, [modelId]);

  useEffect(() => {
    const meshGroup = meshGroupRef.current;
    const pivot = modelRootRef.current;

    const removeDoor = () => {
      const existing = anywhereDoorGroupRef.current;
      if (!existing) return;
      existing.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry?.dispose();
          const wireMat = child.userData.wireMaterial as THREE.Material | undefined;
          wireMat?.dispose();
          const origMat = (child.userData.origMaterial ?? child.material) as
            | THREE.Material
            | THREE.Material[];
          const mats = Array.isArray(origMat) ? origMat : [origMat];
          mats.forEach((m) => m?.dispose());
        }
      });
      existing.parent?.remove(existing);
      anywhereDoorGroupRef.current = null;
      anywhereDoorPopStartRef.current = null;
    };

    if (modelId !== "Doraemon" || !isLoaded || !anywhereDoorOpen || !meshGroup || !pivot) {
      removeDoor();
      return;
    }

    let cancelled = false;
    loadGlbCached("/3D%20model/doraemon_anywhere_door.glb")
      .then((gltf) => {
        if (cancelled || !meshGroupRef.current) return;
        removeDoor();

        const doorModel = gltf.scene;
        const box = new THREE.Box3().setFromObject(doorModel);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 2.35 / maxDim;
        doorModel.scale.setScalar(scale);
        doorModel.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

        const doorWrapper = new THREE.Group();
        doorWrapper.position.set(1.38, 0.04, -0.15);
        doorWrapper.rotation.y = -0.22;
        doorWrapper.scale.setScalar(0.01);
        doorWrapper.add(doorModel);

        applyMaterialOverrides(
          doorWrapper,
          renderModeRef.current === "Hologram",
          modelColorRef.current,
          texturePresetRef.current,
          wireUniformsRef.current
        );

        meshGroupRef.current.add(doorWrapper);
        anywhereDoorGroupRef.current = doorWrapper;
        anywhereDoorPopStartRef.current = performance.now();
      })
      .catch(() => { });

    return () => {
      cancelled = true;
      removeDoor();
    };
  }, [anywhereDoorOpen, modelId, isLoaded]);

  useEffect(() => {
    if (modelId !== "Courage" || !isLoaded) return;
    if (prevCourageStageRef.current === courageStage) return;
    prevCourageStageRef.current = courageStage;

    const pivot = modelRootRef.current;
    const meshGroup = meshGroupRef.current;
    if (!pivot || !meshGroup) return;

    meshGroup.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry?.dispose();
        const wireMat = child.userData.wireMaterial as THREE.Material | undefined;
        wireMat?.dispose();
        const origMat = (child.userData.origMaterial ?? child.material) as
          | THREE.Material
          | THREE.Material[];
        const mats = Array.isArray(origMat) ? origMat : [origMat];
        mats.forEach((mat) => mat?.dispose());
      }
    });
    meshGroup.clear();

    const finalizeCourageSwap = (nextCourage: THREE.Group) => {
      const box = new THREE.Box3().setFromObject(nextCourage);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 2.25 / maxDim;
      nextCourage.scale.setScalar(scale);
      nextCourage.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
      meshGroup.add(nextCourage);

      applyMaterialOverrides(
        meshGroup,
        renderModeRef.current === "Hologram",
        modelColorRef.current,
        texturePresetRef.current,
        wireUniformsRef.current
      );
      meshGroup.visible = renderModeRef.current !== "Particles";

      if (pointsRef.current) {
        pivot.remove(pointsRef.current);
        pointsRef.current.geometry.dispose();
        (pointsRef.current.userData.sprite as THREE.Texture | undefined)?.dispose();
        (pointsRef.current.material as THREE.PointsMaterial).dispose();
        pointsRef.current = null;
      }

      if (holoBaseRef.current) {
        holoBaseRef.current.visible = renderModeRef.current === "Hologram";
        const ringColor = modelColorRef.current ?? "#0369a1";
        holoBaseRef.current.traverse((c) => {
          if (c instanceof THREE.Mesh && c.material instanceof THREE.MeshBasicMaterial) {
            c.material.color.set(ringColor);
          }
        });
      }

      if (renderModeRef.current === "Particles") {
        const cloud = buildParticleCloud(
          meshGroup,
          particleStyleRef.current,
          modelColorRef.current
        );
        pivot.add(cloud);
        pointsRef.current = cloud;
      }

      styleAnimStartRef.current = performance.now();
    };

    let cancelled = false;
    if (courageStage === 2) {
      finalizeCourageSwap(createProceduralModel("Courage", { courageScared: true }));
    } else {
      const targetUrl =
        courageStage === 1
          ? "/3D%20model/courage_the_cowardly_dog.glb"
          : modelUrl;
      loadGlbCached(targetUrl)
        .then((gltf) => {
          if (cancelled) return;
          finalizeCourageSwap(gltf.scene);
        })
        .catch(() => {
          if (cancelled) return;
          finalizeCourageSwap(createProceduralModel("Courage", { courageScared: false }));
        });
    }

    return () => {
      cancelled = true;
    };
  }, [courageStage, modelId, modelUrl, isLoaded]);

  return (
    <div className="relative h-64 w-full max-w-[460px] sm:h-72 lg:h-80">
      <div
        ref={containerRef}
        className="h-full w-full cursor-grab active:cursor-grabbing"
        aria-label={`Interactive 3D ${modelId} viewer`}
      />

      {animationsEnabled && modelId === "Doraemon" && isLoaded && (
        <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/65 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-700 shadow-sm backdrop-blur-md">
            <span>🤖</span>
            <span>{doraemonBehaviorLabel}</span>
          </span>
        </div>
      )}

      {animationsEnabled && modelId === "Courage" && isLoaded && (
        <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/65 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-700 shadow-sm backdrop-blur-md">
            <span>{courageStage === 2 ? "😱" : "🐶"}</span>
            <span>{courageStage === 2 ? "Cartoon Scream!" : courageBehaviorLabel}</span>
          </span>
        </div>
      )}

      {animationsEnabled && modelId === "Bio Jellyfish" && isLoaded && (
        <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/65 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-700 shadow-sm backdrop-blur-md">
            <span>🪼</span>
            <span>{jellyBehaviorLabel}</span>
          </span>
        </div>
      )}

      {animationsEnabled && modelId === "Astronaut" && isLoaded && (
        <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/65 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-700 shadow-sm backdrop-blur-md">
            <span>🧑‍🚀</span>
            <span>{astroBehaviorLabel}</span>
          </span>
        </div>
      )}

      {modelId === "Orange Cat" && modelUrl.includes("oiiaioooooiai_cat") && isLoaded && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2">
          <button
            type="button"
            onClick={() => {
              const audio = oiiaAudioRef.current;
              if (!audio) return;
              if (oiiaAudioCtxRef.current?.state === "suspended") {
                void oiiaAudioCtxRef.current.resume();
              }
              if (audio.paused) {
                audio.play().then(() => setOiiaAudioPlaying(true)).catch(() => { });
              } else {
                audio.pause();
                setOiiaAudioPlaying(false);
              }
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/80 bg-white/75 px-3 py-0.5 text-[10px] font-semibold tracking-wide text-slate-800 shadow-sm backdrop-blur-md transition hover:bg-white"
          >
            <span>{oiiaAudioPlaying ? "🔊" : "🔇"}</span>
            <span>{oiiaAudioPlaying ? "OIIA Beat Active" : "Tap for OIIA Beat"}</span>
          </button>
        </div>
      )}

      {animationsEnabled && modelId === "Orange Cat" && !modelUrl.includes("oiiaioooooiai_cat") && isLoaded && (
        <div className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/80 bg-white/65 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-slate-700 shadow-sm backdrop-blur-md">
            <span>🐾</span>
            <span>{catBehaviorLabel}</span>
          </span>
        </div>
      )}

      {!isLoaded && !loadError && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-slate-800" />
          <span className="text-[10px] font-semibold tracking-widest text-slate-600 uppercase">
            Loading 3D Mesh {loadProgress > 0 ? `${loadProgress}%` : ""}
          </span>
        </div>
      )}

      {loadError && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="rounded-full bg-white/80 px-3 py-1 text-[11px] font-semibold text-rose-600 shadow-sm">
            {loadError}
          </span>
        </div>
      )}
    </div>
  );
}

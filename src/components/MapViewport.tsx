import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LANDMARKS, LandmarkItem, OVERVIEW_CAMERA } from '../data/landmarks';
import { buildLowPolySchoolWorld } from '../scene/builders';
import { NightLightRegistry } from '../scene/materials';

interface MapViewportProps {
  selectedId: string | null;
  onSelectLandmark: (landmark: LandmarkItem | null) => void;
  timeHour: number; // 0 to 24
  showLabels: boolean;
  resetSignal: number;
}

const _projVec = new THREE.Vector3();
const _dayBg = new THREE.Color(0x8be0f0);
const _dawnBg = new THREE.Color(0xfdba74);
const _duskBg = new THREE.Color(0xf97316);
const _nightBg = new THREE.Color(0x0b162c);
const _skyColor = new THREE.Color();

const _daySun = new THREE.Color(0xfff5db);
const _warmSun = new THREE.Color(0xff9e5e);
const _moonLight = new THREE.Color(0x93c5fd);

const _dayHemiSky = new THREE.Color(0xdbeafe);
const _nightHemiSky = new THREE.Color(0x1e293b);
const _dayHemiGround = new THREE.Color(0x528a4e);
const _nightHemiGround = new THREE.Color(0x0f172a);

function computeAtmosphere(hour: number) {
  // Returns { nightFactor: 0..1, sunElevation: rad, skyColor, sunColor, sunIntensity, hemiIntensity }
  // Brightest day at 12:00, sunrise around 6:00, sunset around 18:00
  const normalized = ((hour % 24) + 24) % 24;
  // sunAngle: -PI/2 at midnight, 0 at 6am, +PI/2 at noon, PI at 6pm
  const sunAngle = ((normalized - 6) / 24) * Math.PI * 2;
  const sinElev = Math.sin(sunAngle); // +1 noon, 0 horizon, -1 midnight

  // Night factor: 0 during day (sinElev > 0.25), 1 at night (sinElev < -0.15)
  const nightFactor = THREE.MathUtils.clamp(1 - (sinElev + 0.15) / 0.4, 0, 1);

  if (sinElev >= 0.25) {
    _skyColor.copy(_dayBg);
  } else if (sinElev >= 0) {
    const t = sinElev / 0.25;
    if (normalized < 12) {
      _skyColor.copy(_dawnBg).lerp(_dayBg, t);
    } else {
      _skyColor.copy(_duskBg).lerp(_dayBg, t);
    }
  } else if (sinElev >= -0.25) {
    const t = (sinElev + 0.25) / 0.25;
    if (normalized < 12) {
      _skyColor.copy(_nightBg).lerp(_dawnBg, t);
    } else {
      _skyColor.copy(_nightBg).lerp(_duskBg, t);
    }
  } else {
    _skyColor.copy(_nightBg);
  }

  return {
    nightFactor,
    sunAngle,
    sinElev,
  };
}

export const MapViewport: React.FC<MapViewportProps> = ({
  selectedId,
  onSelectLandmark,
  timeHour,
  showLabels,
  resetSignal,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const labelLayerRef = useRef<HTMLDivElement | null>(null);
  const labelElsRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [contextLost, setContextLost] = useState(false);

  // Refs synced to animation loop so React state changes never rebuild WebGL
  const timeHourRef = useRef(timeHour);
  const showLabelsRef = useRef(showLabels);
  const selectedIdRef = useRef(selectedId);
  const onSelectRef = useRef(onSelectLandmark);
  const cameraGoalRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...OVERVIEW_CAMERA.position),
    target: new THREE.Vector3(...OVERVIEW_CAMERA.target),
  });

  useEffect(() => {
    timeHourRef.current = timeHour;
  }, [timeHour]);

  useEffect(() => {
    showLabelsRef.current = showLabels;
  }, [showLabels]);

  useEffect(() => {
    onSelectRef.current = onSelectLandmark;
  }, [onSelectLandmark]);

  // Trigger camera fly-to whenever selectedId changes
  useEffect(() => {
    selectedIdRef.current = selectedId;
    if (!selectedId) {
      return;
    }
    const item = LANDMARKS.find((l) => l.id === selectedId);
    if (!item) return;

    cameraGoalRef.current.target.set(
      item.position[0],
      item.position[1] + 1.5,
      item.position[2],
    );
    cameraGoalRef.current.pos.set(
      item.position[0] + item.cameraOffset[0],
      item.position[1] + item.cameraOffset[1],
      item.position[2] + item.cameraOffset[2],
    );
    cameraGoalRef.current.active = true;
  }, [selectedId]);

  // Trigger overview camera reset
  useEffect(() => {
    if (resetSignal === 0) return;
    cameraGoalRef.current.pos.set(...OVERVIEW_CAMERA.position);
    cameraGoalRef.current.target.set(...OVERVIEW_CAMERA.target);
    cameraGoalRef.current.active = true;
  }, [resetSignal]);

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;
    const mountEl = mount;

    // 1. Software WebGL detection
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x8be0f0);
    scene.fog = new THREE.FogExp2(0x8be0f0, 0.0052);

    // Studio procedural environment reflection
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.5, 260);
    camera.position.set(...OVERVIEW_CAMERA.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...OVERVIEW_CAMERA.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 6;
    controls.maxDistance = 88;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    controls.minPolarAngle = 0.18;
    controls.panSpeed = 0.85;
    controls.rotateSpeed = 0.85;
    controls.zoomSpeed = 1.05;
    controls.update();

    // Cancel camera fly-to immediately if user manually interacts
    const cancelGoal = () => {
      cameraGoalRef.current.active = false;
    };
    controls.addEventListener('start', cancelGoal);

    // Lighting rig: Hemisphere + Sun/Moon Key Light
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x528a4e, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5db, 1.85);
    keyLight.position.set(28, 42, 24);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 5;
    keyLight.shadow.camera.far = 135;
    const d = 44;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    // Subtle Rim Light for crisp Low-Poly silhouette separation
    const rimLight = new THREE.DirectionalLight(0xc7d2fe, 0.45);
    rimLight.position.set(-30, 18, -32);
    scene.add(rimLight);

    // Starfield dome for night sky
    const starCount = 260;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = (i * 2.39996) % (Math.PI * 2);
      const phi = Math.acos(0.15 + ((i * 0.618033) % 0.85));
      const r = 135;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.9,
      transparent: true,
      opacity: 0,
      fog: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    // Build Low-Poly 3D World
    const nightRegistry: NightLightRegistry = {
      emissiveMaterials: [],
      pointLights: [],
      fireflies: null,
    };
    const world = buildLowPolySchoolWorld(scene, nightRegistry, isSoftwareGl);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting for clicking 3D buildings directly
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 6) return; // Dragged camera, not a click

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(world.clickableObjects, true);
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData.landmarkId) {
          obj = obj.parent;
        }
        if (obj?.userData.landmarkId) {
          const item = LANDMARKS.find((l) => l.id === obj!.userData.landmarkId);
          if (item) {
            onSelectRef.current(item);
          }
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const handleResize = () => {
      if (!mount) return;
      const w = mount.clientWidth || window.innerWidth;
      const h = mount.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Animation loop (with software WebGL afterDraw pacing)
    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function updateProjectedLabels(w: number, h: number) {
      const show = showLabelsRef.current;
      for (const item of LANDMARKS) {
        const el = labelElsRef.current.get(item.id);
        if (!el) continue;

        if (!show) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        _projVec.set(item.position[0], item.position[1] + item.labelOffsetY, item.position[2]);
        _projVec.project(camera);

        // Behind camera check
        if (_projVec.z > 1 || _projVec.z < -1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h;

        if (sx < -60 || sx > w + 60 || sy < -40 || sy > h + 40) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();

      // 1. Update Day/Night Atmosphere & Lights
      const { nightFactor, sunAngle, sinElev } = computeAtmosphere(timeHourRef.current);

      (scene.background as THREE.Color).copy(_skyColor);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.copy(_skyColor);
        scene.fog.density = THREE.MathUtils.lerp(0.0048, 0.0095, nightFactor);
      }

      // Sun / Moon directional arc
      const arcRadius = 56;
      if (sinElev >= -0.05) {
        keyLight.position.set(
          Math.cos(sunAngle) * arcRadius,
          Math.max(8, sinElev * arcRadius),
          22,
        );
        const warmth = 1 - THREE.MathUtils.clamp(sinElev / 0.45, 0, 1);
        keyLight.color.copy(_daySun).lerp(_warmSun, warmth);
        keyLight.intensity = THREE.MathUtils.lerp(1.95, 0.55, nightFactor);
      } else {
        // Moon light from high opposite arc
        keyLight.position.set(-24, 38, -22);
        keyLight.color.copy(_moonLight);
        keyLight.intensity = 0.55;
      }

      hemiLight.color.copy(_dayHemiSky).lerp(_nightHemiSky, nightFactor);
      hemiLight.groundColor.copy(_dayHemiGround).lerp(_nightHemiGround, nightFactor);
      hemiLight.intensity = THREE.MathUtils.lerp(0.92, 0.34, nightFactor);
      scene.environmentIntensity = THREE.MathUtils.lerp(0.45, 0.14, nightFactor);
      starMat.opacity = Math.max(0, (nightFactor - 0.35) / 0.65) * 0.9;

      // Smoothly ramp building window glow & streetlamps at dusk/night
      const lampStrength = THREE.MathUtils.smoothstep(nightFactor, 0.2, 0.85);
      for (const entry of nightRegistry.emissiveMaterials) {
        entry.material.emissive.copy(entry.nightColor);
        entry.material.emissiveIntensity = lampStrength * entry.maxIntensity;
      }
      for (const p of nightRegistry.pointLights) {
        p.light.intensity = lampStrength * p.maxIntensity;
      }

      // 2. Smooth Camera Fly-To Transition
      if (cameraGoalRef.current.active) {
        const lambda = 5.5;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, cameraGoalRef.current.pos.x, lambda, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, cameraGoalRef.current.pos.y, lambda, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, cameraGoalRef.current.pos.z, lambda, delta);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, cameraGoalRef.current.target.x, lambda, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, cameraGoalRef.current.target.y, lambda, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, cameraGoalRef.current.target.z, lambda, delta);

        const distPos = camera.position.distanceTo(cameraGoalRef.current.pos);
        const distTgt = controls.target.distanceTo(cameraGoalRef.current.target);
        if (distPos < 0.08 && distTgt < 0.05) {
          cameraGoalRef.current.active = false;
        }
      }

      controls.update();

      // 3. Ambient World Animations (chickens, koi, frog, boat, clouds, fireflies)
      for (const actor of world.animatedActors) {
        actor.update(elapsed, nightFactor);
      }

      renderer.render(scene, camera);

      const cw = mountEl.clientWidth || window.innerWidth;
      const ch = mountEl.clientHeight || window.innerHeight;
      updateProjectedLabels(cw, ch);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', cancelGoal);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  const isNightUI = timeHour < 6 || timeHour >= 18;

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Dedicated WebGL Mount */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Projected 3D Thai Floating Labels */}
      <div
        ref={labelLayerRef}
        className="pointer-events-none absolute inset-0 overflow-hidden z-10"
      >
        {LANDMARKS.map((item) => {
          const isSelected = selectedId === item.id;
          return (
            <button
              key={item.id}
              ref={(el) => {
                if (el) labelElsRef.current.set(item.id, el);
                else labelElsRef.current.delete(item.id);
              }}
              type="button"
              onClick={() => onSelectLandmark(item)}
              style={{
                opacity: 0,
                willChange: 'transform, opacity',
              }}
              className={`absolute top-0 left-0 px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shadow-md border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                isSelected
                  ? 'bg-amber-500 text-slate-950 border-amber-300 font-semibold z-20 scale-105'
                  : isNightUI
                    ? 'bg-slate-900/90 text-amber-100 border-amber-400/35 hover:bg-amber-500 hover:text-slate-950'
                    : 'bg-white/92 text-slate-800 border-emerald-700/20 hover:bg-emerald-600 hover:text-white'
              }`}
            >
              {item.name}
            </button>
          );
        })}
      </div>

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-900/90 text-white p-6 text-center">
          <div className="max-w-md space-y-2">
            <h2 className="text-lg font-semibold">กำลังกู้คืนการแสดงผล 3 มิติ</h2>
            <p className="text-sm text-slate-300">กรุณารอสักครู่หรือรีเฟรชหน้าเว็บเพื่อโหลดแผนที่อีกครั้ง</p>
          </div>
        </div>
      )}
    </div>
  );
};

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Box, Maximize2, Rotate3D } from "lucide-react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { createDaytona660Model } from "@/lib/models/createDaytona660Model";

const INITIAL_CAMERA = new THREE.Vector3(2.62, 1.8, 4.74);
const CAMERA_TARGET = new THREE.Vector3(0, 0.84, 0);

function disposeMaterial(material: THREE.Material) {
  Object.values(material).forEach((value) => {
    if (value instanceof THREE.Texture) value.dispose();
  });
  material.dispose();
}

export function Daytona660ThreeModel() {
  const mountRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const selectionRef = useRef<THREE.Object3D | null>(null);
  const selectionBoxRef = useRef<THREE.Box3Helper | null>(null);
  const explodedRef = useRef(false);
  const visibleRef = useRef(false);
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [selectedPart, setSelectedPart] = useState("");

  const resetCamera = useCallback(() => {
    const camera = cameraRef.current;
    if (!camera) return;
    if (explodedRef.current) camera.position.set(2.77, 2.88, 4.3);
    else camera.position.copy(INITIAL_CAMERA);
    if (controlsRef.current) {
      controlsRef.current.target.copy(CAMERA_TARGET);
      controlsRef.current.update();
    }
  }, []);

  const toggleFullscreen = useCallback(() => {
    const mount = mountRef.current;
    if (!mount) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void mount.requestFullscreen();
  }, []);

  const toggleExploded = useCallback(() => {
    explodedRef.current = !explodedRef.current;
    setExploded(explodedRef.current);
    if (controlsRef.current) controlsRef.current.autoRotate = false;
    resetCamera();
  }, [resetCamera]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        visibleRef.current = visible;
        if (visible) setActive(true);
      },
      { rootMargin: "500px" },
    );
    observer.observe(mount);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const mount = viewportRef.current;
    if (!mount || !active) return;

    let frameId = 0;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0c0e);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.copy(INITIAL_CAMERA);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    const studio = new RoomEnvironment();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const reflection = pmrem.fromScene(studio, 0.04);
    scene.environment = reflection.texture;
    scene.environmentIntensity = 0.68;
    studio.dispose();
    pmrem.dispose();
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.setAttribute("aria-label", "Triumph Daytona 660 多視角重建三維模型");
    renderer.domElement.style.display = "block";
    renderer.domElement.style.position = "absolute";
    renderer.domElement.style.inset = "0";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.style.userSelect = "none";
    renderer.domElement.style.setProperty("-webkit-user-select", "none");
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    controls.target.copy(CAMERA_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.rotateSpeed = isCoarsePointer ? 0.72 : 0.58;
    controls.zoomSpeed = isCoarsePointer ? 0.82 : 0.72;
    controls.touches.ONE = THREE.TOUCH.ROTATE;
    controls.touches.TWO = THREE.TOUCH.DOLLY_ROTATE;
    controls.minDistance = 3.45;
    controls.maxDistance = 8.4;
    controls.minPolarAngle = 0.34;
    controls.maxPolarAngle = Math.PI / 2.02;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const captureMode = new URLSearchParams(window.location.search).has("capture");
    controls.autoRotate = !captureMode && !reducedMotion;
    if (captureMode) {
      camera.position.set(0, 1.42, 5.15);
      controls.target.set(0, 0.87, 0);
      controls.update();
    }
    controls.autoRotateSpeed = 0.56;
    controls.addEventListener("start", () => {
      controls.autoRotate = false;
    });
    controlsRef.current = controls;

    scene.add(new THREE.HemisphereLight(0xdde5ec, 0x171014, 1.03));
    const key = new THREE.DirectionalLight(0xfff1dc, 3.05);
    key.position.set(4.8, 6.3, 4.2);
    key.shadow.normalBias = 0.008;
    key.shadow.bias = -0.0003;
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -4;
    key.shadow.camera.right = 4;
    key.shadow.camera.top = 4;
    key.shadow.camera.bottom = -2;
    scene.add(key);

    const fill = new THREE.DirectionalLight(0xb7d1ed, 1.12);
    fill.position.set(-3.6, 3.1, 4.5);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xaecbff, 2.35);
    rim.position.set(-4, 4.1, -4.5);
    scene.add(rim);
    const merlotBounce = new THREE.PointLight(0x8f1533, 5, 7);
    merlotBounce.position.set(-2.4, 1.1, 2.8);
    scene.add(merlotBounce);

    const model = createDaytona660Model();
    model.root.rotation.y = -0.08;
    scene.add(model.root);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(4.4, 96),
      new THREE.MeshStandardMaterial({
        color: 0x14161a,
        roughness: 0.89,
        metalness: 0.08,
      }),
    );
    floor.name = "studio-floor";
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    floor.receiveShadow = true;
    scene.add(floor);

    const halo = new THREE.Mesh(
      new THREE.RingGeometry(2.25, 2.3, 96),
      new THREE.MeshBasicMaterial({
        color: 0x8d6a41,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
      }),
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -0.014;
    scene.add(halo);

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const pointerStart = new THREE.Vector2();
    const onPointerDown = (event: PointerEvent) => {
      pointerStart.set(event.clientX, event.clientY);
    };
    const clearSelection = () => {
      const helper = selectionBoxRef.current;
      if (helper) {
        scene.remove(helper);
        helper.dispose();
      }
      selectionBoxRef.current = null;
      selectionRef.current = null;
      setSelectedPart("");
    };
    const onPointerUp = (event: PointerEvent) => {
      if (pointerStart.distanceTo(new THREE.Vector2(event.clientX, event.clientY)) > 5) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster
        .intersectObject(model.root, true)
        .find((item) => item.object instanceof THREE.Mesh && item.object.visible);
      clearSelection();
      if (!hit) return;

      let selected: THREE.Object3D = hit.object;
      while (selected.parent && !selected.userData.partRoot) selected = selected.parent;
      if (selected === model.root) return;
      selectionRef.current = selected;
      setSelectedPart(selected.userData.partLabel ?? selected.name);

      const box = new THREE.Box3().setFromObject(selected);
      const helper = new THREE.Box3Helper(box, 0xd8b879);
      helper.name = "selected-part-outline";
      selectionBoxRef.current = helper;
      scene.add(helper);
    };
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    let progress = 0;
    const updateFraming = () => {
      // Leave room for the controls on small screens and portrait fullscreen.
      camera.zoom = Math.min(mount.clientHeight < 390 ? 0.91 : 1, camera.aspect / 1.49);
      camera.updateProjectionMatrix();
    };
    const resize = () => {
      const width = mount.clientWidth;
      const height = mount.clientHeight;
      if (!width || !height) return;
      camera.aspect = width / height;
      updateFraming();
      renderer.setSize(width, height, false);
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(mount);
    resize();

    let lastFrame = performance.now();
    const animate = (now: number) => {
      if (!visibleRef.current && !document.fullscreenElement) {
        frameId = window.requestAnimationFrame(animate);
        return;
      }
      const target = explodedRef.current ? 1 : 0;
      if (progress !== target) {
        const step = reducedMotion ? 1 : Math.min(1, (now - lastFrame) / 650);
        progress = THREE.MathUtils.clamp(progress + (target ? step : -step), 0, 1);
        const eased = THREE.MathUtils.smoothstep(progress, 0, 1);
        model.setExplosion(eased);
        const scale = 1 / (1 + 0.62 * eased);
        model.root.scale.setScalar(scale);
        model.root.position.y = CAMERA_TARGET.y - (CAMERA_TARGET.y + 0.4 * eased) * scale;
        floor.position.y = model.root.position.y - 0.02;
        halo.position.y = model.root.position.y - 0.014;
      }
      lastFrame = now;
      if (selectionBoxRef.current && selectionRef.current) {
        selectionBoxRef.current.box.setFromObject(selectionRef.current);
      }
      controls.update();
      renderer.render(scene, camera);
      frameId = window.requestAnimationFrame(animate);
    };
    frameId = window.requestAnimationFrame(animate);
    setReady(true);

    return () => {
      window.cancelAnimationFrame(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        if (object instanceof THREE.InstancedMesh) object.dispose();
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach(disposeMaterial);
      });
      selectionBoxRef.current?.dispose();
      reflection.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      cameraRef.current = null;
      controlsRef.current = null;
      selectionRef.current = null;
      selectionBoxRef.current = null;
    };
  }, [active]);

  return (
    <div
      ref={mountRef}
      className="relative flex w-full select-none flex-col overflow-hidden border border-[#d8b879]/30 bg-[#0b0c0e] shadow-[0_0_18px_rgba(216,184,121,0.16),0_0_52px_rgba(141,18,48,0.12)]"
      role="region"
      aria-label="Triumph Daytona 660 多視角程序化 3D 模型，可拖曳旋轉、點選組件並拆解查看"
      aria-busy={!ready}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent px-4 pb-12 pt-4 font-mono text-[10px] uppercase tracking-label text-white/75">
        <span>Daytona 660 · 3D</span>
        <span aria-live="polite" className="tracking-normal text-[#ead8b5]">
          {selectedPart || (ready ? "點選組件" : "載入中")}
        </span>
      </div>

      <div ref={viewportRef} className="relative aspect-[4/3] min-h-0 w-full grow touch-none sm:aspect-video" />
      <div className="z-10 flex shrink-0 justify-end gap-2 px-3 pb-3 sm:absolute sm:bottom-4 sm:right-4 sm:p-0">
        <button
          type="button"
          onClick={toggleExploded}
          className="flex h-10 items-center gap-2 rounded-full border border-white/15 bg-black/60 px-4 text-[11px] text-white/85 backdrop-blur-md transition hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-merlot-300"
          aria-pressed={exploded}
          aria-label={exploded ? "重新組裝 Daytona 660 模型" : "展開 Daytona 660 爆炸圖"}
        >
          <Box size={15} /> {exploded ? "組裝" : "爆炸圖"}
        </button>
        <button
          type="button"
          onClick={resetCamera}
          className="flex h-10 items-center gap-2 rounded-full border border-white/15 bg-black/60 px-4 text-[11px] text-white/85 backdrop-blur-md transition hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-merlot-300"
          aria-label="重設 Daytona 660 3D 模型視角"
        >
          <Rotate3D size={15} /> 重設
        </button>
        <button
          type="button"
          onClick={toggleFullscreen}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white/85 backdrop-blur-md transition hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-merlot-300"
          aria-label="切換 Daytona 660 3D 模型全螢幕"
        >
          <Maximize2 size={15} />
        </button>
      </div>

      <p className="pointer-events-none absolute bottom-5 left-4 z-10 hidden font-mono text-[10px] uppercase tracking-label text-white/55 sm:block">
        拖曳旋轉 · 滾輪縮放
      </p>
    </div>
  );
}

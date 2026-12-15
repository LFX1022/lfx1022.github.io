import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type DaytonaAssembly = {
  id: string;
  label: string;
  object: THREE.Group;
  explodeOffset: THREE.Vector3;
};

export type Daytona660Model = {
  root: THREE.Group;
  assemblies: DaytonaAssembly[];
  setExplosion: (progress: number) => void;
};

type Section = {
  x: number;
  y: number;
  top: number;
  bottom: number;
  width: number;
};

type DaytonaMaterials = ReturnType<typeof createMaterials>;

const UP = new THREE.Vector3(0, 1, 0);

function seededNoiseTexture(seed: number, size = 128) {
  const data = new Uint8Array(size * size * 4);
  let value = seed >>> 0;
  for (let index = 0; index < size * size; index += 1) {
    value = Math.imul(value ^ (value >>> 15), 2246822519);
    value = Math.imul(value ^ (value >>> 13), 3266489917);
    const noise = 112 + ((value ^ (value >>> 16)) & 31);
    const offset = index * 4;
    data[offset] = noise;
    data[offset + 1] = noise;
    data[offset + 2] = noise;
    data[offset + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.NoColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 5);
  texture.needsUpdate = true;
  return texture;
}

function createMaterials() {
  const paintRoughness = seededNoiseTexture(660);
  const rubberRoughness = seededNoiseTexture(17);
  const metalRoughness = seededNoiseTexture(93);

  return {
    wine: new THREE.MeshPhysicalMaterial({
      color: 0x6c0a19,
      metalness: 0.08,
      roughness: 0.34,
      roughnessMap: paintRoughness,
      clearcoat: 1,
      clearcoatRoughness: 0.075,
      envMapIntensity: 1.35,
    }),
    wineDark: new THREE.MeshPhysicalMaterial({
      color: 0x45060f,
      metalness: 0.06,
      roughness: 0.28,
      roughnessMap: paintRoughness,
      clearcoat: 0.95,
      clearcoatRoughness: 0.1,
    }),
    black: new THREE.MeshStandardMaterial({ color: 0x090a0c, metalness: 0.24, roughness: 0.58 }),
    matte: new THREE.MeshStandardMaterial({ color: 0x232429, metalness: 0.06, roughness: 0.78 }),
    rubber: new THREE.MeshStandardMaterial({
      color: 0x171719,
      metalness: 0,
      roughness: 1,
      roughnessMap: rubberRoughness,
    }),
    wheel: new THREE.MeshStandardMaterial({ color: 0x202126, metalness: 0.74, roughness: 0.36 }),
    cast: new THREE.MeshStandardMaterial({
      color: 0xbfc2c6,
      metalness: 0.77,
      roughness: 0.4,
      roughnessMap: metalRoughness,
    }),
    darkMetal: new THREE.MeshStandardMaterial({ color: 0x47484b, metalness: 0.8, roughness: 0.42 }),
    steel: new THREE.MeshStandardMaterial({
      color: 0xd2d5d8,
      metalness: 0.84,
      roughness: 0.46,
      roughnessMap: metalRoughness,
    }),
    exhaust: new THREE.MeshStandardMaterial({ color: 0x777c80, metalness: 0.94, roughness: 0.31 }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0x8299ab,
      transparent: true,
      opacity: 0.26,
      roughness: 0.07,
      metalness: 0.02,
      clearcoat: 0.7,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    led: new THREE.MeshStandardMaterial({ color: 0xe1ecff, emissive: 0xaaccff, emissiveIntensity: 1.4 }),
    lamp: new THREE.MeshPhysicalMaterial({
      color: 0x43515b,
      emissive: 0x92b0cf,
      emissiveIntensity: 0.08,
      roughness: 0.2,
      clearcoat: 1,
    }),
    tailLamp: new THREE.MeshPhysicalMaterial({
      color: 0x970f24,
      emissive: 0xff1645,
      emissiveIntensity: 1.6,
      roughness: 0.14,
      clearcoat: 0.8,
    }),
    orangeLamp: new THREE.MeshStandardMaterial({
      color: 0xd87c18,
      emissive: 0xff8c16,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    }),
  };
}

function namedMesh(geometry: THREE.BufferGeometry, material: THREE.Material, name: string) {
  const object = new THREE.Mesh(geometry, material);
  object.name = name;
  object.castShadow = true;
  object.receiveShadow = true;
  return object;
}

function makeAssembly(id: string, label: string, explodeOffset: [number, number, number]) {
  const group = new THREE.Group();
  group.name = id;
  group.userData.partRoot = true;
  group.userData.partLabel = label;
  group.userData.explodeWithParent = false;
  return {
    id,
    label,
    object: group,
    explodeOffset: new THREE.Vector3(...explodeOffset),
  } satisfies DaytonaAssembly;
}

function addSurfaceDetail(parent: THREE.Object3D, child: THREE.Object3D) {
  child.userData.explodeWithParent = true;
  parent.add(child);
  return child;
}

function tubeBetween(
  start: THREE.Vector3,
  end: THREE.Vector3,
  radius: number,
  material: THREE.Material,
  name: string,
  radialSegments = 14,
) {
  const direction = new THREE.Vector3().subVectors(end, start);
  const object = namedMesh(
    new THREE.CylinderGeometry(radius, radius * 0.96, direction.length(), radialSegments, 1),
    material,
    name,
  );
  object.position.copy(start).add(end).multiplyScalar(0.5);
  object.quaternion.setFromUnitVectors(UP, direction.clone().normalize());
  return object;
}

function loftGeometry(sections: Section[], radialSegments = 32) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  sections.forEach((section, sectionIndex) => {
    for (let step = 0; step < radialSegments; step += 1) {
      const angle = (step / radialSegments) * Math.PI * 2;
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      const vertical = sin >= 0 ? section.top : section.bottom;
      const shoulder = 0.9 + Math.abs(sin) * 0.1;
      positions.push(section.x, section.y + sin * vertical, cos * section.width * shoulder);
      uvs.push(sectionIndex / Math.max(1, sections.length - 1), step / radialSegments);
    }
  });

  for (let section = 0; section < sections.length - 1; section += 1) {
    for (let step = 0; step < radialSegments; step += 1) {
      const next = (step + 1) % radialSegments;
      const a = section * radialSegments + step;
      const b = section * radialSegments + next;
      const c = (section + 1) * radialSegments + next;
      const d = (section + 1) * radialSegments + step;
      indices.push(a, d, b, b, d, c);
    }
  }

  const startCenter = positions.length / 3;
  positions.push(sections[0].x, sections[0].y, 0);
  uvs.push(0.5, 0.5);
  const endCenter = positions.length / 3;
  const last = sections.at(-1)!;
  positions.push(last.x, last.y, 0);
  uvs.push(0.5, 0.5);
  for (let step = 0; step < radialSegments; step += 1) {
    const next = (step + 1) % radialSegments;
    indices.push(startCenter, step, next);
    const endBase = (sections.length - 1) * radialSegments;
    indices.push(endCenter, endBase + next, endBase + step);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function extrudedPanel(
  points: Array<[number, number]>,
  depth: number,
  material: THREE.Material,
  name: string,
  bevel = 0.012,
) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  points.slice(1).forEach(([x, y]) => shape.lineTo(x, y));
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geometry.translate(0, 0, -depth / 2);
  return namedMesh(geometry, material, name);
}

type Point = [number, number, number];

// Each row spans one contour of the shell. Interpolate both ways so that
// the nose, lens recesses and wheel arch keep their depth when orbited.
function shell(rows: Point[][], material: THREE.Material, name: string, side = 1) {
  const contours = rows.map((row) =>
    new THREE.CatmullRomCurve3(row.map(([x, y, z]) => new THREE.Vector3(x, y, side * z))),
  );
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const across = 20;
  const along = (rows.length - 1) * 5;
  for (let i = 0; i <= across; i++) {
    const path = new THREE.CatmullRomCurve3(contours.map((curve) => curve.getPoint(i / across)));
    path.getPoints(along).forEach((point, j) => {
      point.toArray(positions, positions.length);
      uvs.push(i / across, j / along);
      if (i && j) {
        const a = i * (along + 1) + j;
        const b = a - along - 1;
        indices.push(b - 1, b, a, b - 1, a, a - 1);
      }
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  material.side = THREE.DoubleSide;
  return namedMesh(geometry, material, name);
}

function trim(points: Point[], radius: number, material: THREE.Material, name: string, side = 1) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z * side)));
  return namedMesh(new THREE.TubeGeometry(curve, points.length * 5, radius, 6), material, name);
}

function sideFastener(
  x: number,
  y: number,
  side: number,
  z: number,
  material: THREE.Material,
  name: string,
  radius = 0.021,
) {
  const object = namedMesh(new THREE.CylinderGeometry(radius, radius * 0.86, 0.012, 18), material, name);
  object.rotation.x = Math.PI / 2;
  object.position.set(x, y, side * z);
  return object;
}

// Wide outlined "660" from the belly pan: stroke each digit, then hollow it out.
function drawOutlined660(ctx: CanvasRenderingContext2D) {
  const digitWidth = 172;
  const [top, middle, bottom] = [22, 70, 118];
  ctx.lineJoin = "round";
  ["6", "6", "0"].forEach((digit, index) => {
    const trace = (inset: number) => {
      ctx.beginPath();
      if (digit === "6") {
        ctx.moveTo(digitWidth - inset, top);
        ctx.lineTo(0, top);
        ctx.lineTo(0, bottom);
        ctx.lineTo(digitWidth, bottom);
        ctx.lineTo(digitWidth, middle);
        ctx.lineTo(14 + inset, middle);
      } else {
        ctx.rect(0, top, digitWidth, bottom - top);
      }
      ctx.stroke();
    };
    ctx.setTransform(1, 0, -0.32, 1, 66 + index * 228, 0);
    ctx.lineWidth = 32;
    trace(0);
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineWidth = 15;
    trace(8.5);
    ctx.globalCompositeOperation = "source-over";
  });
}

// Project lettering onto the curved paint so it stays flush from either side.
function lettering(
  surfaces: THREE.Mesh[],
  text: string,
  side: number,
  centerX: number,
  centerY: number,
  width: number,
  height: number,
  slope: number,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 144;
  const ctx = canvas.getContext("2d")!;
  ctx.font = "italic 900 108px Arial, sans-serif";
  ctx.fillStyle = ctx.strokeStyle = "#edeae6";
  if (text === "660") {
    drawOutlined660(ctx);
  } else {
    ctx.scale(708 / ctx.measureText(text).width, 1);
    ctx.fillText(text, 5, 112);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const geometry = new THREE.PlaneGeometry(width, height, 24, 5);
  const position = geometry.attributes.position;
  const ray = new THREE.Raycaster();
  ray.ray.direction.set(0, 0, -side);
  for (const surface of surfaces) surface.updateMatrixWorld();
  for (let i = 0; i < position.count; i++) {
    const dx = position.getX(i) * side;
    const x = centerX + dx;
    const y = centerY + position.getY(i) + slope * dx;
    ray.ray.origin.set(x, y, side);
    const hit = ray.intersectObjects(surfaces, false)[0];
    position.setXYZ(i, x, y, (hit?.point.z ?? side * 0.3) + side * 0.002);
  }
  const decal = namedMesh(geometry, new THREE.MeshBasicMaterial({
    map: texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
  }), `${text}-decal-${side}`);
  decal.castShadow = false;
  decal.renderOrder = 2;
  return decal;
}

function subgroup(parent: THREE.Group, name: string) {
  const group = new THREE.Group();
  group.name = name;
  parent.add(group);
  return group;
}

function tireFinish(rubber: THREE.MeshStandardMaterial) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 1024, 128);
  ctx.lineCap = "round";
  ctx.lineWidth = 2.3;
  ctx.strokeStyle = "#424242";
  // The lathe UV runs around the wheel horizontally and across the tread vertically.
  for (let i = 0; i < 32; i++) {
    for (const side of [-1, 1]) {
      const start = i * 32 + (side > 0 ? 5 : 12);
      ctx.beginPath();
      ctx.moveTo(start, 59 + side * (i % 2 ? 5 : 14));
      ctx.bezierCurveTo(start + 9, 59 + side * 14, start + 7, 59 + side * 22, start + 18, 59 + side * 31);
      ctx.stroke();
    }
  }
  const material = rubber.clone();
  material.bumpMap = new THREE.CanvasTexture(canvas);
  material.bumpScale = 0.002;
  return material;
}

function brakeRotor(radius: number, count: number) {
  const outer = new THREE.Shape();
  outer.absarc(0, 0, radius, 0, Math.PI * 2, false);
  const center = new THREE.Path();
  center.absarc(0, 0, radius * 0.72, 0, Math.PI * 2, true);
  outer.holes.push(center);
  for (let i = 0; i < count; i++) {
    for (const row of [0, 1, 2]) {
      const angle = (i + row * 0.28) / count * Math.PI * 2;
      const r = radius * (0.78 + row * 0.083);
      const hole = new THREE.Path();
      for (let step = 0; step < 8; step++) {
        const t = -step * Math.PI / 4;
        const x = r * Math.cos(angle) + 0.0055 * Math.cos(t);
        const y = r * Math.sin(angle) + 0.0055 * Math.sin(t);
        if (step === 0) hole.moveTo(x, y);
        else hole.lineTo(x, y);
      }
      hole.closePath();
      outer.holes.push(hole);
    }
  }
  return new THREE.ShapeGeometry(outer, 40);
}

function createWheel(x: number, width: number, materials: DaytonaMaterials, name: string) {
  const group = new THREE.Group();
  const front = name === "front-wheel";
  const radius = front ? 0.505 : 0.53;
  group.name = name;
  group.position.set(x, radius, 0);
  const profile = [
    [0.35, -0.76], [0.373, -0.96], [0.405, -1], [radius - 0.056, -0.89],
    [radius - 0.023, -0.62], [radius - 0.006, -0.32], [radius, 0],
    [radius - 0.006, 0.32], [radius - 0.023, 0.62], [radius - 0.056, 0.89],
    [0.405, 1], [0.373, 0.96], [0.35, 0.76], [0.35, -0.76],
  ];
  const tire = new THREE.LatheGeometry(profile.map(([r, z]) => new THREE.Vector2(r, z * width / 2)), 96);
  group.add(namedMesh(tire.rotateX(Math.PI / 2), tireFinish(materials.rubber), `${name}-tire`));
  const rim = new THREE.LatheGeometry([
    new THREE.Vector2(0.363, -width * 0.4), new THREE.Vector2(0.34, -width * 0.4),
    new THREE.Vector2(0.34, width * 0.4), new THREE.Vector2(0.363, width * 0.4),
  ], 72);
  group.add(namedMesh(rim.rotateX(Math.PI / 2), materials.wheel, `${name}-rim`));
  for (const side of [-1, 1]) {
    const lip = namedMesh(new THREE.TorusGeometry(0.362, 0.01, 8, 72), materials.wheel, `${name}-lip-${side}`);
    lip.position.z = side * width * 0.4;
    group.add(lip);
  }
  const hub = namedMesh(new THREE.CylinderGeometry(0.075, 0.075, front ? 0.31 : 0.39, 24), materials.darkMetal, `${name}-hub`);
  hub.rotation.x = Math.PI / 2;
  group.add(hub);
  const spokes = subgroup(group, front ? "front-spokes" : "rear-spokes");
  for (let i = 0; i < 5; i++) {
    const spoke = extrudedPanel([
      [0.04, -0.03], [0.18, -0.014], [0.31, -0.035], [0.35, -0.065],
      [0.35, 0.026], [0.3, 0.004], [0.16, 0.026], [0.04, 0.045],
    ], width * 0.32, materials.wheel, `${name}-spoke-${i}`, 0.006);
    spoke.rotation.z = i * Math.PI * 0.4 + 0.18;
    spokes.add(spoke);
  }
  const brakes = subgroup(group, front ? "brake-system" : "rear-brake-system");
  const rotors = subgroup(brakes, front ? "disc-hole-field" : "rear-disc-hole-field");
  const outer = front ? 0.261 : 0.185;
  const rotor = brakeRotor(outer, front ? 32 : 22);
  for (const z of front ? [-0.14, 0.14] : [0.19]) {
    const disc = namedMesh(rotor, materials.steel, `${name}-disc-${z}`);
    disc.material.side = THREE.DoubleSide;
    disc.position.z = z;
    rotors.add(disc);
    for (let i = 0; i < 7; i++) {
      const arm = extrudedPanel([[0.052, -0.023], [outer * 0.74, 0.011], [outer * 0.746, 0.056], [0.052, 0.013]], 0.016, materials.darkMetal, `${name}-carrier-${z}-${i}`, 0.002);
      arm.position.z = z;
      arm.rotation.z = 2 * Math.PI * i / 7;
      brakes.add(arm);
    }
  }
  return group;
}

function addFrontAssembly(assembly: THREE.Group, materials: DaytonaMaterials) {
  const fork = subgroup(assembly, "fork-system");
  const bars = subgroup(assembly, "handlebar-controls");
  for (const side of [-1, 1]) {
    const z = side * 0.18;
    fork.add(
      tubeBetween(new THREE.Vector3(1.22, 0.505, z), new THREE.Vector3(0.755, 1.61, z), 0.037, materials.steel, `fork-slider-${side}`),
      tubeBetween(new THREE.Vector3(1.035, 0.94, z), new THREE.Vector3(0.755, 1.61, z), 0.052, materials.black, `fork-sleeve-${side}`),
      sideFastener(1.22, 0.505, side, 0.189, materials.darkMetal, `front-axle-${side}`, 0.056),
    );
    const caliper = namedMesh(new THREE.CapsuleGeometry(0.054, 0.105, 4, 10), materials.darkMetal, `front-caliper-${side}`);
    caliper.position.set(1.008, 0.594, z);
    caliper.rotation.z = -0.39;
    fork.add(caliper);
    const mount = extrudedPanel([[1.003, 0.64], [1.09, 0.699], [1.23, 0.501], [1.191, 0.461], [1.012, 0.53]], 0.049, materials.black, `caliper-mount-${side}`, 0.006);
    mount.position.z = z * 0.92;
    fork.add(mount);
    fork.add(trim([[0.855, 1.47, 0.184], [0.942, 1.062, 0.198], [1.052, 0.775, 0.204], [1.004, 0.65, 0.2]], 0.008, materials.black, `brake-hose-${side}`, side));
    bars.add(trim([[0.704, 1.613, 0.348], [0.728, 1.59, 0.414], [0.639, 1.528, 0.609]], 0.009, materials.cast, `lever-${side}`, side));
    const guard = extrudedPanel([[1.01, 0.97], [1.17, 1.01], [1.13, 0.91], [1.16, 0.65], [1.1, 0.68]], 0.028, materials.black, `fender-leg-${side}`);
    guard.position.z = z;
    fork.add(guard);
    bars.add(
      tubeBetween(new THREE.Vector3(0.76, 1.6, z), new THREE.Vector3(0.61, 1.62, side * 0.41), 0.022, materials.cast, `clip-on-${side}`),
      tubeBetween(new THREE.Vector3(0.61, 1.62, side * 0.4), new THREE.Vector3(0.53, 1.57, side * 0.61), 0.032, materials.rubber, `grip-${side}`),
    );
  }
  assembly.add(tubeBetween(new THREE.Vector3(0.75, 1.6, -0.22), new THREE.Vector3(0.75, 1.6, 0.22), 0.042, materials.cast, "triple-clamp"));
  assembly.add(trim([[0.75, 1.57, 0], [0.82, 1.58, 0], [0.82, 1.61, 0]], 0.03, materials.black, "instrument-stay"));
  const dash = namedMesh(new THREE.BoxGeometry(0.057, 0.145, 0.264), materials.black, "instrument-cluster");
  dash.position.set(0.82, 1.633, 0);
  dash.rotation.z = -0.36;
  bars.add(dash);
  const arch: Point[][] = [];
  for (let i = 0; i <= 9; i++) {
    const angle = 0.95 + i * 0.19;
    arch.push([-1, -0.65, 0, 0.65, 1].map((t): Point => {
      const r = 0.558 - 0.054 * t * t;
      return [1.22 + r * Math.cos(angle), 0.505 + r * Math.sin(angle), t * 0.145];
    }));
  }
  assembly.add(shell(arch, materials.black, "front-fender"));
}

function addChassis(assembly: THREE.Group, materials: DaytonaMaterials) {
  const subframe = subgroup(assembly, "subframe");
  [-1, 1].forEach((side) => {
    const z = side * 0.265;
    assembly.add(
      tubeBetween(new THREE.Vector3(0.66, 1.31, z), new THREE.Vector3(-0.35, 0.78, z), 0.075, materials.darkMetal, `frame-main-${side}`, 18),
      tubeBetween(new THREE.Vector3(0.52, 1.12, z), new THREE.Vector3(-0.26, 0.55, z), 0.052, materials.darkMetal, `frame-lower-${side}`, 16),
    );
    subframe.add(
      tubeBetween(new THREE.Vector3(-0.4, 1.18, side * 0.2), new THREE.Vector3(-1.12, 1.48, side * 0.18), 0.035, materials.darkMetal, `subframe-upper-${side}`, 12),
      tubeBetween(new THREE.Vector3(-0.35, 0.85, side * 0.2), new THREE.Vector3(-1.08, 1.42, side * 0.18), 0.03, materials.darkMetal, `subframe-lower-${side}`, 12),
    );
  });
  const spine = extrudedPanel([
    [-0.64, 1.21], [-0.28, 1.345], [0.04, 1.436], [0.5, 1.435],
    [0.74, 1.35], [0.46, 1.23], [-0.21, 1.16], [-0.417, 0.983],
  ], 0.536, materials.matte, "frame-spars");
  assembly.add(spine);
  const steeringHead = namedMesh(new THREE.CylinderGeometry(0.105, 0.105, 0.56, 24), materials.darkMetal, "steering-head");
  steeringHead.rotation.x = Math.PI / 2;
  steeringHead.position.set(0.67, 1.27, 0);
  assembly.add(steeringHead);

  assembly.add(tubeBetween(new THREE.Vector3(0.67, 1.27, 0), new THREE.Vector3(0.76, 1.57, 0), 0.066, materials.darkMetal, "steering-neck"));
  for (const side of [-1, 1]) {
    const heel = extrudedPanel([[-0.633, 0.848], [-0.475, 0.825], [-0.391, 0.741], [-0.53, 0.756]], 0.029, materials.cast, `heel-guard-${side}`, 0.007);
    heel.position.z = side * 0.365;
    assembly.add(heel, trim([[-0.388, 0.74, 0.32], [-0.52, 0.707, 0.36], [-0.54, 0.58, 0.39], [-0.32, 0.58, 0.33]], 0.022, materials.darkMetal, `rearset-${side}`, side));
    assembly.add(trim([[-0.601, 1.19, 0.21], [-0.61, 1.046, 0.265], [-0.83, 0.935, 0.287], [-0.901, 1.011, 0.31]], 0.021, materials.darkMetal, `passenger-peg-${side}`, side));
  }
  const cooling = subgroup(assembly, "cooling-system");
  const radiator = namedMesh(new THREE.BoxGeometry(0.135, 0.615, 0.56), materials.darkMetal, "radiator");
  radiator.position.set(0.586, 0.895, 0);
  radiator.rotation.z = -0.1;
  cooling.add(radiator);
  const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.018, 0.48, 0.012), materials.cast, 26);
  fins.name = "radiator-fin-field";
  const matrix = new THREE.Matrix4();
  for (let index = 0; index < 26; index += 1) {
    matrix.makeTranslation(0.662, 0.895, -0.25 + (index / 25) * 0.5);
    fins.setMatrixAt(index, matrix);
  }
  fins.instanceMatrix.needsUpdate = true;
  addSurfaceDetail(cooling, fins);

  [-1, 1].forEach((side) => {
    const framePlate = extrudedPanel([
      [-0.41, 0.99], [-0.244, 1.17], [0.186, 1.242], [0.295, 1.214],
      [-0.222, 0.967], [-0.231, 0.54], [-0.312, 0.52],
    ], 0.045, materials.cast, `cast-frame-side-plate-${side}`, 0.01);
    framePlate.position.z = side * 0.306;
    addSurfaceDetail(assembly, framePlate);

    const pivotBoss = sideFastener(-0.31, 0.71, side, 0.34, materials.darkMetal, `swingarm-pivot-boss-${side}`, 0.048);
    addSurfaceDetail(assembly, pivotBoss);
  });
}

function addPowertrain(assembly: THREE.Group, exhaust: THREE.Group, materials: DaytonaMaterials) {
  const crankcase = namedMesh(new THREE.SphereGeometry(0.42, 32, 22), materials.darkMetal, "engine-crankcase");
  crankcase.scale.set(1.12, 0.9, 0.82);
  crankcase.position.set(-0.03, 0.68, 0);
  assembly.add(crankcase);

  const headers = subgroup(exhaust, "header-triple");
  [-0.19, 0, 0.19].forEach((z, index) => {
    const cylinder = namedMesh(new THREE.CylinderGeometry(0.12, 0.14, 0.36, 20), materials.darkMetal, `triple-cylinder-${index}`);
    cylinder.position.set(0.14, 0.96, z);
    cylinder.rotation.z = -0.14;
    assembly.add(cylinder);
    const headerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.333, 0.82, z),
      new THREE.Vector3(0.51, 0.55, z * 0.9),
      new THREE.Vector3(0.48, 0.33, z * 0.75),
      new THREE.Vector3(0.02, 0.304, z * 0.48),
      new THREE.Vector3(-0.35, 0.34, 0.126),
    ]);
    headers.add(namedMesh(new THREE.TubeGeometry(headerCurve, 42, 0.027, 10, false), materials.exhaust, `exhaust-header-${index}`));
  });

  const covers = subgroup(assembly, "engine-cover-ribs");
  [-1, 1].forEach((side) => {
    const cover = namedMesh(new THREE.CylinderGeometry(0.176, 0.176, 0.05, 40), materials.darkMetal, `engine-cover-${side}`);
    cover.rotation.x = Math.PI / 2;
    cover.position.set(-0.04, 0.797, side * 0.35);
    assembly.add(cover);
    const ring = namedMesh(new THREE.TorusGeometry(0.134, 0.009, 10, 40), materials.cast, `engine-cover-ring-${side}`);
    ring.position.set(-0.04, 0.797, side * 0.38);
    addSurfaceDetail(covers, ring);

    const boltCount = 8;
    const bolts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.014, 0.012, 0.014, 10), materials.steel, boltCount);
    bolts.name = `engine-cover-bolts-${side}`;
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
    for (let index = 0; index < boltCount; index += 1) {
      const angle = (index / boltCount) * Math.PI * 2;
      matrix.compose(
        new THREE.Vector3(-0.04 + Math.cos(angle) * 0.155, 0.797 + Math.sin(angle) * 0.155, side * 0.382),
        quaternion,
        new THREE.Vector3(1, 1, 1),
      );
      bolts.setMatrixAt(index, matrix);
    }
    bolts.instanceMatrix.needsUpdate = true;
    addSurfaceDetail(covers, bolts);
  });

  for (const side of [-1, 1]) {
    const casing = extrudedPanel([[0.011, 0.545], [0.183, 0.85], [0.299, 0.711], [0.227, 0.515], [0.126, 0.491]], 0.061, materials.darkMetal, `aux-case-${side}`, 0.018);
    casing.position.z = side * 0.289;
    assembly.add(casing, sideFastener(0.135, 0.598, side, 0.341, materials.exhaust, `case-cap-${side}`, 0.086));
  }
  const finMatrix = new THREE.Matrix4();
  const cylinderFins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.27, 0.012, 0.31), materials.cast, 9);
  cylinderFins.name = "triple-cylinder-cooling-fins";
  for (let index = 0; index < 9; index += 1) {
    finMatrix.makeTranslation(0.15, 0.86 + index * 0.027, 0);
    cylinderFins.setMatrixAt(index, finMatrix);
  }
  cylinderFins.instanceMatrix.needsUpdate = true;
  addSurfaceDetail(assembly, cylinderFins);

  const sump = extrudedPanel([[-0.16, 0.436], [0.536, 0.385], [0.53, 0.24], [0.013, 0.228]], 0.39, materials.cast, "lower-heat-shield");
  exhaust.add(sump);
  const collector = namedMesh(new THREE.CapsuleGeometry(0.108, 0.48, 8, 18), materials.exhaust, "exhaust-collector");
  collector.rotation.z = Math.PI / 2 - 0.12;
  collector.position.set(-0.362, 0.32, 0.154);
  collector.scale.z = 0.72;
  exhaust.add(collector);
  const heatShield = extrudedPanel([
    [-0.758, 0.483], [-0.693, 0.517], [-0.605, 0.469], [-0.323, 0.355],
    [-0.336, 0.308], [-0.656, 0.33], [-0.749, 0.378],
  ], 0.1, materials.cast, "exhaust-heat-shield", 0.016);
  heatShield.position.z = 0.26;
  exhaust.add(heatShield);
  const outlet = namedMesh(new THREE.CylinderGeometry(0.075, 0.085, 0.13, 22), materials.black, "exhaust-outlet");
  outlet.quaternion.setFromUnitVectors(UP, new THREE.Vector3(-0.69, 0.21, 0.69).normalize());
  outlet.position.set(-0.67, 0.424, 0.301);
  exhaust.add(outlet);

  const outletRing = namedMesh(new THREE.TorusGeometry(0.086, 0.01, 8, 28), materials.steel, "exhaust-outlet-ring");
  outletRing.lookAt(-0.69, 0.21, 0.69);
  outletRing.position.set(-0.715, 0.438, 0.346);
  addSurfaceDetail(exhaust, outletRing);
  addSurfaceDetail(exhaust, tubeBetween(new THREE.Vector3(-0.28, 0.36, 0.297), new THREE.Vector3(-0.72, 0.38, 0.297), 0.01, materials.steel, "exhaust-heat-shield-rib", 8));
}

function addLights(assembly: THREE.Group, materials: DaytonaMaterials, side: number) {
  const bezel: Point[][] = [
    [[1.447, 1.246, 0.042], [1.398, 1.24, 0.16], [1.273, 1.298, 0.31], [1.15, 1.414, 0.372]],
    [[1.45, 1.296, 0.055], [1.403, 1.316, 0.182], [1.3, 1.373, 0.318], [1.148, 1.465, 0.381]],
    [[1.416, 1.355, 0.098], [1.356, 1.39, 0.207], [1.236, 1.453, 0.32], [1.13, 1.497, 0.36]],
  ];
  const lens: Point[][] = [
    [[1.459, 1.258, 0.062], [1.404, 1.256, 0.166], [1.284, 1.317, 0.305], [1.169, 1.421, 0.375]],
    [[1.46, 1.294, 0.073], [1.414, 1.318, 0.178], [1.313, 1.37, 0.324], [1.16, 1.457, 0.385]],
    [[1.432, 1.34, 0.106], [1.364, 1.373, 0.214], [1.259, 1.438, 0.317], [1.151, 1.48, 0.369]],
  ];
  assembly.add(
    shell(bezel, materials.black, `headlight-bezel-${side}`, side),
    shell(lens, materials.lamp, `headlight-lens-${side}`, side),
    trim(lens[0], 0.008, materials.led, `headlight-daylight-${side}`, side),
    trim([[1.442, 1.266, 0.12], [1.399, 1.301, 0.21], [1.292, 1.383, 0.325]], 0.005, materials.cast, `lamp-reflector-${side}`, side),
  );
}

function addNose(assembly: THREE.Group, materials: DaytonaMaterials) {
  const lights = subgroup(assembly, "headlight-system");
  const mirrors = subgroup(assembly, "mirror-system");
  for (const side of [-1, 1]) {
    assembly.add(shell([
      [[1.435, 1.24, 0], [1.395, 1.245, 0.14], [1.29, 1.32, 0.3], [1.15, 1.42, 0.354]],
      [[1.406, 1.34, 0], [1.35, 1.355, 0.165], [1.24, 1.411, 0.312], [1.11, 1.49, 0.36]],
      [[1.27, 1.49, 0], [1.215, 1.51, 0.16], [1.14, 1.54, 0.28], [1.04, 1.54, 0.33]],
      [[1.04, 1.65, 0], [0.99, 1.66, 0.15], [0.93, 1.64, 0.215], [0.85, 1.48, 0.29]],
    ], materials.wine, `front-cowl-${side}`, side));
    assembly.add(shell([
      [[1.435, 1.24, 0], [1.395, 1.245, 0.14], [1.29, 1.32, 0.3], [1.15, 1.42, 0.354]],
      [[1.31, 1.207, 0], [1.3, 1.21, 0.14], [1.22, 1.25, 0.3], [1.08, 1.38, 0.369]],
      [[0.97, 1.26, 0], [0.98, 1.255, 0.16], [0.89, 1.26, 0.31], [0.85, 1.48, 0.29]],
    ], materials.black, `nose-undertray-${side}`, side));
    assembly.add(shell([
      [[1.15, 1.42, 0.354], [1.11, 1.49, 0.36], [1.04, 1.54, 0.33], [0.85, 1.48, 0.29]],
      [[1.08, 1.38, 0.369], [1.012, 1.388, 0.35], [0.933, 1.387, 0.326], [0.852, 1.404, 0.289]],
      [[0.89, 1.26, 0.31], [0.856, 1.292, 0.307], [0.837, 1.335, 0.302], [0.826, 1.375, 0.297]],
    ], materials.wineDark, `nose-cheek-${side}`, side));
    addLights(lights, materials, side);
    mirrors.add(trim([[1.05, 1.61, 0.18], [1.04, 1.69, 0.253], [0.99, 1.773, 0.55]], 0.018, materials.black, `mirror-stem-${side}`, side));
    const mirror = namedMesh(new THREE.SphereGeometry(1, 20, 12), materials.black, `mirror-${side}`);
    mirror.scale.set(0.067, 0.069, 0.131);
    mirror.rotation.x = -side * 0.19;
    mirror.position.set(0.979, 1.8, side * 0.616);
    mirrors.add(mirror);
    assembly.add(trim([[1.08, 1.58, 0.157], [0.924, 1.66, 0.205], [0.765, 1.887, 0.245]], 0.005, materials.darkMetal, `screen-rail-${side}`, side));
    const reflector = namedMesh(new THREE.SphereGeometry(1, 20, 12), materials.steel, `mirror-glass-${side}`);
    reflector.position.copy(mirror.position);
    reflector.position.x -= 0.046;
    reflector.scale.set(0.023, 0.055, 0.108);
    reflector.rotation.copy(mirror.rotation);
    mirrors.add(reflector);
  }
  assembly.add(shell([
    [[1.416, 1.363, -0.012], [1.425, 1.349, 0], [1.416, 1.363, 0.012]],
    [[1.363, 1.434, -0.062], [1.365, 1.427, 0], [1.363, 1.434, 0.062]],
    [[1.299, 1.51, -0.107], [1.311, 1.495, 0], [1.299, 1.51, 0.107]],
  ], materials.black, "front-v-intake"));
  assembly.add(trim([[1.299, 1.51, -0.107], [1.365, 1.434, -0.062], [1.425, 1.349, 0], [1.365, 1.434, 0.062], [1.299, 1.51, 0.107]], 0.008, materials.darkMetal, "intake-bevel"));
  assembly.add(trim([[0.765, 1.887, -0.245], [0.82, 1.968, 0], [0.765, 1.887, 0.245]], 0.004, materials.cast, "screen-lip"));
  assembly.add(shell([
    [[1.08, 1.58, -0.157], [1.297, 1.487, 0], [1.08, 1.58, 0.157]],
    [[0.924, 1.66, -0.205], [1.14, 1.685, 0], [0.924, 1.66, 0.205]],
    [[0.765, 1.887, -0.245], [0.82, 1.968, 0], [0.765, 1.887, 0.245]],
  ], materials.glass, "windscreen"));
}

function addTank(assembly: THREE.Group, materials: DaytonaMaterials) {
  const tank = namedMesh(loftGeometry([
    { x: -0.313, y: 1.44, top: 0.024, bottom: 0.055, width: 0.15 },
    { x: -0.225, y: 1.462, top: 0.128, bottom: 0.09, width: 0.232 },
    { x: -0.092, y: 1.5, top: 0.193, bottom: 0.15, width: 0.315 },
    { x: 0.055, y: 1.515, top: 0.196, bottom: 0.16, width: 0.376 },
    { x: 0.21, y: 1.51, top: 0.176, bottom: 0.142, width: 0.395 },
    { x: 0.39, y: 1.493, top: 0.133, bottom: 0.101, width: 0.34 },
    { x: 0.522, y: 1.48, top: 0.093, bottom: 0.063, width: 0.245 },
    { x: 0.59, y: 1.46, top: 0.031, bottom: 0.032, width: 0.138 },
  ], 48), materials.wine, "fuel-tank");
  assembly.add(tank);
  for (const side of [-1, 1]) {
    addSurfaceDetail(assembly, lettering([tank], "TRIUMPH", side, 0.202, 1.601, 0.185, 0.052, -0.18));
    assembly.add(shell([
      [[-0.272, 1.462, 0.194], [-0.106, 1.581, 0.281], [0.132, 1.574, 0.36], [0.395, 1.496, 0.31]],
      [[-0.205, 1.448, 0.209], [-0.075, 1.512, 0.302], [0.127, 1.478, 0.37], [0.313, 1.461, 0.337]],
      [[-0.173, 1.418, 0.206], [-0.04, 1.389, 0.273], [0.11, 1.373, 0.263], [0.217, 1.397, 0.254]],
    ], materials.wineDark, `tank-scallop-${side}`, side));
  }
  const cap = namedMesh(new THREE.CylinderGeometry(0.09, 0.095, 0.018, 40), materials.cast, "fuel-cap");
  cap.position.set(0.087, 1.706, 0);
  cap.rotation.z = -0.074;
  assembly.add(cap);
  const lock = namedMesh(new THREE.CylinderGeometry(0.062, 0.062, 0.02, 32), materials.darkMetal, "fuel-lock");
  lock.position.copy(cap.position);
  lock.rotation.copy(cap.rotation);
  addSurfaceDetail(assembly, lock);
}

function addFairing(assembly: THREE.Group, materials: DaytonaMaterials, side: number) {
  const upper = extrudedPanel([
    [0.232, 1.35], [0.337, 1.397], [0.82, 1.45], [1.105, 1.522],
    [1.17, 1.41], [1.287, 1.32], [1.316, 1.225], [1.17, 1.199],
    [0.774, 0.85], [0.61, 0.65], [0.375, 0.734], [0.216, 0.918],
    [0.808, 1.163], [0.376, 1.29],
  ], 0.03, materials.wine, `upper-fairing-${side}`, 0.007);
  const surface = upper.geometry.attributes.position;
  for (let i = 0; i < surface.count; i++) {
    const x = surface.getX(i);
    const y = surface.getY(i);
    const taper = Math.max(x - 1.03, 0) * 0.39 + Math.max(1 - y, 0) * 0.092;
    surface.setZ(i, surface.getZ(i) + side * (0.385 - taper));
  }
  upper.geometry.computeVertexNormals();
  assembly.add(upper);
  const shoulder = shell([
    [[0.236, 1.352, 0.394], [0.551, 1.311, 0.416], [0.98, 1.231, 0.401], [1.286, 1.227, 0.292]],
    [[0.34, 1.394, 0.405], [0.624, 1.384, 0.429], [0.987, 1.346, 0.418], [1.289, 1.301, 0.291]],
    [[0.51, 1.405, 0.38], [0.801, 1.443, 0.377], [1.1, 1.515, 0.35], [1.182, 1.399, 0.321]],
  ], materials.wine, `fairing-shoulder-${side}`, side);
  assembly.add(shoulder);
  assembly.add(shell([
    [[0.22, 0.919, 0.395], [0.52, 1.025, 0.416], [0.805, 1.163, 0.402]],
    [[0.29, 0.834, 0.397], [0.621, 0.972, 0.429], [1.156, 1.204, 0.347]],
    [[0.376, 0.731, 0.374], [0.605, 0.652, 0.366], [0.804, 0.875, 0.388]],
  ], materials.wine, `fairing-chine-${side}`, side));
  const vent = extrudedPanel([
    [0.19, 0.966], [0.01, 1.126], [0.386, 1.283], [0.808, 1.163],
    [0.65, 1.156], [0.4, 1.215], [0.078, 1.097],
  ], 0.028, materials.wineDark, `duct-lip-${side}`, 0.005);
  vent.position.z = side * 0.366;
  assembly.add(vent);
  const duct = extrudedPanel([[0.186, 0.921], [0.04, 1.106], [0.4, 1.249], [0.822, 1.16]], 0.05, materials.black, `air-duct-${side}`);
  duct.position.z = side * 0.31;
  assembly.add(duct);
  assembly.add(
    trim([[0.19, 0.928, 0.38], [0.412, 1.033, 0.392], [0.787, 1.161, 0.39]], 0.026, materials.darkMetal, `intake-channel-${side}`, side),
    trim([[0.21, 0.916, 0.402], [0.442, 1.028, 0.411], [0.795, 1.16, 0.406]], 0.005, materials.cast, `intake-edge-${side}`, side),
    trim([[0.803, 1.07, 0.375], [0.818, 1.07, 0.503]], 0.013, materials.black, `blinker-stalk-${side}`, side),
  );
  const signal = namedMesh(new THREE.SphereGeometry(0.023, 12, 8), materials.orangeLamp, `front-signal-${side}`);
  signal.scale.set(1.19, 0.7, 1.98);
  signal.position.set(0.818, 1.07, side * 0.502);
  assembly.add(signal);
  const lower = extrudedPanel([
    [0.375, 0.734], [0.61, 0.65], [0.604, 0.248], [-0.24, 0.385],
    [-0.33, 0.45], [-0.028, 0.546], [0.237, 0.533],
  ], 0.028, materials.matte, `lower-fairing-${side}`, 0.006);
  const base = lower.geometry.attributes.position;
  for (let i = 0; i < base.count; i++) {
    base.setZ(i, base.getZ(i) + side * (0.348 + (base.getY(i) - 0.66) * 0.36));
  }
  lower.geometry.computeVertexNormals();
  assembly.add(lower);
  addSurfaceDetail(assembly, lettering([upper, shoulder], "DAYTONA 660", side, 0.887, 1.308, 0.345, 0.062, -0.16));
  addSurfaceDetail(assembly, lettering([lower], "660", side, 0.274, 0.428, 0.604, 0.111, -0.09));
  for (const [i, x, y, z] of [[0, 0.342, 1.354, 0.409], [1, 0.817, 1.078, 0.401], [2, 0.563, 0.477, 0.307]]) {
    addSurfaceDetail(assembly, sideFastener(x, y, side, z, materials.steel, `fairing-fastener-${side}-${i}`, 0.012));
  }
}

function addTail(assembly: THREE.Group, materials: DaytonaMaterials) {
  assembly.add(shell([
    [[-1.311, 1.572, -0.121], [-1.324, 1.568, 0], [-1.311, 1.572, 0.121]],
    [[-1.268, 1.509, -0.082], [-1.299, 1.51, 0], [-1.268, 1.509, 0.082]],
    [[-1.217, 1.457, -0.03], [-1.239, 1.45, 0], [-1.217, 1.457, 0.03]],
  ], materials.tailLamp, "tail-light-strip"));
  assembly.add(namedMesh(loftGeometry([
    { x: -1.304, y: 1.567, top: 0.026, bottom: 0.02, width: 0.068 },
    { x: -1.195, y: 1.52, top: 0.081, bottom: 0.071, width: 0.176 },
    { x: -0.94, y: 1.422, top: 0.115, bottom: 0.125, width: 0.226 },
    { x: -0.73, y: 1.303, top: 0.076, bottom: 0.107, width: 0.26 },
    { x: -0.497, y: 1.25, top: 0.07, bottom: 0.155, width: 0.24 },
    { x: -0.18, y: 1.319, top: 0.065, bottom: 0.173, width: 0.209 },
    { x: 0.12, y: 1.34, top: 0.047, bottom: 0.092, width: 0.235 },
  ]), materials.black, "tail-cowl"));
  const seats = subgroup(assembly, "seat-system");
  seats.add(namedMesh(loftGeometry([
    { x: -1.31, y: 1.603, top: 0.027, bottom: 0.022, width: 0.1 },
    { x: -1.223, y: 1.6, top: 0.044, bottom: 0.03, width: 0.173 },
    { x: -0.945, y: 1.564, top: 0.055, bottom: 0.042, width: 0.222 },
    { x: -0.847, y: 1.522, top: 0.083, bottom: 0.047, width: 0.207 },
    { x: -0.795, y: 1.48, top: 0.039, bottom: 0.025, width: 0.18 },
  ]), materials.matte, "pillion-seat"));
  seats.add(namedMesh(loftGeometry([
    { x: -0.918, y: 1.477, top: 0.037, bottom: 0.04, width: 0.196 },
    { x: -0.8, y: 1.413, top: 0.084, bottom: 0.057, width: 0.235 },
    { x: -0.624, y: 1.34, top: 0.085, bottom: 0.058, width: 0.264 },
    { x: -0.48, y: 1.334, top: 0.071, bottom: 0.058, width: 0.257 },
    { x: -0.31, y: 1.369, top: 0.059, bottom: 0.052, width: 0.222 },
    { x: -0.149, y: 1.402, top: 0.036, bottom: 0.035, width: 0.195 },
  ]), materials.matte, "rider-seat"));
}

function addRearAssembly(assembly: THREE.Group, materials: DaytonaMaterials) {
  const wheel = createWheel(-1.18, 0.303, materials, "rear-wheel");
  assembly.add(wheel);
  const swingarm = subgroup(assembly, "swingarm");
  [-1, 1].forEach((side) => {
    swingarm.add(
      tubeBetween(new THREE.Vector3(-0.35, 0.75, side * 0.27), new THREE.Vector3(-1.18, 0.55, side * 0.22), 0.06, materials.darkMetal, `swingarm-upper-${side}`, 16),
      tubeBetween(new THREE.Vector3(-0.34, 0.59, side * 0.27), new THREE.Vector3(-1.18, 0.48, side * 0.22), 0.048, materials.darkMetal, `swingarm-lower-${side}`, 16),
    );
    const swingarmPlate = extrudedPanel([
      [-0.46, 0.72], [-0.72, 0.65], [-1.23, 0.56], [-1.28, 0.47], [-0.68, 0.49], [-0.36, 0.58],
    ], 0.03, materials.darkMetal, `swingarm-broad-side-plate-${side}`, 0.008);
    swingarmPlate.position.z = side * 0.294;
    addSurfaceDetail(swingarm, swingarmPlate);
  });
  assembly.add(tubeBetween(new THREE.Vector3(-0.45, 0.78, 0), new THREE.Vector3(-0.68, 1.18, 0), 0.045, materials.steel, "rear-shock", 16));

  const spring: Point[] = [];
  for (let i = 0; i <= 104; i++) {
    const t = i / 104;
    const angle = t * Math.PI * 16;
    const offset = 0.075 * Math.cos(angle);
    spring.push([-0.47 - 0.18 * t + offset, 0.815 + 0.313 * t + 0.575 * offset, 0.085 * Math.sin(angle)]);
  }
  assembly.add(trim(spring, 0.014, materials.wine, "shock-spring"));

  const drive = subgroup(assembly, "drivetrain");
  const sprocket = namedMesh(new THREE.CylinderGeometry(0.21, 0.21, 0.025, 40), materials.steel, "rear-sprocket");
  sprocket.rotation.x = Math.PI / 2;
  sprocket.position.set(-1.18, 0.53, -0.204);
  drive.add(sprocket);
  const sprocketTeeth = new THREE.InstancedMesh(new THREE.BoxGeometry(0.026, 0.012, 0.024), materials.steel, 24);
  sprocketTeeth.name = "rear-sprocket-teeth";
  const sprocketMatrix = new THREE.Matrix4();
  const sprocketQuaternion = new THREE.Quaternion();
  for (let index = 0; index < 24; index += 1) {
    const angle = (index / 24) * Math.PI * 2;
    sprocketQuaternion.setFromAxisAngle(new THREE.Vector3(0, 0, 1), angle);
    sprocketMatrix.compose(
      new THREE.Vector3(-1.18 + Math.cos(angle) * 0.226, 0.53 + Math.sin(angle) * 0.226, -0.204),
      sprocketQuaternion,
      new THREE.Vector3(1, 1, 1),
    );
    sprocketTeeth.setMatrixAt(index, sprocketMatrix);
  }
  sprocketTeeth.instanceMatrix.needsUpdate = true;
  addSurfaceDetail(drive, sprocketTeeth);
  const frontSprocket = namedMesh(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 28), materials.darkMetal, "front-sprocket");
  frontSprocket.rotation.x = Math.PI / 2;
  frontSprocket.position.set(-0.28, 0.56, -0.204);
  drive.add(frontSprocket);
  drive.add(
    tubeBetween(new THREE.Vector3(-1.18, 0.67, -0.215), new THREE.Vector3(-0.28, 0.64, -0.215), 0.013, materials.steel, "chain-top", 8),
    tubeBetween(new THREE.Vector3(-1.18, 0.38, -0.215), new THREE.Vector3(-0.28, 0.48, -0.215), 0.013, materials.steel, "chain-bottom", 8),
  );
  const chainLinks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.048, 0.017, 0.012), materials.darkMetal, 34);
  chainLinks.name = "chain-link-field";
  const chainMatrix = new THREE.Matrix4();
  const chainQuaternion = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -0.04);
  for (let index = 0; index < 17; index += 1) {
    const t = index / 16;
    chainMatrix.compose(
      new THREE.Vector3(-1.16 + t * 0.86, 0.67 - t * 0.03, -0.224),
      chainQuaternion,
      new THREE.Vector3(1, 1, 1),
    );
    chainLinks.setMatrixAt(index, chainMatrix);
    chainMatrix.compose(
      new THREE.Vector3(-1.16 + t * 0.86, 0.38 + t * 0.1, -0.224),
      chainQuaternion,
      new THREE.Vector3(1, 1, 1),
    );
    chainLinks.setMatrixAt(index + 17, chainMatrix);
  }
  chainLinks.instanceMatrix.needsUpdate = true;
  addSurfaceDetail(drive, chainLinks);

  const chainGuard = extrudedPanel([
    [-1.26, 0.8], [-0.96, 0.82], [-0.45, 0.71], [-0.48, 0.66], [-1.24, 0.73],
  ], 0.025, materials.black, "chain-guard", 0.006);
  chainGuard.position.z = -0.23;
  addSurfaceDetail(drive, chainGuard);

  [-1, 1].forEach((side) => {
    const axleBlock = namedMesh(new THREE.BoxGeometry(0.13, 0.075, 0.045), materials.cast, `rear-axle-block-${side}`);
    axleBlock.position.set(-1.18, 0.52, side * 0.29);
    addSurfaceDetail(assembly, axleBlock);
  });
}

function addPlate(assembly: THREE.Group, materials: DaytonaMaterials) {
  assembly.add(
    tubeBetween(new THREE.Vector3(-1.65, 1.25, 0), new THREE.Vector3(-1.76, 1.057, 0), 0.026, materials.black, "plate-bracket"),
    tubeBetween(new THREE.Vector3(-1.64, 1.25, -0.222), new THREE.Vector3(-1.64, 1.25, 0.222), 0.014, materials.black, "indicator-bar"),
  );
  [-1, 1].forEach((side) => {
    const rearSignal = namedMesh(new THREE.SphereGeometry(0.032, 14, 10), materials.orangeLamp, `rear-signal-${side}`);
    rearSignal.scale.set(1.35, 0.55, 0.55);
    rearSignal.position.set(-1.64, 1.25, side * 0.22);
    assembly.add(rearSignal);
  });

  const support = extrudedPanel([[-1.68, 1.24], [-1.163, 1.443], [-1.063, 1.332]], 0.085, materials.black, "tail-tidy", 0.004);
  assembly.add(support);
  const plateHolder = tubeBetween(new THREE.Vector3(-1.135, 1.47, 0), new THREE.Vector3(-1.65, 1.25, 0), 0.018, materials.black, "plate-holder", 10);
  assembly.add(plateHolder);
  [-1, 1].forEach((side) => {
    assembly.add(tubeBetween(
      new THREE.Vector3(-1.135, 1.47, side * 0.08),
      new THREE.Vector3(-1.65, 1.25, side * 0.13),
      0.01,
      materials.darkMetal,
      `plate-holder-side-rail-${side}`,
      8,
    ));
  });
  const plate = namedMesh(new THREE.BoxGeometry(0.043, 0.259, 0.34), materials.black, "rear-number-plate");
  plate.position.set(-1.76, 1.057, 0);
  plate.rotation.z = -0.42;
  assembly.add(plate);
}

// Batch rigid siblings only. Keep pivots, transparent surfaces, and instanced
// hardware separate so that selection and the assembly transforms stay intact.
function batchRigidParts(parent: THREE.Group) {
  const batches = new Map<string, THREE.Mesh[]>();
  for (const child of parent.children) {
    if (child instanceof THREE.Group) batchRigidParts(child);
    if (!(child instanceof THREE.Mesh) || child instanceof THREE.InstancedMesh) continue;
    if (Array.isArray(child.material) || child.material.transparent || child.name === "steering-head" || child.name.endsWith("-hub")) continue;
    const key = [child.material.id, !!child.geometry.index, child.castShadow].join("-");
    const batch = batches.get(key) ?? [];
    batch.push(child);
    batches.set(key, batch);
  }
  for (const meshes of batches.values()) {
    if (meshes.length < 2) continue;
    const geometries = meshes.map((mesh) => {
      mesh.updateMatrix();
      return mesh.geometry.clone().applyMatrix4(mesh.matrix);
    });
    const geometry = mergeGeometries(geometries);
    geometries.forEach((item) => item.dispose());
    if (!geometry) continue;
    const first = meshes[0];
    const batch = new THREE.Mesh(geometry, first.material);
    batch.name = first.name;
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    batch.userData.members = meshes.map((mesh) => mesh.name);
    batch.userData.explodeWithParent = true;
    parent.remove(...meshes);
    parent.add(batch);
  }
}

export function createDaytona660Model(): Daytona660Model {
  const materials = createMaterials();
  const root = new THREE.Group();
  root.name = "Daytona660-Merlot";
  root.userData.partRoot = true;
  root.userData.partLabel = "Triumph Daytona 660";

  const front = makeAssembly("front-assembly", "前叉、土除與操控", [0.64, 0.35, -0.19]);
  const wheel = makeAssembly("front-wheel-assembly", "前輪與雙碟盤", [1.26, 0, -0.45]);
  const exhaust = makeAssembly("exhaust-system", "三合一排氣系統", [-0.94, 0, 0.95]);
  const chassis = makeAssembly("chassis-frame", "車架與冷卻系統", [-0.42, 0.56, -0.36]);
  const powertrain = makeAssembly("powertrain", "三缸引擎", [-0.12, 0.06, 0]);
  const nose = makeAssembly("front-cowl", "車頭、雙燈與風鏡", [1.32, 1, 0]);
  const tank = makeAssembly("tank-assembly", "油箱", [0, 1.265, 0]);
  const left = makeAssembly("left-fairing", "左側整流罩", [-0.51, 0.84, -1.86]);
  const right = makeAssembly("right-fairing", "右側整流罩", [1.32, 0.42, 1.43]);
  const tail = makeAssembly("tail-cowl", "雙層坐墊與車尾", [-1.1, 1, 0]);
  const rear = makeAssembly("rear-assembly", "後輪、搖臂與傳動", [-1.42, 0, 0.28]);
  const assemblies = [wheel, front, chassis, powertrain, exhaust, nose, tank, left, right, tail, rear];

  wheel.object.add(createWheel(1.22, 0.202, materials, "front-wheel"));
  addFrontAssembly(front.object, materials);
  addChassis(chassis.object, materials);
  addPowertrain(subgroup(powertrain.object, "engine-system"), exhaust.object, materials);
  addNose(nose.object, materials);
  addTank(tank.object, materials);
  addFairing(left.object, materials, -1);
  addFairing(right.object, materials, 1);
  addTail(tail.object, materials);
  addPlate(tail.object, materials);
  addRearAssembly(rear.object, materials);
  const body = subgroup(root, "bodywork");
  const panels = subgroup(body, "fairing-shell");
  panels.add(left.object, right.object);
  body.add(nose.object, tank.object, tail.object);
  root.add(wheel.object, front.object, chassis.object, powertrain.object, exhaust.object, rear.object);

  const footControls = new THREE.Group();
  footControls.name = "foot-controls";
  [-1, 1].forEach((side) => {
    footControls.add(tubeBetween(
      new THREE.Vector3(-0.54, 0.58, side * 0.36),
      new THREE.Vector3(-0.54, 0.58, side * 0.46),
      0.022,
      materials.cast,
      `footpeg-${side}`,
      10,
    ));
  });
  chassis.object.add(footControls);

  batchRigidParts(root);

  const nodes: Record<string, THREE.Object3D> = {};
  const meshes: Record<string, THREE.Mesh> = {};
  root.traverse((object) => {
    if (object.name) nodes[object.name] = object;
    if (object instanceof THREE.Mesh && object.name) meshes[object.name] = object;
  });
  root.userData.sculptRuntime = {
    source: "36-view Daytona660 turntable + real-photo material evidence",
    fidelityTarget: 0.78,
    nodes,
    meshes,
    sockets: {
      steering: nodes["steering-head"],
      rearAxle: nodes["rear-wheel-hub"],
    },
    destructionGroups: Object.fromEntries(assemblies.map((assembly) => [assembly.id, [assembly.object]])),
    limitations: [
      "Visual real-time reconstruction, not CAD/manufacturing geometry.",
      "Hidden engine internals and micro labels are intentionally approximate.",
    ],
  };
  function setExplosion(progress: number) {
    const distance = THREE.MathUtils.clamp(progress, 0, 1);
    for (const part of assemblies) {
      part.object.position.copy(part.explodeOffset).multiplyScalar(distance);
    }
  }
  return { root, assemblies, setExplosion };
}

import {
  Box3, CanvasTexture, CircleGeometry, Color, DirectionalLight, Group, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, PMREMGenerator, Quaternion, Scene,
  SRGBColorSpace, Vector3, WebGLRenderer, type Object3D,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** Model axes: +Y is the back cover, -Y the screen, -Z twelve o'clock. Lengths are in millimetres. */
const SPREAD: Record<string, number> = {
  front: -74, display: -36, fpc: 0, board: 0, screws: 16, battery: 34, speaker: 34, lra: 34, back: 58, screw_lid: 80,
};
const FINISH: Record<string, [color: string, roughness: number, metalness: number]> = {
  front: ['#c9d3ce', 0.5, 0], back: ['#c9d3ce', 0.5, 0], display: ['#39453f', 0.5, 0.35],
  battery: ['#b4bdb9', 0.36, 0.6], speaker: ['#2b3436', 0.55, 0], lra: ['#b98549', 0.35, 0.8],
  fpc: ['#a8742a', 0.5, 0], screws: ['#c9d0cd', 0.3, 0.9], screw_lid: ['#c9d0cd', 0.3, 0.9],
};

/** The firmware's own "receiving" screen, 360 pixels square, redrawn at twice the size. */
function drawReceiving(context: CanvasRenderingContext2D, percent: number) {
  const c = context;
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.fillStyle = '#000';
  c.fillRect(0, 0, 360, 360);
  c.lineWidth = 12;
  c.lineCap = 'round';
  c.strokeStyle = '#e6e2e6';
  c.beginPath();
  c.arc(180, 180, 104, 0, Math.PI * 2);
  c.stroke();
  if (percent > 0) {
    c.strokeStyle = '#2196f3';
    c.beginPath();
    c.arc(180, 180, 104, -Math.PI / 2, -Math.PI / 2 + (percent / 100) * Math.PI * 2);
    c.stroke();
  }
  c.textAlign = 'center';
  c.fillStyle = '#fff';
  c.font = "500 26px 'Wanted Sans', sans-serif";
  c.fillText(`${percent}%`, 180, 176);
  c.fillStyle = '#bdbdbd';
  c.font = "450 17px 'Wanted Sans', sans-serif";
  c.fillText('family.jpg', 180, 206);
}

interface View { turn: Quaternion; height: number; x: number; y: number }

/** Orientation that points the model's +Y along `axis` and keeps twelve o'clock near `top`. */
function facing(axis: [number, number, number], top: [number, number, number] = [0, 1, 0]) {
  const y = new Vector3(...axis).normalize();
  const z = new Vector3(...top).addScaledVector(y, -new Vector3(...top).dot(y)).normalize().negate();
  const x = new Vector3().crossVectors(y, z);
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
}

const smooth = (p: number, from: number, to: number) => {
  const t = Math.min(1, Math.max(0, (p - from) / (to - from)));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

export async function startDeviceScene(section: HTMLElement, modelUrl: string) {
  const pin = section.querySelector<HTMLElement>('.pin')!;
  const canvas = section.querySelector('canvas')!;
  const steps = [...section.querySelectorAll<HTMLElement>('.step')];

  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.4;
  const key = new DirectionalLight('#fff6e4', 2.6);
  key.position.set(-190, 210, 130);
  const rim = new DirectionalLight('#dff5ea', 1.5);
  rim.position.set(170, 60, -190);
  scene.add(key, rim);
  // Shadows cost a second pass over the model, so phones go without.
  if (matchMedia('(min-width: 60.01rem) and (hover: hover)').matches) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = PCFShadowMap;
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -130, right: 130, top: 130, bottom: -130, near: 10, far: 700 });
    key.shadow.normalBias = 0.35;
    key.shadow.radius = 4;
  }
  const camera = new PerspectiveCamera(26, 1, 10, 3000);

  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(modelUrl);
  const device = new Group();
  scene.add(device);

  const parts = Object.keys(SPREAD).map((name) => {
    const model = gltf.scene.getObjectByName(name) as Object3D;
    const holder = new Group();
    holder.add(model);
    model.scale.setScalar(1000);
    device.add(holder);
    const finish = FINISH[name];
    model.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      const material = o.material as MeshStandardMaterial;
      o.castShadow = o.receiveShadow = true;
      if (finish) {
        o.material = new MeshStandardMaterial({ color: finish[0], roughness: finish[1], metalness: finish[2] });
      } else if (material.transparent) {
        material.color = new Color('#04462d');
        material.opacity = 0.96;
        material.roughness = 0.75;
        material.envMapIntensity = 0.3;
      } else if (material.metalness === 1 && Math.abs(material.roughness - 0.4) < 0.01) {
        // Bare pads: gold plated, like the finished board.
        material.color = new Color('#f0b93a');
        material.roughness = 0.28;
      } else if (Math.abs(material.roughness - 0.9) < 0.01) {
        // Part numbers overlap at this scale, so the print stays only a shade lighter than the board.
        material.color = new Color('#1c6146');
        material.envMapIntensity = 0.3;
      } else if (material.metalness === 1 && material.roughness === 1) {
        material.metalness = 0.15;
        material.roughness = 0.5;
      }
    });
    const centre = new Box3().setFromObject(holder).getCenter(new Vector3());
    return { name, holder, centre, spread: SPREAD[name] };
  });

  const tags = [...section.querySelectorAll<HTMLElement>('[data-part]')].map((el) => ({
    el, part: parts.find((p) => p.name === el.dataset.part)!, wide: el.offsetWidth,
  }));

  // The lit screen: a disc just above the panel, facing the way the panel faces (-Y, twelve o'clock at -Z).
  const screen = document.createElement('canvas');
  screen.width = screen.height = 720;
  const ink = screen.getContext('2d')!;
  const picture = new CanvasTexture(screen);
  picture.colorSpace = SRGBColorSpace;
  picture.anisotropy = 8;
  const glass = new Mesh(new CircleGeometry(23.6, 96), new MeshBasicMaterial({ map: picture, toneMapped: false }));
  glass.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(-1, 0, 0), new Vector3(0, 0, -1), new Vector3(0, -1, 0)));
  glass.position.y = -9.2;
  parts.find((p) => p.name === 'display')!.holder.add(glass);
  await document.fonts.load("500 26px 'Wanted Sans'");
  let shownPercent = -1;

  let views: View[] = [];
  let width = 0;
  let height = 0;
  let narrow = false;
  const resize = () => {
    width = pin.clientWidth;
    height = pin.clientHeight;
    const aspect = width / height;
    narrow = aspect < 0.9;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    // Upright, the text sits at the bottom: each pose is centred in, and sized to, the room left above its own text.
    const above = (i: number, wide: number, tall: number) => {
      const room = Math.max(140, steps[i].offsetTop - 12);
      return { height: Math.max(wide / aspect, (tall * height) / room), y: 0.5 - room / 2 / height };
    };
    views = narrow
      ? [
          { turn: facing([-0.42, -0.2, -1]), ...above(0, 82, 78), x: 0 },
          { turn: facing([0.12, 1, 0.42], [0, 0.4, -1]), ...above(1, 134, 206), x: -0.17 },
          { turn: facing([-0.22, 0.42, 1]), ...above(2, 62, 66), x: 0 },
        ]
      : [
          { turn: facing([-0.5, -0.2, -1]), height: Math.max(98, 150 / aspect), x: 0.2, y: 0 },
          { turn: facing([1, 0.1, 0.62]), height: Math.max(116, 222 / aspect), x: 0.035, y: -0.055 },
          { turn: facing([-0.3, 0.36, 1]), height: Math.max(64, 104 / aspect), x: 0.19, y: -0.025 },
        ];
    wake();
  };

  let target = 0;
  let arrive = 0;
  let progress = -1;
  let yaw = 0;
  let yawTarget = 0;
  let dragX: number | null = null;
  let held = 0;
  let frame = 0;
  let last = 0;
  let visible = true;

  const readScroll = () => {
    const box = section.getBoundingClientRect();
    target = Math.min(1, Math.max(0, -box.top / (box.height - pin.clientHeight)));
    arrive = Math.min(1, Math.max(0, 1 - box.top / innerHeight));
    wake();
  };

  const world = new Vector3();
  const sideways = new Vector3();
  const spin = new Quaternion();
  const up = new Vector3(0, 1, 0);

  const draw = () => {
    const open = smooth(progress, 0.05, 0.36);
    const leave = smooth(progress, 0.54, 0.72);
    const close = smooth(progress, 0.54, 0.8);
    const [a, b, c] = views;
    const mix = (k: 'height' | 'x' | 'y') => a[k] + (b[k] - a[k]) * open + (c[k] - b[k]) * close;

    device.quaternion.slerpQuaternions(a.turn, b.turn, open).slerp(c.turn, close);
    device.quaternion.premultiply(spin.setFromAxisAngle(up, yaw - (1 - arrive) * 1.1));
    const percent = Math.round(Math.min(100, Math.max(0, (arrive - 0.35) * 110 + progress * 420)));
    if (percent !== shownPercent) {
      shownPercent = percent;
      drawReceiving(ink, percent);
      picture.needsUpdate = true;
    }
    const viewHeight = mix('height');
    camera.position.z = viewHeight / 2 / Math.tan((camera.fov * Math.PI) / 360);
    device.position.set(mix('x') * viewHeight * camera.aspect, mix('y') * viewHeight, 0);

    // The parts leave across the screen, whatever way the device is turned.
    sideways.set(narrow ? 0 : 1, narrow ? 1 : 0, 0).applyQuaternion(spin.copy(device.quaternion).invert());
    const exit = leave * viewHeight * Math.max(camera.aspect, 1) * 1.5;
    for (const part of parts) {
      const stays = part.spread === 0;
      part.holder.visible = stays || leave < 0.999;
      part.holder.position.set(0, part.spread * open, 0);
      if (!stays) part.holder.position.addScaledVector(sideways, Math.sign(part.spread) * exit);
    }
    renderer.render(scene, camera);

    const shown = smooth(progress, 0.3, 0.37) * (1 - smooth(progress, 0.52, 0.56)) * (Math.abs(yaw) < 0.5 ? 1 : 0);
    let lastRight = -Infinity;
    let low = false;
    for (const { el, part, wide } of tags) {
      world.copy(part.centre).setX(0).setZ(0);
      part.holder.localToWorld(world);
      if (narrow) world.x += 34;
      else world.y -= 33.5;
      world.project(camera);
      const x = ((world.x + 1) / 2) * width;
      const y = ((1 - world.y) / 2) * height;
      // Neighbours that would touch take turns on a second line, with a longer lead.
      low = !narrow && !low && x - wide / 2 < lastRight + 14;
      lastRight = x + wide / 2;
      el.style.setProperty('--lead', low ? '3.75rem' : '2rem');
      el.style.opacity = String(shown);
      el.style.transform = narrow
        ? `translate(${x + 34}px, ${y}px) translate(0, -50%)`
        : `translate(${x}px, ${y + (low ? 66 : 38)}px) translate(-50%, 0)`;
    }
    const ranges = [[-1, 0.1], [0.25, 0.52], [0.68, 2]];
    steps.forEach((step, i) => {
      const [from, to] = ranges[i];
      const on = smooth(progress, from - 0.07, from) * (1 - smooth(progress, to, to + 0.07));
      step.style.opacity = String(on);
      step.style.transform = `translateY(${(1 - on) * 14}px)`;
    });
  };

  const tick = (time: number) => {
    const dt = Math.min(0.05, (time - last) / 1000 || 0.016);
    last = time;
    const ease = 1 - Math.exp(-dt * 9);
    if (progress < 0) progress = target;
    progress += (target - progress) * ease;
    if (dragX === null && time > held) yawTarget *= Math.exp(-dt * 1.6);
    yaw += (yawTarget - yaw) * (1 - Math.exp(-dt * 14));
    draw();
    const moving = Math.abs(target - progress) > 0.0003 || Math.abs(yaw) > 0.001 || dragX !== null || time < held;
    frame = moving && visible ? requestAnimationFrame(tick) : 0;
  };
  function wake() {
    if (frame || !visible || !views.length) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }

  canvas.addEventListener('pointerdown', (e) => {
    dragX = e.clientX;
    yawTarget = yaw %= Math.PI * 2;
    canvas.setPointerCapture(e.pointerId);
    wake();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (dragX === null) return;
    yawTarget += ((e.clientX - dragX) / Math.min(width, 900)) * Math.PI * 1.6;
    dragX = e.clientX;
  });
  const release = () => (dragX = null);
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  section.querySelectorAll<HTMLButtonElement>('[data-turn]').forEach((button) => button.addEventListener('click', () => {
    yawTarget = Math.round(yawTarget / (Math.PI / 3) + Number(button.dataset.turn)) * (Math.PI / 3);
    held = performance.now() + 4000;
    wake();
  }));

  addEventListener('scroll', readScroll, { passive: true });
  new ResizeObserver(resize).observe(pin);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) readScroll();
  }).observe(section);
  canvas.addEventListener('webglcontextlost', () => section.classList.remove('is-3d', 'is-ready'));

  resize();
  readScroll();
  // The poster only matches the first pose, so it must not fade through any later one.
  if (target > 0.05) section.querySelector<HTMLElement>('.poster')!.style.display = 'none';
  section.classList.add('is-ready');
}

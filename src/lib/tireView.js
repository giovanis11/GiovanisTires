import {
  AmbientLight, BufferGeometry, CanvasTexture, CatmullRomCurve3, DirectionalLight, DoubleSide,
  ExtrudeGeometry, Float32BufferAttribute, Group, LatheGeometry, Mesh,
  MeshStandardMaterial, OrthographicCamera, Scene, Shape, TorusGeometry,
  TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";

const fullTurn = Math.PI * 2;

function treadGeometry() {
  const repeats = 68;
  const pitch = fullTurn / repeats;
  const positions = [];
  // Build one pitch of tread, curving each bevelled rubber block around the casing.
  for (const side of [-1, 1]) {
    const ribs = [
      [[0.003, 0], [.067, .28], [.067, .82], [.003, .89]],
      [[.084, .2], [.181, .66], [.181, 1.47], [.084, 1.04]],
      [[.2, .65], [.25, .75], [.302, 1.1], [.302, 1.91], [.247, 1.54], [.2, 1.46]],
    ];
    for (const rib of ribs) {
      const shape = new Shape(rib.map(([x, y]) => new Vector2(side * x, y * pitch)));
      const block = new ExtrudeGeometry(shape, {
        depth: .023, bevelSize: .002, bevelThickness: .003, bevelSegments: 2,
      });
      const vertices = block.attributes.position;
      for (let i = 0; i < vertices.count; i++) {
        const across = vertices.getX(i);
        const angle = vertices.getY(i);
        const shoulder = Math.max(0, Math.abs(across) - .24);
        const radius = .974 + vertices.getZ(i) - .09 * across ** 2 - 7 * shoulder ** 2;
        positions.push(radius * Math.sin(angle), radius * Math.cos(angle), across);
      }
      block.dispose();
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return { geometry, repeats, pitch };
}

function sidewallTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 256;
  const context = canvas.getContext("2d");
  context.fillStyle = "#777";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#aaa";
  context.textAlign = "center";
  context.font = "bold 46px Arial";
  for (const offset of [512, 1536]) {
    context.fillText("GIOVANIS", offset, 147);
    context.font = "bold 22px Arial";
    context.fillText("RADIAL   •   TUBELESS", offset + 490, 140);
    context.font = "bold 46px Arial";
  }
  const texture = new CanvasTexture(canvas);
  texture.anisotropy = 4;
  return texture;
}

function buildTire() {
  const wheel = new Group();
  const rubber = new MeshStandardMaterial({ color: 0x34363a, roughness: .69, side: DoubleSide });
  const grooves = new MeshStandardMaterial({ color: 0x111215, roughness: .94, side: DoubleSide });
  const relief = sidewallTexture();
  const wall = new MeshStandardMaterial({
    color: 0x292b2e, roughness: .68, bumpMap: relief, bumpScale: .004, side: DoubleSide,
  });
  function surface(profile, material) {
    const geometry = new LatheGeometry(profile.map(([r, z]) => new Vector2(r, z)), 160);
    const mesh = new Mesh(geometry, material);
    mesh.rotation.x = Math.PI / 2;
    wheel.add(mesh);
  }
  surface([[.942,-.303],[.967,-.23],[.973,0],[.967,.23],[.942,.303]], grooves);
  surface([[.61,.305],[.615,.27],[.65,.257],[.82,.285],[.89,.25],[.92,.17],
    [.92,-.17],[.89,-.25],[.82,-.285],[.65,-.257],[.615,-.27],[.61,-.305]], grooves);
  for (const sign of [-1, 1]) {
    const profile = [[.61,.305],[.618,.32],[.648,.323],[.68,.321],[.72,.335],
      [.77,.343],[.82,.346],[.868,.342],[.91,.331],[.942,.313],[.957,.287]];
    surface(profile.map(([r,z]) => [r,z*sign]), wall);
    for (const [radius, depth, width] of [[.633,.322,.007],[.665,.322,.003],[.89,.337,.003],[.905,.333,.002]]) {
      const bead = new Mesh(new TorusGeometry(radius, width, 8, 144), rubber);
      bead.position.z = sign * depth;
      wheel.add(bead);
    }
  }
  const { geometry, repeats, pitch } = treadGeometry();
  for (let i = 0; i < repeats; i++) {
    const segment = new Mesh(geometry, rubber);
    segment.rotation.z = pitch * i;
    wheel.add(segment);
  }
  return wheel;
}

// A banked sweep of parallel grooves passes behind the wheel. The narrow
// illuminated sections follow the same 3D curves as the graphite rails.
function buildTrack(compact) {
  const track = new Group();
  const graphite = new MeshStandardMaterial({
    color: 0x25272c, roughness: .55, metalness: .36,
  });
  const red = new MeshStandardMaterial({
    color: 0x7d121d, emissive: 0x811121, roughness: .36,
  });
  const runners = [];
  const count = compact ? 7 : 13;
  for (let i = 0; i < count; i++) {
    const offset = (i / (count - 1) - .5) * .85;
    const curve = new CatmullRomCurve3([
      new Vector3(-2.6, -.32 + offset, -2.2),
      new Vector3(-1.45, -.74 + offset * .62, -1.6),
      new Vector3(-.4, -.73 + offset * .42, -1.8),
      new Vector3(.68, -.18 + offset * .85, -2.1),
      new Vector3(1.48, .8 + offset, -1.7),
      new Vector3(2.6, 1.06 + offset * .4, -1.6),
    ]);
    const rail = new TubeGeometry(curve, 100, .011, 6, false);
    track.add(new Mesh(rail, graphite));
    if (i === 1 || i === count - 2) {
      const strip = new TubeGeometry(curve, 160, .014, 6, false);
      track.add(new Mesh(strip, red));
      runners.push(strip);
    }
  }
  function advance(seconds) {
    track.rotation.z = .06 * Math.sin(seconds * .45);
    track.position.y = .065 * Math.sin(seconds * .62);
    runners.forEach((strip, index) => {
      const progress = (seconds / (index ? 8 : 6) + index * .54) % 1;
      const start = Math.floor(progress * 190) - 30;
      const end = Math.min(160, start + 30);
      const first = Math.max(0, start);
      // Each tube segment has six faces of two triangles each.
      strip.setDrawRange(first * 36, (end - first) * 36);
    });
  }
  return { track, advance };
}

export function mountTire(element) {
  const canvas = element.querySelector("canvas");
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new Scene();
  const camera = new OrthographicCamera(-2.32, 2.32, 1.45, -1.45, .1, 10);
  camera.position.z = 5;
  const tire = buildTire();
  const { track, advance } = buildTrack(window.matchMedia("(max-width: 780px)").matches);
  scene.add(track, tire, new AmbientLight(0xffffff, .42));
  function light(color, strength, x, y, z) {
    const lamp = new DirectionalLight(color, strength);
    lamp.position.set(x, y, z);
    scene.add(lamp);
  }
  light(0xe4eeff, 5.3, -3, 5, 2);
  light(0xffffff, 3.2, 3, 2, -3);
  light(0xf3313d, 3.5, 4, -.4, -2);
  light(0xced4dc, .85, 1, -3, 3);

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  let previousTime = null;
  let visible = false;
  let elapsed = 2;

  function paint(time) {
    frame = 0;
    if (!visible || document.hidden) return;
    if (previousTime !== null && !reduced.matches) {
      elapsed += Math.min(time - previousTime, 100) / 1000;
    }
    previousTime = time;
    tire.rotation.set(.16, -.78, elapsed * fullTurn / 12, "YXZ");
    advance(elapsed);
    renderer.render(scene, camera);
    element.classList.add("tire-ready");
    if (!reduced.matches) frame = requestAnimationFrame(paint);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    previousTime = null;
    if (visible && !document.hidden) frame = requestAnimationFrame(paint);
  }

  const sizing = new ResizeObserver(() => {
    const scale = Math.min(devicePixelRatio, 1.65, 1600 / canvas.clientWidth);
    if (canvas.clientWidth) {
      renderer.setSize(Math.round(canvas.clientWidth * scale), Math.round(canvas.clientHeight * scale), false);
    }
    refresh();
  });
  sizing.observe(element);
  const viewport = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  });
  viewport.observe(canvas);
  const events = new AbortController();
  const options = { signal: events.signal };
  document.addEventListener("visibilitychange", refresh, options);
  reduced.addEventListener("change", refresh, options);
  return () => {
    events.abort();
    sizing.disconnect();
    viewport.disconnect();
    cancelAnimationFrame(frame);
    const resources = new Set();
    scene.traverse(({ geometry, material }) => {
      if (geometry) resources.add(geometry);
      if (material) resources.add(material);
      if (material?.bumpMap) resources.add(material.bumpMap);
    });
    resources.forEach((resource) => resource.dispose());
    renderer.dispose();
  };
}

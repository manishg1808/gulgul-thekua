/* RANGE SCENE â the live jar in the four pack cards (Palmo-style).
 *
 * One transparent canvas lies over the card grid and the same jar is drawn once per card
 * through a scissored viewport, so four turning jars cost one model and one context.
 * Rest shows the label; hover rolls it once right round and tips it toward the pointer;
 * a tap does the same roll; a panel opening lifts it clear.
 *
 * Mounted by hero-3d.js after the story scene. Waits for that scene's copy of the file so
 * the GLB is a cache hit, and sets html.ttc-range3d on the first frame so the stills in the
 * cards fade under it.
 */
import { dressJar } from './jar-dress.js';

export async function mountRange(root, config, info, allowed) {
  const [THREE, { GLTFLoader }, { DRACOLoader }, { RoomEnvironment }, { RGBELoader }] = await Promise.all([
    import('./vendor/three.module.min.js'),
    import('./vendor/GLTFLoader.js'),
    import('./vendor/DRACOLoader.js'),
    import('./vendor/RoomEnvironment.js'),
    import('./vendor/RGBELoader.js'),
  ]);
  if (!allowed()) return () => {};

  const gsap = window.gsap;
  const lite = info.tier === 'lite';
  const grid = root.querySelector('[data-packs]');
  const medias = [...root.querySelectorAll('[data-pack-media]')];
  if (!grid || !medias.length) return () => {};

  const canvas = document.createElement('canvas');
  canvas.className = 'ttc-range__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  grid.append(canvas);

  const events = new AbortController();
  const { signal } = events;
  let disposed = false, frame = 0, inView = false, shown = false, observer, resizeObserver;

  /* ---------- Renderer, environment, lights ---------- */

  const dpr = Math.min(devicePixelRatio, lite ? 1.25 : 1.75);
  // preserveDrawingBuffer: cards are redrawn one at a time, so the others must survive the present.
  const renderer = new THREE.WebGLRenderer({
    canvas, alpha: true, premultipliedAlpha: true, antialias: true,
    preserveDrawingBuffer: true, powerPreference: 'high-performance',
  });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = .9;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(22, 1, .01, 4);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  let env = pmrem.fromScene(room, .04);
  room.dispose();
  scene.environment = env.texture;
  scene.environmentIntensity = .32;

  new RGBELoader().loadAsync(config.models + 'env/' + (lite ? 'studio_small_09_256.hdr' : 'studio_small_09_512.hdr'))
    .then(tex => {
      if (disposed) { tex.dispose(); return; }
      const e = pmrem.fromEquirectangular(tex);
      tex.dispose();
      env.dispose();
      env = e;
      scene.environment = e.texture;
      scene.environmentIntensity = .25;
      scene.environmentRotation.set(0, 2.4, 0);
      requestRender();
    })
    .catch(() => {})
    .finally(() => pmrem.dispose());

  // The story's rig, minus shadows: the tints are flat, so a contact shadow would only muddy them.
  const key = new THREE.DirectionalLight('#ffd7a0', 3.6);
  key.position.set(-.45, .3, .25);
  scene.add(key);
  const fill = new THREE.DirectionalLight('#fff2d9', .3);
  fill.position.set(.3, .15, .3);
  scene.add(fill);

  const pivot = new THREE.Group();
  scene.add(pivot);

  const draco = new DRACOLoader();
  draco.setDecoderPath(config.models + 'draco/');
  draco.setDecoderConfig({ type: 'wasm' });
  draco.setWorkerLimit(1);
  const loader = new GLTFLoader().setDRACOLoader(draco);

  /* ---------- Per-card state ---------- */

  const REST = -.35;
  const TAU = Math.PI * 2;
  // Cards start turned away and a touch small; they settle into the rest pose one after another as the row scrolls in.
  const cards = medias.map((el, i) => ({
    el, card: el.closest('[data-pack]') || el, i,
    yaw: REST - 1.1, rx: 0, rz: 0, s: .94, x: 0, y: -.012, dirty: true,
  }));
  let allDirty = true;

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    events.abort();
    observer?.disconnect();
    resizeObserver?.disconnect();
    gsap.killTweensOf(cards);
    document.documentElement.classList.remove('ttc-range3d');
    draco.dispose();
    const geometries = new Set(), materials = new Set(), textures = new Set();
    scene.traverse(o => {
      if (o.geometry) geometries.add(o.geometry);
      for (const m of (Array.isArray(o.material) ? o.material : [o.material])) {
        if (!m) continue;
        materials.add(m);
        for (const v of Object.values(m)) if (v?.isTexture) textures.add(v);
      }
    });
    geometries.forEach(g => g.dispose());
    textures.forEach(t => t.dispose());
    materials.forEach(m => m.dispose());
    env.dispose();
    renderer.dispose();
    canvas.remove();
    info.mode = 'static';
  }

  // Only cards whose pose changed are redrawn (their scissor rect alone is cleared); a hover costs one jar, not four.
  function requestRender(c) {
    if (c) c.dirty = true; else allDirty = true;
    if (!frame && !disposed && inView) frame = requestAnimationFrame(render);
  }

  /* ---------- The jar ---------- */

  // Wait for the story's copy of the same file so this request is a cache hit, not a second download.
  await (window.ttcHeroStatus?.whenJar || Promise.resolve());
  if (disposed || !allowed()) { dispose(); return dispose; }

  let jar, height = .15;
  try {
    jar = (await loader.loadAsync(config.models + (lite ? 'jar_lite.glb' : 'jar_final.glb') + (config.v || ''))).scene;
    if (disposed) { dispose(); return dispose; }
    dressJar(THREE, jar);
    // the packed pieces wear the photograph: mostly emissive, un-tonemapped (see hero-scene prelit)
    jar.traverse(o => {
      if (!o.isMesh && !o.isInstancedMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
        if (!/jar_food/.test(m.name) || !m.map) return;
        m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = .58; m.color.setScalar(.28); m.toneMapped = false; m.needsUpdate = true;
      });
    });
    jar.traverse(o => {
      if (!o.isMesh) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
        if (m.map) m.map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      });
    });
    const box = new THREE.Box3().setFromObject(jar, true);
    const c = box.getCenter(new THREE.Vector3());
    height = box.max.y - box.min.y;
    jar.position.set(-c.x, -c.y, -c.z);
    pivot.add(jar);
  } catch (error) {
    dispose();
    throw error;
  }

  // The jar fills 80% of the card's height whatever the card measures; the camera sits a little above centre.
  const dist = (height / 2) / Math.tan(THREE.MathUtils.degToRad(11)) / .80;
  camera.position.set(0, height * .06, dist);
  camera.lookAt(0, 0, 0);

  /* ---------- Rendering ---------- */

  function pose(c) {
    pivot.rotation.set(c.rx, c.yaw, c.rz, 'YXZ');
    pivot.position.set(c.x, c.y, 0);
    pivot.scale.setScalar(c.s);
  }

  function render() {
    frame = 0;
    if (disposed || !inView) return;

    const W = grid.scrollWidth, H = grid.scrollHeight;
    if (Math.round(W * dpr) !== canvas.width || Math.round(H * dpr) !== canvas.height) {
      renderer.setSize(W, H, false);
      canvas.style.width = W + 'px';
      canvas.style.height = H + 'px';
      allDirty = true;
    }

    const gr = grid.getBoundingClientRect();
    const gx = gr.left - grid.scrollLeft, gy = gr.top - grid.scrollTop;
    if (allDirty) { renderer.setScissorTest(false); renderer.clear(); }
    renderer.setScissorTest(true);

    for (const c of cards) {
      if (!allDirty && !c.dirty) continue;
      c.dirty = false;
      const r = c.el.getBoundingClientRect();
      const x = r.left - gx, y = H - (r.top - gy) - r.height;
      if (r.width < 2 || r.height < 2) continue;
      renderer.setViewport(x, y, r.width, r.height);
      renderer.setScissor(x, y, r.width, r.height);
      if (!allDirty) renderer.clear();
      camera.aspect = r.width / r.height;
      camera.updateProjectionMatrix();
      pose(c);
      renderer.render(scene, camera);
    }

    allDirty = false;
    renderer.setScissorTest(false);
    if (!shown) {
      shown = true;
      document.documentElement.classList.add('ttc-range3d');
      info.mode = '3d';
    }
  }

  /* ---------- Interaction ---------- */

  // Turns always resolve to the nearest equivalent of the target so a spin never unwinds on the way home.
  const near = (c, t) => t + TAU * Math.round((c.yaw - t) / TAU);
  const tween = (c, vars, duration, ease) =>
    gsap.to(c, { ...vars, duration, ease, overwrite: 'auto', onUpdate: () => requestRender(c) });
  const fine = matchMedia('(pointer: fine)').matches;

  cards.forEach(c => {
    const { el, card } = c;
    const mark = () => requestRender(c);
    const tx = gsap.quickTo(c, 'rx', { duration: .8, ease: 'power3.out', onUpdate: mark });
    const tz = gsap.quickTo(c, 'rz', { duration: .8, ease: 'power3.out', onUpdate: mark });
    const open = () => card.classList.contains('is-open');
    // One full roll that lands back on the label, 5% bigger unless the panel has it small; the tilt follows the pointer.
    const roll = () => tween(c, { yaw: near(c, REST) + TAU, s: open() ? .8 : 1.05 }, 1.5, 'power2.out');

    if (fine) {
      card.addEventListener('pointerenter', roll, { signal });
      card.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - .5;
        const py = (e.clientY - r.top) / r.height - .5;
        tx(py * .14);
        tz(-px * .09);
      }, { signal });
      card.addEventListener('pointerleave', () => {
        gsap.to(c, { s: open() ? .8 : 1, duration: 1, ease: 'power3.out', onUpdate: mark });
        tx(0);
        tz(0);
      }, { signal });
    }

    // A tap is the same full roll.
    el.addEventListener('click', e => {
      if (e.target.closest('[data-pack-panel]')) return;
      roll();
    }, { signal });
  });

  // The panel covers the lower part of the card; the jar lifts and shrinks so the lid still shows above it.
  root.addEventListener('ttc:pack', e => {
    const c = cards[e.detail.index];
    if (c) tween(c, { y: e.detail.open ? .02 : 0, s: e.detail.open ? .8 : 1 }, .6, 'power3.out');
  }, { signal });

  /* ---------- Visibility and size ---------- */

  let arrived = false;
  observer = new IntersectionObserver(entries => {
    inView = entries.some(e => e.isIntersecting);
    if (!inView) return;
    if (!arrived) {
      arrived = true;
      cards.forEach((c, i) => gsap.to(c, {
        yaw: REST, s: 1, y: 0, duration: 1.4, delay: i * .12, ease: 'power3.out', onUpdate: () => requestRender(c),
      }));
    }
    requestRender();
  }, { rootMargin: '80px 0px' });
  observer.observe(grid);

  resizeObserver = new ResizeObserver(() => requestRender());
  resizeObserver.observe(grid);
  addEventListener('resize', () => requestRender(), { signal });

  Object.defineProperty(info, 'debug', {
    value: {
      cards,
      requestRender,
      // Harness only: one card at the rest pose at a given size, for the still the cards show without WebGL.
      snapshot(w, h) {
        renderer.setSize(w, h, false);
        renderer.setScissorTest(false);
        renderer.clear();
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        pose({ yaw: REST, rx: 0, rz: 0, s: 1, x: 0, y: 0 });
        renderer.render(scene, camera);
        const url = canvas.toDataURL('image/png');
        canvas.width = 0;
        renderer.setSize(1, 1, false);
        requestRender();
        return url;
      },
    },
    enumerable: false, configurable: true,
  });

  return dispose;
}


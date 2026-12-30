/* JAR LIVE â the phones' jar as the real 3D model (home-v2.js loads this once the jar section is near, on phones that
 * pass its checks; the rest keep the 48 pre-rendered frames).
 *
 * Same scene as the desktop range cards and as the frames were rendered with (render_jar_spin.mjs): AgX, the studio
 * HDR, the warm key and fill, jar-dress's plastic, the packed pieces wearing their photograph, and the same camera, so
 * the jar fills 92% of a 600 x 786 frame. That framing is what home-v2.js lands on the first shop card's jar with.
 *
 * Nothing runs on its own: render(angle) draws one frame into an offscreen canvas when the page asks (scroll, drag,
 * flight), and the caller copies it where it is shown. No render loop, so an idle jar costs nothing.
 */
import { dressJar } from './jar-dress.js';

export async function mountJarLive(config) {
  const [THREE, { GLTFLoader }, { DRACOLoader }, { RGBELoader }] = await Promise.all([
    import('./vendor/three.module.min.js'),
    import('./vendor/GLTFLoader.js'),
    import('./vendor/DRACOLoader.js'),
    import('./vendor/RGBELoader.js'),
  ]);

  // Drawn at 720 x 943: enough for the jar at its largest on a 3x phone, small enough for any GPU.
  const W = 720, H = Math.round(720 * 786 / 600);
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, premultipliedAlpha: false, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(1);
  renderer.setSize(W, H, false);
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.toneMappingExposure = .9;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(22, W / H, .01, 4);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const hdr = await new RGBELoader().loadAsync(config.models + 'env/studio_small_09_256.hdr');
  scene.environment = pmrem.fromEquirectangular(hdr).texture;
  hdr.dispose(); pmrem.dispose();
  scene.environmentIntensity = .25;
  scene.environmentRotation.set(0, 2.4, 0);
  const key = new THREE.DirectionalLight('#ffd7a0', 3.6); key.position.set(-.45, .3, .25); scene.add(key);
  const fill = new THREE.DirectionalLight('#fff2d9', .3); fill.position.set(.3, .15, .3); scene.add(fill);

  const draco = new DRACOLoader();
  draco.setDecoderPath(config.models + 'draco/');
  draco.setDecoderConfig({ type: 'wasm' });
  draco.setWorkerLimit(1);
  const jar = (await new GLTFLoader().setDRACOLoader(draco).loadAsync(config.models + 'jar_lite.glb' + (config.v || ''))).scene;
  draco.dispose();
  dressJar(THREE, jar);
  jar.traverse(o => {
    if (!o.isMesh && !o.isInstancedMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
      if (m.map) m.map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
      if (!/jar_food/.test(m.name) || !m.map) return;
      m.emissive.set(0xffffff); m.emissiveMap = m.map; m.emissiveIntensity = .58; m.color.setScalar(.28); m.toneMapped = false; m.needsUpdate = true;
    });
  });
  const box = new THREE.Box3().setFromObject(jar, true);
  const c = box.getCenter(new THREE.Vector3());
  const h = box.max.y - box.min.y;
  jar.position.set(-c.x, -c.y, -c.z);
  const pivot = new THREE.Group();
  pivot.add(jar);
  scene.add(pivot);
  camera.position.set(0, h * .06, (h / 2) / Math.tan(THREE.MathUtils.degToRad(11)) / .92);
  camera.lookAt(0, 0, 0);

  // Compile everything now, so the first turn the reader sees is not the one that stalls.
  renderer.compile(scene, camera);

  return {
    canvas,
    render(angle) { pivot.rotation.set(0, angle, 0); renderer.render(scene, camera); },
  };
}


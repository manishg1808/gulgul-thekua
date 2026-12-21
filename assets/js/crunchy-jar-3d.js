import * as THREE from './vendor/three.module.min.js';

(function () {
  'use strict';

  var host = document.querySelector('[data-mid-dabba]');
  if (!host) return;

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;

  var state = window.ttcMidJarState = window.ttcMidJarState || {
    spinY: 0,
    lidOpen: 0,
    thekuaY: 1.45,
    thekuaOpacity: 0,
    thekuaRotZ: -0.18,
    thekuaScale: 1,
    squash: 1
  };

  var canvas = document.createElement('canvas');
  canvas.className = 'ttc-midjar__canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);

  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
  } catch (e) {
    canvas.remove();
    return;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  var scene = new THREE.Scene();

  var camera = new THREE.PerspectiveCamera(31, 589 / 840, 0.1, 30);
  camera.position.set(0, 0.72, 7.1);
  camera.lookAt(0, 0.50, 0);

  // Studio 3-point lighting for warm plastic & golden thekua realism
  var hemi = new THREE.HemisphereLight(0xfff7ea, 0x5c3719, 1.35);
  scene.add(hemi);

  var keyLight = new THREE.DirectionalLight(0xfff4e0, 1.9);
  keyLight.position.set(3.2, 4.8, 5.2);
  scene.add(keyLight);

  var fillLight = new THREE.DirectionalLight(0xffe6c7, 0.75);
  fillLight.position.set(-4.0, 1.5, 3.0);
  scene.add(fillLight);

  var rimLight = new THREE.DirectionalLight(0xffd28e, 0.9);
  rimLight.position.set(0.0, 2.5, -4.5);
  scene.add(rimLight);

  var loader = new THREE.TextureLoader();

  var wrapTex = loader.load('assets/img/crunchy-jar-wrap.png');
  wrapTex.colorSpace = THREE.SRGBColorSpace;
  wrapTex.wrapS = THREE.RepeatWrapping;
  wrapTex.anisotropy = 4;

  var thekuaTex = loader.load('assets/img/thekua-from-plate.png');
  thekuaTex.colorSpace = THREE.SRGBColorSpace;

  // Root bottle group: rotates 360deg smoothly around Y axis
  var bottleGroup = new THREE.Group();
  bottleGroup.position.y = -0.15;
  scene.add(bottleGroup);

  // Outer jar body cylinder (Front panel centered at +Z when spinY = 0)
  var bodyGeo = new THREE.CylinderGeometry(0.96, 0.91, 2.08, 64, 1, true);
  // Shift UV so panel 0 (0..0.25) faces directly toward +Z camera
  bodyGeo.rotateY(-Math.PI * 0.25);
  var bodyMat = new THREE.MeshStandardMaterial({
    map: wrapTex,
    roughness: 0.24,
    metalness: 0.04,
    side: THREE.FrontSide
  });
  var bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bottleGroup.add(bodyMesh);

  // Dark inner cylinder wall so open top looks hollow & deep
  var innerGeo = new THREE.CylinderGeometry(0.94, 0.89, 2.06, 48, 1, true);
  var innerMat = new THREE.MeshStandardMaterial({
    color: 0x4b2407,
    roughness: 0.85,
    side: THREE.BackSide
  });
  var innerMesh = new THREE.Mesh(innerGeo, innerMat);
  bottleGroup.add(innerMesh);

  // Jar bottom cap
  var bottomGeo = new THREE.CircleGeometry(0.91, 48);
  bottomGeo.rotateX(Math.PI / 2);
  var bottomMat = new THREE.MeshStandardMaterial({ color: 0x8a4814, roughness: 0.6, side: THREE.DoubleSide });
  var bottomMesh = new THREE.Mesh(bottomGeo, bottomMat);
  bottomMesh.position.y = -1.03;
  bottleGroup.add(bottomMesh);

  // Subtle plastic rim ring at top opening
  var rimGeo = new THREE.TorusGeometry(0.955, 0.025, 16, 64);
  rimGeo.rotateX(Math.PI / 2);
  var rimMat = new THREE.MeshStandardMaterial({ color: 0xead8be, roughness: 0.2, metalness: 0.1 });
  var rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.y = 1.04;
  bottleGroup.add(rimMesh);

  // 3D Thekua disc inside jar mouth (naturally occluded by front jar wall when it drops inside)
  var thekuaGeo = new THREE.PlaneGeometry(0.96, 0.98);
  var thekuaMat = new THREE.MeshStandardMaterial({
    map: thekuaTex,
    transparent: true,
    alphaTest: 0.05,
    roughness: 0.55,
    side: THREE.DoubleSide
  });
  var thekuaMesh = new THREE.Mesh(thekuaGeo, thekuaMat);
  thekuaMesh.position.set(0, 1.45, 0.05);
  scene.add(thekuaMesh);

  // Mark host so CSS hides 2D fallback layers cleanly
  host.classList.add('is-3d-ready');

  function resize() {
    var w = canvas.clientWidth || Math.round((host.clientWidth || 260) * 1.48);
    var h = canvas.clientHeight || Math.round((host.clientHeight || 370) * 1.54);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener('resize', resize);
  if ('ResizeObserver' in window) {
    new ResizeObserver(resize).observe(host);
  }

  var isVisible = true;
  var catSec = document.querySelector('[data-cat-sec]');
  if (catSec && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      isVisible = entries[0].isIntersecting;
    }, { rootMargin: '200px 0px' });
    io.observe(catSec);
  }

  function render() {
    requestAnimationFrame(render);
    if (!isVisible) return;

    // Spin whole open jar bottle smoothly 360deg
    bottleGroup.rotation.y = state.spinY;
    bottleGroup.scale.set(1 / Math.sqrt(state.squash || 1), state.squash || 1, 1 / Math.sqrt(state.squash || 1));

    // Position thekua inside/above jar opening
    thekuaMesh.position.y = state.thekuaY;
    thekuaMesh.rotation.z = state.thekuaRotZ;
    thekuaMesh.scale.setScalar(state.thekuaScale || 1);
    thekuaMat.opacity = state.thekuaOpacity;
    thekuaMesh.visible = state.thekuaOpacity > 0.01;

    renderer.render(scene, camera);
  }
  render();
})();

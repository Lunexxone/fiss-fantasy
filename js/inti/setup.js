'use strict';

// === 1. Setup Three.js & Kamera Isometrik ===
const canvas = document.getElementById('game-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMappingExposure = 1.0; // warna dipakai apa adanya (tanpa koreksi sRGB yang membuat pucat)

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8cc9e8);
scene.fog = new THREE.Fog(0x8cc9e8, 46, 112);

const aspect = window.innerWidth / window.innerHeight;
let baseFrustum = 16.5;
let currentFrustum = baseFrustum;
let targetFrustum = baseFrustum;
const camera = new THREE.OrthographicCamera(
  (-currentFrustum * aspect) / 2,
  (currentFrustum * aspect) / 2,
  currentFrustum / 2,
  -currentFrustum / 2,
  0.5,
  210
);

const CAM_OFFSET = new THREE.Vector3(24, 24, 24);
const camTarget = new THREE.Vector3(0, 0, 8);
const camFocusOverride = { active: false, pos: new THREE.Vector3(), zoom: 11.5 };
let shakePower = 0;

function updateCameraFrustum(frustum) {
  const a = window.innerWidth / window.innerHeight;
  camera.left = (-frustum * a) / 2;
  camera.right = (frustum * a) / 2;
  camera.top = frustum / 2;
  camera.bottom = -frustum / 2;
  camera.updateProjectionMatrix();
}

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  updateCameraFrustum(currentFrustum);
});

const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const mouseNDC = new THREE.Vector2(0, 0);
const mouseWorld = new THREE.Vector3(0, 0, 0);

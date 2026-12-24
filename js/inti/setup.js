'use strict';

// === 1. Setup Three.js & Kamera Over-the-Shoulder ===
const canvas = document.getElementById('game-canvas');
// Mode hemat untuk HP / perangkat dengan spesifikasi rendah
const LF_HEMAT = window.matchMedia('(pointer: coarse)').matches
  || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LF_HEMAT, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LF_HEMAT ? 1.25 : 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false; // diatur di js/sistem/optimasi.js
renderer.toneMappingExposure = 1.0; // warna dipakai apa adanya (tanpa koreksi sRGB yang membuat pucat)

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8cc9e8);
scene.fog = new THREE.Fog(0x8cc9e8, 46, 112);

// Kamera over-the-shoulder: di belakang bahu kanan Raka
const camera = new THREE.PerspectiveCamera(58, window.innerWidth / window.innerHeight, 0.3, 210);

const CAM = { dist: 4.6, height: 2.9, shoulder: 1.05, lookAhead: 4, lookHeight: 1.35 };
let camYaw = Math.PI; // menghadap utara, sama dengan arah awal Raka
let camDist = CAM.dist;
let camPitch = 0; // tinggi kamera tambahan dari gerakan mouse naik/turun
let camShoulder = CAM.shoulder;
const camTarget = new THREE.Vector3(0, 0, 10.2);
const camFocusOverride = { active: false, pos: new THREE.Vector3(), zoom: 11.5 };
let shakePower = 0;

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
});

const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const mouseWorld = new THREE.Vector3(0, 0, 0); // titik bidik serangan

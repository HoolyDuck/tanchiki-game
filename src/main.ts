import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

const container = document.querySelector<HTMLDivElement>('#app')!;

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87a7c4);

// Top-down-ish strategy camera
const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 500);
camera.position.set(14, 18, 14);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 0, 0);
controls.maxPolarAngle = Math.PI / 2.2;
controls.enableDamping = true;

// Lights
scene.add(new THREE.HemisphereLight(0xffffff, 0x445533, 0.8));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(10, 20, 8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -25;
sun.shadow.camera.right = 25;
sun.shadow.camera.top = 25;
sun.shadow.camera.bottom = -25;
scene.add(sun);

// Ground with a grid for tiles
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(40, 40),
  new THREE.MeshStandardMaterial({ color: 0x5d7a3a }),
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const grid = new THREE.GridHelper(40, 40, 0x334422, 0x334422);
(grid.material as THREE.Material).opacity = 0.35;
(grid.material as THREE.Material).transparent = true;
grid.position.y = 0.01;
scene.add(grid);

// Placeholder tank: hull, turret, barrel
function createTank(color: number): THREE.Group {
  const mat = new THREE.MeshStandardMaterial({ color });
  const tank = new THREE.Group();

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 2.2), mat);
  hull.position.y = 0.35;
  tank.add(hull);

  const turret = new THREE.Group();
  turret.position.y = 0.8;
  const turretBody = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.4, 16), mat);
  turret.add(turretBody);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.4, 8), mat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.z = 0.8;
  turret.add(barrel);
  turret.name = 'turret';
  tank.add(turret);

  tank.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  return tank;
}

const tank = createTank(0x4a6b8a);
scene.add(tank);

const timer = new THREE.Timer();

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', onResize);

// Debug handle for playtests and perf checks (dev builds only).
if (import.meta.env.DEV) {
  (window as unknown as { __tanchiki: unknown }).__tanchiki = { scene, renderer, camera };
}

renderer.setAnimationLoop((time) => {
  timer.update(time);
  const turret = tank.getObjectByName('turret')!;
  turret.rotation.y += timer.getDelta() * 0.6;
  controls.update();
  renderer.render(scene, camera);
});

'use strict';

// NPCs in the world
const npcs = [
  { id: 'bima', name: 'TETUA BIMA', x: 2.8, z: 6.2, mesh: buildNpcVoxel('bima'), talked: false },
  { id: 'raka', name: 'RAKA TUA', x: -2.8, z: 6.4, mesh: buildNpcVoxel('raka'), talked: false },
  { id: 'kira', name: 'KIRA', x: -10.8, z: -2.4, mesh: buildNpcVoxel('kira'), talked: false }
];
npcs.forEach(n => {
  n.mesh.position.set(n.x, 0, n.z);
  n.mesh.rotation.y = n.id === 'bima' ? -0.6 : n.id === 'raka' ? 1.1 : 0.9;
  scene.add(n.mesh);
});

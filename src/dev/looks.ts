import type { Look } from '../render/bake';
export const PREVIEW_LOOKS: Record<string, Look> = {
  hero: { t: 'human', skin: '#d7a98a', hair: '#3a2a22', torso: '#4b3b5c', legs: '#3a3330', boots: '#2b2220', belt: '#6b4a2a', cape: '#5a1f2a', pauldrons: '#8a8f99', gloves: '#4a3a30', weaponR: { kind: 'sword' }, shield: { kind: 'buckler', c: '#7a6a5a' } },
  witch: { t: 'human', skin: '#e0c0b0', hair: '#d8d8e0', hairStyle: 'long', torso: '#2a3550', legs: '#22283a', boots: '#1a1a22', robe: '#2a3550', head: 'hood', headC: '#1e2840', weaponR: { kind: 'staff', glow: '#9fd8ff' } },
  ghoul: { t: 'human', skin: '#8a9a7a', torso: '#3a3a30', legs: '#30302a', boots: '#2a2a22', head: 'skull', bony: true, eyes: '#ff6a3a', eyeGlow: true, weaponR: { kind: 'claw' } },
  wolf: { t: 'beast', rig: 'quad', size: 1, c: '#4a4a52', c2: '#33333a', mane: '#2a2a30', eyes: '#ffd060', eyeGlow: true },
  crow: { t: 'beast', rig: 'bird', size: 1, c: '#2a2630', eyes: '#ff5040', eyeGlow: true },
  golem: { t: 'beast', rig: 'golem', size: 1.2, c: '#6a6258', glow: '#ff9a40', spikes: '#4a443e' },
};

/**
 * Aktionen des Helden je Kategorie. Zeiten in Sekunden, Schaden als Faktor auf den Waffenschaden.
 * Die Zuordnung Geste → Aktion steht in categories.ts. Waffen verändern Tempo, Reichweite und Schaden.
 */
import type { ActionDef } from '../core/types';

const A = (a: ActionDef): ActionDef => a;

export const ACTIONS: Record<string, ActionDef> = Object.fromEntries([
  // ---------------- Klingen ----------------
  A({ id: 'b_tap', anim: 'tap', dur: 0.36, hitAt: [0.5], cancel: 0.62, dmg: 1.15, reach: 1.55, arc: 110, angle: 0, sta: 3, hitstop: 0.05, knock: 0.3 }),
  A({ id: 'b_thrust', anim: 'thrust', dur: 0.48, hitAt: [0.55], cancel: 0.7, dmg: 1.5, reach: 2.0, arc: 50, angle: 0, step: 1.1, sta: 6, hitstop: 0.06, knock: 0.6 }),
  A({ id: 'b_spin', anim: 'spin', dur: 0.6, hitAt: [0.55, 0.78], cancel: 0.8, dmg: 0.85, reach: 1.7, arc: 200, angle: 180, sta: 9, hitstop: 0.05, knock: 0.5 }),
  A({ id: 'b_side_l', anim: 'side_l', dur: 0.44, hitAt: [0.58], cancel: 0.72, dmg: 1.2, reach: 1.7, arc: 130, angle: -80, sta: 5, hitstop: 0.05, knock: 0.5, step: 0.25, stepAngle: -80 }),
  A({ id: 'b_side_r', anim: 'side_r', dur: 0.44, hitAt: [0.58], cancel: 0.72, dmg: 1.2, reach: 1.7, arc: 130, angle: 80, sta: 5, hitstop: 0.05, knock: 0.5, step: 0.25, stepAngle: 80 }),
  A({ id: 'b_heavy', anim: 'heavy', dur: 0.7, hitAt: [0.62], cancel: 0.85, dmg: 2.6, reach: 2.0, arc: 100, angle: 0, step: 0.5, sta: 13, hitstop: 0.12, knock: 1.4, stagger: 0.8, tags: ['heavy'] }),
  A({ id: 'b_parry', anim: 'parry', dur: 0.32, cancel: 0.9, sta: 3, tags: ['parry'] }),
  A({ id: 'b_counter', anim: 'counter', dur: 0.5, hitAt: [0.45], cancel: 0.75, dmg: 1.9, reach: 2.0, arc: 70, angle: 0, step: 0.7, sta: 6, hitstop: 0.1, knock: 1, stagger: 0.5, tags: ['counter'] }),
  A({ id: 'b_step', anim: 'roll', dur: 0.36, cancel: 0.7, step: 1.6, sta: 10, iframes: [0.05, 0.6], tags: ['dodge'] }),
  // Klingen-Kombos
  A({ id: 'b_cross', anim: 'heavy', dur: 0.55, hitAt: [0.45, 0.65], cancel: 0.8, dmg: 1.6, reach: 2.0, arc: 140, angle: 0, step: 0.4, sta: 10, hitstop: 0.1, knock: 1, stagger: 0.6, tags: ['combo'] }),
  A({ id: 'b_whirl', anim: 'spin', dur: 0.8, hitAt: [0.3, 0.5, 0.7, 0.9], cancel: 0.9, dmg: 0.8, reach: 2.1, arc: 360, angle: 0, sta: 14, hitstop: 0.04, knock: 0.8, tags: ['combo'] }),
  A({ id: 'b_rush', anim: 'thrust', dur: 0.5, hitAt: [0.4, 0.6], cancel: 0.75, dmg: 1.4, reach: 2.2, arc: 60, angle: 0, step: 3.2, sta: 12, iframes: [0, 0.5], hitstop: 0.08, knock: 1.2, tags: ['combo'] }),
  A({ id: 'b_execute', anim: 'heavy', dur: 0.8, hitAt: [0.62], cancel: 0.9, dmg: 4, reach: 2.0, arc: 70, angle: 0, step: 0.6, sta: 18, hitstop: 0.18, knock: 2, stagger: 1.2, tags: ['combo', 'heavy'] }),

  // ---------------- Schilde ----------------
  A({ id: 's_bash', anim: 'bash', dur: 0.4, hitAt: [0.45], cancel: 0.7, dmg: 0.6, reach: 1.4, arc: 90, angle: 0, step: 0.4, sta: 7, hitstop: 0.07, knock: 1.4, stagger: 0.5, tags: ['bash'] }),
  A({ id: 's_rush', anim: 'bash', dur: 0.55, hitAt: [0.35, 0.6], cancel: 0.8, dmg: 0.8, reach: 1.5, arc: 100, angle: 0, step: 3, sta: 14, hitstop: 0.08, knock: 2.2, stagger: 0.8, iframes: [0.1, 0.5], tags: ['bash'] }),
  A({ id: 's_sweep_l', anim: 'side_l', dur: 0.42, hitAt: [0.55], cancel: 0.7, dmg: 0.55, reach: 1.5, arc: 140, angle: -80, sta: 7, knock: 1.6, stagger: 0.3, tags: ['bash'] }),
  A({ id: 's_sweep_r', anim: 'side_r', dur: 0.42, hitAt: [0.55], cancel: 0.7, dmg: 0.55, reach: 1.5, arc: 140, angle: 80, sta: 7, knock: 1.6, stagger: 0.3, tags: ['bash'] }),
  A({ id: 's_turn', anim: 'spin', dur: 0.55, hitAt: [0.6], cancel: 0.8, dmg: 0.5, reach: 1.7, arc: 360, angle: 0, sta: 10, knock: 2, stagger: 0.4, tags: ['bash'] }),
  A({ id: 's_slam', anim: 'summon', dur: 0.7, hitAt: [0.68], cancel: 0.85, dmg: 1.2, reach: 3, arc: 360, angle: 0, sta: 16, hitstop: 0.1, knock: 2.5, stagger: 1, tags: ['bash', 'heavy'] }),
  A({ id: 's_bulwark', anim: 'block', dur: 2.2, cancel: 1, sta: 12, tags: ['combo', 'bulwark'] }),

  // ---------------- Runenwaffen ----------------
  A({ id: 'r_tap', anim: 'tap', dur: 0.4, hitAt: [0.5], cancel: 0.65, dmg: 0.95, reach: 1.9, arc: 110, angle: 0, sta: 4, hitstop: 0.05, knock: 0.3, tags: ['rune'] }),
  A({ id: 'r_thrust', anim: 'thrust', dur: 0.5, hitAt: [0.55], cancel: 0.72, dmg: 1.2, reach: 2.4, arc: 45, angle: 0, step: 1, sta: 8, hitstop: 0.06, knock: 0.6, tags: ['rune'] }),
  A({ id: 'r_spin', anim: 'spin', dur: 0.62, hitAt: [0.6], cancel: 0.8, dmg: 1.0, reach: 2.1, arc: 220, angle: 180, sta: 9, knock: 0.7, tags: ['rune'] }),
  A({ id: 'r_side_l', anim: 'side_l', dur: 0.46, hitAt: [0.58], cancel: 0.72, dmg: 1.0, reach: 2.1, arc: 140, angle: -80, sta: 6, knock: 0.6, tags: ['rune'] }),
  A({ id: 'r_side_r', anim: 'side_r', dur: 0.46, hitAt: [0.58], cancel: 0.72, dmg: 1.0, reach: 2.1, arc: 140, angle: 80, sta: 6, knock: 0.6, tags: ['rune'] }),
  A({ id: 'r_bolt', anim: 'cast', dur: 0.45, shootAt: 0.5, cancel: 0.7, dmg: 1.1, mp: 9, proj: { kind: 'rune', speed: 13, r: 0.3, range: 11, pierce: 1 }, tags: ['rune', 'spell'] }),
  A({ id: 'r_fusion', anim: 'heavy', dur: 0.6, hitAt: [0.55], shootAt: 0.6, cancel: 0.85, dmg: 1.2, reach: 2.6, arc: 360, angle: 0, aoe: 2.6, mp: 10, hitstop: 0.14, knock: 1.8, stagger: 0.8, tags: ['rune', 'fusion'] }),
  A({ id: 'r_enchant', anim: 'selfcast', dur: 0.5, cancel: 0.8, mp: 12, tags: ['enchant'] }),
  A({ id: 'r_burst', anim: 'summon', dur: 0.6, hitAt: [0.68], cancel: 0.85, dmg: 1.6, reach: 3.2, arc: 360, angle: 0, mp: 8, knock: 1.6, tags: ['rune', 'burst'] }),
  A({ id: 'r_lance', anim: 'thrust', dur: 0.55, shootAt: 0.5, cancel: 0.75, dmg: 1.4, mp: 14, proj: { kind: 'rune', speed: 16, r: 0.35, range: 13, pierce: 99, count: 3, spread: 18 }, tags: ['rune', 'spell', 'combo'] }),

  // ---------------- Fernwaffen (normale Pfeile, unbegrenzt) ----------------
  A({ id: 'f_shot', anim: 'shoot', dur: 0.4, shootAt: 0.25, cancel: 0.6, dmg: 1, sta: 2, proj: { kind: 'arrow', speed: 20, r: 0.18, range: 13 } }),
  A({ id: 'f_aimed', anim: 'shoot', dur: 0.38, shootAt: 0.2, cancel: 0.6, dmg: 1, sta: 2, proj: { kind: 'arrow', speed: 20, r: 0.18, range: 13 }, tags: ['auto'] }),
  A({ id: 'f_full', anim: 'shoot', dur: 0.42, shootAt: 0.15, cancel: 0.6, dmg: 2.2, sta: 6, proj: { kind: 'arrow', speed: 28, r: 0.2, range: 18, pierce: 2 }, tags: ['charged'] }),
  A({ id: 'f_roll', anim: 'roll', dur: 0.5, shootAt: 0.75, cancel: 0.85, dmg: 0.8, step: 2.2, sta: 12, iframes: [0.05, 0.6], proj: { kind: 'arrow', speed: 20, r: 0.18, range: 12 }, tags: ['dodge', 'auto'] }),
  A({ id: 'f_fan', anim: 'shoot', dur: 0.45, shootAt: 0.25, cancel: 0.7, dmg: 0.8, sta: 8, proj: { kind: 'arrow', speed: 20, r: 0.18, range: 11, count: 5, spread: 50 }, tags: ['combo'] }),
  A({ id: 'f_pierce', anim: 'shoot', dur: 0.5, shootAt: 0.3, cancel: 0.7, dmg: 2.4, sta: 10, proj: { kind: 'arrow', speed: 32, r: 0.25, range: 20, pierce: 99 }, tags: ['combo'] }),

  // ---------------- Geschossarten (Sonderpfeile, begrenzt) ----------------
  A({ id: 'g_shot', anim: 'shoot', dur: 0.42, shootAt: 0.25, cancel: 0.6, dmg: 1.1, sta: 2, proj: { kind: 'arrow', speed: 20, r: 0.2, range: 13 }, tags: ['ammo'] }),
  A({ id: 'g_aimed', anim: 'shoot', dur: 0.4, shootAt: 0.2, cancel: 0.6, dmg: 1.1, sta: 2, proj: { kind: 'arrow', speed: 20, r: 0.2, range: 13 }, tags: ['ammo', 'auto'] }),
  A({ id: 'g_volley', anim: 'shoot', dur: 0.55, shootAt: 0.2, cancel: 0.75, dmg: 1.4, sta: 8, proj: { kind: 'arrow', speed: 24, r: 0.22, range: 16, count: 3, spread: 14 }, tags: ['ammo', 'charged'] }),
  A({ id: 'g_roll', anim: 'roll', dur: 0.5, shootAt: 0.75, cancel: 0.85, dmg: 1, step: 2.2, sta: 12, iframes: [0.05, 0.6], proj: { kind: 'arrow', speed: 20, r: 0.2, range: 12 }, tags: ['ammo', 'dodge', 'auto'] }),
  A({ id: 'g_rain', anim: 'selfcast', dur: 0.6, shootAt: 0.45, cancel: 0.8, dmg: 1, sta: 12, proj: { kind: 'arrow', speed: 9, r: 0.25, range: 7, count: 7, spread: 360, lob: true }, tags: ['ammo', 'combo'] }),

  // ---------------- Magiekugeln ----------------
  A({ id: 'o_fire', anim: 'cast', dur: 0.42, shootAt: 0.5, cancel: 0.7, tags: ['orb', 'spell'] }),
  A({ id: 'o_self', anim: 'selfcast', dur: 0.5, shootAt: 0.5, cancel: 0.75, tags: ['orb', 'self'] }),
  A({ id: 'o_step', anim: 'roll', dur: 0.4, shootAt: 0.3, cancel: 0.75, step: 1.8, sta: 8, iframes: [0.05, 0.55], tags: ['orb', 'self', 'dodge'] }),

  // ---------------- Beschwörungen ----------------
  A({ id: 'z_cast', anim: 'summon', dur: 0.6, shootAt: 0.68, cancel: 0.8, tags: ['summon'] }),

  // ---------------- Allgemein ----------------
  A({ id: 'dodge', anim: 'roll', dur: 0.42, cancel: 0.75, step: 2.2, sta: 14, iframes: [0.05, 0.65], tags: ['dodge'] }),
  A({ id: 'potion', anim: 'selfcast', dur: 0.5, cancel: 0.8 }),
  A({ id: 'transform', anim: 'transform', dur: 0.55, cancel: 0.95, iframes: [0, 1], tags: ['transform'] }),
].map((a) => [a.id, a]));

/** Aktionen der Gestalten (Verwandlungen). Animationen der Tier-Puppen: atk, atk2, special, cast */
export const FORM_ACTIONS: Record<string, ActionDef> = Object.fromEntries([
  // Schattenwolf: schnell, Biss-Kombos
  A({ id: 'w_bite', anim: 'atk', dur: 0.3, hitAt: [0.5], cancel: 0.6, dmg: 0.9, reach: 1.5, arc: 90, step: 0.4, hitstop: 0.04, knock: 0.3, status: { id: 'bleed', dur: 3, chance: 0.3 } }),
  A({ id: 'w_lunge', anim: 'atk2', dur: 0.38, hitAt: [0.55], cancel: 0.65, dmg: 1.15, reach: 1.6, arc: 80, step: 2, hitstop: 0.05, knock: 0.6 }),
  A({ id: 'w_pounce', anim: 'special', dur: 0.6, hitAt: [0.7], cancel: 0.85, dmg: 2.2, reach: 1.9, arc: 360, step: 4.5, iframes: [0.1, 0.65], hitstop: 0.1, knock: 1.2, stagger: 0.6, tags: ['heavy'] }),
  A({ id: 'w_howl', anim: 'cast', dur: 0.6, hitAt: [0.5], cancel: 0.85, dmg: 0, reach: 5, arc: 360, mp: 8, status: { id: 'weaken', dur: 6 }, stagger: 0.3 }),
  A({ id: 'w_dash', anim: 'walk', dur: 0.3, cancel: 0.7, step: 3, iframes: [0, 0.8], tags: ['dodge'] }),
  // Aschenkrähe: fliegt, Sturzangriff
  A({ id: 'c_peck', anim: 'atk', dur: 0.32, hitAt: [0.5], cancel: 0.6, dmg: 0.7, reach: 1.4, arc: 80, step: 0.5, status: { id: 'blind', dur: 2, chance: 0.25 } }),
  A({ id: 'c_feathers', anim: 'atk2', dur: 0.42, shootAt: 0.5, cancel: 0.65, dmg: 0.6, mp: 3, proj: { kind: 'feather', speed: 16, r: 0.18, range: 9, count: 3, spread: 24 } }),
  A({ id: 'c_dive', anim: 'special', dur: 0.75, hitAt: [0.75], cancel: 0.9, dmg: 2.0, reach: 2.4, arc: 360, step: 5, iframes: [0, 0.7], hitstop: 0.1, knock: 1.6, stagger: 0.7, tags: ['heavy'] }),
  A({ id: 'c_gust', anim: 'cast', dur: 0.5, hitAt: [0.5], cancel: 0.8, dmg: 0.4, reach: 3.2, arc: 360, mp: 6, knock: 3 }),
  A({ id: 'c_glide', anim: 'walk', dur: 0.4, cancel: 0.7, step: 4, iframes: [0, 0.8], tags: ['dodge'] }),
  // Steinwächter: langsam, Erdstöße
  A({ id: 'g_punch', anim: 'atk2', dur: 0.55, hitAt: [0.55], cancel: 0.75, dmg: 1.5, reach: 1.9, arc: 90, hitstop: 0.09, knock: 1.5, stagger: 0.5 }),
  A({ id: 'g_slam', anim: 'atk', dur: 0.7, hitAt: [0.6], cancel: 0.85, dmg: 1.7, reach: 2.4, arc: 140, hitstop: 0.1, knock: 1.6, stagger: 0.6, tags: ['heavy'] }),
  A({ id: 'g_quake', anim: 'special', dur: 0.9, hitAt: [0.62], cancel: 0.9, dmg: 2.4, reach: 4, arc: 360, hitstop: 0.16, knock: 2.5, stagger: 1.2, tags: ['heavy'] }),
  A({ id: 'g_skin', anim: 'cast', dur: 0.5, cancel: 0.8, mp: 8, status: { id: 'stoneskin', dur: 3 } }),
  A({ id: 'g_rock', anim: 'atk', dur: 0.6, shootAt: 0.55, cancel: 0.8, dmg: 1.6, mp: 5, proj: { kind: 'shard', speed: 12, r: 0.4, range: 10, blast: 1.4, elem: 'earth' } }),
  // Mondgeist: durch Gegner hindurch, Lebensentzug
  A({ id: 'm_touch', anim: 'atk', dur: 0.34, hitAt: [0.5], cancel: 0.6, dmg: 0.8, reach: 1.5, arc: 100, step: 0.5, tags: ['drain'] }),
  A({ id: 'm_rend', anim: 'atk2', dur: 0.42, hitAt: [0.55], cancel: 0.65, dmg: 1.1, reach: 1.8, arc: 120, step: 1.5, tags: ['drain'] }),
  A({ id: 'm_nova', anim: 'special', dur: 0.7, hitAt: [0.6], cancel: 0.85, dmg: 1.8, reach: 3.5, arc: 360, mp: 10, hitstop: 0.08, tags: ['drain'], elem: 'shadow' }),
  A({ id: 'm_phase', anim: 'cast', dur: 0.4, cancel: 0.75, mp: 6, iframes: [0, 1], status: { id: 'ward', dur: 1.2 } }),
  A({ id: 'm_blink', anim: 'cast', dur: 0.25, cancel: 0.7, step: 4.5, iframes: [0, 1], tags: ['dodge'] }),
].map((a) => [a.id, a]));

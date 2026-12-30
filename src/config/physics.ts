/**
 * Physics tuning. World units are pixels, time is seconds, angles are radians.
 * Values are provisional design seeds from GAME_DESIGN.md section 5.1.
 */
export const PHYSICS = {
  fixedHz: 60,
  gravity: 1100,
  /** Player body circle radius when standing / sliding (px). */
  standRadius: 15,
  slideRadius: 10,
  runMaxSpeed: 360,
  slideMaxSpeed: 560,
  /** Absolute safety cap for earned overspeed on slopes and dives. */
  safetySpeedCap: 720,
  diveResultantCap: 600,
  groundAccel: 480,
  airAccel: 260,
  groundBrake: 850,
  /** Extra tangential acceleration when input opposes current travel. */
  reverseAccel: 980,
  jumpImpulse: 390,
  jumpCutFactor: 0.45,
  jumpBufferSeconds: 0.12,
  coyoteSeconds: 0.1,
  /** Downward/forward impulse added by an air dive (px/s). */
  diveForwardImpulse: 175,
  diveDownImpulse: 150,
  diveGravityScale: 1.12,
  swimSpeed: 300,
  swimAccel: 600,
  swimDrag: 2.4,
  waterEntryVxKeep: 0.78,
  waterEntryVyKeep: 0.55,
  waterExitBoost: 0.9,
  /** Contact tolerance for penetration recovery (px). */
  contactSlop: 0.35,
  /** Negative normal force allowed before a track "pulls" and detaches (px/s^2). */
  adhesionTolerance: 55,
  maxCollisionIterations: 5,
  /** Minimum speed to begin a belly slide from a held slide input (px/s). */
  slideMinSpeed: 45,
  /** Standing clearance probe above the feet (px). */
  standClearance: 31,
  hurtInvulnerabilitySeconds: 2,
} as const;

export const MATERIALS = {
  snow: { rollingDecel: 170, slideDecel: 95, traction: 1 },
  ice: { rollingDecel: 55, slideDecel: 20, traction: 0.82 },
  rock: { rollingDecel: 260, slideDecel: 150, traction: 1.15 },
  crystal: { rollingDecel: 120, slideDecel: 60, traction: 0.95 },
} as const;

export type MaterialId = keyof typeof MATERIALS;

export function materialFor(id: string): (typeof MATERIALS)[MaterialId] {
  return MATERIALS[id as MaterialId] ?? MATERIALS.snow;
}

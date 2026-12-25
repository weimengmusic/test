export const Config = Object.freeze({
  fixedDt: 1 / 60,
  trackWidth: 22.0,
  totalLaps: 3,
  trackSamples: 620,
  introDuration: 2.2,
  countdownStepMs: 600,
  maxBoostCharge: 100,
  boostTriggerThreshold: 20,
  forwardOnly: true,
  ultraMax: true,
  baseAccel: 0.056,
  boostAccel: 0.112,
  brakeDecel: -0.068,
  minForwardSpeed: 0.0,
  maxBaseSpeed: 1.66,
  maxBoostSpeed: 2.42,
  speedToKmhFactor: 228,
  drift: {
    entryYawRate: 0.052,
    slipAngleTarget: 0.42,
    chargePerSec: 26,
    miniTurboTier1: 0.65,
    miniTurboTier2: 1.45,
    exitImpulse: 0.34,
    lateralGrip: 0.88,
    driftGrip: 0.965
  },
  themes: {
    pinkCyan: {
      label: '♡ PINK-CYAN',
      primary: 0xff85c8,
      accent: 0x9bf6ff,
      fog: 0x281c58,
      curbA: 0xff85c8,
      curbB: 0x9bf6ff
    },
    auroraMint: {
      label: '✦ AURORA-MINT',
      primary: 0x7afcff,
      accent: 0xd8b4fe,
      fog: 0x182b52,
      curbA: 0x7afcff,
      curbB: 0xffd166
    }
  },
  palette: Object.freeze({
    pink: 0xff85c8,
    cyan: 0x9bf6ff,
    lavender: 0xd8b4fe,
    deepIndigo: 0x1b1340,
    roadBase: 0x292052,
    inkOutline: 0x1b1530,
    skin: 0xf4c4a8,
    hair: 0x14121c
  })
});

export const SECTOR_TABLE = Object.freeze(
  Array.from({ length: 120 }, (_, i) => ({
    id: i,
    u: Number((i / 120).toFixed(4)),
    name: `S${String(i + 1).padStart(3, '0')}`,
    apexBonus: i % 3 === 2 ? 1.5 : i % 3 === 1 ? 1.25 : 1.0,
    hint: i % 24 === 0 ? 'BOOST' : i % 12 === 0 ? 'APEX' : 'FLOW'
  }))
);

export const COCKPIT_CONFIG_V4 = {
  version: '5.0.0-ULTRA',
  photoFeatureRemoved: true,
  forwardOnly: true,
  ultraQualityLocked: true,
  totalLaps: 3,
  gearRatios: [0, 3.55, 2.42, 1.84, 1.44, 1.18, 0.96],
  redlineRpm: 8800,
  idleRpm: 1650,
  tailBoost: {
    minChargeToIgnite: 15,
    igniteCost: 26,
    totalDuration: 1.9,
    igniteWindow: 0.25,
    surgeWindow: 1.15,
    igniteMult: 1.28,
    surgeMult: 1.54,
    exitMult: 1.24,
    popBangChance: 0.62
  },
  cameraModes: [
    { id: 'chase', label: '視角: 追尾', fov: 60 },
    { id: 'tail', label: '視角: 帥尾', fov: 68 },
    { id: 'cockpit', label: '視角: 座艙', fov: 76 }
  ],
  sectors: [
    { id: 'S1', name: 'Starlight Straight & Hairpin', startRatio: 0.0, endRatio: 0.34 },
    { id: 'S2', name: 'WeiMeng S-Chicane', startRatio: 0.34, endRatio: 0.68 },
    { id: 'S3', name: 'Pop & Bang Final Sector', startRatio: 0.68, endRatio: 1.0 }
  ]
};

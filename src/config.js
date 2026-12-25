export const Config = Object.freeze({
  fixedDt: 1 / 60,
  trackWidth: 22.0,
  totalLaps: 3,
  trackSamples: 620,
  introDuration: 2.6,
  countdownStepMs: 650,
  maxBoostCharge: 100,
  boostTriggerThreshold: 25,
  baseAccel: 0.044,
  boostAccel: 0.082,
  brakeAccel: -0.072,
  reverseAccel: -0.028,
  maxBaseSpeed: 1.54,
  maxBoostSpeed: 2.18,
  maxReverseSpeed: -0.45,
  speedToKmhFactor: 218,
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
    skin: 0xf4ccb2,
    hair: 0x181522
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
  version: '4.0.1',
  photoFeatureRemoved: true,
  totalLaps: 3,
  gearRatios: [0, 3.45, 2.32, 1.76, 1.39, 1.14, 0.94],
  redlineRpm: 8400,
  idleRpm: 1350,
  tailBoost: {
    minChargeToIgnite: 18,
    igniteCost: 30,
    totalDuration: 1.65,
    igniteWindow: 0.24,
    surgeWindow: 0.95,
    igniteMult: 1.22,
    surgeMult: 1.44,
    exitMult: 1.18,
    popBangChance: 0.45
  },
  cameraModes: [
    { id: 'chase', label: '視角: 追尾', fov: 56 },
    { id: 'tail', label: '視角: 帥尾', fov: 64 },
    { id: 'cockpit', label: '視角: 座艙', fov: 72 }
  ],
  sectors: [
    { id: 'S1', name: 'Starlight Straight & Hairpin', startRatio: 0.0, endRatio: 0.34 },
    { id: 'S2', name: 'WeiMeng S-Chicane', startRatio: 0.34, endRatio: 0.68 },
    { id: 'S3', name: 'Pop & Bang Final Sector', startRatio: 0.68, endRatio: 1.0 }
  ]
};

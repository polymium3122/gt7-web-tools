// Metadata reference: auto-lounge/apps/lounge-drive-web/src/components/CustomRaceEventSettingModal/constants.ts
// Inspected 2026-12-14. Random was added at the user's request.
// Slot count and defaults are defined in room.ts; other choices retain source labels.
export const weatherOptions = [
  { "id": "random", "label": "Random" },
  {
    "id": "s01",
    "label": "S01: Dry, Cloudless and Pleasant"
  },
  {
    "id": "s02",
    "label": "S02: Dry and Pleasant with a Few Clouds"
  },
  {
    "id": "s03",
    "label": "S03: Dry, Cloudy and Pleasant"
  },
  {
    "id": "s04",
    "label": "S04: Dry, Cloudy and Sunny"
  },
  {
    "id": "s05",
    "label": "S05: Misty, Cloudless and Sunny"
  },
  {
    "id": "s06",
    "label": "S06: Humid, Cloudless and Pleasant"
  },
  {
    "id": "s07",
    "label": "S07: Humid and Pleasant with a Few Clouds"
  },
  {
    "id": "s08",
    "label": "S08: Humid, Sunny and Cloudy"
  },
  {
    "id": "s09",
    "label": "S09: Humid and Sunny with Lots of Clouds"
  },
  {
    "id": "s10",
    "label": "S10: Misty and Sunny with Lots of Clouds"
  },
  {
    "id": "s11",
    "label": "S11: Sunny with Alpine Mist"
  },
  {
    "id": "s12",
    "label": "S12: Sunny with Lots of Monsoon Clouds"
  },
  {
    "id": "s13",
    "label": "S13: Sunny with a Few Monsoon Clouds"
  },
  {
    "id": "s14",
    "label": "S14: Sunny with Lots of Monsoon Clouds"
  },
  {
    "id": "s15",
    "label": "S15: Hazy, Cloudless and Pleasant"
  },
  {
    "id": "s16",
    "label": "S16: Hazy and Sunny with a Few Clouds"
  },
  {
    "id": "s17",
    "label": "S17: Hazy, Cloudy and Sunny"
  },
  {
    "id": "s18",
    "label": "S18: Hazy, Cloudy and Sunny"
  },
  {
    "id": "c01",
    "label": "C01: Cloudy and Bright"
  },
  {
    "id": "c02",
    "label": "C02: Cloudy and Warm"
  },
  {
    "id": "c03",
    "label": "C03: Cloudy and Dark"
  },
  {
    "id": "c04",
    "label": "C04: Cloudy and Chilly"
  },
  {
    "id": "c05",
    "label": "C05: Cloudy"
  },
  {
    "id": "c06",
    "label": "C06: Thick Clouds"
  },
  {
    "id": "r01",
    "label": "R01: Light Drizzle"
  },
  {
    "id": "r02",
    "label": "R02: Cloudless with Warm Rain"
  },
  {
    "id": "r03",
    "label": "R03: Light Rain"
  },
  {
    "id": "r04",
    "label": "R04: Cloudy with Rain"
  },
  {
    "id": "r05",
    "label": "R05: Cloudy with Rain"
  },
  {
    "id": "r06",
    "label": "R06: Thick Cloud with Rain"
  },
  {
    "id": "r07",
    "label": "R07: Cloudy with Torrential Rain"
  },
  {
    "id": "r08",
    "label": "R08: Thick Cloud with Torrential Rain"
  }
] as const;
// Random is available only in Custom Weather. Preset choices retain source IDs.
export const presetWeatherOptions = weatherOptions.filter(option => option.id !== 'random');

export const timesOfDay = [
  {
    "id": "earlyDawn",
    "label": "Early Dawn"
  },
  {
    "id": "dawn",
    "label": "Dawn"
  },
  {
    "id": "sunrise",
    "label": "Sunrise"
  },
  {
    "id": "earlyMorning",
    "label": "Early Morning"
  },
  {
    "id": "lateMorning",
    "label": "Late Morning"
  },
  {
    "id": "afternoon",
    "label": "Afternoon"
  },
  {
    "id": "evening",
    "label": "Evening"
  },
  {
    "id": "sunset",
    "label": "Sunset"
  },
  {
    "id": "twilight",
    "label": "Twilight"
  },
  {
    "id": "night",
    "label": "Night"
  },
  {
    "id": "Midnight",
    "label": "Midnight"
  }
] as const;

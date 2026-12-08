// Equipment per location. Each item is 'yes', 'no' or 'unknown' until you confirm it in Me → Equipment.
// Nothing is assumed: unknown items are still offered, marked "check it's there".
export const EQUIPMENT = [
  { id: 'db', label: 'Dumbbells' },
  { id: 'bench', label: 'Adjustable bench' },
  { id: 'cable', label: 'Cable machine' },
  { id: 'latpull', label: 'Lat pulldown seat with knee pads' },
  { id: 'chestpress', label: 'Chest press machine (weight stack)' },
  { id: 'legcurl', label: 'Leg curl machine' },
  { id: 'legext', label: 'Leg extension machine' },
  { id: 'backext', label: 'Back extension (45° bench or machine)' },
  { id: 'chair', label: "Captain's chair / knee-raise station" },
  { id: 'kb', label: 'Kettlebell' },
  { id: 'band', label: 'Resistance bands' },
  { id: 'barbell', label: 'Barbell (no rack needed)' },
  { id: 'box', label: 'Box or sturdy step, 12–18 in' },
  { id: 'bike', label: 'Stationary bike' },
  { id: 'treadmill', label: 'Treadmill' },
  { id: 'stairmaster', label: 'StairMaster' },
];

export const LOCATIONS = [
  { id: 'goodlife', label: 'GoodLife', note: 'Teen membership: no barbells, plate-loaded machines, racks, Smith machines or bench press stations.' },
  { id: 'school', label: 'School gym', note: 'Tell the app what is there in Me → Equipment.' },
  { id: 'home', label: 'Home', note: 'Barbell without a rack: floor-based lifts only.' },
];

// Only what you have actually told me. Everything else starts as "unknown".
export const DEFAULT_EQUIP = {
  goodlife: { barbell: 'no', db: 'yes', cable: 'yes', bike: 'yes', treadmill: 'yes', stairmaster: 'yes' },
  school: {},
  home: { barbell: 'yes', kb: 'yes', band: 'yes' },
};

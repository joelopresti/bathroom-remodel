// Itemized remodel cost estimate for the currently selected options.
// Ranges are installed costs in USD, 2026 US national averages, compiled Nov 2026 from
// This Old House, Angi, Homewyse, Inch Calculator, Block Renovation and similar guides.
// They are planning numbers, not quotes: labor varies a lot by region and contractor.
import { DIM } from './helpers.js';
import { roomPoly, SHOWER } from './shell.js';
import { TOILET_X } from './existing.js';
import { TUBS, SHOWERS, TOILETS, VANITY_PRICE, ALCOVE, towelWallToiletZ } from './remodel.js';

export const REGIONS = {
  'US national average': 1.0,
  'Lower-cost area': 0.85,
  'Higher-cost metro': 1.25,
  'Very high-cost (SF, NYC)': 1.45,
};

// Budget wall tile (ceramic, big-box store) $/sq ft material (low, high) and a labor premium for patterns.
const TILE_COST = {
  'White subway': [2, 4, 0],
  'White vertical stack': [2, 4, 1],
  'Navy subway': [2, 5, 0],
  'Black subway, white grout': [2, 5, 0],
  'Greige stacked': [2, 5, 1],
  'White herringbone': [2, 5, 5],
  'Sage herringbone': [3, 6, 5],
};
// Floor material $/sq ft and installed labor $/sq ft (vinyl floats/glues down; tile needs setting + grout).
const FLOOR_COST = {
  'Gray tile-look vinyl': [2, 4, 3, 6],
  'Oak-look vinyl plank': [2, 4, 3, 6],
  'Walnut-look vinyl plank': [2, 4, 3, 6],
  'Warm gray porcelain': [2, 5, 8, 15],
  'Light concrete porcelain': [2, 5, 8, 15],
  'Black & white ceramic hex': [4, 8, 10, 18],
};
const TILE_LABOR = [10, 20];   // $/sq ft, standard wall tile set

const area = (pts) => Math.abs(pts.reduce((s, [x, z], i) => { const [x2, z2] = pts[(i + 1) % pts.length]; return s + x * z2 - x2 * z; }, 0) / 2);
const r = (a, b) => [a, b];

/** Returns { items: [{ group, item, low, high, note }], low, high } for the remodel options. */
export function estimate(o, region = 'US national average') {
  const k = REGIONS[region] ?? 1;
  const items = [];
  const add = (group, item, [low, high], note = '') => items.push({ group, item, low: low * k, high: high * k, note });
  const tile = TILE_COST[o.tile] || [4, 10, 0];
  const tileSqft = ([lo, hi]) => r((lo + tile[0] + tile[2]), (hi + tile[1] + tile[2]));
  const H = DIM.H;

  // ---- Demolition & prep
  add('Demolition & prep', 'Demo: tub, shower stall, vanity, floor, haul-away', r(1200, 2800));
  add('Demolition & prep', 'Permits & inspections', r(300, 1500));

  // ---- Shower
  const shower = SHOWERS[o.shower];
  const sw = shower === 'walkin' ? D_minus(ALCOVE.z0) : SHOWER.front, sd = shower === 'walkin' ? ALCOVE.depth : SHOWER.depth;
  const wallSqft = Math.round((sw + 2 * sd) * H), panSqft = Math.round(sw * sd);
  if (shower === 'walkin') add('Shower', 'Reframe corner into bigger walk-in (moves walls), drywall patch', r(2500, 6000));
  add('Shower', `Waterproofing + backer board (${wallSqft} sq ft)`, r(wallSqft * 3, wallSqft * 6));
  const [tlo, thi] = tileSqft(TILE_LABOR);
  add('Shower', `Wall tile: ${o.tile} (${wallSqft} sq ft installed)`, r(wallSqft * tlo, wallSqft * thi), tile[2] ? 'includes pattern/handmade labor premium' : '');
  add('Shower', shower === 'walkin' ? `One-piece vinyl shower pan, custom size (${panSqft} sq ft), installed` : `One-piece vinyl shower pan (${panSqft} sq ft, 46" x 35" may need a custom size), installed`, shower === 'walkin' ? r(1200, 3000) : r(700, 2000));
  add('Shower', 'Tiled niche', r(250, 700));
  add('Shower', 'Framed bypass sliding glass door, installed', shower === 'walkin' ? r(500, 1300) : r(400, 1100));
  add('Shower', shower === 'walkin' ? 'Valve + trim kit, shower head, slide-bar handheld (new supply location)' : 'Valve + trim kit, new shower head (same spot), slide-bar handheld', shower === 'walkin' ? r(800, 2000) : r(450, 1200));

  // ---- Tub area
  const tub = TUBS[o.tub];
  const splash = (sq) => r(sq * tlo, sq * thi);
  if (tub === 'oval') {
    add('Tub area', 'Freestanding oval tub (acrylic)', r(1200, 3500));
    add('Tub area', 'Tub-rim-mount filler + handshower', r(350, 1000));
    add('Tub area', 'Install, new supply + drain through floor', r(1500, 4000));
  } else if (tub === 'clawfoot') {
    add('Tub area', 'Clawfoot roll-top tub (acrylic or cast iron)', r(1800, 5000));
    add('Tub area', 'Tub-rim-mount filler + handshower', r(350, 1000));
    add('Tub area', 'Install, new supply + drain through floor, floor reinforcement check', r(1800, 4500));
  } else if (tub === 'builtin') {
    add('Tub area', 'Drop-in soaker tub', r(600, 1800));
    add('Tub area', 'Platform framing + quartz deck', r(1300, 3000));
    add('Tub area', `Tile: apron + backsplash (~30 sq ft, ${o.tile})`, splash(30));
    add('Tub area', 'Deck-mount faucet + install/plumbing', r(1100, 3000));
  } else if (tub === 'corner') {
    add('Tub area', 'New corner soaker tub (non-jetted)', r(900, 2500));
    add('Tub area', 'Quartz deck', r(800, 1800));
    add('Tub area', `Tile: apron + backsplash (~38 sq ft, ${o.tile})`, splash(38));
    add('Tub area', 'Deck-mount faucet + install/plumbing', r(1100, 3000));
  } else {
    add('Tub area', 'Freestanding 48" bench + cushion and baskets (purchased)', r(150, 500));
    add('Tub area', 'Cap tub supply + drain', r(300, 800));
  }

  // ---- Toilet
  const toilet = TOILETS[o.toilet];
  add('Toilet', 'New basic toilet + install', r(350, 800));
  if (toilet === 'towelwall') {
    const run = Math.round(Math.hypot(TOILET_X - 1.0, (DIM.D - 1.0) - towelWallToiletZ(o)));
    add('Toilet', `Move drain + vent ~${run} ft (joist direction matters; slab costs more)`, r(1500 + (run - 4) * 250, 4500 + (run - 4) * 500));
    add('Toilet', 'New supply line + relocate floor register', r(400, 1000));
    add('Toilet', 'Shelf above toilet', r(100, 300));
    add('Toilet', 'Linen chest in the nook', r(300, 1200));
  } else if (toilet === 'shelves') {
    add('Toilet', 'Open shelves above toilet', r(50, 200));
  } else {
    add('Toilet', 'Storage cabinet above toilet (off the shelf)', r(120, 400));
  }
  if (toilet === 'towelwall') add('Toilet', 'Remove half wall, patch wall + finish floor where it stood', r(400, 1100));
  else add('Toilet', 'Half wall: oak cap refresh', r(100, 300));

  // ---- Vanity
  add('Vanity', `ARIEL Hamlet 66" white double vanity, quartz top + 2 undermount sinks included (Lowe's)`, r(VANITY_PRICE, VANITY_PRICE), 'quoted price, before tax/delivery');
  add('Vanity', 'Two budget widespread faucets + drains', r(150, 400));
  add('Vanity', 'Install + plumbing hookup', r(300, 700));
  add('Vanity', `Two ${(o.mirror || 'Round').toLowerCase()} mirrors, framed (off the shelf)`, r(100, 300));
  add('Vanity', 'Two new sconces on the existing boxes (no rewiring)', r(150, 450));

  // ---- Floor, walls, electrical, accessories
  const floorSqft = Math.round(area(roomPoly()));
  const fc = FLOOR_COST[o.floor] || [2, 5, 8, 15];
  add('Floor & walls', `Floor: ${o.floor} (${floorSqft} sq ft installed)`, r(floorSqft * (fc[0] + fc[2]), floorSqft * (fc[1] + fc[3])));
  add('Floor & walls', `Paint walls + ceiling (${o.wall})`, r(500, 1200));
  add('Floor & walls', 'Trim + baseboard', r(300, 800));
  add('Electrical & lighting', 'Recessed lights (5) + dimmer', r(900, 2000));
  add('Electrical & lighting', 'Exhaust fan replacement', r(300, 700));
  add('Electrical & lighting', 'GFCI outlets + wiring updates', r(300, 900));
    add('Accessories', `Towel hooks, paper holder, misc hardware (${o.hardware})`, r(150, 500));

  // ---- Contingency
  const sub = items.reduce((s, i) => [s[0] + i.low, s[1] + i.high], [0, 0]);
  add('Contingency', 'Contingency (10-15%) for surprises behind walls/floors', [sub[0] * 0.10 / k, sub[1] * 0.15 / k]);
  const total = items.reduce((s, i) => [s[0] + i.low, s[1] + i.high], [0, 0]);
  return { items, low: total[0], high: total[1] };
}

function D_minus(z0) { return DIM.D - z0; }

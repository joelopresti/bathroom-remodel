// Itemized remodel cost estimate for the currently selected options.
// Ranges are USD for the Richmond, VA area (Midlothian / Chesterfield County), sourced Dec 7, 2026.
// Each sourced line carries a short note naming where its number came from; lines marked
// "not locally sourced" are general ballparks. Planning numbers, not quotes.
//
// Sources (searched Dec 7, 2026):
//  Floor tile, Richmond: homeyou.com/va/ceramic-tile-installation-richmond-costs ($6-9/sq ft installed, 389 projects);
//    mechanicsvilletile.com/richmond-va-tile-floor-installation-costs ($8-15/sq ft small rooms);
//    rva-tile.com (labor $7-20/sq ft + materials)
//  Shower wall tile labor: richmondtileservice.com/shower-tiling-service-hanover-county-va ($4-12/sq ft)
//  Subway tile material: Home Depot, Daltile Restore 3x6 $1.20/sq ft, Rittenhouse Square 3x6 $3.65/sq ft
//  Vinyl plank, Richmond: delcarloflooring.com/flooring-installation-cost-in-richmond-va ($3-8/sq ft installed);
//    houseofcarpetrichmond.com ($4-8)
//  Shower base: Home Depot 48x36 single-threshold center-drain bases $264-319 (SlimLine, VanityFus, Timeless Home);
//    richmondbathroomremodeling.com/richmond-va-shower-renovation-costs (pan replacement $1,500-3,000);
//    homewyse.com/services/cost_to_install_shower_pan.html ($1,536-2,967 national)
//  Sliding door: Home Depot 48" framed chrome sliders $322-514 (VanityFus, Angeles Home, CASAINC)
//  Shower valve, Richmond: costtorenovate.com/projects/plumbing/shower-valve-replacement ($312-712)
//  Toilet, Richmond: todayshomeowner.com/near-me/virginia/richmond/plumbing ($289-770);
//    homeblue.com Richmond toilet installation ($320-840 incl. toilet)
//  Vanity labor: homeguide.com/costs/bathroom-vanity-installation-cost ($450-950 double, national);
//    manta.com/cost-vanity-installation-richmond-va (Richmond avg $403)
//  Recessed lights: nailtheprice.com/electrical/install-recessed-lighting (Richmond $138-276/light);
//    costonce.com/costs/install-recessed-lighting/virginia ($162-432/light)
//  Exhaust fan: match.angi.com/tloc/Richmond-VA/Bath-Exhaust-Fan-Install (Richmond avg $371);
//    homeadvisor.com/cost/bathrooms/install-a-bath-fan ($241-564 national)
//  Paint: angi.com/articles/cost-paint-bathroom.htm and fixr.com/costs/paint-bathroom ($200-500 national);
//    match.angi.com Richmond small painting jobs ($429-1,165)
//  Floor waterproofing: latestcost.com/schluter-ditra-cost-per-square-foot-installation-prices ($3.50-7.50/sq ft Ditra installed;
//    waterproofing adds $2-8/sq ft); Home Depot RedGard 1 gal $55.97-77.53, 35-40 sq ft/gal as a waterproof membrane
//  Demolition: thisoldhouse.com/bathrooms/bathroom-demolition-cost ($658-2,469 national, avg $1,445)
//  Permits: chesterfield.gov residential fee schedule FY2027; permitprice.com/virginia/chesterfield-county
//    (trade permits ~$57-114 each + 2% levy; fixture swaps in place generally need none)
//  Whole-bath context: renovcost.com, ecostify.com Richmond 2026 (mid-range $12k-20k typical)
import { DIM } from './helpers.js';
import { roomPoly, SHOWER } from './shell.js';
import { TOILET_X } from './existing.js';
import { TUBS, SHOWERS, TOILETS, VANITY_PRICE, ALCOVE, towelWallToiletZ, isV2, V2_SHOWER } from './remodel.js';

// Prices above are what Richmond trades charge directly. Hiring one general contractor adds
// overhead + profit: 20% is an assumption (a common rule of thumb), not a sourced figure.
export const REGIONS = {
  'Richmond area, through a general contractor (+20%)': 1.2,
  'Richmond area, hiring trades directly': 1.0,
};

// Budget ceramic wall tile $/sq ft material (low, high) and a labor premium for patterns.
// White 3x6 ceramic subway at Home Depot: $1.20 (Daltile Restore) to $3.65 (Rittenhouse Square).
const TILE_COST = {
  'White subway': [1.2, 3.7, 0],
  'White vertical stack': [1.2, 3.7, 1],
  'Navy subway': [2, 5, 0],
  'Black subway, white grout': [2, 5, 0],
  'Greige stacked': [2, 5, 1],
  'White herringbone': [1.2, 3.7, 4],
  'Sage herringbone': [2, 5, 4],
};
// Floor installed $/sq ft (low, high), Richmond: vinyl plank $3-8, ceramic/porcelain $6-15.
const FLOOR_COST = {
  'Gray tile-look vinyl': [3, 8],
  'Oak-look vinyl plank': [3, 8],
  'Walnut-look vinyl plank': [3, 8],
  'Warm gray porcelain': [7, 15],
  'Light concrete porcelain': [7, 15],
  'Black & white ceramic hex': [9, 18],
};
// Shower wall tile labor incl. setting materials + grout, $/sq ft: Richmond-area shower tiling $4-12,
// tile labor generally $7-20; straight-set subway sits low in that range.
const TILE_LABOR = [6, 14];

const area = (pts) => Math.abs(pts.reduce((s, [x, z], i) => { const [x2, z2] = pts[(i + 1) % pts.length]; return s + x * z2 - x2 * z; }, 0) / 2);
const r = (a, b) => [a, b];

/** Returns { items: [{ group, item, low, high, note }], low, high } for the remodel options. */
export function estimate(o, region = Object.keys(REGIONS)[0]) {
  const k = REGIONS[region] ?? 1;
  const items = [];
  // markup = false for things you buy yourself (no contractor overhead on them)
  const add = (group, item, [low, high], note = '', markup = true) => { const m = markup ? k : 1; items.push({ group, item, low: low * m, high: high * m, note }); };
  const tile = TILE_COST[o.tile] || [4, 10, 0];
  const tileSqft = ([lo, hi]) => r((lo + tile[0] + tile[2]), (hi + tile[1] + tile[2]));
  const H = DIM.H;

  // ---- Demolition & prep
  add('Demolition & prep', 'Demo: tub, shower stall, vanity, floor, haul-away', r(700, 2000), 'This Old House 2026: $658-2,469, avg $1,445');
  if (isV2(o)) return estimateV2(o, add, items, { tile, tileSqft, H });
  add('Demolition & prep', 'Permits & inspections (Chesterfield County)', r(60, 400), 'trade permits ~$57-114 each + 2% levy; like-for-like fixture swaps generally need none');

  // ---- Shower
  const shower = SHOWERS[o.shower];
  const sw = shower === 'walkin' ? D_minus(ALCOVE.z0) : SHOWER.front, sd = shower === 'walkin' ? ALCOVE.depth : SHOWER.depth;
  const wallSqft = Math.round((sw + 2 * sd) * H), panSqft = Math.round(sw * sd);
  if (shower === 'walkin') add('Shower', 'Reframe corner into bigger walk-in (moves walls), drywall patch', r(2500, 6000));
  add('Shower', `Waterproofing + backer board (${wallSqft} sq ft)`, r(wallSqft * 3, wallSqft * 6), 'not locally sourced');
  const [tlo, thi] = tileSqft(TILE_LABOR);
  add('Shower', `Wall tile: ${o.tile} (${wallSqft} sq ft installed)`, r(wallSqft * tlo, wallSqft * thi), 'Richmond shower tiling labor $4-12/sq ft; tile $1.20-3.65/sq ft at Home Depot' + (tile[2] ? '; + pattern labor premium' : ''));
  add('Shower', shower === 'walkin' ? `One-piece vinyl shower pan, custom size (${panSqft} sq ft), installed` : `One-piece vinyl shower pan (${panSqft} sq ft, 46" x 35" may need a custom size), installed`, shower === 'walkin' ? r(1000, 2500) : r(700, 1800), 'Home Depot 48x36 bases $264-319 + install; local full pan replacements $1,500-3,000 incl. demo');
  add('Shower', 'Tiled niche', r(250, 700), 'not locally sourced');
  add('Shower', 'Framed bypass sliding glass door, installed', shower === 'walkin' ? r(550, 1000) : r(500, 900), 'Home Depot 48" framed chrome sliders $322-514, + ~$200-400 install');
  add('Shower', shower === 'walkin' ? 'Valve + trim kit, shower head, slide-bar handheld (new supply location)' : 'Valve + trim kit, new shower head (same spot), slide-bar handheld', shower === 'walkin' ? r(800, 2000) : r(450, 1000), 'Richmond valve replacement $312-712, + trim/handheld');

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
    add('Tub area', 'Freestanding 48" bench + cushion and baskets (purchased)', r(150, 500), '', false);
    if (TOILETS[o.toilet] === 'towelwall') add('Tub area', 'Cap tub supply lines (drain + vent reused for the toilet)', r(200, 450), 'plumber visit; Richmond plumbers $75-150/hr + dispatch');
    else add('Tub area', 'Cap tub supply + drain', r(250, 600), 'plumber visit; Richmond plumbers $75-150/hr + dispatch');
  }

  // ---- Toilet
  const toilet = TOILETS[o.toilet];
  add('Toilet', 'New basic toilet + install', r(300, 800), 'Richmond: $289-770 (Today\'s Homeowner), $320-840 (HomeBlue)');
  if (toilet === 'towelwall') {
    const run = Math.round(Math.hypot(TOILET_X - 1.0, (DIM.D - 1.0) - towelWallToiletZ(o)));
    if (tub === 'none') {
      // With the tub gone, the new 3" toilet drain ties in where the old tub drain joins a 3" line
      // (the 1.5-2" tub drain pipe itself is too small), and the tub's vent serves the toilet.
      add('Toilet', 'New 3" toilet drain to the old tub drain\'s branch, reuse tub vent (2-4 ft)', r(1000, 2500), 'assumes a plumber confirms the tie-in point, vent and joists; not locally sourced');
    } else {
      add('Toilet', `Move drain + vent ~${run} ft (joist direction matters; slab costs more)`, r(1500 + (run - 4) * 250, 4500 + (run - 4) * 500), 'not locally sourced');
    }
    add('Toilet', 'New supply line + relocate floor register', r(400, 1000), 'not locally sourced');
    add('Toilet', 'Shelf above toilet', r(100, 300));
  } else if (toilet === 'shelves') {
    add('Toilet', 'Open shelves above toilet', r(50, 200));
  } else {
    add('Toilet', 'Storage cabinet above toilet (off the shelf)', r(120, 400), '', false);
  }
  if (toilet === 'towelwall') add('Toilet', 'Remove half wall, patch wall + finish floor where it stood', r(400, 1100));
  else add('Toilet', 'Half wall: oak cap refresh', r(100, 300));

  // ---- Vanity
  add('Vanity', `ARIEL Hamlet 66" white double vanity, quartz top + 2 undermount sinks included (Lowe's)`, r(VANITY_PRICE, VANITY_PRICE), 'your price, before tax/delivery', false);
  add('Vanity', 'Two budget widespread faucets + drains', r(150, 400), '', false);
  add('Vanity', 'Install + plumbing hookup (you supply the vanity)', r(400, 900), 'double vanity labor $450-950 (HomeGuide); Richmond avg $403 (Manta)');
  add('Vanity', `Two ${(o.mirror || 'Round').toLowerCase()} mirrors, framed (off the shelf)`, r(100, 300), '', false);
  add('Vanity', 'Two new sconces on the existing boxes (no rewiring)', r(150, 450), 'not locally sourced');

  addFinishes(o, add, Math.round(area(roomPoly())));
  return withContingency(add, items);
}

/** Floor, walls, electrical and accessories: the same scope in both layouts. */
function addFinishes(o, add, floorSqft) {
  const fc = FLOOR_COST[o.floor] || [7, 15];
  const vinylFloor = /vinyl/i.test(o.floor);
  add('Floor & walls', `Floor: ${o.floor} (${floorSqft} sq ft installed)`, r(floorSqft * fc[0], floorSqft * fc[1]), vinylFloor ? 'Richmond vinyl plank $3-8/sq ft installed' : 'Richmond tile $6-9 (homeyou, 389 jobs) to $8-15/sq ft for small rooms');
  // Floor waterproofing (part of the flooring scope). Tile: a sheet or liquid membrane over the
  // subfloor, lapped a few inches up the walls. Vinyl planks are waterproof but their seams and
  // edges aren't, so: waterproof underlayment + sealed perimeter at the shower, toilet and walls.
  if (vinylFloor) add('Floor & walls', `Floor waterproofing: waterproof underlayment + sealed perimeter (${floorSqft} sq ft)`, r(floorSqft * 1, floorSqft * 2.5), 'not locally sourced');
  else add('Floor & walls', `Floor waterproofing membrane under tile, lapped up walls (${floorSqft} sq ft)`, r(floorSqft * 2, floorSqft * 5), 'membrane adds $2-8/sq ft installed; RedGard $56-78/gal at ~35-40 sq ft/gal; Ditra $1.50-3/sq ft');
  add('Floor & walls', `Paint walls + ceiling (${o.wall})`, r(300, 900), '$200-500 national; Richmond small painting jobs $429-1,165');
  add('Floor & walls', 'Trim + baseboard, caulk', r(300, 800), 'not locally sourced');
  add('Electrical & lighting', 'Recessed LED lights (5) + dimmer', r(750, 1500), 'Richmond $138-276/light; Virginia $162-432');
  add('Electrical & lighting', 'Exhaust fan replacement', r(250, 550), 'Richmond avg $371 (Angi)');
  add('Electrical & lighting', 'GFCI outlets + wiring updates', r(200, 600), 'not locally sourced');
  add('Accessories', `Towel hooks, paper holder, misc hardware (${o.hardware})`, r(150, 500), '', false);
}

function withContingency(add, items) {
  const sub = items.reduce((s, i) => [s[0] + i.low, s[1] + i.high], [0, 0]);
  add('Contingency', 'Contingency (10-15%) for surprises behind walls/floors', [sub[0] * 0.10, sub[1] * 0.15], '', false);
  const total = items.reduce((s, i) => [s[0] + i.low, s[1] + i.high], [0, 0]);
  return { items, low: total[0], high: total[1] };
}

function D_minus(z0) { return DIM.D - z0; }

/**
 * v2 (the contractor's swap): toilet into today's shower recess, vanity on the west wall, new
 * 60x36 shower along the closet wall, closet door moved to the bedroom side. Every fixture moves,
 * so the plumbing lines are the big unknowns: none of them are locally sourced.
 */
function estimateV2(o, add, items, { tile, tileSqft, H }) {
  add('Demolition & prep', 'Permits & inspections (plumbing, electrical, building)', r(150, 500), 'trade permits ~$57-114 each + 2% levy; moved drains and a new wall need permits');

  // ---- New shower by the closet
  const sw = V2_SHOWER.x1 - V2_SHOWER.x0, sl = V2_SHOWER.z1 - V2_SHOWER.z0;
  const wallSqft = Math.round((sl + 2 * sw) * H);
  add('New shower (closet wall)', 'Frame 4" partition at the shower\'s end, wall over the closet door, drywall', r(800, 2000), 'not locally sourced');
  add('New shower (closet wall)', 'New shower drain, trap + vent at the closet wall (~8-12 ft from today\'s lines)', r(2000, 5000), 'joist direction and the vent route decide this; not locally sourced');
  add('New shower (closet wall)', 'New supply lines, valve + trim kit, shower head, slide-bar handheld', r(900, 2200), 'Richmond valve replacement $312-712, + new supply run and trim');
  add('New shower (closet wall)', `Waterproofing + backer board (${wallSqft} sq ft)`, r(wallSqft * 3, wallSqft * 6), 'not locally sourced');
  const [tlo, thi] = tileSqft(TILE_LABOR);
  add('New shower (closet wall)', `Wall tile: ${o.tile} (${wallSqft} sq ft installed)`, r(wallSqft * tlo, wallSqft * thi), 'Richmond shower tiling labor $4-12/sq ft; tile $1.20-3.65/sq ft at Home Depot' + (tile[2] ? '; + pattern labor premium' : ''));
  add('New shower (closet wall)', 'One-piece vinyl shower pan, standard 60x36, installed', r(700, 1600), 'stock size; Home Depot 48x36 bases are $264-319, 60" ones cost a little more');
  add('New shower (closet wall)', 'Tiled niche', r(250, 700), 'not locally sourced');
  add('New shower (closet wall)', 'Framed 60" bypass sliding glass door, installed', r(550, 1000), 'Home Depot 48" framed sliders $322-514; 60" similar, + ~$200-400 install');

  // ---- Closet door
  add('Closet door (bedroom side)', 'Cut opening + header in the bedroom wall, prehung door, casing, paint', r(800, 1800), 'not locally sourced');

  // ---- Toilet into the old shower recess
  add('Toilet (old shower recess)', 'Remove fiberglass stall, drywall + paint the recess', r(500, 1200), 'not locally sourced');
  add('Toilet (old shower recess)', 'New basic toilet + install', r(300, 800), 'Richmond: $289-770 (Today\'s Homeowner), $320-840 (HomeBlue)');
  add('Toilet (old shower recess)', 'Move 3" toilet drain ~3 ft into the recess (old 2" shower drain too small), reuse vent; new supply', r(1000, 2500), 'today\'s toilet sits next to the recess, so this is a short move; not locally sourced');
  add('Toilet (old shower recess)', 'Open shelves above toilet', r(50, 200));
  add('Toilet (old shower recess)', 'Remove half wall, patch wall + finish floor where it stood', r(400, 1100));

  // ---- Vanity on the west wall
  add('Vanity (west wall)', `ARIEL Hamlet 66" white double vanity, quartz top + 2 undermount sinks included (Lowe's)`, r(VANITY_PRICE, VANITY_PRICE), 'your price, before tax/delivery', false);
  add('Vanity (west wall)', 'Two budget widespread faucets + drains', r(150, 400), '', false);
  add('Vanity (west wall)', 'Install + plumbing hookup (you supply the vanity)', r(400, 900), 'double vanity labor $450-950 (HomeGuide); Richmond avg $403 (Manta)');
  add('Vanity (west wall)', 'New sink drains + vent on the west wall (tie into the old tub drain), new supplies; cap old vanity lines', r(1200, 3000), 'assumes the old tub drain line can take two sinks; not locally sourced');
  add('Vanity (west wall)', 'Move sconce boxes + GFCI outlet to the west wall, patch window wall', r(400, 1000), 'not locally sourced');
  add('Vanity (west wall)', `Two ${(o.mirror || 'Round').toLowerCase()} mirrors, framed (off the shelf)`, r(100, 300), '', false);
  add('Vanity (west wall)', 'Two new sconces', r(150, 450), 'not locally sourced');

  // ---- Old tub corner
  add('Window corner', 'Freestanding 48" bench + cushion and baskets (purchased)', r(150, 500), '', false);
  add('Window corner', 'Cap tub supply lines (drain reused for the vanity)', r(200, 450), 'plumber visit; Richmond plumbers $75-150/hr + dispatch');

  // floor now runs into the old shower recess too
  addFinishes(o, add, Math.round(area(roomPoly()) + SHOWER.front * SHOWER.depth));
  return withContingency(add, items);
}

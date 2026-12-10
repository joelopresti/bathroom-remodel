import * as THREE from 'three';
import { DIM, std, box, cyl, sphere, roundedPoly, slab, basin, rectPts, alongEdge } from './helpers.js';
import * as TX from './textures.js';
import { toilet, towel } from './fixtures.js';
import { halfWall, TOILET_X } from './existing.js';
import { SHOWER, STALL_ALCOVE } from './shell.js';
const SHOWER_Z0 = STALL_ALCOVE.z0;

const { W, D, H } = DIM;

export const ALCOVE = { depth: 3.5, z0: 7.2 };

// Floor plan. v1: our plan (shower stays in its recess, vanity on the window wall).
// v2: the contractor's swap (Dec 2026): toilet into today's 46" shower recess, vanity on the
// west (towel) wall, a new 60x36 shower along the closet wall in the NE corner. The closet's
// bathroom door is closed off and the closet gets a new door from the bedroom side.
// v2 fixes the shower, toilet and tub-area choices, so those options don't apply to it.
export const LAYOUTS = {
  'v1: shower stays, vanity on window wall': 'v1',
  'v2: contractor swap (toilet in shower recess, new shower by closet)': 'v2',
};
export const isV2 = (o) => LAYOUTS[o.layout] === 'v2';
// v2's new shower: 36" deep off the closet (east) wall, 60" along it from the window wall.
// A new 4" partition closes the gap between its south end and the short square wall.
export const V2_SHOWER = { x0: W - 3, x1: W, z0: 0, z1: 5, wall: 4 / 12 };
// v2's vanity on the west wall (z range), clear of the window bench and the toilet recess.
export const V2_VANITY = { z0: 1.0, z1: 6.5 };

export const WALLS = {
  'Warm white': '#ece7dc',
  'Soft white': '#f3f1ec',
  'Greige': '#cfc7b9',
  'Mushroom': '#b9ad9c',
  'Pale blush': '#e6d3cb',
  'Sky blue': '#c3d2dc',
  'Sage': '#a9b5a0',
  'Olive': '#7f8466',
  'Original blue-gray': '#a9b4c6',
  'Deep navy': '#34435c',
  'Charcoal': '#46484c',
};
export const FLOORS = {
  // Budget floors: vinyl plank/tile (cheapest, waterproof) or basic porcelain/ceramic tile.
  'Gray tile-look vinyl': () => ({ map: TX.porcelain('#bdb8ae'), rough: 0.4 }),
  'Oak-look vinyl plank': () => ({ map: TX.oakPlank('#b98e5c'), rough: 0.5 }),
  'Walnut-look vinyl plank': () => ({ map: TX.oakPlank('#6e4e36'), rough: 0.5 }),
  'Warm gray porcelain': () => ({ map: TX.porcelain('#bdb8ae'), rough: 0.35 }),
  'Light concrete porcelain': () => ({ map: TX.porcelain('#d6d3cd'), rough: 0.35 }),
  'Black & white ceramic hex': () => ({ map: TX.hexMosaic('#f4f3ef', '#c9c5bc', '#1f2022', 0.1), rough: 0.25 }),
};
// Budget ceramic wall tile only (no zellige, marble or terrazzo).
export const TILES = {
  'White subway': () => ({ map: TX.subway('#f6f5f1') }),
  'White vertical stack': () => ({ map: TX.subway('#f6f5f1', '#d4d1c9', 0.02, { stack: true, vertical: true }) }),
  'Navy subway': () => ({ map: TX.subway('#2c3b55', '#d9d6cf', 0.05) }),
  'Black subway, white grout': () => ({ map: TX.subway('#1f2022', '#d9d6cf', 0.04) }),
  'Greige stacked': () => ({ map: TX.subway('#c9bfae', '#ece8e0', 0.05, { stack: true }) }),
  'White herringbone': () => ({ map: TX.herringbone('#f3f1ec', '#d0ccc3') }),
  'Sage herringbone': () => ({ map: TX.herringbone('#9eb09a', '#e2ded4', 0.06) }),
};
// The chosen vanity: ARIEL Hamlet 66" white double vanity with a Pure White quartz top and
// undermount sinks, $1,739 at Lowe's (top included). Lowe's blocks automated page reads, so the
// door/drawer layout is modeled as doors under each sink + a center drawer bank: check it against
// the listing.
export const VANITY_PRICE = 1739;
export const VANITIES = {
  'ARIEL Hamlet 66", white, quartz top': { color: '#f4f3ef' }, // $1,739: the price lives in cost.js only
};
export const VANITY_STYLES = {
  'Doors + center drawer bank': { tower: false },
};
// Mirror outlines in the wall plane, sized to sit between the backsplash and the sconces.
// w/h in feet; rt/rb = top/bottom corner radius; ellipse for round/oval.
export const MIRRORS = {
  'Round': { w: 2.0, h: 2.0, ellipse: true },
  'Arched': { w: 1.8, h: 2.6, rt: 0.9, rb: 0.04 },
  'Oval': { w: 1.7, h: 2.5, ellipse: true },
  'Pill': { w: 1.5, h: 2.6, rt: 0.75, rb: 0.75 },
  'Rounded rectangle': { w: 1.9, h: 2.5, rt: 0.25, rb: 0.25 },
  'Rectangle': { w: 1.9, h: 2.5, rt: 0.02, rb: 0.02 },
};
function mirrorPts(m, grow = 0) {
  const w = m.w + 2 * grow, h = m.h + 2 * grow;
  if (m.ellipse) {
    const pts = [];
    for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; pts.push(new THREE.Vector2(Math.cos(a) * w / 2, Math.sin(a) * h / 2)); }
    return pts;
  }
  const rt = Math.min(m.rt + grow, w / 2), rb = Math.min(m.rb + grow, w / 2);
  const pts = [], arc = (cx, cy, r, a0) => { for (let i = 0; i <= 16; i++) { const a = a0 + (i / 16) * Math.PI / 2; pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); } };
  arc(w / 2 - rt, h / 2 - rt, rt, 0);             // top right
  arc(-w / 2 + rt, h / 2 - rt, rt, Math.PI / 2);  // top left
  arc(-w / 2 + rb, -h / 2 + rb, rb, Math.PI);     // bottom left
  arc(w / 2 - rb, -h / 2 + rb, rb, -Math.PI / 2); // bottom right
  return pts;
}
const ringShape = (m, gIn, gOut) => { const sh = new THREE.Shape(mirrorPts(m, gOut)); sh.holes.push(new THREE.Path(mirrorPts(m, gIn))); return sh; };

export const TUBS = {
  'Freestanding oval': 'oval',
  'Built-in soaker, tiled': 'builtin',
  'Corner soaker, tiled (like today)': 'corner',
  'No tub: freestanding bench under the window': 'none',
};
// Both showers sit on a one-piece vinyl shower pan (molded low curb, center drain): no tiled
// floor and no bench. Walls are tiled to the ceiling.
// 'today' keeps today's walls: the existing 46" recess.
// 'walkin' enlarges the recess into a bigger walk-in (moves walls).
export const SHOWERS = {
  'Tiled, in today\'s 46" opening': 'today',
  'Bigger walk-in (moves walls)': 'walkin',
};
// Today the toilet sits in a ~32" space between the shower glass and the switch-wall corner
// (code minimum 30"). The only other spot that fits without moving walls is the towel wall
// (west wall, centered between the tub area and the shower opening): drain moves ~4-6 ft, and the
// toilet ends up in view of the vanity/doorway; the nook it leaves stays open and
// the half wall that screened it comes out.
export const TOILETS = {
  'Where it is, cabinet above': 'cabinet',
  'Where it is, open shelves above': 'shelves',
  'Moved to towel wall (drain moves), half wall removed, nook left open': 'towelwall',
};
// Where the tub-area footprint ends along the west wall (z), per tub choice.
const TUB_EDGE_Z = { oval: 3.3, clawfoot: 3.3, builtin: 2.75, corner: 4.9, none: 1.6 };
/** Moved toilet's centerline on the west wall: halfway between the tub area and the shower opening. */
export function towelWallToiletZ(o) {
  const z1 = SHOWERS[o.shower] === 'walkin' ? ALCOVE.z0 : SHOWER_Z0;
  return ((TUB_EDGE_Z[TUBS[o.tub]] ?? 4.9) + z1) / 2;
}
export const HARDWARE = {
  'Brushed brass': { color: '#c6a15a', rough: 0.3 },
  'Matte black': { color: '#1d1d1f', rough: 0.55 },
  'Polished chrome': { color: '#dfe3e6', rough: 0.12, glow: '#7b8186' },
};

export const REMODEL_DEFAULTS = {
  layout: Object.keys(LAYOUTS)[0],
  wall: 'Warm white', floor: 'Gray tile-look vinyl', tile: 'White subway', vanity: Object.keys(VANITIES)[0],
  vstyle: 'Doors + center drawer bank', tub: 'No tub: freestanding bench under the window', hardware: 'Polished chrome',
  shower: 'Tiled, in today\'s 46" opening', toilet: 'Moved to towel wall (drain moves), half wall removed, nook left open', mirror: 'Round',
};

export function remodelMaterials(o) {
  const hw = HARDWARE[o.hardware];
  return {
    wallMat: std(WALLS[o.wall], { roughness: 0.92 }),
    trimMat: std('#f8f7f3', { roughness: 0.4 }),
    hardwareMat: std(hw.color, { metalness: 0.9, roughness: hw.rough, emissive: hw.glow || '#000000', emissiveIntensity: 0.6 }),
  };
}

export function floorMaterial(o) {
  const f = FLOORS[o.floor]();
  return std('#ffffff', { map: TX.fit(f.map, 1, 1), roughness: f.rough });
}

export function buildRemodel(root, mats, o) {
  const { wallMat, trimMat, hardwareMat: hw } = mats;
  const lights = [];
  const white = std('#f7f7f5', { roughness: 0.35 });
  const acrylic = std('#fbfbfa', { roughness: 0.18 });
  const tileDef = TILES[o.tile]();
  const mkTile = (w, h) => std('#ffffff', { map: TX.fit(tileDef.map, w, h), roughness: 0.2 });
  const tileWorld = () => { const t = tileDef.map.clone(); t.needsUpdate = true; return std('#ffffff', { map: t, roughness: 0.25 }); };
  const vdef = VANITIES[o.vanity];
  const woodMat = (w, h) => std('#ffffff', { map: TX.fit(TX.walnut(vdef.base), w, h), roughness: 0.5 });
  const cabMat = vdef.kind === 'wood' ? woodMat(2.5, 1.5) : std(vdef.color, { roughness: 0.5 });

  const v2 = isV2(o);
  // ---------------- Tub area (under the window, NW corner) ----------------
  // v2: no tub; the bench slides east so the vanity can start near the window corner
  buildTub(root, v2 ? 'none' : TUBS[o.tub], { hw, acrylic, white, mkTile, tileWorld, cabMat, lights, benchX: v2 ? 2.1 : 0.65 });

  // ---------------- Shower ----------------
  if (v2) buildV2Shower(root, { hw, mkTile, wallMat, lights });
  else if (SHOWERS[o.shower] === 'today') buildTodayShower(root, { hw, mkTile, tileWorld, lights });
  else {
  // Straight walk-in (SW corner, full-height tile): needs the corner squared off
  const sz0 = ALCOVE.z0, sz1 = D, sxd = ALCOVE.depth, top = H;
  const sh = new THREE.Group();
  sh.position.x = -sxd; // recessed alcove; glass is flush with the wall
  root.add(sh);
  { const l = new THREE.PointLight('#ffe6c0', 12, 10, 2); l.position.set(-sxd / 2, 6.0, (sz0 + sz1) / 2); lights.push(l); }
  const wallTile = (w, h) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mkTile(w, h));
  const back = wallTile(sz1 - sz0, top); back.rotation.y = Math.PI / 2; back.position.set(0.02, top / 2, (sz0 + sz1) / 2); sh.add(back);
  const south = wallTile(sxd, top); south.rotation.y = Math.PI; south.position.set(sxd / 2, top / 2, sz1 - 0.02); sh.add(south);
  const north = wallTile(sxd, top); north.position.set(sxd / 2, top / 2, sz0 + 0.01); sh.add(north);
  north.rotation.y = 0;
  // north side is a thin tiled wall, give it thickness and a tiled outer face
  [back, south, north].forEach((m) => { m.receiveShadow = true; });
  // one-piece vinyl pan with a molded curb at the glass line
  showerPan(sh, 0, sz0, sxd, sz1, 'x');
  // niche (recessed look): dark frame + shelf
  sh.add(box(0.0, 3.9, 8.7, 0.1, 5.2, 10.7, std('#9b968b', { roughness: 0.9 })));
  sh.add(box(0.1, 3.9, 8.7, 0.14, 5.2, 10.7, std('#b3aea3', { roughness: 0.8 })));
  sh.add(box(0.1, 4.52, 8.7, 0.16, 4.58, 10.7, std('#d9d4c9', { roughness: 0.4 }), false));
  for (const [x, y, r, c] of [[0.2, 4.6, 0.07, '#d8c9b3'], [0.2, 4.6, 0.06, '#9aa58f']]) {
    sh.add(cyl(r, 0.5, std(c, { roughness: 0.6 }), x, y, [9.05, 9.5][c === '#9aa58f' ? 1 : 0], 16));
  }
  // rain head + handheld + valve
  sh.add(cyl(0.03, 0.7, hw, 1.9, 7.3, 9.6, 12));
  sh.add(cyl(0.45, 0.05, hw, 1.9, 7.28, 9.6, 36));
  sh.add(cyl(0.025, 0.1, hw, 1.9, 7.2, 9.6, 12));
  sh.add(box(0.02, 3.9, sz1 - 0.12, 0.15, 4.0, sz1 - 0.02, hw, false));
  const valve = cyl(0.22, 0.05, hw, 1.8, 3.8, sz0 + 0.06, 24); valve.rotation.x = Math.PI / 2; valve.position.set(1.8, 3.8, sz0 + 0.1); sh.add(valve);
  const wand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 10), hw);
  wand.position.set(0.08, 4.6, 7.9); sh.add(wand);
  // framed bypass sliding glass door on the pan's curb (opening runs north from the south wall)
  { const d = new THREE.Group(); d.position.set(sxd, 0, sz1); d.rotation.y = Math.PI / 2; sh.add(d); slidingDoor(d, sz1 - sz0, hw); }
  // ceiling recessed shower light
  sh.add(cyl(0.2, 0.03, std('#fff4de', { emissive: '#ffe6bb', emissiveIntensity: 1.4 }), 1.6, H - 0.03, 8.9, 24));
  }

  // ---------------- Toilet + half wall (half wall refreshed with an oak cap) ----------------
  const toiletAt = v2 ? 'recess' : TOILETS[o.toilet];
  if (toiletAt === 'recess') buildV2ToiletRecess(root, { o, hw, cabMat, vdef });
  else if (toiletAt === 'towelwall') {
    // toilet on the west wall, facing east, halfway between the tub area and the shower opening
    const tz = towelWallToiletZ(o);
    const t = toilet(0, 0, { modern: true });
    t.rotation.y = -Math.PI / 2; // tank against x = 0, bowl pointing east
    t.position.set(0, 0, tz);
    root.add(t);
    // small shelf above it
    const shelfMat = vdef.kind === 'wood' ? cabMat : std('#9b7a52', { roughness: 0.45 });
    root.add(box(0, 5.0, tz - 1.0, 0.7, 5.1, tz + 1.0, shelfMat));
    root.add(cyl(0.12, 0.3, std('#6c8a70', { roughness: 0.5 }), 0.35, 5.1, tz + 0.5, 12));
    root.add(cyl(0.2, 0.36, std('#e8e1d6', { roughness: 1 }), 0.35, 5.1, tz - 0.4, 16));
    // the freed nook by the shower is left open (no storage piece)
  } else root.add(toilet(TOILET_X, D, { modern: true }));
  if (toiletAt === 'recess') {
    // today's toilet spot (between the recess and the switch wall) opens up: towel bar on the back wall
    for (const x of [0.45, 2.25]) root.add(box(x, 4.55, D - 0.2, x + 0.06, 4.65, D, hw));
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.86, 10), hw);
    bar.rotation.z = Math.PI / 2; bar.position.set(1.38, 4.6, D - 0.18); root.add(bar);
    root.add(box(0.7, 2.85, D - 0.2, 2.05, 4.66, D - 0.12, std('#ffffff', { map: TX.fit(TX.fabric('#e8e1d6'), 1.35, 1.8), roughness: 1 })));
  }
  if (toiletAt === 'shelves') {
    const shelfMat = vdef.kind === 'wood' ? cabMat : std('#9b7a52', { roughness: 0.45 });
    for (const y of [4.9, 5.7, 6.5]) root.add(box(TOILET_X - 1.0, y, D - 0.75, TOILET_X + 1.0, y + 0.1, D, shelfMat));
    for (const [x, c, y] of [[TOILET_X - 0.6, '#e8e1d6', 5.0], [TOILET_X - 0.15, '#9fb0a0', 5.0], [TOILET_X + 0.5, '#e8e1d6', 5.0]]) root.add(cyl(0.22, 0.4, std(c, { roughness: 1 }), x, y, D - 0.35, 16));
    root.add(cyl(0.16, 0.45, std('#d9d2c4', { roughness: 0.6 }), TOILET_X - 0.4, 5.8, D - 0.35, 16));
    root.add(cyl(0.12, 0.3, std('#6c8a70', { roughness: 0.5 }), TOILET_X + 0.5, 6.6, D - 0.35, 12));
  } else if (toiletAt === 'cabinet') {
    // storage cabinet over the toilet
    const c0 = TOILET_X - 0.95, c1 = TOILET_X + 0.95, cd = 0.75, cy0 = 4.9, cy1 = 7.0;
    root.add(box(c0, cy0, D - cd, c1, cy1, D, cabMat));
    for (const [a, b, L] of [[c0, TOILET_X, true], [TOILET_X, c1, false]]) {
      root.add(box(a + 0.02, cy0 + 0.02, D - cd - 0.04, b - 0.02, cy1 - 0.02, D - cd, cabMat));
      const px = L ? b - 0.14 : a + 0.1;
      root.add(box(px, cy0 + 0.15, D - cd - 0.1, px + 0.04, cy0 + 0.7, D - cd - 0.04, hw));
    }
  }
  // the half wall only screens the toilet in today's spot; when the toilet moves it comes out
  if (toiletAt !== 'towelwall' && toiletAt !== 'recess') {
    const pony = halfWall(wallMat, trimMat, { cap: std('#9b7a52', { roughness: 0.45 }), base: 0.5 });
    root.add(pony.group);
    pony.group.add(cyl(0.12, 0.26, std('#f2efe8', { roughness: 0.8 }), pony.len - 0.4, pony.topY, pony.thick / 2, 20));
    pony.group.add(cyl(0.05, 0.1, std('#6c8a70', { roughness: 0.5 }), pony.len - 1.0, pony.topY, pony.thick / 2, 12));
  }

  // ---------------- Floor-standing double vanity (full storage to the floor) ----------------
  // 66" (5.5 ft): 4" longer than today's 62" run. Ends ~0.6" off the east wall; the tub area
  // gives up the rest (it now ends at x = 5.4).
  // Built against the window wall (wall at z = 0, room at +z); v2 turns the group onto the west
  // wall, facing east, between V2_VANITY.z0 and z1.
  const vg = new THREE.Group(), vlights = [];
  root.add(vg);
  const vx0 = 5.45, vx1 = 10.95, vd = 1.75, vy1 = 2.85, kick = 0.33;
  const tower = VANITY_STYLES[o.vstyle].tower;
  const shadowMat = std('#2a2826', { roughness: 0.9 });
  vg.add(box(vx0 + 0.05, 0, 0, vx1 - 0.05, kick, vd - 0.25, shadowMat));        // recessed toe kick
  vg.add(box(vx0, kick, 0, vx1, vy1 - 0.5, vd - 0.06, cabMat));                  // carcass
  { // carcass top band with openings for the undermount bowls
    const band = new THREE.Shape(rectPts(vx0, 0, vx1, vd - 0.06).map(([x, z]) => new THREE.Vector2(x, z)));
    const cw = (vx1 - vx0 - (VANITY_STYLES[o.vstyle].tower ? 1.0 : 1.5)) / 2;
    for (const sx of [vx0 + cw / 2, vx1 - cw / 2]) band.holes.push(new THREE.Path(rectPts(sx - 0.9, 0.4, sx + 0.9, 1.4).map(([x, z]) => new THREE.Vector2(x, z))));
    vg.add(slab(band, vy1 - 0.5, vy1, cabMat));
  }
  const front = (a, b, y0, y1, kind) => {
    vg.add(box(a + 0.025, y0 + 0.025, vd - 0.06, b - 0.025, y1 - 0.025, vd, cabMat));
    // shaker frame on painted fronts; flat slab on wood
    if (vdef.kind !== 'wood' && y1 - y0 > 0.5) {
      const r = 0.12, fz = vd, fz1 = vd + 0.025;
      vg.add(box(a + 0.025, y0 + 0.025, fz, a + 0.025 + r, y1 - 0.025, fz1, cabMat));
      vg.add(box(b - 0.025 - r, y0 + 0.025, fz, b - 0.025, y1 - 0.025, fz1, cabMat));
      vg.add(box(a + 0.025, y0 + 0.025, fz, b - 0.025, y0 + 0.025 + r, fz1, cabMat));
      vg.add(box(a + 0.025, y1 - 0.025 - r, fz, b - 0.025, y1 - 0.025, fz1, cabMat));
    }
    const pz = vd + 0.03;
    if (kind === 'drawer') {
      const cx = (a + b) / 2, pw = Math.min(0.5, (b - a) * 0.3), py = y1 - Math.min(0.22, (y1 - y0) / 2);
      vg.add(box(cx - pw, py - 0.025, pz, cx + pw, py + 0.025, pz + 0.07, hw));
    } else {
      const px = kind === 'doorL' ? b - 0.15 : a + 0.12;
      vg.add(box(px, vy1 - 0.85, pz, px + 0.04, vy1 - 0.25, pz + 0.07, hw));
    }
  };
  // layout: [sink cabinet | center bank | sink cabinet]
  const centerW = tower ? 1.0 : 1.5;
  const cx0 = (vx0 + vx1) / 2 - centerW / 2, cx1 = cx0 + centerW;
  for (const [a, b] of [[vx0, cx0], [cx1, vx1]]) {
    if (tower) {
      // drawer vanity: false front under the sink + two deep drawers
      front(a, b, vy1 - 0.55, vy1, 'drawer');
      front(a, b, kick + 1.05, vy1 - 0.55, 'drawer');
      front(a, b, kick, kick + 1.05, 'drawer');
    } else {
      const m = (a + b) / 2;
      front(a, m, kick, vy1, 'doorL');
      front(m, b, kick, vy1, 'doorR');
    }
  }
  const n = 4, step = (vy1 - kick) / n;
  for (let i = 0; i < n; i++) front(cx0, cx1, kick + i * step, kick + (i + 1) * step, 'drawer');
  const sinkCenters = [(vx0 + cx0) / 2, (cx1 + vx1) / 2];
  const topShape = roundedPoly(rectPts(vx0 - 0.04, 0, vx1 + 0.04, vd + 0.08), 0.03);
  const sinkHalf = [0.85, 0.48];
  for (const sx of sinkCenters) topShape.holes.push(new THREE.Path(roundedPoly(rectPts(sx - sinkHalf[0], 0.45, sx + sinkHalf[0], 1.35), 0.12).getPoints(12)));
  const topMat = std('#f7f7f4', { roughness: 0.3 }); // Pure White quartz (solid, no veining)
  vg.add(slab(topShape, vy1, vy1 + 0.14, topMat));
  vg.add(box(vx0 - 0.04, vy1 + 0.14, 0, vx1 + 0.04, vy1 + 0.5, 0.05, topMat)); // backsplash
  for (const sx of sinkCenters) {
    vg.add(basin(roundedPoly(rectPts(sx - sinkHalf[0], 0.45, sx + sinkHalf[0], 1.35), 0.12), vy1 - 0.45, vy1 + 0.13, std('#f6f6f4', { roughness: 0.15, side: THREE.DoubleSide })));
    vg.add(cyl(0.08, 0.02, hw, sx, vy1 - 0.44, 0.9, 16));
    // deck-mount widespread faucet behind the bowl: arched spout + two lever handles
    const fy = vy1 + 0.14, fz = 0.27;
    vg.add(cyl(0.07, 0.04, hw, sx, fy, fz, 20));
    vg.add(cyl(0.045, 0.7, hw, sx, fy, fz, 14));
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 10, 20, Math.PI), hw);
    arc.rotation.y = -Math.PI / 2; arc.position.set(sx, fy + 0.7, fz + 0.2); vg.add(arc);
    vg.add(cyl(0.03, 0.08, hw, sx, fy + 0.62, fz + 0.4, 12));
    for (const d of [-0.4, 0.4]) {
      vg.add(cyl(0.05, 0.2, hw, sx + d, fy, fz, 14));
      vg.add(box(sx + d - 0.02, fy + 0.18, fz - 0.02, sx + d + 0.02, fy + 0.22, fz + 0.22, hw));
    }
  }
  // mirrors (chosen shape, thin frame) + backlit glow; bottom held just above the backsplash
  const mir = std('#c9d3de', { metalness: 0.7, roughness: 0.05, emissive: '#8c97a4', emissiveIntensity: 0.65 });
  const mdef = MIRRORS[o.mirror] || MIRRORS.Round;
  const my = mdef.h > 2.2 ? 5.25 : 5.3;
  const haloMat = new THREE.MeshBasicMaterial({ color: '#ffe3b0', transparent: true, opacity: 0.55, toneMapped: false });
  for (const sx of sinkCenters) {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(mirrorPts(mdef))), mir);
    m.position.set(sx, my, 0.06); vg.add(m);
    const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(ringShape(mdef, -0.01, 0.05), { depth: 0.05, bevelEnabled: false }), hw);
    frame.position.set(sx, my, 0.03); vg.add(frame);
    const halo = new THREE.Mesh(new THREE.ShapeGeometry(ringShape(mdef, 0.07, 0.17)), haloMat);
    halo.position.set(sx, my, 0.02); vg.add(halo);
  }
  const mx = (sinkCenters[0] + sinkCenters[1]) / 2, ctop = vy1 + 0.14;
  if (tower) {
    // linen tower sitting on the counter between the mirrors: two doors + open cubby at the bottom
    const td = 1.0, ty0 = ctop, ty1 = 7.0;
    vg.add(box(cx0, ty0, 0, cx1, ty1, td - 0.05, cabMat));
    vg.add(box(cx0 + 0.06, ty0, 0.05, cx1 - 0.06, ty0 + 0.7, td - 0.05, shadowMat)); // open cubby
    for (const [a, b, kind] of [[cx0, mx, 'L'], [mx, cx1, 'R']]) {
      vg.add(box(a + 0.02, ty0 + 0.75, td - 0.05, b - 0.02, ty1 - 0.02, td, cabMat));
      const px = kind === 'L' ? b - 0.12 : a + 0.08;
      vg.add(box(px, ty0 + 0.95, td, px + 0.04, ty0 + 1.55, td + 0.07, hw));
    }
    vg.add(box(cx0 + 0.2, ty0, 0.3, cx1 - 0.2, ty0 + 0.25, 0.8, std('#e9e3d8', { roughness: 0.9 }))); // rolled towels
  } else {
    // wood tray on the counter between the sinks
    vg.add(box(mx - 0.3, ctop, 0.25, mx + 0.3, ctop + 0.06, 0.7, std('#8a6a4b', { roughness: 0.5 })));
  }
  // today's center outlet stays where it is, just above the backsplash (inside the tower's open cubby)
  vg.add(box(mx - 0.1, ctop + 0.4, 0, mx + 0.1, ctop + 0.72, 0.03, std('#f8f7f3', { roughness: 0.4 }), false));
  // new sconces on today's two junction boxes above the mirrors: round backplate, short arm,
  // opal-glass shade facing down
  const shadeMat = std('#fff3d6', { emissive: '#ffe2a8', emissiveIntensity: 1.3, roughness: 0.3 });
  for (const lx of [6.8, 9.6]) {
    const sy = 6.95;
    const plate = cyl(0.14, 0.04, hw, 0, 0, 0, 24); plate.rotation.x = Math.PI / 2; plate.position.set(lx, sy, 0.02); vg.add(plate);
    vg.add(box(lx - 0.025, sy - 0.025, 0.04, lx + 0.025, sy + 0.025, 0.42, hw));
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.32, 28, 1, true), hw);
    shade.material = hw; shade.position.set(lx, sy - 0.08, 0.5); vg.add(shade);
    vg.add(cyl(0.22, 0.03, shadeMat, lx, sy - 0.25, 0.5, 28));
    const l = new THREE.PointLight('#ffdcab', 9, 12, 2); l.position.set(lx, sy - 0.4, 0.7); vlights.push(l);
  }
  // counter accessories
  vg.add(cyl(0.11, 0.5, std('#d9d2c4', { roughness: 0.6 }), sinkCenters[0] - 0.95, ctop, 0.4, 20));
  vg.add(cyl(0.1, 0.42, std('#26302a', { roughness: 0.5 }), sinkCenters[1] + 0.95, ctop, 0.4, 20));

  if (v2) {
    vg.rotation.y = Math.PI / 2; // local +z (into the room) -> world +x; local x -> world -z
    vg.position.z = V2_VANITY.z1 + vx0;
  }
  vg.updateMatrix();
  for (const l of vlights) { l.position.applyMatrix4(vg.matrix); lights.push(l); }

  // ---------------- Accessories ----------------
  // plain towel bar on the west wall (gives way to the toilet or the v2 vanity)
  if (toiletAt !== 'towelwall' && !v2) {
    for (const z of [5.35, 6.75]) root.add(box(0.0, 4.55, z, 0.2, 4.65, z + 0.06, hw));
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.46, 10), hw);
    bar.rotation.x = Math.PI / 2; bar.position.set(0.18, 4.6, 6.08); root.add(bar);
    root.add(towel(0.2, 5.5, 6.65, 4.6, 1.8, '#e8e1d6'));
  }
  // art
  const art = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), std('#ffffff', { map: TX.abstractArt(), roughness: 0.8 }));
  if (v2) {
    // v2: the west wall has the vanity, so the art goes on the window wall between the window and the shower
    const ax = 6.35;
    art.position.set(ax, 5.5, 0.07); art.castShadow = true; root.add(art);
    root.add(box(ax - 1.15, 4.35, 0, ax + 1.15, 6.65, 0.06, std('#3a2f26')));
  } else {
    const artZ = toiletAt === 'towelwall' ? 1.55 : 2.0;
    art.rotation.y = Math.PI / 2; art.position.set(0.07, 5.5, artZ); art.castShadow = true; root.add(art);
    root.add(box(0, 4.35, artZ - 1.15, 0.06, 6.65, artZ + 1.15, std('#3a2f26')));
    const inner = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), art.material);
    inner.rotation.y = Math.PI / 2; inner.position.set(0.075, 5.5, artZ); root.add(inner);
  }
  // runner in front of the vanity
  const run = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.1), std('#ffffff', { map: TX.fit(TX.fabric('#cdbfae'), 4.6, 1.1), roughness: 1 }));
  run.rotation.x = -Math.PI / 2; run.receiveShadow = true; root.add(run);
  if (v2) { run.rotation.z = Math.PI / 2; run.position.set(2.5, 0.025, (V2_VANITY.z0 + V2_VANITY.z1) / 2); }
  else run.position.set(8.3, 0.025, 2.9);
  // bath mat in front of the shower glass, clear of the toilet
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.4), std('#ffffff', { map: TX.fit(TX.fabric('#e1dacd'), 1.9, 2.4), roughness: 1 }));
  mat.rotation.set(-Math.PI / 2, 0, Math.PI / 2); mat.receiveShadow = true; root.add(mat);
  if (v2) { mat.rotation.z = 0; mat.position.set(V2_SHOWER.x0 - 1.05, 0.025, (V2_SHOWER.z0 + V2_SHOWER.z1) / 2); }
  else mat.position.set(1.3, 0.025, 8.35);

  // ---------------- Lighting: recessed cans + vanity + window ----------------
  const canMat = std('#fff4de', { emissive: '#ffe6bb', emissiveIntensity: 1.4 });
  const cans = v2
    // vanity, room center, shower (wet-rated), toilet recess, by the entry
    ? [[2.6, 3.8], [5.6, 4.6], [(V2_SHOWER.x0 + V2_SHOWER.x1) / 2, 2.5], [-SHOWER.depth / 2, (SHOWER_Z0 + D) / 2], [2.6, 8.8]]
    : [[2.6, 3.4], [6.2, 3.3], [9.4, 3.4], [TOILET_X, 9.4], [toiletAt === 'towelwall' ? 1.6 : 2.3, 6.3]];
  cans.forEach(([x, z], i) => {
    root.add(cyl(0.3, 0.03, canMat, x, H - 0.03, z, 24));
    const l = new THREE.PointLight('#ffe2b8', i === 1 ? 30 : 22, 0, 2);
    l.position.set(x, H - 0.4, z);
    if (i === 1 || i === 3) { l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.bias = -0.003; l.shadow.radius = 5; }
    lights.push(l);
  });

  return { lights, windowLight: { intensity: 7, color: '#e4efff' } };
}

/**
 * Tub area under the window (NW corner, x 0..5.4, z 0..~4.9).
 * kind: 'oval' | 'clawfoot' | 'builtin' | 'corner' | 'none'
 */
function buildTub(root, kind, { hw, acrylic, white, mkTile, cabMat, benchX = 0.65 }) {
  const quartz = std('#f4f2ee', { roughness: 0.25 });
  const tilePlane = (w, h, mat = mkTile(w, h)) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; return m; };
  // tiled backsplash on the north (window) and west walls, stopping under the window apron
  const splash = (zLen, y0, y1 = 3.1, xLen = 5.4) => {
    const n = tilePlane(xLen, y1 - y0); n.position.set(xLen / 2, (y0 + y1) / 2, 0.02); root.add(n);
    const w = tilePlane(zLen, y1 - y0); w.rotation.y = Math.PI / 2; w.position.set(0.02, (y0 + y1) / 2, zLen / 2); root.add(w);
    root.add(box(0, y1, 0, xLen, y1 + 0.06, 0.08, quartz));
    root.add(box(0, y1, 0, 0.08, y1 + 0.06, zLen, quartz));
  };
  // tub-rim-mount filler on the tub's east end: two posts, gooseneck spout + handshower cradle
  const rimFiller = (fx, fy, fz) => {
    const g = new THREE.Group();
    for (const d of [-0.3, 0.3]) {
      g.add(cyl(0.04, 0.35, hw, 0, 0, d, 12));
      g.add(box(-0.02, 0.33, d - 0.1, 0.02, 0.37, d + 0.1, hw));
    }
    g.add(cyl(0.045, 0.55, hw, 0, 0, 0, 14));
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 10, 20, Math.PI), hw);
    arc.position.set(-0.22, 0.55, 0); g.add(arc);
    g.add(cyl(0.03, 0.08, hw, -0.44, 0.47, 0, 12));
    const hs = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.35, 12), hw);
    hs.rotation.x = Math.PI / 2; hs.position.set(0.02, 0.42, -0.55); g.add(hs);
    g.position.set(fx, fy, fz);
    root.add(g);
  };
  const deckFaucet = (fx, fz, rotY = 0) => {
    const g = new THREE.Group();
    g.add(cyl(0.05, 0.75, hw, 0, 0, 0, 14));
    const sp = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 10, 20, Math.PI), hw);
    sp.position.set(0.22, 0.75, 0); g.add(sp);
    for (const d of [-0.35, 0.35]) { g.add(cyl(0.035, 0.2, hw, 0, 0, d, 10)); g.add(box(-0.02, 0.2, d - 0.12, 0.02, 0.24, d + 0.12, hw)); }
    g.position.set(fx, 0, fz); g.rotation.y = rotY;
    return g;
  };

  if (kind === 'oval' || kind === 'clawfoot') {
    const claw = kind === 'clawfoot';
    const prof = claw
      ? [[0.0, 0.3], [0.72, 0.34], [0.84, 1.0], [0.9, 1.62], [0.93, 1.66], [0.97, 1.6], [0.98, 1.0], [0.86, 0.12], [0.5, 0.0], [0.0, 0.0]]
      : [[0.0, 0.3], [0.7, 0.36], [0.8, 1.0], [0.88, 1.8], [0.955, 1.86], [0.99, 1.76], [1.0, 1.0], [0.9, 0.2], [0.55, 0.04], [0.0, 0.04]];
    const tub = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 64),
      new THREE.MeshStandardMaterial({ color: '#fbfbfa', roughness: 0.16, side: THREE.DoubleSide }));
    tub.scale.set(claw ? 2.5 : 2.4, 1, claw ? 1.3 : 1.35);
    tub.position.set(2.8, claw ? 0.45 : 0.05, 1.95);
    tub.castShadow = tub.receiveShadow = true;
    root.add(tub);
    if (claw) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.04, 12, 72), acrylic);
      rim.rotation.x = Math.PI / 2; rim.scale.set(2.5, 1.3, 1); rim.position.set(2.8, 0.45 + 1.64, 1.95); root.add(rim);
      for (const [dx, dz] of [[-1.55, -0.6], [1.55, -0.6], [-1.55, 0.6], [1.55, 0.6]]) {
        root.add(sphere(0.13, hw, 2.8 + dx, 0.2, 1.95 + dz, 1, 1.4, 1));
        root.add(sphere(0.1, hw, 2.8 + dx * 1.05, 0.06, 1.95 + dz * 1.1, 1.3, 0.5, 1.3));
      }
    } else {
      root.add(cyl(0.6, 0.05, std('#2b2b2b'), 2.8, 0, 1.95, 32)); // plinth shadow
    }
    rimFiller(claw ? 5.05 : 4.98, claw ? 0.45 + 1.66 : 0.05 + 1.86, 1.95);
    return;
  }

  if (kind === 'builtin') {
    // 66" x 32" soaker dropped into a tiled platform along the window wall
    const x1 = 5.38, z1 = 2.75, top = 1.75;
    const shape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(x1, 0), new THREE.Vector2(x1, z1), new THREE.Vector2(0, z1)]);
    const hole = roundedPoly(rectPts(0.45, 0.45, x1 - 0.4, z1 - 0.35), 0.6);
    shape.holes.push(new THREE.Path(hole.getPoints(24)));
    root.add(slab(shape, top - 0.12, top, quartz));
    root.add(box(0.05, 0, 0.05, x1 - 0.03, top - 0.12, z1 - 0.03, white));
    root.add(basin(roundedPoly(rectPts(0.45, 0.45, x1 - 0.4, z1 - 0.35), 0.6), 0.45, top - 0.02, acrylic));
    const f = tilePlane(x1, top - 0.12); f.position.set(x1 / 2, (top - 0.12) / 2, z1 + 0.005); root.add(f);
    const e = tilePlane(z1, top - 0.12); e.rotation.y = Math.PI / 2; e.position.set(x1 + 0.005, (top - 0.12) / 2, z1 / 2); root.add(e);
    splash(z1, top);
    root.add(deckFaucet(x1 / 2, 0.22, -Math.PI / 2));
    return;
  }

  if (kind === 'corner') {
    // today's corner footprint, refreshed: quartz deck, tiled apron and splash, new deck faucet
    const deckPts = [[0, 0], [5.4, 0], [5.4, 2.3], [2.9, 4.9], [0, 4.9]];
    const basinPts = [[0.55, 0.5], [5.0, 0.5], [5.0, 2.45], [2.8, 4.4], [0.55, 4.4]];
    const deck = roundedPoly(deckPts, 0.1), bas = roundedPoly(basinPts, 0.9), top = 1.65;
    deck.holes.push(new THREE.Path(bas.getPoints(24)));
    root.add(slab(deck, top - 0.12, top, quartz));
    root.add(slab(roundedPoly(deckPts, 0.1), 0, top - 0.12, white));
    root.add(basin(roundedPoly(basinPts, 0.9), 0.45, top - 0.02, acrylic));
    // tiled apron on the three exposed faces (edges run so each plane faces out of the deck)
    for (const [x1, z1, x2, z2] of [[5.4, 2.3, 5.4, 0], [2.9, 4.9, 5.4, 2.3], [0, 4.9, 2.9, 4.9]]) {
      const L = Math.hypot(x2 - x1, z2 - z1);
      const p = tilePlane(L, top - 0.12);
      p.position.y = (top - 0.12) / 2;
      alongEdge(p, x1, z1, x2, z2);
      // nudge just proud of the deck, along the plane's facing direction (out of the deck)
      p.position.x += (-(z2 - z1) / L) * 0.006; p.position.z += ((x2 - x1) / L) * 0.006;
      root.add(p);
    }
    splash(4.9, top);
    root.add(deckFaucet(4.45, 3.05, -Math.PI / 4));
    return;
  }

  // 'none': a freestanding 48" bench under the window (bought, not built in): centered on the
  // window, ~2" off the wall and clear of the vanity (v2 slides it east, past the west-wall vanity).
  // Legs, a lower shelf with two baskets, cushion.
  const bx0 = benchX, bx1 = benchX + 4, bz0 = 0.15, bz1 = 1.4, bh = 1.5, lg = 0.12;
  for (const x of [bx0, bx1 - lg]) for (const z of [bz0, bz1 - lg]) root.add(box(x, 0, z, x + lg, bh - 0.1, z + lg, cabMat));
  root.add(box(bx0 - 0.03, bh - 0.12, bz0 - 0.03, bx1 + 0.03, bh, bz1 + 0.03, cabMat));        // seat top
  root.add(box(bx0 + lg, bh - 0.3, bz0, bx1 - lg, bh - 0.12, bz0 + 0.06, cabMat));             // aprons
  root.add(box(bx0 + lg, bh - 0.3, bz1 - 0.06, bx1 - lg, bh - 0.12, bz1, cabMat));
  root.add(box(bx0 + lg, 0.35, bz0 + 0.02, bx1 - lg, 0.42, bz1 - 0.02, cabMat));               // lower shelf
  const basket = std('#b89b72', { roughness: 0.95 });
  for (const cx of [(bx0 + bx1) / 2 - 0.95, (bx0 + bx1) / 2 + 0.95]) root.add(box(cx - 0.75, 0.42, bz0 + 0.12, cx + 0.75, 1.0, bz1 - 0.1, basket));
  root.add(box(bx0 + 0.02, bh, bz0 + 0.02, bx1 - 0.02, bh + 0.22, bz1 - 0.02, std('#ffffff', { map: TX.fit(TX.fabric('#d8cfc0'), 4, 1.25), roughness: 1 })));
  for (const [x, c] of [[bx0 + 0.55, '#9fb0a0'], [bx1 - 0.65, '#c9a98a']]) {
    const p = box(x - 0.35, bh + 0.22, bz0 + 0.1, x + 0.35, bh + 0.9, bz0 + 0.4, std(c, { roughness: 1 })); p.rotation.x = -0.15; root.add(p);
  }
}

/**
 * Budget framed bypass sliding shower door: wall jambs, top and bottom tracks and two overlapping
 * glass panels with towel-bar handles. Frame: local x along the opening (0..len), stands on the
 * pan curb at z = 0, +z = room side.
 */
function slidingDoor(g, len, frame) {
  const top = 6.6, t = PAN_CURB;
  g.add(box(0, top - 0.12, -0.06, len, top, 0.08, frame));                  // top track
  g.add(box(0, t, -0.06, len, t + 0.08, 0.08, frame));                      // bottom track
  for (const x of [0, len - 0.08]) g.add(box(x, t, -0.06, x + 0.08, top, 0.08, frame)); // wall jambs
  const glass = new THREE.MeshPhysicalMaterial({ color: '#e8efe9', transparent: true, opacity: 0.16, roughness: 0.1, metalness: 0, depthWrite: false, side: THREE.DoubleSide });
  const ph = top - 0.12 - (t + 0.08), pw = len * 0.53;
  for (const [x0, z, bx] of [[0.08, 0.03, 0.45], [len - 0.08 - pw, -0.03, 0.55]]) {
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), glass);
    gl.position.set(x0 + pw / 2, t + 0.08 + ph / 2, z); g.add(gl);
    for (const ex of [x0, x0 + pw - 0.05]) g.add(box(ex, t + 0.08, z - 0.02, ex + 0.05, top - 0.12, z + 0.02, frame));
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, pw * 0.45, 10), frame);
    bar.rotation.z = Math.PI / 2; bar.position.set(x0 + pw * bx, 3.9, z + (z > 0 ? 0.16 : -0.16)); g.add(bar);
  }
}

const PAN_CURB = 0.25; // ~3" molded curb on the vinyl pan; the glass stands on it
/**
 * One-piece vinyl shower pan filling the rectangle (x0,z0)-(x1,z1): a low floor with a fine
 * slip-resistant texture, a molded curb along the glass side ('x' = the x1 edge, 'z' = the z1 edge),
 * short upturned flanges at the walls, and a round center drain.
 */
function showerPan(g, x0, z0, x1, z1, curbSide) {
  const vinyl = std('#f3f1ec', { roughness: 0.32 });
  const floor = std('#ffffff', { map: TX.fit(TX.panTexture(), (x1 - x0) * 2, (z1 - z0) * 2), roughness: 0.55 });
  g.add(box(x0, 0, z0, x1, 0.1, z1, vinyl));                                  // base
  const f = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), floor);
  f.rotation.x = -Math.PI / 2; f.position.set((x0 + x1) / 2, 0.105, (z0 + z1) / 2); f.receiveShadow = true; g.add(f);
  const cw = 0.3, fl = 0.04, fh = 0.35;                                       // curb width, flange
  if (curbSide === 'x') {
    g.add(box(x1 - cw, 0, z0, x1 + 0.05, PAN_CURB, z1, vinyl));
    g.add(box(x0, 0, z0, x0 + fl, fh, z1, vinyl));
    g.add(box(x0, 0, z0, x1 - cw, fh, z0 + fl, vinyl));
    g.add(box(x0, 0, z1 - fl, x1 - cw, fh, z1, vinyl));
  } else {
    g.add(box(x0, 0, z1 - cw, x1, PAN_CURB, z1, vinyl));
    g.add(box(x0, 0, z0, x0 + fl, fh, z1 - cw, vinyl));
    g.add(box(x1 - fl, 0, z0, x1, fh, z1 - cw, vinyl));
    g.add(box(x0, 0, z0, x1, fh, z0 + fl, vinyl));
  }
  const cx = curbSide === 'x' ? (x0 + x1 - cw) / 2 : (x0 + x1) / 2;
  const cz = curbSide === 'z' ? (z0 + z1 - cw) / 2 : (z0 + z1) / 2;
  g.add(cyl(0.2, 0.01, std('#b9b6b0', { metalness: 0.8, roughness: 0.3 }), cx, 0.11, cz, 28)); // drain
}

/**
 * Shower in today's 46" recess (no wall changes): one-piece vinyl pan, walls tiled to the ceiling,
 * niche, new shower head in today's spot and a framed bypass sliding glass door. Frame: local +x runs north along the glass from the back wall,
 * +z = room (east), stall at -z.
 */
function buildTodayShower(root, { hw, mkTile, tileWorld, lights }) {
  const FL = SHOWER.front, SD = SHOWER.depth;
  const fr = new THREE.Group();
  fr.position.set(0, 0, D);
  fr.rotation.y = Math.PI / 2;
  root.add(fr);
  const plane = (w, h, mat) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.receiveShadow = true; return m; };
  // tiled walls to the ceiling
  const back = plane(FL, H, mkTile(FL, H)); back.position.set(FL / 2, H / 2, -SD + 0.01); fr.add(back);
  const left = plane(SD, H, mkTile(SD, H)); left.rotation.y = Math.PI / 2; left.position.set(0.01, H / 2, -SD / 2); fr.add(left);
  const right = plane(SD, H, mkTile(SD, H)); right.rotation.y = -Math.PI / 2; right.position.set(FL - 0.01, H / 2, -SD / 2); fr.add(right);
  { const c = new THREE.Mesh(new THREE.PlaneGeometry(FL, SD), std('#f3f1ec', { roughness: 0.95 })); c.rotation.x = Math.PI / 2; c.position.set(FL / 2, H, -SD / 2); fr.add(c); } // stall ceiling (faces down, so Plan view sees in)
  // one-piece vinyl pan with a molded curb at the glass line (no bench)
  showerPan(fr, 0, -SD, FL, 0.05, 'z');
  const quartz = std('#ece8e1', { roughness: 0.3 });
  // niche on the back wall
  fr.add(box(0.5, 3.9, -SD, 2.1, 5.2, -SD + 0.06, std('#9b968b', { roughness: 0.9 })));
  fr.add(box(0.5, 4.52, -SD, 2.1, 4.58, -SD + 0.12, quartz, false));
  fr.add(cyl(0.07, 0.5, std('#d8c9b3', { roughness: 0.6 }), 0.9, 4.6, -SD + 0.08, 16));
  fr.add(cyl(0.06, 0.45, std('#9aa58f', { roughness: 0.6 }), 1.3, 4.6, -SD + 0.08, 16));
  // new shower head where today's is (left side wall, arm angled down), valve + slide-bar
  // handheld on the same wall
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 10), hw);
  arm.rotation.z = Math.PI / 2 - 0.25; arm.position.set(0.25, 6.2, -SD * 0.45); fr.add(arm);
  fr.add(cyl(0.06, 0.04, hw, 0.02, 6.26, -SD * 0.45, 16));
  const head = cyl(0.3, 0.04, hw, 0.52, 6.0, -SD * 0.45, 36); head.rotation.z = 0.35; fr.add(head);
  const valve = cyl(0.22, 0.05, hw, 0, 0, 0, 24); valve.rotation.z = Math.PI / 2; valve.position.set(0.06, 3.8, -SD / 2); fr.add(valve);
  fr.add(box(0.02, 3.2, -SD / 2 - 0.9, 0.08, 6.2, -SD / 2 - 0.85, hw));
  { const l = new THREE.PointLight('#ffe6c0', 12, 10, 2);
    l.position.set(-SD / 2, 6.2, D - FL / 2); lights.push(l); }
  // framed bypass sliding glass door on the pan's curb
  slidingDoor(fr, FL, hw);
}

/**
 * v2's new shower in the NE corner: 36" x 60" one-piece vinyl pan against the closet (east) wall,
 * running south from the window wall, tiled to the ceiling on three sides, and a 60" framed bypass
 * slider facing west. A new 4" partition closes its south end out to the short square wall; the
 * valve, head and handheld go on that new interior wall, the niche on the closet wall.
 */
function buildV2Shower(root, { hw, mkTile, wallMat, lights }) {
  const { x0, x1, z0, z1, wall } = V2_SHOWER;
  const sw = x1 - x0, sl = z1 - z0, inset = 0.07; // tile sits just proud of the baseboards
  root.add(box(x0, 0, z1, x1, H, z1 + wall, wallMat)); // partition (meets the square wall at z = EZ)
  const tile = (w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mkTile(w, h)); m.receiveShadow = true; return m; };
  const east = tile(sl, H); east.rotation.y = -Math.PI / 2; east.position.set(x1 - inset, H / 2, (z0 + z1) / 2); root.add(east);
  const north = tile(sw, H); north.position.set((x0 + x1) / 2, H / 2, z0 + inset); root.add(north);
  const south = tile(sw, H); south.rotation.y = Math.PI; south.position.set((x0 + x1) / 2, H / 2, z1 - 0.01); root.add(south);
  // pan, built in a group turned 180 degrees so its curb lands on the west (glass) side
  const pg = new THREE.Group(); pg.position.set(x1, 0, z1); pg.rotation.y = Math.PI; root.add(pg);
  showerPan(pg, 0, 0, sw, sl, 'x');
  // niche on the closet wall
  const nz0 = 1.4, nz1 = 3.0;
  root.add(box(x1 - inset - 0.06, 3.9, nz0, x1 - inset, 5.2, nz1, std('#9b968b', { roughness: 0.9 })));
  root.add(box(x1 - inset - 0.12, 4.52, nz0, x1 - inset, 4.58, nz1, std('#ece8e1', { roughness: 0.3 }), false));
  root.add(cyl(0.07, 0.5, std('#d8c9b3', { roughness: 0.6 }), x1 - inset - 0.12, 4.6, nz0 + 0.45, 16));
  root.add(cyl(0.06, 0.45, std('#9aa58f', { roughness: 0.6 }), x1 - inset - 0.12, 4.6, nz0 + 0.85, 16));
  // valve, head and slide-bar handheld on the new partition (plumbing in an interior wall)
  const cx = (x0 + x1) / 2 + 0.2;
  const valve = cyl(0.22, 0.05, hw, 0, 0, 0, 24); valve.rotation.x = Math.PI / 2; valve.position.set(cx, 3.8, z1 - 0.04); root.add(valve);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 10), hw);
  arm.rotation.x = Math.PI / 2 - 0.25; arm.position.set(cx, 6.2, z1 - 0.25); root.add(arm);
  const head = cyl(0.3, 0.04, hw, cx, 6.0, z1 - 0.5, 36); head.rotation.x = -0.35; root.add(head);
  root.add(box(cx + 0.75, 3.2, z1 - 0.07, cx + 0.81, 6.2, z1 - 0.01, hw));
  { const l = new THREE.PointLight('#ffe6c0', 12, 10, 2); l.position.set((x0 + x1) / 2, 6.2, (z0 + z1) / 2); lights.push(l); }
  // 60" framed bypass slider on the curb, facing west
  const d = new THREE.Group(); d.position.set(x0, 0, z0); d.rotation.y = -Math.PI / 2; root.add(d);
  slidingDoor(d, sl, hw);
}

/**
 * v2's toilet in today's shower recess (46" wide, 35" deep): tank against the recess back wall,
 * facing east into the room, with the finish floor run into the recess and open shelves above.
 */
function buildV2ToiletRecess(root, { o, hw, cabMat, vdef }) {
  const SD = SHOWER.depth, zc = (SHOWER_Z0 + D) / 2;
  const f = new THREE.Mesh(new THREE.PlaneGeometry(SD, D - SHOWER_Z0), floorMaterial(o));
  f.rotation.x = -Math.PI / 2; f.position.set(-SD / 2, 0.002, zc); f.receiveShadow = true; root.add(f);
  const trim = std('#f8f7f3', { roughness: 0.4 });
  root.add(box(-SD, 0, SHOWER_Z0, -SD + 0.06, 0.5, D, trim));
  root.add(box(-SD, 0, SHOWER_Z0, 0, 0.5, SHOWER_Z0 + 0.06, trim));
  root.add(box(-SD, 0, D - 0.06, 0, 0.5, D, trim));
  const t = toilet(0, 0, { modern: true });
  t.rotation.y = -Math.PI / 2; t.position.set(-SD, 0, zc); root.add(t);
  const shelfMat = vdef.kind === 'wood' ? cabMat : std('#9b7a52', { roughness: 0.45 });
  for (const y of [4.9, 5.7, 6.5]) root.add(box(-SD, y, zc - 1.0, -SD + 0.75, y + 0.1, zc + 1.0, shelfMat));
  root.add(cyl(0.22, 0.4, std('#e8e1d6', { roughness: 1 }), -SD + 0.35, 5.0, zc - 0.5, 16));
  root.add(cyl(0.22, 0.4, std('#9fb0a0', { roughness: 1 }), -SD + 0.35, 5.0, zc + 0.1, 16));
  root.add(cyl(0.12, 0.3, std('#6c8a70', { roughness: 0.5 }), -SD + 0.35, 5.8, zc + 0.5, 12));
  // paper holder on the recess side wall
  root.add(box(-SD + 1.2, 2.5, SHOWER_Z0, -SD + 1.3, 2.6, SHOWER_Z0 + 0.25, hw));
  const roll = cyl(0.2, 0.36, std('#f4f4f4', { roughness: 0.9 }), 0, 0, 0, 16);
  roll.rotation.z = Math.PI / 2; roll.position.set(-SD + 1.25, 2.35, SHOWER_Z0 + 0.25); root.add(roll);
}

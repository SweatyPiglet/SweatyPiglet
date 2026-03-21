/**
 * Office Map — Investment Banking Floor
 *
 * Cell values:
 *  0 = walkable floor
 *  1 = corporate wallpaper (exterior south/north)
 *  2 = city window (exterior east/west)
 *  3 = light interior wall
 *  4 = glass wall (conference rooms)
 *  5 = cubicle fabric divider
 *  6 = whiteboard
 *  7 = wooden door
 *  8 = motivational poster
 *  9 = dark exterior concrete
 */

// 24 wide × 20 tall
// Player spawns at ~(2, 17) facing east (+x)
const RAW_MAP = [
  [9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9],
  [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
  [2,0,5,5,5,5,5,0,5,5,5,5,5,0,0,3,3,7,3,3,3,0,0,2],
  [2,0,5,0,0,0,5,0,5,0,0,0,5,0,0,3,0,0,0,0,3,0,0,2],
  [2,0,5,0,0,0,5,0,5,0,0,0,5,0,0,3,0,0,0,0,3,0,0,2],
  [2,0,5,5,5,0,5,0,5,5,5,0,5,0,0,3,3,3,3,3,3,0,0,2],
  [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
  [2,0,5,5,5,5,5,0,5,5,5,5,5,0,0,3,3,7,3,3,3,0,0,2],
  [2,0,5,0,0,0,5,0,5,0,0,0,5,0,0,3,0,0,0,0,3,0,0,2],
  [2,0,5,0,0,0,5,0,5,0,0,0,5,0,0,3,0,0,0,0,3,0,0,2],
  [2,0,5,5,5,0,5,0,5,5,5,0,5,0,0,3,3,3,3,3,3,0,0,2],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
  [1,0,6,6,6,6,6,6,0,0,0,0,0,0,0,0,0,3,3,7,3,0,0,2],
  [1,0,0,0,0,0,0,0,0,0,3,3,3,7,3,3,0,4,0,0,4,0,0,2],
  [1,0,0,0,0,0,0,0,0,0,4,0,0,0,0,4,0,4,0,0,4,0,0,2],
  [1,0,0,0,0,0,0,0,0,0,4,0,0,0,0,4,0,4,0,0,4,0,0,2],
  [1,0,8,0,0,0,0,0,0,0,3,3,3,3,3,3,0,4,0,0,4,0,0,2],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,4,4,3,0,0,2],
  [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
];

// Interactive objects on the map (not walls, but trigger zones)
export const INTERACTABLES = [
  // Cubicle desks (analyst desks — multiple)
  { id: 'desk-own',      x: 4,  y: 4,  label: 'Your Desk',         type: 'desk',     icon: '💻' },
  { id: 'desk-a2',      x: 10, y: 4,  label: "Colleague's Desk",   type: 'desk-npc', icon: '💻' },
  { id: 'desk-a3',      x: 4,  y: 9,  label: "Analyst's Desk",     type: 'desk-npc', icon: '💻' },
  // Conference rooms
  { id: 'conf-a',       x: 18, y: 4,  label: 'War Room A',         type: 'conference',icon: '📋' },
  { id: 'conf-b',       x: 18, y: 9,  label: 'MD Conference Room', type: 'conference-md',icon:'📋'},
  // Partner offices
  { id: 'office-md',    x: 19, y: 14, label: "Harrington's Office",type: 'office-md',icon: '🚪' },
  { id: 'office-md2',   x: 19, y: 15, label: "Chen's Office",      type: 'office-vp',icon: '🚪' },
  // Whiteboard
  { id: 'whiteboard',   x: 5,  y: 12, label: 'Whiteboard',         type: 'whiteboard',icon:'📊' },
  // Coffee machine (kitchen row 18)
  { id: 'coffee',       x: 6,  y: 18, label: 'Coffee Machine',     type: 'coffee',   icon: '☕' },
  // Printer
  { id: 'printer',      x: 10, y: 18, label: 'Printer',            type: 'printer',  icon: '🖨️' },
  // Motivational poster
  { id: 'poster',       x: 2,  y: 16, label: 'Motivational Poster',type: 'poster',   icon: '🖼️' },
  // Elevator / exit (end of game trigger when promoted)
  { id: 'elevator',     x: 1,  y: 11, label: 'Elevator',           type: 'elevator', icon: '🛗' },
];

// NPC starting positions and types
export const NPC_DEFINITIONS = [
  {
    id: 'md-harrington',
    name: 'Richard Harrington',
    title: 'Managing Director',
    x: 18.5, y: 14.5,
    personality: 'aggressive',
    avatar: 'md',
    homeX: 18.5, homeY: 14.5,
    roam: false,
  },
  {
    id: 'vp-chen',
    name: 'Jessica Chen',
    title: 'Vice President',
    x: 18.5, y: 9.5,
    personality: 'demanding',
    avatar: 'vp',
    homeX: 18.5, homeY: 9.5,
    roam: true,
  },
  {
    id: 'analyst-tom',
    name: 'Tom Briggs',
    title: 'Second-Year Analyst',
    x: 10.5, y: 4.5,
    personality: 'nervous',
    avatar: 'analyst',
    homeX: 10.5, homeY: 4.5,
    roam: false,
  },
  {
    id: 'associate-kim',
    name: 'Kim Park',
    title: 'Associate',
    x: 6.5, y: 18.5,
    personality: 'passive-aggressive',
    avatar: 'associate',
    homeX: 6.5, homeY: 18.5,
    roam: true,
  },
];

export class OfficeMap {
  constructor() {
    this.data   = RAW_MAP;
    this.height = RAW_MAP.length;
    this.width  = RAW_MAP[0].length;
  }

  getCell(x, y) {
    const gx = x | 0, gy = y | 0;
    if (gx < 0 || gy < 0 || gy >= this.height || gx >= this.width) return 9;
    return this.data[gy][gx];
  }

  isWalkable(x, y) {
    return this.getCell(x, y) === 0;
  }

  /** Return any interactable within `radius` of (x,y), or null */
  getNearbyInteractable(x, y, radius = 1.2) {
    let closest = null, bestDist = Infinity;
    for (const obj of INTERACTABLES) {
      const dx = obj.x - x, dy = obj.y - y;
      const d = Math.sqrt(dx*dx + dy*dy);
      if (d < radius && d < bestDist) {
        closest = obj; bestDist = d;
      }
    }
    return closest;
  }

  /** Player spawn position */
  get spawnX() { return 3.5; }
  get spawnY() { return 17.5; }
  get spawnAngle() { return 0; } // facing +x (east)
}

import {
  ASHPEAK_MARGIN,
  ASHPEAK_WORLD_HEIGHT,
  ASHPEAK_WORLD_WIDTH,
  ISLAND_MARGIN,
  ITEMS,
  MIST_MARGIN,
  MIST_WORLD_HEIGHT,
  MIST_WORLD_WIDTH,
  REGION_META,
  SHADOW_MARGIN,
  SHADOW_WORLD_HEIGHT,
  SHADOW_WORLD_WIDTH,
  STRUCTURES,
  VAULT_MARGIN,
  VAULT_WORLD_HEIGHT,
  VAULT_WORLD_WIDTH,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../data/gameData';
import {
  GameState,
  InteractionTarget,
  MilestoneBanner,
  RegionId,
  StructureType,
  WeatherType,
} from '../types/game';

export interface DayNightInfo {
  phaseName: 'Dawn' | 'Noon' | 'Dusk' | 'Night';
  isNight: boolean;
  darknessAlpha: number;
}

export const MAIN_STREAM_POINTS: [number, number][] = [
  [1620, 560],
  [1690, 710],
  [1660, 860],
  [1740, 1000],
  [1760, 1110],
];

export function getDayNightInfo(timeOfDay: number): DayNightInfo {
  if (timeOfDay < 0.14) {
    return { phaseName: 'Dawn', isNight: false, darknessAlpha: Math.max(0, (0.14 - timeOfDay) * 2.5) };
  }
  if (timeOfDay < 0.58) {
    return { phaseName: 'Noon', isNight: false, darknessAlpha: 0 };
  }
  if (timeOfDay < 0.72) {
    return { phaseName: 'Dusk', isNight: false, darknessAlpha: ((timeOfDay - 0.58) / 0.14) * 0.54 };
  }
  return { phaseName: 'Night', isNight: true, darknessAlpha: 0.76 };
}

export function getEffectiveDarkness(
  timeOfDay: number,
  region: RegionId = 'main',
  weather: WeatherType = 'clear'
): { phaseName: DayNightInfo['phaseName'] | 'Subterranean'; isNight: boolean; darknessAlpha: number } {
  if (region === 'sunken_vault') {
    return { phaseName: 'Subterranean', isNight: true, darknessAlpha: 0.87 };
  }
  const base = getDayNightInfo(timeOfDay);
  let extra = 0;
  if (region === 'shadow_hollow') extra += base.isNight ? 0.08 : 0.16;
  if (region === 'ashpeak_isle') extra += base.isNight ? 0.05 : 0.08;
  if (weather === 'storm') extra += 0.12;
  else if (weather === 'mist') extra += 0.06;
  return {
    ...base,
    darknessAlpha: Math.min(0.86, base.darknessAlpha + extra),
  };
}

export function getMainIslandScaleAtAngle(angle: number): number {
  return (
    1 +
    0.06 * Math.cos(2 * angle - 0.4) -
    0.055 * Math.sin(3 * angle) +
    0.035 * Math.cos(5 * angle + 0.5)
  );
}

export function getMistReefScaleAtAngle(angle: number): number {
  return 1 + 0.08 * Math.cos(2 * angle + 0.6) + 0.055 * Math.sin(3 * angle);
}

export function getShadowHollowScaleAtAngle(angle: number): number {
  return (
    1 +
    0.07 * Math.cos(2 * angle + 0.2) -
    0.06 * Math.sin(4 * angle - 0.3) +
    0.04 * Math.cos(5 * angle + 1.1)
  );
}

export function getAshpeakScaleAtAngle(angle: number): number {
  return (
    1 +
    0.075 * Math.cos(3 * angle - 0.5) +
    0.05 * Math.sin(5 * angle + 0.4) -
    0.035 * Math.cos(2 * angle)
  );
}

export function getSunkenVaultScaleAtAngle(angle: number): number {
  return 1 + 0.05 * Math.cos(4 * angle) + 0.03 * Math.sin(2 * angle - 0.4);
}

export function getScaleAtAngleForRegion(region: RegionId, angle: number): number {
  switch (region) {
    case 'mist_reef':
      return getMistReefScaleAtAngle(angle);
    case 'shadow_hollow':
      return getShadowHollowScaleAtAngle(angle);
    case 'ashpeak_isle':
      return getAshpeakScaleAtAngle(angle);
    case 'sunken_vault':
      return getSunkenVaultScaleAtAngle(angle);
    default:
      return getMainIslandScaleAtAngle(angle);
  }
}

export function getRegionEllipse(region: RegionId) {
  switch (region) {
    case 'mist_reef':
      return {
        cx: MIST_WORLD_WIDTH / 2,
        cy: MIST_WORLD_HEIGHT / 2,
        rx: MIST_WORLD_WIDTH / 2 - MIST_MARGIN - 60, // 610
        ry: MIST_WORLD_HEIGHT / 2 - MIST_MARGIN - 35, // 410
      };
    case 'shadow_hollow':
      return {
        cx: SHADOW_WORLD_WIDTH / 2,
        cy: SHADOW_WORLD_HEIGHT / 2,
        rx: SHADOW_WORLD_WIDTH / 2 - SHADOW_MARGIN - 90, // 920
        ry: SHADOW_WORLD_HEIGHT / 2 - SHADOW_MARGIN - 45, // 640
      };
    case 'ashpeak_isle':
      return {
        cx: ASHPEAK_WORLD_WIDTH / 2,
        cy: ASHPEAK_WORLD_HEIGHT / 2,
        rx: ASHPEAK_WORLD_WIDTH / 2 - ASHPEAK_MARGIN - 90, // 870
        ry: ASHPEAK_WORLD_HEIGHT / 2 - ASHPEAK_MARGIN - 45, // 590
      };
    case 'sunken_vault':
      return {
        cx: VAULT_WORLD_WIDTH / 2,
        cy: VAULT_WORLD_HEIGHT / 2,
        rx: VAULT_WORLD_WIDTH / 2 - VAULT_MARGIN - 40, // 690
        ry: VAULT_WORLD_HEIGHT / 2 - VAULT_MARGIN - 20, // 460
      };
    default:
      return {
        cx: WORLD_WIDTH / 2,
        cy: WORLD_HEIGHT / 2,
        rx: WORLD_WIDTH / 2 - ISLAND_MARGIN - 70, // 1240
        ry: WORLD_HEIGHT / 2 - ISLAND_MARGIN - 20, // 840
      };
  }
}

export function getIslandRadiusScaleAtPoint(x: number, y: number, region: RegionId): number {
  const { cx, cy } = getRegionEllipse(region);
  const angle = Math.atan2(y - cy, x - cx);
  return getScaleAtAngleForRegion(region, angle);
}

export function getIslandCoastlinePoints(
  region: RegionId,
  steps = 120,
  paddingPx = 0
): { x: number; y: number }[] {
  const { cx, cy, rx, ry } = getRegionEllipse(region);
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const scale = getScaleAtAngleForRegion(region, angle);
    pts.push({
      x: cx + Math.cos(angle) * (rx * scale + paddingPx),
      y: cy + Math.sin(angle) * (ry * scale + paddingPx),
    });
  }
  return pts;
}

export function isWaterAt(x: number, y: number, region: RegionId = 'main'): boolean {
  const { cx, cy, rx, ry } = getRegionEllipse(region);
  const scale = getIslandRadiusScaleAtPoint(x, y, region);
  const nx = (x - cx) / (rx * scale);
  const ny = (y - cy) / (ry * scale);
  return nx * nx + ny * ny > 1.0;
}

export function isBeachAt(x: number, y: number, region: RegionId = 'main'): boolean {
  if (region === 'sunken_vault') return false;
  const { cx, cy, rx, ry } = getRegionEllipse(region);
  const scale = getIslandRadiusScaleAtPoint(x, y, region);
  const nx = (x - cx) / (rx * scale);
  const ny = (y - cy) / (ry * scale);
  const dist = nx * nx + ny * ny;
  return dist > 0.74 && dist <= 1.0;
}

export function distanceToStream(x: number, y: number): { dist: number; nearestX: number; nearestY: number } {
  let minDist = Infinity;
  let nearestX = MAIN_STREAM_POINTS[0][0];
  let nearestY = MAIN_STREAM_POINTS[0][1];
  for (let i = 0; i < MAIN_STREAM_POINTS.length - 1; i++) {
    const [x1, y1] = MAIN_STREAM_POINTS[i];
    const [x2, y2] = MAIN_STREAM_POINTS[i + 1];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / lenSq));
    const cx = x1 + t * dx;
    const cy = y1 + t * dy;
    const d = Math.hypot(x - cx, y - cy);
    if (d < minDist) {
      minDist = d;
      nearestX = cx;
      nearestY = cy;
    }
  }
  return { dist: minDist, nearestX, nearestY };
}

export function isNearStream(x: number, y: number): boolean {
  return distanceToStream(x, y).dist <= 28;
}

export function isInSwampPool(x: number, y: number, state: GameState): boolean {
  const region = state.activeRegion || 'main';
  for (const node of state.nodes) {
    if ((node.region || 'main') !== region || node.type !== 'swamp_pool' || node.hp <= 0) continue;
    const dx = x - node.x;
    const dy = y - node.y;
    if (dx * dx + dy * dy <= (node.radius * 0.85) * (node.radius * 0.85)) {
      return true;
    }
  }
  return false;
}

export function getNearbyLavaVent(x: number, y: number, state: GameState): boolean {
  const region = state.activeRegion || 'main';
  if (region !== 'ashpeak_isle') return false;
  for (const node of state.nodes) {
    if ((node.region || 'main') !== region || node.type !== 'lava_vent' || node.hp <= 0) continue;
    const dx = x - node.x;
    const dy = y - node.y;
    if (dx * dx + dy * dy <= (node.radius * 0.72) * (node.radius * 0.72)) {
      return true;
    }
  }
  return false;
}

export function checkPlayerCollision(x: number, y: number, state: GameState, radius = 18): boolean {
  const region = state.activeRegion || 'main';
  if (isWaterAt(x, y, region)) return true;

  for (const node of state.nodes) {
    if ((node.region || 'main') !== region) continue;
    if (
      node.hp <= 0 ||
      node.type === 'berry_bush' ||
      node.type === 'herb_patch' ||
      node.type === 'ruin_relic' ||
      node.type === 'shore_dock' ||
      node.type === 'tide_pool' ||
      node.type === 'cavern_entrance' ||
      node.type === 'cavern_exit' ||
      node.type === 'swamp_pool' ||
      node.type === 'lava_vent'
    ) {
      continue;
    }
    const dx = x - node.x;
    const dy = y - node.y;
    const minDist = radius + node.radius * 0.72;
    if (dx * dx + dy * dy < minDist * minDist) return true;
  }

  if (region === 'main') {
    for (const st of state.structures) {
      if (st.type === 'farm') continue;
      const def = STRUCTURES[st.type];
      const halfW = def.width * 0.42;
      const halfH = def.height * 0.36;
      if (Math.abs(x - st.x) < halfW + radius && Math.abs(y - st.y) < halfH + radius) {
        return true;
      }
    }
  }

  return false;
}

export function canPlaceStructure(
  type: StructureType,
  x: number,
  y: number,
  state: GameState
): { valid: boolean; reason: string } {
  const region = state.activeRegion || 'main';
  if (region !== 'main') {
    return { valid: false, reason: 'Base building is only on Starter Island' };
  }

  const def = STRUCTURES[type];

  for (const cost of def.costs) {
    if ((state.inventory[cost.itemId] || 0) < cost.qty) {
      return { valid: false, reason: `Need ${cost.qty} ${ITEMS[cost.itemId].name}` };
    }
  }

  if (
    isWaterAt(x, y, 'main') ||
    isWaterAt(x - def.width / 2, y, 'main') ||
    isWaterAt(x + def.width / 2, y, 'main') ||
    isWaterAt(x, y - def.height / 2, 'main') ||
    isWaterAt(x, y + def.height / 2, 'main')
  ) {
    return { valid: false, reason: 'Blocked • Cannot build in ocean' };
  }

  if (isNearStream(x, y)) {
    return { valid: false, reason: 'Blocked • Cannot build inside stream' };
  }

  if (type !== 'farm') {
    const pdx = Math.abs(x - state.player.x);
    const pdy = Math.abs(y - state.player.y);
    if (pdx < def.width * 0.48 && pdy < def.height * 0.48) {
      return { valid: false, reason: 'Blocked • Move slightly away from spot' };
    }
  }

  for (const node of state.nodes) {
    if ((node.region || 'main') !== 'main' || node.hp <= 0) continue;
    const dx = Math.abs(x - node.x);
    const dy = Math.abs(y - node.y);
    if (dx < def.width * 0.5 + node.radius && dy < def.height * 0.5 + node.radius) {
      return { valid: false, reason: 'Blocked • Overlaps Tree, Rock, or Water' };
    }
  }

  for (const st of state.structures) {
    const oDef = STRUCTURES[st.type];
    if (
      Math.abs(x - st.x) < (def.width + oDef.width) * 0.48 &&
      Math.abs(y - st.y) < (def.height + oDef.height) * 0.48
    ) {
      return { valid: false, reason: 'Blocked • Overlaps existing structure' };
    }
  }

  return { valid: true, reason: 'Clear Ground • Ready to Build' };
}

export function grantXp(
  state: GameState,
  amount: number
): { state: GameState; leveledUpTo: number | null } {
  let xp = state.player.xp + amount;
  let level = state.player.level;
  let xpToNext = state.player.xpToNext;
  let skillPoints = state.player.skillPoints;
  let leveledUpTo: number | null = null;

  while (xp >= xpToNext) {
    xp -= xpToNext;
    level += 1;
    xpToNext = Math.round(xpToNext * 1.35);
    skillPoints += 1;
    leveledUpTo = level;
  }

  return {
    state: {
      ...state,
      player: {
        ...state.player,
        xp,
        level,
        xpToNext,
        skillPoints,
      },
    },
    leveledUpTo,
  };
}

export function findNearestInteraction(state: GameState): InteractionTarget | null {
  const px = state.player.x;
  const py = state.player.y;
  const region = state.activeRegion || 'main';
  let best: { dist: number; target: InteractionTarget } | null = null;

  const consider = (dist: number, target: InteractionTarget) => {
    if (!best || dist < best.dist) {
      best = { dist, target };
    }
  };

  for (const node of state.nodes) {
    if ((node.region || 'main') !== region) continue;
    if (node.hp <= 0) continue;
    const d = Math.hypot(node.x - px, node.y - py) - node.radius;
    if (d <= 58) {
      if (node.type === 'oak_tree' || node.type === 'pine_tree') {
        consider(d, { kind: 'node', id: node.id, label: 'Island Tree', actionLabel: 'Chop', icon: 'axe', x: node.x, y: node.y });
      } else if (node.type === 'stone_rock') {
        consider(d, { kind: 'node', id: node.id, label: 'Stone Boulder', actionLabel: 'Mine', icon: 'pick', x: node.x, y: node.y });
      } else if (node.type === 'metal_vein') {
        consider(d, { kind: 'node', id: node.id, label: 'Metal Ore Vein', actionLabel: 'Mine', icon: 'pick', x: node.x, y: node.y });
      } else if (node.type === 'obsidian_vein') {
        consider(d, { kind: 'node', id: node.id, label: 'Obsidian Crystal Vein', actionLabel: 'Mine', icon: 'pick', x: node.x, y: node.y });
      } else if (node.type === 'reef_crystal') {
        consider(d, { kind: 'node', id: node.id, label: 'Reef Crystal', actionLabel: 'Mine', icon: 'pick', x: node.x, y: node.y });
      } else if (node.type === 'berry_bush') {
        consider(d, { kind: 'node', id: node.id, label: 'Berry Bush', actionLabel: 'Pick', icon: 'hand', x: node.x, y: node.y });
      } else if (node.type === 'herb_patch') {
        consider(d, { kind: 'node', id: node.id, label: 'Wild Herbs', actionLabel: 'Gather', icon: 'hand', x: node.x, y: node.y });
      } else if (node.type === 'driftwood') {
        consider(d, { kind: 'node', id: node.id, label: 'Washed Driftwood', actionLabel: 'Gather', icon: 'axe', x: node.x, y: node.y });
      } else if (node.type === 'supply_crate') {
        consider(d, { kind: 'node', id: node.id, label: 'Expedition Crate', actionLabel: 'Open', icon: 'hand', x: node.x, y: node.y });
      } else if (node.type === 'ancient_chest') {
        consider(d, { kind: 'node', id: node.id, label: 'Ancient Sealed Chest', actionLabel: 'Loot', icon: 'hand', x: node.x, y: node.y });
      } else if (node.type === 'abandoned_camp') {
        consider(d, { kind: 'node', id: node.id, label: 'Abandoned Survival Camp', actionLabel: 'Search', icon: 'hand', x: node.x, y: node.y });
      } else if (node.type === 'lantern_shrine') {
        consider(d, { kind: 'node', id: node.id, label: 'Lantern Ward Shrine', actionLabel: 'Warm Up', icon: 'home', x: node.x, y: node.y });
      } else if (node.type === 'swamp_pool') {
        consider(d, { kind: 'node', id: node.id, label: 'Misty Bog Pool', actionLabel: 'Forage', icon: 'water', x: node.x, y: node.y });
      } else if (node.type === 'lava_vent') {
        consider(d, { kind: 'node', id: node.id, label: 'Volcanic Magma Vent', actionLabel: 'Harvest', icon: 'pick', x: node.x, y: node.y });
      } else if (node.type === 'tide_pool') {
        consider(d, { kind: 'node', id: node.id, label: 'Coastal Tide Pool', actionLabel: 'Forage', icon: 'water', x: node.x, y: node.y });
      } else if (node.type === 'fresh_pond') {
        consider(d, { kind: 'node', id: node.id, label: 'Freshwater Pond', actionLabel: 'Drink', icon: 'water', x: node.x, y: node.y });
      } else if (node.type === 'cavern_entrance') {
        consider(d, { kind: 'node', id: node.id, label: 'Sunken Vault Cavern', actionLabel: 'Descend', icon: 'book', x: node.x, y: node.y });
      } else if (node.type === 'cavern_exit') {
        consider(d, { kind: 'node', id: node.id, label: 'Surface Rope Ladder', actionLabel: 'Ascend', icon: 'boat', x: node.x, y: node.y });
      } else if (node.type === 'ruin_relic') {
        consider(d, {
          kind: 'node',
          id: node.id,
          label: node.bookId ? 'Ancient Book' : 'Story Clue',
          actionLabel: 'Inspect',
          icon: 'book',
          x: node.x,
          y: node.y,
        });
      } else if (node.type === 'mist_obelisk') {
        consider(d, {
          kind: 'node',
          id: node.id,
          label: 'Coral Beacon Obelisk',
          actionLabel: 'Inspect',
          icon: 'book',
          x: node.x,
          y: node.y,
        });
      } else if (node.type === 'shore_dock') {
        consider(d, {
          kind: 'node',
          id: node.id,
          label:
            region === 'main'
              ? state.boatBuilt
                ? 'Archipelago Dock (Ready)'
                : 'Southern Boat Dock'
              : `${REGION_META[region].name} Landing`,
          actionLabel: region === 'main' ? (state.boatBuilt ? 'Voyage' : 'Dock') : 'Voyage',
          icon: 'boat',
          x: node.x,
          y: node.y,
        });
      }
    }
  }

  // Interactive freshwater stream on Starter Island
  if (region === 'main') {
    const stream = distanceToStream(px, py);
    if (stream.dist <= 44) {
      consider(stream.dist + 18, {
        kind: 'node',
        id: 'stream_water',
        label: 'Forest Stream',
        actionLabel: 'Drink',
        icon: 'water',
        x: stream.nearestX,
        y: stream.nearestY,
      });
    }
  }

  for (const animal of state.animals) {
    if ((animal.region || 'main') !== region) continue;
    const d = Math.hypot(animal.x - px, animal.y - py);
    if (d <= 62) {
      consider(d, {
        kind: 'animal',
        id: animal.id,
        label: animal.tamed ? `${animal.name} (Tamed)` : `Wild ${animal.name}`,
        actionLabel: animal.tamed ? 'Care' : 'Tame',
        icon: 'heart',
        x: animal.x,
        y: animal.y,
      });
    }
  }

  if (region === 'main') {
    for (const st of state.structures) {
      const d = Math.hypot(st.x - px, st.y - py) - 24;
      if (d <= 60) {
        const labelMap: Record<StructureType, string> = {
          campfire: 'Campfire',
          house: 'Shelter House',
          workshop: 'Workshop',
          storage: 'Storage Barn',
          farm: 'Farm Plot',
          wall: 'Timber Wall',
          watchtower: 'Watchtower',
        };
        const actionMap: Record<StructureType, string> = {
          campfire: 'Rest',
          house: 'Rest',
          workshop: 'Craft',
          storage: 'Bag',
          farm: 'Farm',
          wall: st.hp < st.maxHp ? 'Repair' : 'Check',
          watchtower: 'Scout',
        };
        consider(d, {
          kind: 'structure',
          id: st.id,
          label: labelMap[st.type],
          actionLabel: actionMap[st.type],
          icon: 'home',
          x: st.x,
          y: st.y,
        });
      }
    }
  }

  return best ? (best as { dist: number; target: InteractionTarget }).target : null;
}

export function getDiscoveredZoneAt(x: number, y: number, region: RegionId = 'main'): string | null {
  if (region === 'mist_reef') return 'Mist Reef Outpost';
  if (region === 'shadow_hollow') {
    if (x > 1420) return 'Abandoned Hollow Town';
    if (y > 1060) return 'Sunken Mire Swamps';
    return 'Shadow Hollow Woods';
  }
  if (region === 'ashpeak_isle') {
    if (x > 1360) return 'Ashpeak Caldera';
    if (y < 760) return 'Obsidian Ridge';
    return 'Cinder Landing';
  }
  if (region === 'sunken_vault') {
    if (x > 1050) return 'Sealed Crypt Chamber';
    return 'Sunken Vault Caverns';
  }
  if (y > 1520) return 'Southern Beach';
  if (y < 710 && x > 1250 && x < 1850) return 'Northern Stone Ruins';
  if (x > 1650 && y > 950 && y < 1300) return 'Freshwater Pond';
  if (x < 1050) return 'Western Pine Woods';
  if (x > 1920 && y < 900) return 'Highland Ore Ridge';
  return 'Base Clearing';
}

export function buildDiscoveryMilestone(clueTitle: string): MilestoneBanner {
  return {
    title: 'Memory Fragment Found!',
    subtitle: `Added "${clueTitle}" to your Story Clues journal.`,
    kind: 'clue',
  };
}


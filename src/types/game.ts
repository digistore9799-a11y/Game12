export type ScreenId =
  | 'splash'
  | 'main_menu'
  | 'story_intro'
  | 'tutorial'
  | 'gameplay'
  | 'defeat_recovery';

export type OverlayId =
  | null
  | 'inventory'
  | 'crafting'
  | 'building'
  | 'farming'
  | 'map'
  | 'skills'
  | 'missions'
  | 'pause_settings'
  | 'shelter'
  | 'voyage';

export type RegionId = 'main' | 'mist_reef' | 'shadow_hollow' | 'ashpeak_isle' | 'sunken_vault';

export type Difficulty = 'easy' | 'normal' | 'hard';

export type ResolvedGraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';
export type GraphicsQuality = 'auto' | ResolvedGraphicsQuality;

export type WeatherType = 'clear' | 'mist' | 'storm' | 'ashfall';

export type ItemCategory = 'resources' | 'food' | 'tools' | 'equipment' | 'seeds';

export type ItemId =
  | 'wood'
  | 'stone'
  | 'metal'
  | 'plants'
  | 'berries'
  | 'carrots'
  | 'wheat'
  | 'stew'
  | 'egg'
  | 'wool'
  | 'carrot_seed'
  | 'berry_seed'
  | 'wheat_seed'
  | 'wood_axe'
  | 'stone_axe'
  | 'stone_pickaxe'
  | 'wood_spear'
  | 'iron_spear'
  | 'watering_can'
  | 'torch'
  | 'lantern'
  | 'bandage'
  | 'obsidian'
  | 'obsidian_spear'
  | 'leather_vest'
  | 'boat_kit';

export interface ItemDef {
  id: ItemId;
  name: string;
  category: ItemCategory;
  description: string;
  usageNote: string;
  edible?: {
    hunger?: number;
    thirst?: number;
    health?: number;
    energy?: number;
  };
  equipSlot?: 'tool' | 'armor';
  toolPower?: {
    chop?: number;
    mine?: number;
    attack?: number;
    lightRadius?: number;
  };
  defenseBonus?: number;
}

export interface RecipeDef {
  id: string;
  outputId: ItemId;
  outputQty: number;
  category: 'tools' | 'camp_gear' | 'food';
  description: string;
  ingredients: { itemId: ItemId; qty: number }[];
  requiresWorkshop?: boolean;
  xpReward: number;
}

export type StructureType =
  | 'house'
  | 'storage'
  | 'farm'
  | 'workshop'
  | 'wall'
  | 'watchtower'
  | 'campfire';

export interface StructureDef {
  type: StructureType;
  name: string;
  description: string;
  width: number;
  height: number;
  costs: { itemId: ItemId; qty: number }[];
  xpReward: number;
}

export interface PlacedStructure {
  id: string;
  type: StructureType;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
}

export type ResourceNodeType =
  | 'oak_tree'
  | 'pine_tree'
  | 'stone_rock'
  | 'metal_vein'
  | 'berry_bush'
  | 'herb_patch'
  | 'fresh_pond'
  | 'ruin_relic'
  | 'shore_dock'
  | 'driftwood'
  | 'supply_crate'
  | 'tide_pool'
  | 'reef_crystal'
  | 'mist_obelisk'
  | 'cavern_entrance'
  | 'cavern_exit'
  | 'obsidian_vein'
  | 'ancient_chest'
  | 'abandoned_camp'
  | 'lantern_shrine'
  | 'swamp_pool'
  | 'lava_vent';

export interface ResourceNode {
  id: string;
  type: ResourceNodeType;
  region?: RegionId;
  x: number;
  y: number;
  radius: number;
  hp: number;
  maxHp: number;
  respawnTimer: number;
  clueId?: string;
  bookId?: string;
  hitShake: number;
}

export type CropState = 'empty' | 'needs_water' | 'growing' | 'ready';

export interface CropPlot {
  id: string;
  name: string;
  cropId: 'carrots' | 'berries' | 'wheat' | null;
  state: CropState;
  progress: number; // 0..100
}

export type AnimalSpecies = 'hen' | 'sheep' | 'rabbit';

export interface WorldAnimal {
  id: string;
  species: AnimalSpecies;
  name: string;
  region?: RegionId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  tamed: boolean;
  hunger: number; // 0..100
  happy: boolean;
  produceReady: boolean;
  produceTimer: number;
  moveTimer: number;
}

export type EnemySpecies =
  | 'wolf'
  | 'bear'
  | 'goblin'
  | 'shadow_beast'
  | 'bandit'
  | 'bandit_scout'
  | 'bandit_brute';

export type EnemyAIState = 'patrol' | 'investigate' | 'chase' | 'guard' | 'return';

export interface WorldEnemy {
  id: string;
  species: EnemySpecies;
  name: string;
  region?: RegionId;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed: number;
  nightOnly?: boolean;
  aggro: boolean;
  attackCooldown: number;
  hitFlash: number;
  respawnTimer: number;
  aiState?: EnemyAIState;
  patrolPoints?: [number, number][];
  patrolIndex?: number;
  targetX?: number;
  targetY?: number;
  alertTimer?: number;
  isLeader?: boolean;
}

export interface StoryClue {
  id: string;
  number: number;
  title: string;
  summary: string;
  locationHint: string;
  discovered: boolean;
}

export interface LearningBook {
  id: string;
  title: string;
  skillKey: keyof SkillLevels;
  bonusText: string;
  locationHint: string;
  discovered: boolean;
}

export interface SkillLevels {
  gathering: number;
  crafting: number;
  farming: number;
  combat: number;
}

export interface SurvivalMeters {
  health: number;
  hunger: number;
  thirst: number;
  energy: number;
}

export interface GameSettings {
  difficulty: Difficulty;
  musicVolume: number;
  sfxVolume: number;
  largeControls: boolean;
  highContrastMeters: boolean;
  graphicsQuality: GraphicsQuality;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

export interface PlayerState {
  x: number;
  y: number;
  facingX: number;
  facingY: number;
  walkPhase: number;
  swingTimer: number;
  hurtFlash: number;
  level: number;
  xp: number;
  xpToNext: number;
  skillPoints: number;
  equippedTool: ItemId;
  equippedArmor: ItemId | null;
  hotbar: (ItemId | null)[];
  activeHotbarIndex: number;
}

export interface GameState {
  version: number;
  day: number;
  timeOfDay: number; // 0..1 (0.0 dawn, 0.25 noon, 0.65 dusk, 0.75-0.99 night)
  meters: SurvivalMeters;
  player: PlayerState;
  inventory: Record<ItemId, number>;
  skills: SkillLevels;
  structures: PlacedStructure[];
  nodes: ResourceNode[];
  plots: CropPlot[];
  animals: WorldAnimal[];
  enemies: WorldEnemy[];
  clues: StoryClue[];
  books: LearningBook[];
  discoveredZones: string[];
  boatBuilt: boolean;
  mistReefUnlocked: boolean;
  shadowHollowUnlocked?: boolean;
  ashpeakUnlocked?: boolean;
  sunkenVaultUnlocked?: boolean;
  activeRegion: RegionId;
  scoutTimer: number;
  weather?: WeatherType;
  weatherTimer?: number;
  tensionLevel?: number;
  stats: {
    cropsHarvested: number;
    animalsTamed: number;
    enemiesDefeated: number;
    itemsCrafted: number;
  };
  lastSavedAt: string | null;
}

export interface MilestoneBanner {
  title: string;
  subtitle: string;
  kind: 'clue' | 'level' | 'island' | 'book';
}

export interface InteractionTarget {
  kind: 'node' | 'animal' | 'structure' | 'enemy';
  id: string;
  label: string;
  actionLabel: string;
  icon: string;
  x: number;
  y: number;
}

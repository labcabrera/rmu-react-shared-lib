import { StatKey } from './character.dto';
import { AccessType, EntityType, EntityAccess } from './common.dto';

export const resistances = ['channeling', 'mentalism', 'essence', 'physical', 'poison', 'disease', 'fear'];

export type Race = {
  id: string;
  /** Version of the stored entity; sent back in a PATCH, a concurrent change answers 409 (spec 018). */
  version?: number;
  name: string;
  archetype: string | undefined;
  realmId: string;
  sizeId: string;
  stats: Record<StatKey, number>;
  resistances: RaceResistances;
  averageHeight: GenderBasedStat;
  averageWeight: GenderBasedStat;
  strideBonus: number;
  enduranceBonus: number;
  recoveryMultiplier: number;
  baseHits: number;
  baseDevPoints: number;
  baseAt: number;
  /** Gold a warband pays for a character of this race at levels 1 to 5 (spec 116), or null when it is not recruited. */
  warbandCosts?: number[] | null;
  defaultLanguage: string | null;
  talents: string[];
  traits: RaceTrait[];
  skillBonuses: RaceSkillBonus[];
  description: string | undefined;
  imageUrl: string | undefined;
  owner?: string;
  /** What the signed-in user can do with it: follows its realm (spec 069). */
  access?: EntityAccess;
  accessType: AccessType;
  /** Rulebook (`system`, admin only) or user content (spec 063). */
  entitySource: EntityType;
};

export type RaceResistances = {
  channeling: number;
  mentalism: number;
  essence: number;
  physical: number;
  poison: number;
  disease: number;
  fear: number;
};

export type GenderBasedStat = {
  male: number;
  female: number;
};

export type RaceTrait = {
  id: string;
  traitId: string;
  tier: number | undefined;
  modifier: string | undefined;
  description: string | undefined;
};

export type RaceSkillBonus = {
  skillId: string;
  specialization: string | null;
  bonus: number;
};

/** Body of `POST /races/:id/copy` (spec 074): the new name and a realm the user can change. */
export type CopyRaceDto = {
  name: string;
  realmId: string;
};

export type CreateRaceDto = {
  name: string;
  realmId: string;
  archetype: string | undefined;
  sizeId: string;
  stats: Record<StatKey, number>;
  resistances: RaceResistances;
  averageHeight: GenderBasedStat;
  averageWeight: GenderBasedStat;
  strideBonus: number;
  enduranceBonus: number;
  recoveryMultiplier: number;
  baseHits: number;
  baseDevPoints: number;
  baseAt: number;
  talents: string[];
  traits: RaceTrait[];
  defaultLanguage: string | undefined;
  description: string | undefined;
  imageUrl: string | undefined;
  /** Only an admin may send `system` (spec 063). */
  entitySource?: EntityType;
};

/** Levels a warband recruits at (spec 116). */
export const WARBAND_LEVELS = [1, 2, 3, 4, 5] as const;

export type UpdateRaceDto = {
  id: string;
  version?: number;
  name: string | undefined;
  archetype: string | undefined;
  sizeId: string | undefined;
  stats: Record<StatKey, number>;
  resistances: RaceResistances | undefined;
  averageHeight: GenderBasedStat | undefined;
  averageWeight: GenderBasedStat | undefined;
  strideBonus: number | undefined;
  enduranceBonus: number | undefined;
  recoveryMultiplier: number | undefined;
  baseHits: number | undefined;
  baseDevPoints: number | undefined;
  baseAt: number | undefined;
  talents: string[] | undefined;
  traits: RaceTrait[] | undefined;
  defaultLanguage: string | undefined;
  description: string | undefined;
  imageUrl: string | undefined;
  /** Only an admin may send `system` (spec 063). */
  entitySource?: EntityType;
};

export type AddRaceTraitDto = {
  traitId: string;
  specialization: string | undefined;
  isTalent: boolean;
  tier: number | undefined;
  description: string | undefined;
};

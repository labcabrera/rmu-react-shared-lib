import { StatKey } from './character.dto';
import { WarbandFlawPoints } from './strategic-game.dto';

/** Potential and temporary value of a stat of a recruit. */
export interface RecruitStat {
  potential: number;
  temporary: number;
}

/** A random flaw of a recruit (workspace spec 117). */
export interface RecruitFlaw {
  traitId: string;
  traitName: string;
  tier?: number;
  specialization?: string;
  /** Development points of the catalog (negative), before the `warbandFlawPoints` of the game. */
  cost: number;
}

/**
 * A character a warband bought and has not created yet (workspace spec 116): its race, its level and the stats the
 * server rolled.
 */
export interface Recruit {
  id: string;
  version?: number;
  gameId: string;
  factionId: string;
  raceId: string;
  raceName: string;
  level: number;
  statistics: Record<StatKey, RecruitStat>;
  /** Random flaws, rolled with the stats; missing in an older API. */
  flaws?: RecruitFlaw[];
  /** Gold paid for the race and the level. */
  cost: number;
  /** Times its stats were rolled again, and the gold that took. */
  rerolls: number;
  rerollGold: number;
  owner: string;
  createdAt: string;
}

/** Gold of a recruit of a race at a level (1 to 5), or null when the race can not be recruited. */
export const recruitCost = (warbandCosts: number[] | null | undefined, level: number): number | null =>
  warbandCosts?.[level - 1] ?? null;

/** Cost of a random flaw by what the game gives back for it: all its points, half (rounded towards 0) or none. */
export const recruitFlawCost = (cost: number, points: WarbandFlawPoints): number => {
  if (points === 'none') return 0;
  return points === 'half' ? Math.trunc(cost / 2) || 0 : cost;
};

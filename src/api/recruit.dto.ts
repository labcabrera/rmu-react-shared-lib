import { StatKey } from './character.dto';

/** Potential and temporary value of a stat of a recruit. */
export interface RecruitStat {
  potential: number;
  temporary: number;
}

/** A random flaw of a recruit (workspace spec 117). It gives no development points back. */
export interface RecruitFlaw {
  traitId: string;
  traitName: string;
  tier?: number;
  specialization?: string;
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

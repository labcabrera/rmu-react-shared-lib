import { AccessType, EntityAccess, EntityShare, EntityType } from './common.dto';

export type MagicPresence = 'unlimited' | 'limited' | 'none';

/** One row of the table the warbands roll their random flaws on (workspace spec 117). */
export type WarbandFlawRow = {
  traitId: string;
  /** Its chance is the weight (1 to 100) over the sum of the table. */
  weight: number;
  /** Highest tier that may be rolled, for a tier based flaw. */
  maxTier?: number;
  /** Specialization the row fixes, for a flaw that takes one. */
  specialization?: string;
};

export type Realm = {
  id: string;
  /** Version of the stored entity; sent back in a PATCH, a concurrent change answers 409 (spec 018). */
  version?: number;
  name: string;
  magicPresence: MagicPresence;
  shortDescription: string | undefined;
  description: string | undefined;
  imageUrl: string | undefined;
  owner?: string;
  accessType: AccessType;
  /** Rulebook (`system`, admin only) or user content (spec 063). */
  entitySource: EntityType;
  /** A realm whose NPCs every campaign can use (RMU Core, spec 055); only an admin sets it. Missing means `false`. */
  generic?: boolean;
  /** Random flaws of the warbands of its campaigns (workspace spec 117); empty or missing means none. */
  warbandFlawTable?: WarbandFlawRow[];
  /** What the signed-in user can do with it (spec 069). */
  access?: EntityAccess;
  /** Who else reads or writes it: only for who manages it (spec 069). */
  shares?: EntityShare[];
};

export type CreateRealmDto = Omit<Realm, 'id' | 'owner' | 'entitySource' | 'access' | 'shares'> & { entitySource?: EntityType };

/** Narrows the realm list (spec 069): owned by the user, shared with the user, or public. */
export type RealmScope = 'mine' | 'shared' | 'public';

export const REALM_SCOPES: readonly RealmScope[] = ['mine', 'shared', 'public'];

export type UpdateRealmDto = Partial<Omit<Realm, 'id' | 'owner' | 'access' | 'shares'>>;

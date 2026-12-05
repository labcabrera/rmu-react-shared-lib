/**
 * The translation function the texts are built with. Looser than the `TFunction` of i18next on purpose: each
 * micro-frontend has its own copy of i18next, and their types do not match each other.
 */
export type NoticeTranslate = (key: string, values: Record<string, unknown>) => string;

/**
 * A notice of a live stream of a tactical game or of its board (workspace spec 111): what changed and who did it, never
 * the data itself. Whoever gets it reads the data again.
 */
export type GameNotice = {
  event: string;
  gameId: string;
  at: string;
  by: { userId: string; name: string | null } | null;
  /** The browser tab that did it (see `clientId`). */
  client: string | null;
  entity: { kind: string; id: string | null; version?: number };
  summary: Record<string, string | number | boolean | null>;
};

export type NoticeNames = {
  /** The name of a user to show, usually its RMU nick; undefined when it is not known. */
  user?: (userId: string) => string | undefined;
  actor?: (actorId: string) => string | undefined;
  /** The name of an action type, already translated. */
  action?: (actionType: string, freeAction: boolean) => string | undefined;
};

/** Events that have a message of their own; the keys are `live-<event with dashes>`. */
const KNOWN = [
  'game.updated',
  'game.phase-started',
  'game.round-started',
  'game.initiatives-rolled',
  'game.finished',
  'game.deleted',
  'action.declared',
  'action.updated',
  'action.resolved',
  'action.deleted',
  'actor-round.updated',
  'board.layout-updated',
  'board.actor-moved',
  'board.actor-faced',
  'board.movement-set',
];

const text = (value: unknown): string | undefined => (typeof value === 'string' && value ? value : undefined);

/** "Ana has declared Melee attack with Krouthu": what a notice says, in the language of `t` (namespace `common`). */
export function gameNoticeText(notice: GameNotice, names: NoticeNames, t: NoticeTranslate): string {
  const { summary, by } = notice;
  const user = (by && (names.user?.(by.userId) ?? by.name)) || t('live-someone', {});
  const actorId = text(summary.actorId);
  const actor = (actorId && names.actor?.(actorId)) || undefined;
  const actionType = text(summary.actionType);
  const action =
    (actionType && (names.action?.(actionType, summary.freeAction === true) ?? actionType.replace(/_/g, ' '))) ||
    t('live-an-action', {});
  const phase = text(summary.phase)?.replace(/^phase_/, '');
  const known = KNOWN.includes(notice.event) ? notice.event : 'game.updated';
  // An actor that is not known (a movement taken back, an actor just removed) has its own wording.
  const key = `live-${known.replace(/\./g, '-')}${actor || !actorKeys.includes(known) ? '' : '-unknown'}`;
  return t(key, { user, actor, action, phase, round: summary.round ?? '' });
}

const actorKeys = [
  'action.declared',
  'action.updated',
  'action.resolved',
  'action.deleted',
  'actor-round.updated',
  'board.actor-moved',
  'board.actor-faced',
  'board.movement-set',
];

/**
 * What to tell the user of a burst of notices: each of them when they are few, or "Ana has made 5 changes" for each
 * user when they are many. Repeated lines are told once.
 */
export function gameNoticesText(notices: GameNotice[], names: NoticeNames, t: NoticeTranslate, limit = 3): string {
  const lines = [...new Set(notices.map((notice) => gameNoticeText(notice, names, t)))];
  if (lines.length <= limit) return lines.join(' · ');
  const counts = new Map<string, number>();
  for (const { by } of notices) {
    const user = (by && (names.user?.(by.userId) ?? by.name)) || t('live-someone', {});
    counts.set(user, (counts.get(user) ?? 0) + 1);
  }
  return [...counts].map(([user, count]) => t('live-many-changes', { user, count })).join(' · ');
}

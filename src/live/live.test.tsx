import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { worstLiveStatus } from './LiveIndicator';
import { withLiveMessage } from './LiveMessages';
import { clientId } from './client-id';
import { parseEventStream } from './event-stream';
import { gameNoticesText, gameNoticeText, type GameNotice, type NoticeTranslate } from './game-notice';
import { useGameEvents } from './useGameEvents';

vi.mock('react-oidc-context', () => ({
  useAuth: () => ({ isAuthenticated: true, user: { access_token: 'token' } }),
}));

const notice = (extra: Partial<GameNotice> = {}): GameNotice => ({
  event: 'action.declared',
  gameId: 'g',
  at: '2026-12-06T10:00:00.000Z',
  by: { userId: 'u1', name: 'ana.account' },
  client: 'other-tab',
  entity: { kind: 'action', id: 'a1' },
  summary: { actorId: 'x', actionType: 'melee_attack', freeAction: false },
  ...extra,
});

describe('parseEventStream', () => {
  it('gives the complete messages and keeps the rest', () => {
    const { messages, rest } = parseEventStream(
      'event: ready\ndata: {}\n\n: a comment\n\nid: 4\nevent: game.updated\ndata: {"a":\ndata: 1}\n\nevent: pi'
    );
    expect(messages).toEqual([
      { id: undefined, event: 'ready', data: '{}' },
      { id: '4', event: 'game.updated', data: '{"a":\n1}' },
    ]);
    expect(rest).toBe('event: pi');
  });

  it('reads carriage returns as line ends', () => {
    expect(parseEventStream('event: ping\r\ndata: {}\r\n\r\n').messages).toEqual([
      { id: undefined, event: 'ping', data: '{}' },
    ]);
  });
});

describe('gameNoticeText', () => {
  // The key and its values, as a translation would get them.
  const t = ((key: string, values: Record<string, unknown>) =>
    'user' in values
      ? `${key}|${String(values.user ?? '')}|${String(values.action ?? '')}|${String(values.actor ?? '')}|${String(values.phase ?? '')}`
      : key) as NoticeTranslate;
  const names = {
    user: (id: string) => (id === 'u1' ? 'Ana' : undefined),
    actor: (id: string) => (id === 'x' ? 'Krouthu' : undefined),
    action: (type: string) => (type === 'melee_attack' ? 'Melee attack' : undefined),
  };

  it('names the user by its nick, the action and the actor', () => {
    expect(gameNoticeText(notice(), names, t)).toBe('live-action-declared|Ana|Melee attack|Krouthu|');
  });

  it('falls back to the name of the token, the raw type and a wording without the actor', () => {
    const other = notice({ by: { userId: 'u2', name: 'bob' }, summary: { actorId: 'gone', actionType: 'stand_up' } });
    expect(gameNoticeText(other, names, t)).toBe('live-action-declared-unknown|bob|stand up||');
    expect(gameNoticeText(notice({ by: null, event: 'game.finished', summary: {} }), names, t)).toBe(
      'live-game-finished|live-someone|live-an-action||'
    );
  });

  it('gives the phase and treats an unknown event as a change of the game', () => {
    const phase = notice({ event: 'game.phase-started', summary: { round: 2, phase: 'phase_3' } });
    expect(gameNoticeText(phase, names, t)).toBe('live-game-phase-started|Ana|live-an-action||3');
    expect(gameNoticeText(notice({ event: 'game.new-thing', summary: {} }), names, t)).toContain('live-game-updated|');
  });

  it('tells a few notices one by one and sums up many', () => {
    const two = [notice(), notice(), notice({ event: 'action.resolved' })];
    expect(gameNoticesText(two, names, t)).toBe(
      'live-action-declared|Ana|Melee attack|Krouthu| · live-action-resolved|Ana|Melee attack|Krouthu|'
    );
    const many = ['a', 'b', 'c', 'd'].map((event) => notice({ event: `game.${event}`, summary: { change: event } }));
    const distinct = ['action.declared', 'action.updated', 'action.resolved', 'action.deleted'].map((event) =>
      notice({ event })
    );
    expect(gameNoticesText(many, names, t)).toContain('live-game-updated');
    expect(gameNoticesText(distinct, names, t)).toBe('live-many-changes|Ana|||');
  });
});

describe('withLiveMessage', () => {
  it('keeps the latest messages', () => {
    const five = [1, 2, 3, 4, 5].reduce(
      (list, id) => withLiveMessage(list, { id, text: `m${id}` }),
      [] as { id: number; text: string }[]
    );
    expect(five.map((each) => each.id)).toEqual([2, 3, 4, 5]);
  });
});

describe('worstLiveStatus', () => {
  it('is the least healthy of the streams', () => {
    expect(worstLiveStatus('live', 'live')).toBe('live');
    expect(worstLiveStatus('live', 'reconnecting')).toBe('reconnecting');
    expect(worstLiveStatus('refused', 'live')).toBe('refused');
    expect(worstLiveStatus('off', 'live')).toBe('off');
  });
});

describe('useGameEvents', () => {
  const encoder = new TextEncoder();
  let push: (text: string) => void;
  let end: () => void;
  let fetchMock: ReturnType<typeof vi.fn>;

  const frame = (event: string, data: object) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock = vi.fn().mockImplementation(() => {
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          push = (text) => controller.enqueue(encoder.encode(text));
          end = () => controller.close();
        },
      });
      return Promise.resolve(new Response(body, { status: 200, headers: { 'Content-Type': 'text/event-stream' } }));
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('hands over the notices of others in bursts, not its own, and connects again after a cut', async () => {
    const onNotices = vi.fn();
    const onResync = vi.fn();
    const { result, unmount } = renderHook(() => useGameEvents('/events', { onNotices, onResync }));
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current).toBe('live');
    const headers = new Headers((fetchMock.mock.calls[0][1] as RequestInit).headers);
    expect(headers.get('Authorization')).toBe('Bearer token');
    expect(headers.get('X-RMU-Client')).toBe(clientId());

    push(frame('ready', {}) + frame('action.declared', notice()));
    push(frame('ping', {}) + frame('action.updated', notice({ event: 'action.updated', client: clientId() })));
    push(frame('game.updated', notice({ event: 'game.updated' })));
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(onNotices).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(300));
    expect(onNotices).toHaveBeenCalledTimes(1);
    expect((onNotices.mock.calls[0][0] as GameNotice[]).map((each) => each.event)).toEqual([
      'action.declared',
      'game.updated',
    ]);

    // The server ends the stream (its token expired): one second later it is open again and everything is reloaded.
    end();
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current).toBe('reconnecting');
    expect(onResync).not.toHaveBeenCalled();
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.current).toBe('live');
    expect(onResync).toHaveBeenCalledTimes(1);
    unmount();
  });

  it('gives up when the server refuses the stream, and listens to nothing without a url', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 403 }));
    const refused = renderHook(() => useGameEvents('/events', { onNotices: vi.fn() }));
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(refused.result.current).toBe('refused');
    await act(() => vi.advanceTimersByTimeAsync(60000));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    refused.unmount();

    const none = renderHook(() => useGameEvents(undefined, { onNotices: vi.fn() }));
    expect(none.result.current).toBe('off');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('stops for good when the game is deleted', async () => {
    const onGone = vi.fn();
    const { result } = renderHook(() => useGameEvents('/events', { onNotices: vi.fn(), onGone }));
    await act(() => vi.advanceTimersByTimeAsync(0));
    push(frame('game.deleted', notice({ event: 'game.deleted' })));
    end();
    await act(() => vi.advanceTimersByTimeAsync(60000));
    expect(onGone).toHaveBeenCalledTimes(1);
    expect(result.current).toBe('off');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

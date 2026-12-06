import { useEffect, useRef, useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { CLIENT_HEADER, clientId } from './client-id';
import { readEventStream, StreamRefusedError } from './event-stream';
import type { GameNotice } from './game-notice';

/** `off`: nothing to listen to; `refused`: the server will not give the stream to this user. */
export type LiveStatus = 'off' | 'connecting' | 'live' | 'reconnecting' | 'refused';

/** Milliseconds before each try to connect again; the last one repeats. */
export const RECONNECT_DELAYS = [1000, 2000, 5000, 10000, 30000];

/** Notices that arrive closer than this are handed over together: a phase change touches many things at once. */
export const BATCH_MS = 300;

export type GameEventsOptions = {
  /** Notices of other tabs and users, a burst at a time. Those of this tab never get here. */
  onNotices: (notices: GameNotice[]) => void;
  /** The stream is open again after a cut, or the tab is visible again: everything may have changed. */
  onResync?: () => void;
  /** The game is gone: the stream ended for good. */
  onGone?: () => void;
};

/**
 * Listens to the live stream of a game (workspace spec 111) while the component is mounted and the tab is visible.
 * A hidden tab closes the stream and, back in sight, connects again and asks for a full reload instead of replaying
 * what it missed. A cut connection is retried with growing waits. `url` undefined listens to nothing.
 */
export function useGameEvents(url: string | undefined, options: GameEventsOptions): LiveStatus {
  const auth = useAuth();
  const [status, setStatus] = useState<LiveStatus>(url ? 'connecting' : 'off');
  const handlers = useRef(options);
  handlers.current = options;
  // The token is read when a connection starts: renewing it must not restart a healthy stream.
  const token = useRef(auth.user?.access_token);
  token.current = auth.user?.access_token;
  const signedIn = auth.isAuthenticated;

  useEffect(() => {
    if (!url || !signedIn) {
      setStatus('off');
      return;
    }
    let stopped = false;
    let controller: AbortController | null = null;
    let retry: ReturnType<typeof setTimeout> | null = null;
    let flush: ReturnType<typeof setTimeout> | null = null;
    let pending: GameNotice[] = [];
    let attempt = 0;
    let opened = false;
    const own = clientId();

    const deliver = () => {
      flush = null;
      const batch = pending;
      pending = [];
      if (batch.length > 0) handlers.current.onNotices(batch);
    };

    const disconnect = () => {
      controller?.abort();
      controller = null;
      if (retry) clearTimeout(retry);
      retry = null;
    };

    const connect = () => {
      if (stopped || document.visibilityState === 'hidden') return;
      disconnect();
      const current = new AbortController();
      controller = current;
      setStatus(opened ? 'reconnecting' : 'connecting');
      const headers = { Authorization: `Bearer ${token.current ?? ''}`, [CLIENT_HEADER]: own };
      let gone = false;
      readEventStream(url, headers, current.signal, {
        onOpen: () => {
          attempt = 0;
          setStatus('live');
          if (opened) handlers.current.onResync?.();
          opened = true;
        },
        onMessage: ({ event, data }) => {
          if (event === 'ready' || event === 'ping') return;
          let notice: GameNotice;
          try {
            notice = JSON.parse(data) as GameNotice;
          } catch {
            return;
          }
          if (event === 'game.deleted') gone = true;
          if (notice.client && notice.client === own) return;
          pending.push(notice);
          flush ??= setTimeout(deliver, BATCH_MS);
        },
      })
        .then(() => ({ refused: false }))
        .catch((error: unknown) => ({ refused: error instanceof StreamRefusedError && error.status !== 401 }))
        .then(({ refused }) => {
          if (stopped || current.signal.aborted) return;
          if (gone || refused) {
            setStatus(gone ? 'off' : 'refused');
            if (gone) handlers.current.onGone?.();
            return;
          }
          // The server ends the stream when its token expires: the next try carries the renewed one.
          setStatus('reconnecting');
          const wait = RECONNECT_DELAYS[Math.min(attempt, RECONNECT_DELAYS.length - 1)];
          attempt += 1;
          retry = setTimeout(connect, wait);
        });
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        disconnect();
        setStatus('off');
      } else if (!controller) {
        attempt = 0;
        connect();
      }
    };

    document.addEventListener('visibilitychange', onVisibility);
    connect();
    return () => {
      stopped = true;
      document.removeEventListener('visibilitychange', onVisibility);
      disconnect();
      if (flush) clearTimeout(flush);
    };
  }, [url, signedIn]);

  return status;
}

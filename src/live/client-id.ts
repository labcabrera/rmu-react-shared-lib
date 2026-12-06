/** Header a browser tab identifies itself with in every request, so it can tell the notices of its own writes apart. */
export const CLIENT_HEADER = 'X-RMU-Client';

type ClientWindow = { __RMU_CLIENT_ID__?: string };

let fallback: string | undefined;

function randomId(): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  return uuid ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * The id of this browser tab (workspace spec 111). It is kept on `window`, not in the module, because every
 * micro-frontend bundles its own copy of this library and they all have to give the same one.
 */
export function clientId(): string {
  if (typeof window === 'undefined') return (fallback ??= randomId());
  const holder = window as unknown as ClientWindow;
  return (holder.__RMU_CLIENT_ID__ ??= randomId());
}

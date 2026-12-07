/** One message of a server-sent stream. */
export type StreamMessage = { id?: string; event: string; data: string };

/**
 * Splits what has arrived of a server-sent stream into its complete messages and what is left for the next chunk.
 * Comments and messages without an event name or data are dropped.
 */
export function parseEventStream(buffer: string): { messages: StreamMessage[]; rest: string } {
  const normalized = buffer.replace(/\r\n/g, '\n');
  const blocks = normalized.split('\n\n');
  const rest = blocks.pop() ?? '';
  const messages: StreamMessage[] = [];
  for (const block of blocks) {
    let id: string | undefined;
    let event = 'message';
    const data: string[] = [];
    for (const line of block.split('\n')) {
      if (!line || line.startsWith(':')) continue;
      const colon = line.indexOf(':');
      const field = colon < 0 ? line : line.slice(0, colon);
      const value = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /, '');
      if (field === 'id') id = value;
      else if (field === 'event') event = value;
      else if (field === 'data') data.push(value);
    }
    if (data.length > 0) messages.push({ id, event, data: data.join('\n') });
  }
  return { messages, rest };
}

export type StreamHandlers = {
  onOpen?: () => void;
  onMessage: (message: StreamMessage) => void;
};

/** The server refused the stream: reading it again will not help (no permission, or it is gone). */
export class StreamRefusedError extends Error {
  constructor(readonly status: number) {
    super(`Stream refused with status ${status}`);
    this.name = 'StreamRefusedError';
  }
}

/**
 * Reads a server-sent stream with `fetch`, which unlike EventSource can send the access token in a header, until the
 * server ends it or the signal aborts it. Resolves when the stream ends; rejects when it cannot be opened or breaks.
 */
export async function readEventStream(
  url: string,
  headers: Record<string, string>,
  signal: AbortSignal,
  { onOpen, onMessage }: StreamHandlers
): Promise<void> {
  const response = await fetch(url, {
    headers: { Accept: 'text/event-stream', ...headers },
    signal,
    cache: 'no-store',
  });
  if (response.status === 401 || response.status === 403 || response.status === 404) {
    throw new StreamRefusedError(response.status);
  }
  if (!response.ok || !response.body) throw new Error(`Stream failed with status ${response.status}`);
  onOpen?.();
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return;
    const parsed = parseEventStream(buffer + decoder.decode(value, { stream: true }));
    buffer = parsed.rest;
    parsed.messages.forEach(onMessage);
  }
}

import { type ReactNode, useCallback, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { Alert, Stack } from '@mui/material';
import { bottomOffset, usePhone } from '../templates/responsive';

/** The most messages shown at once: with more, the oldest one leaves. */
export const MAX_LIVE_MESSAGES = 4;

type LiveMessage = { id: number; text: string };

/** Adds a message to a list that keeps only the latest ones. */
export function withLiveMessage(messages: LiveMessage[], message: LiveMessage, max = MAX_LIVE_MESSAGES): LiveMessage[] {
  return [...messages, message].slice(-max);
}

/**
 * The messages of what other users do in a game (workspace spec 111): a pile in the lower right corner of the screen,
 * the newest at the bottom, each one there until the user closes it. Unlike the notifications of `useNotify`, one does
 * not replace the other and none goes away by itself, so nothing is missed while looking elsewhere.
 * Render `element` anywhere in the view; `push` adds a message.
 */
export function useLiveMessages(): { push: (text: string) => void; element: ReactNode } {
  const { t } = useTranslation();
  const isPhone = usePhone();
  const [messages, setMessages] = useState<LiveMessage[]>([]);
  const next = useRef(0);

  const push = useCallback((text: string) => {
    next.current += 1;
    const id = next.current;
    setMessages((previous) => withLiveMessage(previous, { id, text }));
  }, []);

  const element = useMemo(
    () =>
      messages.length === 0 || typeof document === 'undefined'
        ? null
        : createPortal(
            <Stack
              spacing={1}
              role="log"
              aria-live="polite"
              sx={(theme) => ({
                position: 'fixed',
                right: theme.spacing(isPhone ? 1 : 3),
                left: isPhone ? theme.spacing(1) : 'auto',
                bottom: isPhone ? bottomOffset(8) : theme.spacing(3),
                zIndex: theme.zIndex.snackbar,
                maxWidth: isPhone ? 'none' : 420,
                alignItems: 'flex-end',
                // Only the messages take clicks, not the gaps between them.
                pointerEvents: 'none',
              })}
            >
              {messages.map((message) => (
                <Alert
                  key={message.id}
                  severity="info"
                  variant="filled"
                  closeText={t('close')}
                  onClose={() => setMessages((previous) => previous.filter((each) => each.id !== message.id))}
                  sx={{ pointerEvents: 'auto', boxShadow: 6, width: isPhone ? '100%' : 'auto' }}
                >
                  {message.text}
                </Alert>
              ))}
            </Stack>,
            document.body
          ),
    [messages, isPhone, t]
  );

  return { push, element };
}

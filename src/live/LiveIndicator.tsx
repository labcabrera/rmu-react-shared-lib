import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import { Box, Tooltip } from '@mui/material';
import type { LiveStatus } from './useGameEvents';

/** The worst of several streams: one that fails makes the whole view unreliable. */
export function worstLiveStatus(...statuses: LiveStatus[]): LiveStatus {
  const order: LiveStatus[] = ['refused', 'reconnecting', 'connecting', 'off', 'live'];
  return order.find((status) => statuses.includes(status)) ?? 'off';
}

/**
 * A small dot that says whether the view follows the changes of other users (workspace spec 111): green while it
 * does, amber while it tries to connect, grey when it does not and the user has to refresh by hand.
 */
const LiveIndicator: FC<{ status: LiveStatus }> = ({ status }) => {
  const { t } = useTranslation();
  const label = t(`live-status-${status}`);
  return (
    <Tooltip title={label}>
      <Box
        role="img"
        aria-label={label}
        sx={(theme) => ({
          width: 10,
          height: 10,
          flexShrink: 0,
          borderRadius: '50%',
          bgcolor:
            status === 'live'
              ? theme.palette.success.main
              : status === 'connecting' || status === 'reconnecting'
                ? theme.palette.warning.main
                : theme.palette.text.disabled,
        })}
      />
    </Tooltip>
  );
};

export default LiveIndicator;

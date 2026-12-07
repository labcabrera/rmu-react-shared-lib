import React, { ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import DeleteIcon from '@mui/icons-material/Delete';
import EditDocumentIcon from '@mui/icons-material/EditDocument';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import MoreVertIcon from '@mui/icons-material/MoreVert';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Button,
  Divider,
  IconButton,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Tooltip,
  Typography,
} from '@mui/material';
import DeleteButton from '../buttons/DeleteButton';
import EditButton from '../buttons/EditButton';
import RefreshButton from '../buttons/RefreshButton';
import { EntityState } from '../data/useEntity';
import DeleteDialog from '../dialogs/DeleteDialog';
import NotFound from '../display/NotFound';
import TechnicalInfo from '../display/TechnicalInfo';
import HeroHeader, { HeroHeaderProps } from '../layouts/HeroHeader';
import LayoutBase from '../layouts/LayoutBase';
import ErrorState from '../ui/states/ErrorState';
import LoadingState from '../ui/states/LoadingState';
import { usePhone } from './responsive';
import { Breadcrumb } from './types';

/** A secondary action of the page, shown with its label in the menu of the header. */
export interface DetailMenuAction {
  key: string;
  label: string;
  icon?: ReactNode;
  onClick: () => void;
}

export interface DetailPageProps<T> {
  breadcrumbs: Breadcrumb[];
  /** State from useEntity: the page handles loading, not found and errors with it. */
  entity: EntityState<T>;
  children: (entity: T) => ReactNode;
  leftPanel?: (entity: T) => ReactNode;
  /**
   * Header with the entity's image, title and key numbers, in place of the side panel. It sticks while
   * scrolling, holds the page actions, and the content takes the full width without a surrounding card.
   */
  hero?: (entity: T) => Omit<HeroHeaderProps, 'actions'>;
  /** Title of the collapsed side panel on phones (usually the entity name). Defaults to "Summary". */
  summaryTitle?: (entity: T) => ReactNode;
  onEdit?: (entity: T) => void;
  /** Called after the user confirms the deletion. */
  onDelete?: (entity: T) => void;
  /** Text of the delete confirmation; a function can include the entity name. */
  deleteMessage?: string | ((entity: T) => string);
  /**
   * Extra header actions: icon buttons with a tooltip (RmuIconButton and the like), like refresh and delete, so the
   * icons read as one group. They come first; Edit, the only labelled button, closes the row.
   */
  actions?: (entity: T) => ReactNode[];
  /**
   * Secondary actions for a menu at the end of the header. With it the header keeps only `actions` and Edit in sight:
   * refresh and delete move into the menu too, each with its label, and delete goes last, apart and in the error
   * color, so it is not pressed by mistake.
   */
  menuActions?: (entity: T) => DetailMenuAction[];
  /** Shows the raw JSON in a collapsed TechnicalInfo panel (default true). */
  technicalInfo?: boolean;
}

/** Standard view page: header with the extra actions, refresh, delete and edit, side panel, content and its states. */
export default function DetailPage<T>({
  breadcrumbs,
  entity: state,
  children,
  leftPanel,
  hero,
  summaryTitle,
  onEdit,
  onDelete,
  deleteMessage,
  actions,
  menuActions,
  technicalInfo = true,
}: DetailPageProps<T>) {
  const { t } = useTranslation();
  const isPhone = usePhone();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const { entity, error, notFound } = state;

  if (!entity) {
    let content: ReactNode = <LoadingState variant="detail" />;
    if (notFound) content = <NotFound />;
    else if (error) content = <ErrorState error={error} onRetry={state.refresh} />;
    return <LayoutBase breadcrumbs={breadcrumbs}>{content}</LayoutBase>;
  }

  /** Runs the action of a menu entry once the menu is closed. */
  const pick = (action: () => void) => () => {
    setMenuAnchor(null);
    action();
  };

  const renderMenu = (entries: DetailMenuAction[]) => (
    <>
      <Tooltip title={t('more-actions')}>
        <IconButton
          aria-label={t('more-actions')}
          aria-haspopup="menu"
          color="primary"
          onClick={(event) => setMenuAnchor(event.currentTarget)}
        >
          <MoreVertIcon />
        </IconButton>
      </Tooltip>
      <Menu anchorEl={menuAnchor} open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}>
        {entries.map((entry) => (
          <MenuItem key={entry.key} onClick={pick(entry.onClick)}>
            {entry.icon && <ListItemIcon>{entry.icon}</ListItemIcon>}
            <ListItemText>{entry.label}</ListItemText>
          </MenuItem>
        ))}
        <MenuItem onClick={pick(state.refresh)}>
          <ListItemIcon>
            <RefreshIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>{t('refresh')}</ListItemText>
        </MenuItem>
        {onDelete && <Divider />}
        {onDelete && (
          <MenuItem onClick={pick(() => setDeleteOpen(true))} sx={{ color: 'error.main' }}>
            <ListItemIcon sx={{ color: 'inherit' }}>
              <DeleteIcon fontSize="small" />
            </ListItemIcon>
            <ListItemText>{t('delete')}</ListItemText>
          </MenuItem>
        )}
      </Menu>
    </>
  );

  const headerActions = [
    ...(actions?.(entity) ?? []).map((action, index) => (
      <React.Fragment key={`action-${index}`}>{action}</React.Fragment>
    )),
    ...(menuActions
      ? []
      : [
          <RefreshButton key="refresh" onClick={state.refresh} />,
          ...(onDelete ? [<DeleteButton key="delete" onClick={() => setDeleteOpen(true)} />] : []),
        ]),
    // The primary action goes last, with its label, after the group of icons.
    ...(onEdit
      ? [
          isPhone ? (
            <EditButton key="edit" onClick={() => onEdit(entity)} />
          ) : (
            <Button
              key="edit"
              variant="outlined"
              size="small"
              startIcon={<EditDocumentIcon />}
              onClick={() => onEdit(entity)}
              sx={{ ml: 1 }}
            >
              {t('edit')}
            </Button>
          ),
        ]
      : []),
    ...(menuActions ? [<React.Fragment key="menu">{renderMenu(menuActions(entity))}</React.Fragment>] : []),
  ];

  const technical = technicalInfo && (
    <TechnicalInfo>
      <pre>{JSON.stringify(entity, null, 2)}</pre>
    </TechnicalInfo>
  );
  const deleteDialog = onDelete && (
    <DeleteDialog
      open={deleteOpen}
      message={
        typeof deleteMessage === 'function'
          ? deleteMessage(entity)
          : (deleteMessage ?? t('confirmation-delete-message'))
      }
      onClose={() => setDeleteOpen(false)}
      onDelete={() => {
        setDeleteOpen(false);
        onDelete(entity);
      }}
    />
  );

  if (hero) {
    return (
      <LayoutBase breadcrumbs={breadcrumbs} plain>
        <HeroHeader {...hero(entity)} actions={headerActions} />
        <Box sx={{ mt: 2 }}>{children(entity)}</Box>
        {technical}
        {deleteDialog}
      </LayoutBase>
    );
  }

  return (
    <LayoutBase breadcrumbs={breadcrumbs} actions={headerActions} leftPanel={isPhone ? undefined : leftPanel?.(entity)}>
      {isPhone && leftPanel && (
        // Phones: the side panel collapses above the content, so the content (and its tabs) start at the top.
        <Accordion disableGutters sx={{ mb: 2 }}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              {summaryTitle?.(entity) ?? t('summary')}
            </Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Box>{leftPanel(entity)}</Box>
          </AccordionDetails>
        </Accordion>
      )}
      {children(entity)}
      {technical}
      {deleteDialog}
    </LayoutBase>
  );
}

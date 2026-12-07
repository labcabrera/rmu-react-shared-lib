import { createSvgIcon } from '@mui/material/utils';

/**
 * Two crossed swords: a melee attack. Drawn here because the Material set has no sword. One path whose pieces all turn
 * the same way, so it also fills right when a canvas draws it as a single shape (the tactical board does).
 */
const CrossedSwordsIcon = createSvgIcon(
  <path d="M7.6 14.6L17.1 5.1L20.5 3.5L18.9 6.9L9.4 16.4zM5 14.4L6.4 13L11 17.6L9.6 19zM7.2 15.8L8.2 16.8L5.2 19.8L4.2 18.8zM14.6 16.4L5.1 6.9L3.5 3.5L6.9 5.1L16.4 14.6zM14.4 19L13 17.6L17.6 13L19 14.4zM19.8 18.8L18.8 19.8L15.8 16.8L16.8 15.8zM4 18.7a1.3 1.3 0 1 1 0 2.6a1.3 1.3 0 1 1 0-2.6zM20 18.7a1.3 1.3 0 1 1 0 2.6a1.3 1.3 0 1 1 0-2.6z" />,
  'CrossedSwords'
);

export default CrossedSwordsIcon;

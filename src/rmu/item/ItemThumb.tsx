import React, { FC, useState } from 'react';
import { alpha, Box, SxProps, Theme } from '@mui/material';
import { resolveAssetUrl } from '../../config/asset-url';
import { imageBaseUrl } from '../../config/config.service';
import { itemImageFolder } from '../../config/default-images';

type ItemImageSource = {
  itemTypeId?: string;
  id?: string;
  imageUrl?: string | null;
  catalog?: { imageUrl: string | null } | null;
  /** Spec 041: the image of its category when it has none of its own. */
  category?: string;
};

/**
 * The image of an item: its own, the one of its catalog type, or `images/<folder>/<type>.png` (spec 023), in the
 * folder of its category (`weapons`, `armor` or `items`).
 */
export const itemImageUrl = (item: ItemImageSource): string => {
  const own = resolveAssetUrl(item.imageUrl ?? item.catalog?.imageUrl ?? undefined);
  return own || `${imageBaseUrl}images/${itemImageFolder(item.category)}/${item.itemTypeId ?? item.id}.png`;
};

/** The translucent reddish veil over the image of a broken item: the only tint an item image gets. */
export const brokenItemVeilSx: SxProps<Theme> = {
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
  bgcolor: (theme) => alpha(theme.palette.error.main, 0.3),
};

/**
 * Square thumbnail of an item, in its own colours, with a fallback to an empty slot. A broken item gets a translucent
 * reddish veil.
 */
const ItemThumb: FC<{ item: ItemImageSource; size?: number; broken?: boolean; alt?: string }> = ({
  item,
  size = 48,
  broken = false,
  alt = '',
}) => {
  // 0: its image, 1: the image of its category (spec 041), 2: an empty slot
  const [fallback, setFallback] = useState(0);
  const src =
    fallback === 0
      ? itemImageUrl(item)
      : fallback === 1 && item.category
        ? `${imageBaseUrl}images/items/category-${item.category}.png`
        : `${imageBaseUrl}images/items/no-item.png`;
  return (
    <Box
      sx={{
        position: 'relative',
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: 1,
        overflow: 'hidden',
        bgcolor: 'action.hover',
      }}
    >
      <Box
        component="img"
        src={src}
        alt={alt}
        onError={() => setFallback((step) => (step === 0 && item.category ? 1 : 2))}
        sx={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }}
      />
      {broken && <Box data-testid="item-broken-veil" sx={brokenItemVeilSx} />}
    </Box>
  );
};

export default ItemThumb;

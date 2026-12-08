import React from 'react';
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../test/render';
import ItemThumb from './ItemThumb';

describe('ItemThumb', () => {
  it('shows the image in its own colours, without a filter or a veil', () => {
    renderWithProviders(<ItemThumb item={{ itemTypeId: 'dagger', category: 'weapon' }} alt="dagger" />);
    expect(String(getComputedStyle(screen.getByAltText('dagger')).filter)).not.toMatch(
      /sepia|grayscale|hue|brightness/
    );
    expect(screen.queryByTestId('item-broken-veil')).toBeNull();
  });

  it('veils a broken item', () => {
    renderWithProviders(<ItemThumb item={{ itemTypeId: 'dagger', category: 'weapon' }} broken />);
    expect(screen.getByTestId('item-broken-veil')).toBeTruthy();
  });
});

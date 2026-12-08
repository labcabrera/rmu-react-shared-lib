/* eslint-disable react-hooks/exhaustive-deps */
import React, { useState, useEffect, FC } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from 'react-oidc-context';
import EditSquareIcon from '@mui/icons-material/EditSquare';
import { Grid, Typography, Stack, Button, Select, MenuItem } from '@mui/material';
import { fetchEnumerations } from '../api/enumerations.api';
import { fetchTraits } from '../api/trait.api';
import { Trait, traitCategories } from '../api/trait.dto';
import CategorySeparator from '../display/CategorySeparator';
import { useTraitDescription, useTraitName } from '../i18n/trait-text';

const TraitSelector: FC<{
  realmId?: string;
  onTraitChange: (trait: Trait | null) => void;
  onTierChange: (tier: number | null) => void;
  onSpecializationChange: (specialization: string | null) => void;
  onError: (message: string) => void;
}> = ({ realmId, onTraitChange, onTierChange, onSpecializationChange, onError }) => {
  const auth = useAuth();
  const { t } = useTranslation();
  const traitName = useTraitName();
  const traitDescription = useTraitDescription();
  const availableCategories = traitCategories;
  const [availableTraits, setAvailableTraits] = useState<Trait[]>([]);
  const [availableSpecializations, setAvailableSpecializations] = useState<string[]>();
  // Names of the enumerations by key, spec 050
  const [enumerationNames, setEnumerationNames] = useState<Record<string, string>>({});

  const [selectedCategory, setSelectedCategory] = useState<string>();
  const [selectedTrait, setSelectedTrait] = useState<Trait>();
  const [selectedTier, setSelectedTier] = useState<number>();
  const [selectedSpecialization, setSelectedSpecialization] = useState<string>();

  const bindTraits = (category: string) => {
    fetchTraits(`category==${category}`, 0, 100, auth)
      .then((data) => setAvailableTraits(data.content))
      .catch((error) => onError(error.message));
  };

  useEffect(() => {
    onTierChange(selectedTier || null);
  }, [selectedTier]);

  useEffect(() => {
    onSpecializationChange(selectedSpecialization || null);
  }, [selectedSpecialization]);

  useEffect(() => {
    onTraitChange(selectedTrait || null);
    setSelectedSpecialization(undefined);
    if (selectedTrait) {
      if (!selectedTrait.specialization) {
        setAvailableSpecializations(undefined);
      } else {
        const realmQuery = realmId ? `;(realmId==${realmId},realmId==null)` : ``;
        fetchEnumerations(`category==${selectedTrait.specialization}${realmQuery}`, 0, 100, auth)
          .then((response) => {
            setEnumerationNames(Object.fromEntries(response.content.map((e) => [e.key, e.name ?? e.key])));
            setAvailableSpecializations(response.content.map((e) => e.key));
          })
          .catch((err) => onError(err.message));
      }
    }
  }, [selectedTrait, auth]);

  useEffect(() => {
    setAvailableSpecializations(undefined);
    setSelectedTrait(undefined);
    setSelectedSpecialization(undefined);
    if (selectedCategory) {
      bindTraits(selectedCategory);
    }
  }, [selectedCategory]);

  if (!availableCategories) return <p>{t('loading')}</p>;

  return (
    <Grid container spacing={1} sx={{ mt: 1 }}>
      <Grid size={12}>
        <CategorySeparator text={t('category')} />
        <SelectionList
          value={selectedCategory}
          options={availableCategories}
          onChange={(value: any) => setSelectedCategory(value)}
          formatter={(value: any) => t(value)}
        />
      </Grid>
      {selectedCategory && (
        <Grid size={12}>
          <CategorySeparator text={t('trait')} />
          <SelectionList
            value={selectedTrait}
            options={[...availableTraits].sort((a, b) =>
              traitName(a.id, a.name).localeCompare(traitName(b.id, b.name))
            )}
            onChange={(value: any) => setSelectedTrait(value as Trait)}
            formatter={(value: any) => {
              return (
                <>
                  {traitName(value.id, value.name)}
                  {value.specialization && <EditSquareIcon sx={{ ml: 1, fontSize: '0.8em' }} />}
                </>
              );
            }}
          />
        </Grid>
      )}
      {selectedTrait && (
        <Grid size={12}>
          <Typography sx={{ mt: 3, whiteSpace: 'pre-line' }} color="secondary">
            {traitDescription(selectedTrait.id, selectedTrait.description)}
          </Typography>
        </Grid>
      )}
      {selectedTrait && availableSpecializations && (
        <Grid size={12}>
          <CategorySeparator text={t('specialization')} />
          <SelectionList
            value={selectedSpecialization}
            options={availableSpecializations}
            onChange={(value) => setSelectedSpecialization(value)}
            formatter={(value: any) => t(value as string, { defaultValue: enumerationNames[value as string] ?? value })}
          />
        </Grid>
      )}
      {selectedTrait && selectedTrait.isTierBased === true && (
        <Grid size={12}>
          <CategorySeparator text={t('tier')} />
          <Grid container spacing={1}>
            <Grid size={4}>
              <Select
                label={t('tier')}
                value={selectedTier ?? ''}
                onChange={(e) => setSelectedTier(Number(e.target.value))}
                // displayEmpty
                fullWidth
              >
                {Array.from({ length: selectedTrait.maxTier! }, (_, i) => i + 1).map((n) => (
                  <MenuItem key={n} value={n}>
                    {n}
                  </MenuItem>
                ))}
              </Select>
            </Grid>
          </Grid>
        </Grid>
      )}
    </Grid>
  );
};

const SelectionList: FC<{
  value: any;
  options: any[];
  onChange: (value: any) => void;
  formatter: (value: any) => any;
}> = ({ value, options, onChange, formatter }) => {
  return (
    <Stack
      direction={'row'}
      spacing={1}
      sx={{
        flexWrap: 'wrap',
        alignContent: 'flex-start',
        justifyContent: 'flex-start',
        rowGap: 1,
      }}
    >
      {options.map((option, index) => (
        <Button
          key={index}
          value={option}
          variant={option === value ? 'contained' : 'outlined'}
          onClick={() => onChange(option)}
          sx={{ flex: 'none' }}
        >
          {formatter(option)}
        </Button>
      ))}
    </Stack>
  );
};

export default TraitSelector;

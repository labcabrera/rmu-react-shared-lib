import React from 'react';
import { I18nextProvider, initReactI18next } from 'react-i18next';
import { render } from '@testing-library/react';
import i18next from 'i18next';
import { describe, expect, it } from 'vitest';
import { TRAIT_NAME_NAMESPACE, TRAIT_TEXT_NAMESPACE, useTraitDescription, useTraitName } from './trait-text';

/* Invented texts. */

const Probe = ({ id, name, description }: { id: string; name?: string; description?: string }) => {
  const traitName = useTraitName();
  const traitDescription = useTraitDescription();
  return <p>{`${traitName(id, name)}|${traitDescription(id, description)}`}</p>;
};

const textIn = async (lng: string, element: React.ReactElement) => {
  const i18n = i18next.createInstance();
  await i18n.use(initReactI18next).init({
    lng,
    fallbackLng: 'en',
    ns: ['common', TRAIT_NAME_NAMESPACE, TRAIT_TEXT_NAMESPACE],
    defaultNS: 'common',
    resources: {
      en: { common: { medium: 'Medium size' }, traits: { medium: 'Medium' }, [TRAIT_TEXT_NAMESPACE]: {} },
      es: {
        common: { medium: 'Medio' },
        traits: { medium: 'Médium' },
        [TRAIT_TEXT_NAMESPACE]: { medium: 'Oye cosas.' },
      },
    },
  });
  return render(<I18nextProvider i18n={i18n}>{element}</I18nextProvider>).container.textContent;
};

describe('trait texts', () => {
  it('translates the name and the description, whatever the other namespaces hold', async () => {
    expect(await textIn('es', <Probe id="medium" name="Medium" description="Hears things." />)).toBe(
      'Médium|Oye cosas.'
    );
  });

  it('shows the description of the database in English', async () => {
    expect(await textIn('en', <Probe id="medium" description="Hears things." />)).toBe('Medium|Hears things.');
  });

  it('shows the texts of a trait created by a user', async () => {
    expect(await textIn('es', <Probe id="6f0c" name="Comilón" description="Come mucho." />)).toBe(
      'Comilón|Come mucho.'
    );
    expect(await textIn('es', <Probe id="6f0c" />)).toBe('6f0c|');
  });
});

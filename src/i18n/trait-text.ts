import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

/** Namespace with the names of the talents and flaws of the catalog, keyed by the trait id. */
export const TRAIT_NAME_NAMESPACE = 'traits';

/** Namespace with their translated descriptions, keyed by the trait id. Its English file is empty on purpose. */
export const TRAIT_TEXT_NAMESPACE = 'trait-text';

/** The text of a trait, or `fallback` (what the database holds) when the current language has none. */
export type TraitText = (traitId: string, fallback?: string | null) => string;

// Reads the namespace directly, so that an id (`medium`, `passive`) never matches a key of the other namespaces
const useTraitNamespace = (namespace: string) => {
  const { t, i18n } = useTranslation(namespace, { useSuspense: false });
  return useCallback(
    (traitId: string) => {
      const text = i18n?.getResource?.(i18n.language, namespace, traitId);
      return typeof text === 'string' && text ? text : undefined;
    },
    // `t` changes when the namespace finishes loading
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, i18n, namespace]
  );
};

/** The name of a talent or flaw in the current language. A trait created by a user shows its own name. */
export const useTraitName = (): TraitText => {
  const read = useTraitNamespace(TRAIT_NAME_NAMESPACE);
  return useCallback((traitId, fallback) => read(traitId) ?? (fallback || traitId), [read]);
};

/** The description of a talent or flaw in the current language, loaded when a screen needs it. */
export const useTraitDescription = (): TraitText => {
  const read = useTraitNamespace(TRAIT_TEXT_NAMESPACE);
  return useCallback((traitId, fallback) => read(traitId) ?? fallback ?? '', [read]);
};

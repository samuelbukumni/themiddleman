export const LEGACY_SIGNUP_DRAFT_KEY = 'mm_signup_draft';

type StorageSubset = Pick<Storage, 'getItem' | 'removeItem'>;

/**
 * Removes the deprecated signup draft key that previously stored plaintext
 * passwords in localStorage. Leaves all other storage keys untouched.
 */
export function clearLegacySignupDraft(storage?: StorageSubset | null): boolean {
  try {
    const target =
      storage !== undefined
        ? storage
        : typeof window !== 'undefined'
          ? window.localStorage
          : null;

    if (!target) return false;

    if (target.getItem(LEGACY_SIGNUP_DRAFT_KEY) !== null) {
      target.removeItem(LEGACY_SIGNUP_DRAFT_KEY);
      return true;
    }
  } catch {
    // Ignore storage access errors (e.g. privacy mode or blocked storage)
  }

  return false;
}

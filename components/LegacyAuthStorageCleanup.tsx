'use client';

import { useEffect } from 'react';
import { clearLegacySignupDraft } from '@/lib/authStorageCleanup';

export default function LegacyAuthStorageCleanup() {
  useEffect(() => {
    clearLegacySignupDraft();
  }, []);

  return null;
}

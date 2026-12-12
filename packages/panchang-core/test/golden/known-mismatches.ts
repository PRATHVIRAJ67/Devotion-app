/**
 * Reviewed differences from Drik Panchang. Each entry needs a reason; the golden test fails on any
 * mismatch not listed here, and on any listed entry that starts matching (so this list stays true).
 */
export interface KnownMismatch {
  /** Prefix of the mismatch line the golden test prints. */
  id: string;
  reason: string;
}

export const KNOWN_MISMATCHES: KnownMismatch[] = [];

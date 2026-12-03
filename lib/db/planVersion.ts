import { createHash } from 'crypto';

// A short fingerprint of a saved result. The share link sends back the one it
// was opened with, so a layout save can't overwrite a plan changed since.
export function planVersion(resultJson: string): string {
  return createHash('sha256').update(resultJson).digest('hex').slice(0, 16);
}

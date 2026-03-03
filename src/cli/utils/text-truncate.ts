/**
 * Truncate text safely for terminal display
 */
export function truncate(text: string | undefined, maxLength: number): string {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return `${text.substring(0, maxLength - 2)}…`;
}

/**
 * Smart truncate that preserves important parts
 */
export function smartTruncate(text: string | undefined, maxLength: number): string {
  if (!text) return '';
  if (text.length <= maxLength) return text;

  // For paths, try to keep the filename part
  if (text.includes('/')) {
    const parts = text.split('/');
    const filename = parts[parts.length - 1];
    if (filename && filename.length < maxLength) {
      return `…/${filename}`;
    }
  }

  return truncate(text, maxLength);
}

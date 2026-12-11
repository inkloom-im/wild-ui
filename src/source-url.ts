/** Only credential-free web links are navigable; internal references remain text. */
export function sourceLink(value?: string) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) return url;
  } catch { /* Invalid URLs still allow the source to be displayed. */ }
  return undefined;
}

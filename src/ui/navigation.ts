export function legacySettingsTarget(href: string): string | null {
  const url = new URL(href);
  if (url.hash !== '#settings' && !url.hash.startsWith('#settings=')) return null;
  const destination = new URL('./settings.html', url);
  destination.hash = url.hash;
  destination.search = url.search;
  return destination.href;
}

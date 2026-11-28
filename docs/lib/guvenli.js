export function guvenliUrl(deger, protokoller = ['https:']) {
  if (typeof deger !== 'string' || /[\s\u0000-\u001f\u007f]/u.test(deger)) return null;
  try {
    const url = new URL(deger);
    return protokoller.includes(url.protocol) && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

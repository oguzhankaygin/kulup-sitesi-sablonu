function kanallar(hex) {
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
}

function parlaklik(hex) {
  const [r, g, b] = kanallar(hex).map(kanal => {
    const oran = kanal / 255;
    return oran <= 0.04045 ? oran / 12.92 : ((oran + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function kontrast(renk, zemin) {
  const a = parlaklik(renk);
  const b = parlaklik(zemin);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

export function kontrastiDuzelt(renk, zemin) {
  if (kontrast(renk, zemin) >= 4.5) return renk;
  const hedef = kontrast('#000000', zemin) >= kontrast('#ffffff', zemin) ? 0 : 255;
  const rgb = kanallar(renk);
  for (let adim = 1; adim <= 100; adim++) {
    const aday = '#' + rgb.map(deger => Math.round(deger + (hedef - deger) * adim / 100)
      .toString(16).padStart(2, '0')).join('');
    if (kontrast(aday, zemin) >= 4.5) return aday;
  }
}

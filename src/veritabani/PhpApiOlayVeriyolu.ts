type DegisimDinleyicisi = () => void;

const koleksiyonDinleyicileri = new Map<string, Set<DegisimDinleyicisi>>();

export function phpDegisiklikDinle(
  koleksiyonAdi: string,
  geriCagirim: DegisimDinleyicisi
): () => void {
  let kume = koleksiyonDinleyicileri.get(koleksiyonAdi);
  if (!kume) {
    kume = new Set();
    koleksiyonDinleyicileri.set(koleksiyonAdi, kume);
  }
  kume.add(geriCagirim);

  return () => {
    kume?.delete(geriCagirim);
    if (kume && kume.size === 0) {
      koleksiyonDinleyicileri.delete(koleksiyonAdi);
    }
  };
}

export function phpKoleksiyonDegisikligiBildir(koleksiyonAdi: string): void {
  const kume = koleksiyonDinleyicileri.get(koleksiyonAdi);
  if (!kume || kume.size === 0) return;
  kume.forEach((cb) => {
    try {
      cb();
    } catch {
      // Dinleyici hatası diğer abonelikleri durdurmaz
    }
  });
}

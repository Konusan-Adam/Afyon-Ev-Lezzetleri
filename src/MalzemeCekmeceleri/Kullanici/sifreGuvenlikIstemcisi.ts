export function kullaniciHassasAlanlariTemizle<T extends Record<string, any>>(kullanici: T): T {
  const {
    sifre: _sifre,
    guvenlik_cevabi: _cevap,
    sifre_sifirlama_kodu_ozet: _ssko,
    sifre_sifirlama_son_kullanma: _sssk,
    sifre_sifirlama_deneme: _ssd,
    sifre_sifirlama_son_gonderim: _sssg,
    ...temizKullanici
  } = kullanici;
  return temizKullanici as T;
}

export async function sunucudaParolaOzetle(
  sifre?: string,
  guvenlikCevabi?: string
): Promise<{ sifreOzet: string; guvenlikCevapOzet: string }> {
  const yanit = await fetch('/api/kullanici/sifre-ozetle', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...(sifre && sifre.trim() ? { sifre: sifre.trim() } : {}),
      ...(guvenlikCevabi && guvenlikCevabi.trim() ? { guvenlikCevabi: guvenlikCevabi.trim() } : {}),
    }),
  });
  const veri = await yanit.json();
  if (!yanit.ok || !veri?.basarili) {
    throw new Error(veri?.hata || 'Şifre güvenlik işlemi başarısız oldu.');
  }
  return {
    sifreOzet: veri.sifreOzet || '',
    guvenlikCevapOzet: veri.guvenlikCevapOzet || '',
  };
}

export async function sunucudaParolaDogrula(
  girilen: string,
  kayitli: string,
  kucukHarfNormalize = false
): Promise<{ gecerli: boolean; yenidenOzetleGerekli: boolean; yeniOzet?: string }> {
  const yanit = await fetch('/api/kullanici/sifre-dogrula', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ girilen, kayitli, kucukHarfNormalize }),
  });
  const veri = await yanit.json();
  if (!yanit.ok || !veri?.basarili) {
    return { gecerli: false, yenidenOzetleGerekli: false };
  }
  return {
    gecerli: Boolean(veri.gecerli),
    yenidenOzetleGerekli: Boolean(veri.yenidenOzetleGerekli),
    yeniOzet: veri.yeniOzet,
  };
}

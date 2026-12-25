import { Kullanici } from '@/src/veritabani/VeriTipleri';

export interface ProfilGuncellemeSonucu {
  basarili: boolean;
  kullanici?: Kullanici;
  mesaj?: string;
}

export async function musteriProfiliniGuncelle(params: {
  kimlik: string;
  mevcutTelefon: string;
  adSoyad: string;
  eposta: string;
}): Promise<ProfilGuncellemeSonucu> {
  try {
    const yanit = await fetch('/api/kullanici/profil-guncelle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const veri = await yanit.json();
    if (!yanit.ok || !veri.basarili) {
      return { basarili: false, mesaj: veri.mesaj || 'Profil güncellenemedi.' };
    }
    return { basarili: true, kullanici: veri.kullanici as Kullanici };
  } catch {
    return { basarili: false, mesaj: 'Sunucuya bağlanılamadı.' };
  }
}

export async function musteriSifresiniDegistir(params: {
  kimlik: string;
  mevcutTelefon: string;
  mevcutSifre: string;
  yeniSifre: string;
}): Promise<{ basarili: boolean; mesaj: string }> {
  try {
    const yanit = await fetch('/api/kullanici/sifre-degistir', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const veri = await yanit.json();
    return {
      basarili: Boolean(yanit.ok && veri.basarili),
      mesaj: veri.mesaj || (yanit.ok ? 'Şifreniz güncellendi.' : 'Şifre değiştirilemedi.'),
    };
  } catch {
    return { basarili: false, mesaj: 'Sunucuya bağlanılamadı.' };
  }
}

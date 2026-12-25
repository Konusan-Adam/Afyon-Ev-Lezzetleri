import React, { useState } from 'react';
import { User, Lock, CheckCircle2, AlertCircle, Save } from 'lucide-react';
import { Kullanici } from '@/src/veritabani/VeriTipleri';
import {
  musteriProfiliniGuncelle,
  musteriSifresiniDegistir,
} from '@/src/MalzemeCekmeceleri/Kullanici/profilGuncellemeServisi';

interface ProfilimSekmesiProps {
  aktifKullanici: Kullanici;
  onKullaniciGuncelle: (guncel: Kullanici) => void;
}

export const ProfilimSekmesi: React.FC<ProfilimSekmesiProps> = ({
  aktifKullanici,
  onKullaniciGuncelle,
}) => {
  const [adSoyad, setAdSoyad] = useState(aktifKullanici.ad_soyad || '');
  const [eposta, setEposta] = useState(aktifKullanici.eposta || '');
  const [profilKaydediliyor, setProfilKaydediliyor] = useState(false);
  const [profilBildirim, setProfilBildirim] = useState<{ tip: 'basari' | 'hata'; metin: string } | null>(null);

  const [mevcutSifre, setMevcutSifre] = useState('');
  const [yeniSifre, setYeniSifre] = useState('');
  const [yeniSifreTekrar, setYeniSifreTekrar] = useState('');
  const [sifreKaydediliyor, setSifreKaydediliyor] = useState(false);
  const [sifreBildirim, setSifreBildirim] = useState<{ tip: 'basari' | 'hata'; metin: string } | null>(null);

  const kimlik = aktifKullanici.id || aktifKullanici.kimlik || '';

  const profilKaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfilBildirim(null);
    setProfilKaydediliyor(true);

    const sonuc = await musteriProfiliniGuncelle({
      kimlik,
      mevcutTelefon: aktifKullanici.telefon || '',
      adSoyad,
      eposta,
    });

    setProfilKaydediliyor(false);
    if (sonuc.basarili && sonuc.kullanici) {
      onKullaniciGuncelle({ ...aktifKullanici, ...sonuc.kullanici });
      setProfilBildirim({ tip: 'basari', metin: 'Profil bilgileriniz güncellendi.' });
    } else {
      setProfilBildirim({ tip: 'hata', metin: sonuc.mesaj || 'Profil güncellenemedi.' });
    }
  };

  const sifreKaydet = async (e: React.FormEvent) => {
    e.preventDefault();
    setSifreBildirim(null);

    if (yeniSifre.trim().length < 4) {
      setSifreBildirim({ tip: 'hata', metin: 'Yeni şifreniz en az 4 karakter olmalıdır.' });
      return;
    }
    if (yeniSifre.trim() !== yeniSifreTekrar.trim()) {
      setSifreBildirim({ tip: 'hata', metin: 'Yeni şifreler birbiriyle eşleşmiyor.' });
      return;
    }

    setSifreKaydediliyor(true);
    const sonuc = await musteriSifresiniDegistir({
      kimlik,
      mevcutTelefon: aktifKullanici.telefon || '',
      mevcutSifre,
      yeniSifre,
    });
    setSifreKaydediliyor(false);

    if (sonuc.basarili) {
      setMevcutSifre('');
      setYeniSifre('');
      setYeniSifreTekrar('');
      setSifreBildirim({ tip: 'basari', metin: sonuc.mesaj });
    } else {
      setSifreBildirim({ tip: 'hata', metin: sonuc.mesaj });
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <form
        onSubmit={profilKaydet}
        className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-[#3E1646] pb-3">
          <User className="w-4 h-4 text-[#DDAF53]" />
          <h3 className="font-bold text-sm text-white">Kişisel Bilgilerim</h3>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-purple-300 font-semibold mb-1">Ad Soyad</label>
            <input
              type="text"
              value={adSoyad}
              onChange={(e) => setAdSoyad(e.target.value)}
              required
              className="w-full bg-[#130713] border border-[#521E5C] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#DDAF53]"
            />
          </div>

          <div>
            <label className="block text-purple-300 font-semibold mb-1">Kayıtlı Telefon</label>
            <input
              type="text"
              value={aktifKullanici.telefon || ''}
              readOnly
              className="w-full bg-[#130713]/70 border border-[#3E1646] rounded-xl px-3 py-2 text-purple-300/70 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-purple-300 font-semibold mb-1">E-Posta Adresi</label>
            <input
              type="email"
              value={eposta}
              onChange={(e) => setEposta(e.target.value)}
              placeholder="ornek@eposta.com"
              className="w-full bg-[#130713] border border-[#521E5C] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#DDAF53]"
            />
          </div>
        </div>

        {profilBildirim && (
          <div
            className={`p-2.5 rounded-xl text-xs flex items-center gap-2 border ${
              profilBildirim.tip === 'basari'
                ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                : 'bg-rose-950/60 border-rose-700/60 text-rose-300'
            }`}
          >
            {profilBildirim.tip === 'basari' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{profilBildirim.metin}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={profilKaydediliyor}
          className="w-full py-2.5 rounded-xl bg-[#6D237A] hover:bg-[#852C94] text-white text-xs font-bold flex items-center justify-center gap-2 border border-[#9633A7] cursor-pointer transition-colors disabled:opacity-60"
        >
          <Save className="w-3.5 h-3.5 text-[#DDAF53]" />
          <span>{profilKaydediliyor ? 'Kaydediliyor...' : 'Bilgileri Güncelle'}</span>
        </button>
      </form>

      <form
        onSubmit={sifreKaydet}
        className="bg-[#180A1F] border border-[#3E1646] rounded-2xl p-5 space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-[#3E1646] pb-3">
          <Lock className="w-4 h-4 text-[#DDAF53]" />
          <h3 className="font-bold text-sm text-white">Şifre Güvenliği</h3>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-purple-300 font-semibold mb-1">Mevcut Şifre</label>
            <input
              type="password"
              value={mevcutSifre}
              onChange={(e) => setMevcutSifre(e.target.value)}
              placeholder="Google hesabıyla açtıysanız boş bırakabilirsiniz"
              className="w-full bg-[#130713] border border-[#521E5C] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#DDAF53]"
            />
          </div>

          <div>
            <label className="block text-purple-300 font-semibold mb-1">Yeni Şifre</label>
            <input
              type="password"
              value={yeniSifre}
              onChange={(e) => setYeniSifre(e.target.value)}
              required
              minLength={4}
              placeholder="En az 4 karakter"
              className="w-full bg-[#130713] border border-[#521E5C] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#DDAF53]"
            />
          </div>

          <div>
            <label className="block text-purple-300 font-semibold mb-1">Yeni Şifre (Tekrar)</label>
            <input
              type="password"
              value={yeniSifreTekrar}
              onChange={(e) => setYeniSifreTekrar(e.target.value)}
              required
              minLength={4}
              placeholder="Yeni şifreyi tekrar yazın"
              className="w-full bg-[#130713] border border-[#521E5C] rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#DDAF53]"
            />
          </div>
        </div>

        {sifreBildirim && (
          <div
            className={`p-2.5 rounded-xl text-xs flex items-center gap-2 border ${
              sifreBildirim.tip === 'basari'
                ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                : 'bg-rose-950/60 border-rose-700/60 text-rose-300'
            }`}
          >
            {sifreBildirim.tip === 'basari' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{sifreBildirim.metin}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={sifreKaydediliyor}
          className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#180A1F] text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-60"
        >
          <Lock className="w-3.5 h-3.5" />
          <span>{sifreKaydediliyor ? 'Güncelleniyor...' : 'Şifremi Değiştir'}</span>
        </button>
      </form>
    </div>
  );
};

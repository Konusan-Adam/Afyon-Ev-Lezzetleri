export interface SiparisSozlesmeEpostaIstegi {
  siparisId: string;
  tablo: 'siparisler' | 'sube_siparisleri';
  musteriId?: string;
  musteriTelefon?: string;
  sozlesmeTurleri?: string[];
}

export function siparisSozlesmeEpostasiGonder(girdi: SiparisSozlesmeEpostaIstegi): void {
  if (typeof window === 'undefined' || !girdi.siparisId) return;

  try {
    void fetch('/api/eposta/siparis-sozlesme-gonder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(girdi),
      keepalive: true,
    }).catch(() => {
      // E-posta bildirimi sipariş tamamlama akışını asla engellememelidir.
    });
  } catch {
    // Sessizce yut.
  }
}

import React, { Component, ErrorInfo, ReactNode } from 'react';
import {
  onemsizTarayiciHatasiMi,
  sistemHatasiBildir,
} from '@/src/MalzemeCekmeceleri/Sistem/sistemHatasiBildir';
import { BakimEkrani } from './BakimEkrani';

interface HataSiniriOzellikleri {
  children: ReactNode;
}

interface HataSiniriDurumu {
  hataVar: boolean;
  hataKodu: string;
}

export class HataSiniri extends Component<HataSiniriOzellikleri, HataSiniriDurumu> {
  public state: HataSiniriDurumu = {
    hataVar: false,
    hataKodu: '',
  };

  public static getDerivedStateFromError(): HataSiniriDurumu {
    return {
      hataVar: true,
      hataKodu: 'REACT_RENDER_HATASI',
    };
  }

  public componentDidCatch(hata: Error, bilgi: ErrorInfo): void {
    const kaynak = (bilgi.componentStack || '').trim().split('\n')[0]?.trim() || window.location.pathname;
    sistemHatasiBildir({
      hata_kodu: 'REACT_RENDER_HATASI',
      mesaj: hata?.message || String(hata),
      kaynak,
      uygulama: 'musteri_vitrini',
    });
  }

  private pencereHatasiYakala = (olay: ErrorEvent): void => {
    const mesaj = olay.error?.message || olay.message || '';
    const dosyaAdi = olay.filename || '';

    if (onemsizTarayiciHatasiMi(mesaj, dosyaAdi)) {
      return;
    }

    const kaynak = dosyaAdi
      ? `${dosyaAdi}:${olay.lineno || 0}:${olay.colno || 0}`
      : window.location.pathname;

    sistemHatasiBildir({
      hata_kodu: 'PENCERE_HATASI',
      mesaj,
      kaynak,
      uygulama: 'musteri_vitrini',
    });

    if (!this.state.hataVar) {
      this.setState({
        hataVar: true,
        hataKodu: 'PENCERE_HATASI',
      });
    }
  };

  private promiseHatasiYakala = (olay: PromiseRejectionEvent): void => {
    const sebep = olay.reason;
    const mesaj =
      sebep instanceof Error
        ? sebep.message
        : typeof sebep === 'string'
          ? sebep
          : '';

    if (!mesaj || onemsizTarayiciHatasiMi(mesaj)) {
      return;
    }

    const kucuk = mesaj.toLowerCase();
    // Anlık ağ kopmalarında sadece sessiz bırak; gerçek uygulama hatalarını bildir.
    if (kucuk.includes('failed to fetch') || kucuk.includes('networkerror') || kucuk.includes('load failed')) {
      return;
    }

    sistemHatasiBildir({
      hata_kodu: 'YAKALANMAYAN_PROMISE_HATASI',
      mesaj,
      kaynak: window.location.pathname,
      uygulama: 'musteri_vitrini',
    });
  };

  public componentDidMount(): void {
    window.addEventListener('error', this.pencereHatasiYakala);
    window.addEventListener('unhandledrejection', this.promiseHatasiYakala);
  }

  public componentWillUnmount(): void {
    window.removeEventListener('error', this.pencereHatasiYakala);
    window.removeEventListener('unhandledrejection', this.promiseHatasiYakala);
  }

  public render(): ReactNode {
    if (this.state.hataVar) {
      return (
        <BakimEkrani
          mod="hata"
          hataKodu={this.state.hataKodu}
          onSayfayiYenile={() => window.location.reload()}
        />
      );
    }

    return this.props.children;
  }
}

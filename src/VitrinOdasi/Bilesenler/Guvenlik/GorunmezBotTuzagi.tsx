import React from 'react';

interface GorunmezBotTuzagiOzellikleri {
  deger: string;
  onDegis: (yeniDeger: string) => void;
  alanAdi?: string;
}

export const GorunmezBotTuzagi: React.FC<GorunmezBotTuzagiOzellikleri> = ({
  deger,
  onDegis,
  alanAdi = 'kurumsal_web_adresi',
}) => {
  return (
    <div
      aria-hidden="true"
      className="sr-only pointer-events-none select-none overflow-hidden h-0 w-0 opacity-0"
    >
      <label htmlFor={alanAdi}>Bu alanı boş bırakınız</label>
      <input
        id={alanAdi}
        name={alanAdi}
        type="text"
        value={deger}
        onChange={(e) => onDegis(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
      />
    </div>
  );
};

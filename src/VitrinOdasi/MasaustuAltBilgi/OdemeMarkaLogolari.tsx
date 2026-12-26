import React from 'react';

export const PaytrLogo: React.FC = () => (
  <span
    className="inline-flex items-center justify-center h-7 px-2.5 rounded-md bg-white border border-purple-200/20 shadow-sm shrink-0"
    aria-label="PayTR"
    title="PayTR Güvenli Ödeme"
  >
    <svg viewBox="0 0 88 24" className="h-4 w-auto" role="img" aria-label="PayTR">
      <text x="1" y="18" fontFamily="Arial, Helvetica, sans-serif" fontWeight="900" fontSize="18" letterSpacing="-0.5" fill="#1E3A5F">
        pay
      </text>
      <text x="34" y="18" fontFamily="Arial, Helvetica, sans-serif" fontWeight="900" fontSize="18" letterSpacing="-0.5" fill="#00A8E8">
        TR
      </text>
      <circle cx="64" cy="9" r="3" fill="#00A8E8" />
    </svg>
  </span>
);

export const VisaLogo: React.FC = () => (
  <span
    className="inline-flex items-center justify-center h-7 px-2.5 rounded-md bg-white border border-purple-200/20 shadow-sm shrink-0"
    aria-label="Visa"
    title="Visa"
  >
    <svg viewBox="0 0 60 20" className="h-3.5 w-auto" role="img" aria-label="Visa">
      <text
        x="2"
        y="16"
        fontFamily="Arial, Helvetica, sans-serif"
        fontWeight="900"
        fontStyle="italic"
        fontSize="18"
        letterSpacing="0.5"
        fill="#1A1F71"
      >
        VISA
      </text>
      <polygon points="2,3 9,3 11,8 5,8" fill="#F7B600" />
    </svg>
  </span>
);

export const MastercardLogo: React.FC = () => (
  <span
    className="inline-flex items-center justify-center h-7 px-2.5 rounded-md bg-white border border-purple-200/20 shadow-sm gap-1 shrink-0"
    aria-label="Mastercard"
    title="Mastercard"
  >
    <svg viewBox="0 0 38 24" className="h-4 w-auto" role="img" aria-label="Mastercard">
      <circle cx="14" cy="12" r="9.5" fill="#EB001B" />
      <circle cx="24" cy="12" r="9.5" fill="#F79E1B" />
      <path
        d="M19 4.2a9.5 9.5 0 0 0 0 15.6 9.5 9.5 0 0 0 0-15.6Z"
        fill="#FF5F00"
      />
    </svg>
    <span className="text-[9px] font-extrabold tracking-tight text-[#231F20] hidden md:inline">
      mastercard
    </span>
  </span>
);

export const TroyLogo: React.FC = () => (
  <span
    className="inline-flex items-center justify-center h-7 px-2.5 rounded-md bg-white border border-purple-200/20 shadow-sm shrink-0"
    aria-label="Troy"
    title="Troy"
  >
    <svg viewBox="0 0 64 22" className="h-3.5 w-auto" role="img" aria-label="Troy">
      <text
        x="2"
        y="17"
        fontFamily="Arial, Helvetica, sans-serif"
        fontWeight="900"
        fontSize="17"
        letterSpacing="0.5"
        fill="#0F2D59"
      >
        tr
      </text>
      <circle cx="28" cy="12" r="6" fill="none" stroke="#00A5B5" strokeWidth="3.5" />
      <text
        x="37"
        y="17"
        fontFamily="Arial, Helvetica, sans-serif"
        fontWeight="900"
        fontSize="17"
        letterSpacing="0.5"
        fill="#0F2D59"
      >
        y
      </text>
    </svg>
  </span>
);

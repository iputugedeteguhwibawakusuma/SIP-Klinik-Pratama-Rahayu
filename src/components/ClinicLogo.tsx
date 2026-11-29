import { useState } from 'react';

export const CLINIC_LOGO_SRC = '/assets/aistudio/Rahayu_Clinic_Emblem_Logo_07f970d3.png';

interface ClinicLogoProps {
  className?: string;
  alt?: string;
}

export default function ClinicLogo({
  className = 'w-10 h-10',
  alt = 'Logo Klinik Pratama Rahayu',
}: ClinicLogoProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${className} rounded-full bg-white border border-emerald-600 flex items-center justify-center shrink-0`}
        aria-label={alt}
      >
        <svg viewBox="0 0 32 32" className="w-3/5 h-3/5 text-emerald-700" fill="currentColor" aria-hidden="true">
          <path d="M13 5h6v8h8v6h-8v8h-6v-8H5v-6h8V5z" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={CLINIC_LOGO_SRC}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${className} object-contain rounded-full bg-white shrink-0 select-none`}
    />
  );
}

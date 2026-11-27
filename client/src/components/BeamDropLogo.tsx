import React from 'react';

interface BeamDropLogoProps {
  className?: string;
}

export const BeamDropLogo: React.FC<BeamDropLogoProps> = ({ className = 'h-9 w-9' }) => {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="8" fill="#141416" stroke="#27272a" strokeWidth="1" />
      <path
        d="M5.5 23.5A13 13 0 1 1 22.5 27.2"
        stroke="#e86a38"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M7.6 19.8A9.5 9.5 0 1 1 24.4 19.8"
        stroke="#f4f2ed"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M11.5 10.8L15.2 8.5L20 11.4L19.2 14.6L15 16.8L11.5 14.2Z"
        fill="#f4f2ed"
      />
      <path d="M7 25L20.5 16.5L17.5 19.6L7 25Z" fill="#e86a38" />
      <path
        d="M14.2 21.5L18.8 18.6L22.5 21L21.5 24.6L17.2 26.5L13.8 23.8Z"
        fill="#f4f2ed"
      />
    </svg>
  );
};

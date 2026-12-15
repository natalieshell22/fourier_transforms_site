import React from 'react';

export const CuteCatBadge: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    {/* Ears */}
    <path
      d="M14 28L12 10L26 20H38L52 10L50 28C53 32 54 38 52 44C49 52 41 56 32 56C23 56 15 52 12 44C10 38 11 32 14 28Z"
      fill="#F9D8DE"
      stroke="#5E113A"
      strokeWidth="3"
      strokeLinejoin="round"
    />
    {/* Inner Ears */}
    <path d="M16 23L15 14L23 20Z" fill="#DF4181" opacity="0.65" />
    <path d="M48 23L49 14L41 20Z" fill="#DF4181" opacity="0.65" />
    {/* Eyes */}
    <circle cx="24" cy="36" r="3" fill="#5E113A" />
    <circle cx="40" cy="36" r="3" fill="#5E113A" />
    {/* Nose & Smile */}
    <polygon points="32,40 29.5,37.5 34.5,37.5" fill="#DF4181" />
    <path
      d="M27 43C28.5 45 30.5 45 32 42.5C33.5 45 35.5 45 37 43"
      stroke="#5E113A"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Cheek Blush */}
    <ellipse cx="19" cy="41" rx="3.5" ry="2" fill="#F49CA6" />
    <ellipse cx="45" cy="41" rx="3.5" ry="2" fill="#F49CA6" />
    {/* Whiskers */}
    <path d="M9 36H15M9 41H15M49 36H55M49 41H55" stroke="#87325F" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

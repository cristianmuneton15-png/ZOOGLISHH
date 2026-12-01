export function MascotIllustration({ className = 'w-24 h-24' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle cx="60" cy="60" r="56" fill="#F3E8FF" stroke="#DDD6FE" strokeWidth="2" />
      {/* Jungle leaves */}
      <path d="M18 82C18 66 32 58 42 66C34 78 24 84 18 82Z" fill="#34D399" />
      <path d="M102 82C102 66 88 58 78 66C86 78 96 84 102 82Z" fill="#10B981" />
      {/* Monkey ears */}
      <circle cx="29" cy="57" r="11" fill="#8B5A2B" />
      <circle cx="29" cy="57" r="6" fill="#F6C89F" />
      <circle cx="91" cy="57" r="11" fill="#8B5A2B" />
      <circle cx="91" cy="57" r="6" fill="#F6C89F" />
      {/* Head */}
      <circle cx="60" cy="61" r="28" fill="#8B5A2B" />
      {/* Face mask */}
      <ellipse cx="60" cy="56" rx="20" ry="15" fill="#F6C89F" />
      <ellipse cx="60" cy="70" rx="22" ry="14" fill="#F6C89F" />
      {/* Explorer captain hat */}
      <path d="M35 41C35 28 46 21 60 21C74 21 85 28 85 41H35Z" fill="#6D28D9" />
      <rect x="30" y="39" width="60" height="7" rx="3.5" fill="#4C1D95" />
      <circle cx="60" cy="31" r="5" fill="#FBBF24" />
      {/* Eyes */}
      <circle cx="51" cy="54" r="3.6" fill="#1E1B2E" />
      <circle cx="69" cy="54" r="3.6" fill="#1E1B2E" />
      <circle cx="52.2" cy="52.8" r="1.2" fill="#FFFFFF" />
      <circle cx="70.2" cy="52.8" r="1.2" fill="#FFFFFF" />
      {/* Nose & cheerful smile */}
      <circle cx="57" cy="64" r="1.8" fill="#6B3E1D" />
      <circle cx="63" cy="64" r="1.8" fill="#6B3E1D" />
      <path
        d="M50 71C53 76 67 76 70 71"
        stroke="#6B3E1D"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Rosy cheeks */}
      <circle cx="44" cy="65" r="3.5" fill="#FB7185" fillOpacity="0.45" />
      <circle cx="76" cy="65" r="3.5" fill="#FB7185" fillOpacity="0.45" />
    </svg>
  );
}

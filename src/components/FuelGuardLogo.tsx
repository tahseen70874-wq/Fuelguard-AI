interface FuelGuardLogoProps {
  className?: string;
}

export function FuelGuardLogo({ className = '' }: FuelGuardLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="6" fill="#0B1F3A" />
        <path
          d="M16 6.25L23.5 9.45V15.35C23.5 20.1 20.32 24.18 16 25.55C11.68 24.18 8.5 20.1 8.5 15.35V9.45L16 6.25Z"
          stroke="#FFFFFF"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
        <path
          d="M16 11.4C16 11.4 12.8 15 12.8 17.3C12.8 19.07 14.23 20.5 16 20.5C17.77 20.5 19.2 19.07 19.2 17.3C19.2 15 16 11.4 16 11.4Z"
          fill="#10B981"
        />
      </svg>
      <span className="font-display text-[18px] font-bold tracking-[-0.02em] text-[#0B1F3A]">
        FuelGuard <span className="font-semibold text-[#047857]">AI</span>
      </span>
    </span>
  );
}

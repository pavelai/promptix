export function BrandLogo({className = 'h-7 w-7 shrink-0'}: {className?: string}) {
  return (
    <span className={`inline-flex items-center justify-center ${className}`} aria-hidden="true">
      {/* Light UI logo: #0F172A tile with #F8FAFC letter "P" matching light background */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 512 512"
        fill="none"
        className="h-full w-full dark:hidden"
      >
        <rect width="512" height="512" rx="112" fill="#0F172A" />
        <rect x="28" y="28" width="456" height="456" rx="88" stroke="#1E293B" stroke-width="6" />
        <path d="M188 152V360" stroke="#F8FAFC" stroke-width="46" stroke-linecap="round" />
        <path
          d="M188 152H272C318.392 152 356 189.608 356 236C356 282.392 318.392 320 272 320H188"
          stroke="#F8FAFC"
          stroke-width="46"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <circle cx="348" cy="348" r="24" fill="#3B82F6" />
      </svg>

      {/* Dark UI logo: #F8FAFC tile with #0F172A letter "P" */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 512 512"
        fill="none"
        className="hidden h-full w-full dark:block"
      >
        <rect width="512" height="512" rx="112" fill="#F8FAFC" />
        <rect x="28" y="28" width="456" height="456" rx="88" stroke="#E2E8F0" stroke-width="6" />
        <path d="M188 152V360" stroke="#0F172A" stroke-width="46" stroke-linecap="round" />
        <path
          d="M188 152H272C318.392 152 356 189.608 356 236C356 282.392 318.392 320 272 320H188"
          stroke="#0F172A"
          stroke-width="46"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
        <circle cx="348" cy="348" r="24" fill="#2563EB" />
      </svg>
    </span>
  );
}

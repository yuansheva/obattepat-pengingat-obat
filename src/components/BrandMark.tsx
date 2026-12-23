export function BrandMark({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-xl bg-[#0f766e] text-white flex items-center justify-center shadow-sm shadow-teal-900/15 shrink-0`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 28 28"
        fill="none"
        className="w-5 h-5"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M14 4.5C9.03 4.5 5 8.53 5 13.5C5 18.47 9.03 22.5 14 22.5C18.97 22.5 23 18.47 23 13.5"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        <path
          d="M14 9.5V17.5M10 13.5H18"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="21.5" cy="7.5" r="2.7" fill="#5eead4" />
      </svg>
    </div>
  );
}

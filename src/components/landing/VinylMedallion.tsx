export function VinylMedallion({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative inline-flex h-24 w-24 shrink-0 items-center justify-center sm:h-28 sm:w-28 ${className}`}
    >
      <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(77,201,230,0.34)_0%,rgba(255,107,26,0.16)_55%,transparent_75%)] blur-xl" />
      <svg
        viewBox="0 0 120 120"
        className="vinyl-spin relative h-full w-full drop-shadow-[0_0_18px_rgba(77,201,230,0.28)]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="60" cy="60" r="54" fill="#111318" stroke="#4dc9e6" strokeWidth="2.2" />
        <circle cx="60" cy="60" r="45" fill="none" stroke="#4dc9e6" strokeOpacity="0.45" strokeWidth="1.2" strokeDasharray="24 10" />
        <circle cx="60" cy="60" r="36" fill="none" stroke="#ff6b1a" strokeOpacity="0.55" strokeWidth="1.2" strokeDasharray="18 14" />
        <circle cx="60" cy="60" r="27" fill="none" stroke="#4dc9e6" strokeOpacity="0.35" strokeWidth="1" />
        <circle cx="60" cy="60" r="17" fill="#ff6b1a" fillOpacity="0.92" />
        <circle cx="60" cy="60" r="5" fill="#0c0d10" />
      </svg>
    </div>
  );
}

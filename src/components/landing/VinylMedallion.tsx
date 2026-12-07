import Image from 'next/image';

export function VinylMedallion({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative inline-flex h-28 w-32 shrink-0 items-center justify-center sm:h-32 sm:w-36 ${className}`}
    >
      <div className="smoke-layer-a absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(77,201,230,0.38)_0%,rgba(255,107,26,0.20)_55%,transparent_76%)] blur-xl" />
      <div className="smoke-ribbon relative flex h-full w-full items-center justify-center">
        <Image
          src="/logo.svg"
          alt="EiSync logo"
          width={144}
          height={128}
          className="h-full w-auto object-contain drop-shadow-[0_0_24px_rgba(77,201,230,0.35)]"
          priority
        />
      </div>
    </div>
  );
}

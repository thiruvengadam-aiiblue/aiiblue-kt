import { Logo } from '@/components/layout/logo';

export default function Loading() {
  return (
    <div className="flex flex-col items-center justify-center min-h-dvh gap-6 p-4 sm:p-6 lg:p-8">
      <style>
        {`
          @keyframes aiiFadeIn {
            from {
              opacity: 0;
              transform: translateY(6px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }
        `}
      </style>
      <span className="animate-[aiiFadeIn_500ms_ease-out_forwards]">
        <Logo />
      </span>
      <div
        className="flex h-8 w-8 rounded-full border-4 border-border border-t-primary animate-spin"
        role="status"
        aria-label="Loading AiiKT"
        aria-busy="true"
      />
      <p className="animate-[aiiFadeIn_500ms_ease-out_forwards] delay-100">
        AiiKT is loading
      </p>
    </div>
  );
}

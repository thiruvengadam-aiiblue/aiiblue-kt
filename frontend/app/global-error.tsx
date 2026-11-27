'use client';

import Link from 'next/link';
import { Logo } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  if (process.env.NODE_ENV === 'development') {
    console.error(error);
  }

  return (
    <html lang="en">
      <body className="min-h-dvh flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 text-foreground bg-background">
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
        <div className="flex flex-col items-center justify-center gap-6 max-w-sm sm:max-w-md lg:max-w-lg">
        <span className="animate-[aiiFadeIn_500ms_ease-out_forwards]">
          <Logo />
        </span>
          <h2 className="animate-[aiiFadeIn_500ms_ease-out_forwards] delay-100 text-xl font-semibold">
            Something went wrong
          </h2>
          <p className="animate-[aiiFadeIn_500ms_ease-out_forwards] delay-200 text-muted-foreground text-center">
            An unexpected error occurred in the application.
          </p>
          <div className="animate-[aiiFadeIn_500ms_ease-out_forwards] delay-300 flex flex-col sm:flex-row gap-3 sm:gap-4 mt-6">
            <Button variant="primary" onClick={() => reset()}>
              Try again
            </Button>
            <Link
              href="/dashboard"
              className="text-sm underline underline-offset-4 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Go to Dashboard
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}

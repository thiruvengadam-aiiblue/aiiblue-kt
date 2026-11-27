import Link from 'next/link';
import { Logo } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';

export const metadata = {
  title: 'Page Not Found - AiiKT',
};

export default function NotFound() {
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
      <h1 className="animate-[aiiFadeIn_500ms_ease-out_forwards] delay-100 text-2xl font-semibold text-foreground">
        Page not found
      </h1>
      <p className="animate-[aiiFadeIn_500ms_ease-out_forwards] delay-200 text-muted-foreground text-center max-w-sm sm:max-w-md lg:max-w-lg">
        The page you&apos;re looking for doesn&apos;t exist. It may have been moved or deleted.
      </p>
      <div className="animate-[aiiFadeIn_500ms_ease-out_forwards] delay-300 flex flex-col sm:flex-row gap-3 sm:gap-4 mt-6">
        <Link href="/dashboard">
          <Button variant="primary">Go to Dashboard</Button>
        </Link>
        <Link
          href="/"
          className="text-sm underline underline-offset-4 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          aria-label="Go back"
        >
          Go back
        </Link>
      </div>
    </div>
  );
}

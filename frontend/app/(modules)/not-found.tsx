import Link from 'next/link';
import { Logo } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-dvh gap-6 p-4 sm:p-6 lg:p-8">
      <Logo />
      <h1 className="text-xl font-semibold text-foreground">
        Page not found
      </h1>
      <p className="text-muted-foreground">
        The page you’re looking for doesn’t exist.
      </p>
      <div className="flex flex-col sm:flex-row gap-2 sm:gap-4">
        <Link href="/dashboard">
          <Button variant="primary">Go to Dashboard</Button>
        </Link>
        <Link
          href="/"
          className="underline underline-offset-4 text-sm text-foreground"
        >
          Return home
        </Link>
      </div>
    </div>
  );
}

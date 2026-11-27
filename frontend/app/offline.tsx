import Link from 'next/link';
import { Logo } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';

export const metadata = {
  title: 'Offline - AiiKT',
};

export default function Offline() {
  return (
    <div className="flex flex-col items-center justify-center min-h-dvh gap-6 p-4 sm:p-6 lg:p-8">
      <Logo />
      <h1 className="text-xl font-semibold text-foreground">
        You&apos;re offline
      </h1>
      <p className="text-muted-foreground text-center max-w-md">
        AiiKT requires an internet connection. Please check your connection
        and try again.
      </p>
      <Link href="/dashboard">
        <Button variant="primary">Try again</Button>
      </Link>
    </div>
  );
}

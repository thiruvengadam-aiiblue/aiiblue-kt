'use client';

import { useEffect } from 'react';
import { useReducedMotion, m, type Variants } from 'framer-motion';
import Link from 'next/link';
import { Logo } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';
import { AnimationProvider } from '@/components/ui/animation-provider';

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { duration: 0.4 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 6 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 100, damping: 15 },
  },
};

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.error(error);
    }
  }, [error]);

  return (
    <AnimationProvider>
      <m.div
        variants={containerVariants}
        initial={shouldReduceMotion ? false : 'hidden'}
        animate="show"
        className="flex flex-col items-center justify-center min-h-dvh gap-6 p-4 sm:p-6 lg:p-8"
      >
        <m.span
          variants={itemVariants}
          transition={{ delay: shouldReduceMotion ? 0 : 0.1 }}
          className="flex items-center gap-2"
        >
          <Logo />
        </m.span>
        <m.h2
          variants={itemVariants}
          transition={{ delay: shouldReduceMotion ? 0 : 0.2 }}
          className="text-xl font-semibold text-foreground"
        >
          Something went wrong
        </m.h2>
        <m.p
          variants={itemVariants}
          transition={{ delay: shouldReduceMotion ? 0 : 0.3 }}
          className="text-muted-foreground text-center max-w-sm sm:max-w-md"
        >
          An unexpected error occurred while loading this page.
        </m.p>
        <m.div
          variants={itemVariants}
          transition={{ delay: shouldReduceMotion ? 0 : 0.4 }}
          className="flex flex-col sm:flex-row gap-3 sm:gap-4 mt-6"
        >
          <Button variant="primary" onClick={() => reset()}>
            Try again
          </Button>
          <Link
            href="/dashboard"
            className="text-sm underline underline-offset-4 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Go to Dashboard
          </Link>
        </m.div>
      </m.div>
    </AnimationProvider>
  );
}

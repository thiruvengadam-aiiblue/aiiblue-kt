import { Loader2 } from 'lucide-react';

export type AuthLoadingProps = {
  label?: string;
};

export function AuthLoading({ label = 'Loading AiiKT' }: AuthLoadingProps) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-3 rounded-lg border border-border bg-surface px-5 py-4 text-sm text-muted-foreground shadow-sm"
      >
        <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
        <span>{label}</span>
      </div>
    </main>
  );
}

import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/layout/page-header';

import { ThemePreferences } from './theme-preferences';

export function SettingsPanel() {
  return (
    <PageContainer width="wide">
      <PageHeader
        title="Settings"
        description="Manage your workspace preferences."
      />

      <section
        aria-labelledby="settings-appearance"
        className="overflow-hidden rounded-xl border border-border bg-surface-elevated shadow-sm"
      >
        <div className="border-b border-border px-5 py-4 sm:px-6">
          <h2
            id="settings-appearance"
            className="text-sm font-semibold text-foreground"
          >
            Appearance
          </h2>
        </div>
        <div className="px-5 py-5 sm:px-6">
          <ThemePreferences />
        </div>
      </section>
    </PageContainer>
  );
}

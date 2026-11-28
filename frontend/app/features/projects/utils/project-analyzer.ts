import type {
  ProjectFormValues,
  ProjectSourceFile,
  ProjectWizardSuggestion,
} from '../types/project.types';

/**
 * Local, deterministic demo analyzer. It never reads file contents, calls an
 * API, or presents its output as verified project facts.
 */
export function createDemoSuggestions(
  values: ProjectFormValues,
  files: readonly ProjectSourceFile[],
): ProjectWizardSuggestion[] {
  const source = files[0]?.name ?? values.name;
  const label = source
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .trim();
  const topic = label || 'Project knowledge';
  const fromFilename = files[0]
    ? `Demo heuristic based on the filename "${files[0].name}". No file contents were read.`
    : `Demo heuristic based on the brief you entered. Verify before accepting.`;

  return [
    {
      id: 'name',
      field: 'name',
      label: 'Project name',
      value: `${topic.slice(0, 90)} knowledge base`.slice(0, 120),
      provenance: fromFilename,
      rationale: 'Example naming pattern for a knowledge project.',
      decision: 'pending',
    },
    {
      id: 'shortDescription',
      field: 'shortDescription',
      label: 'Short description',
      value: `Centralize requirements, architecture, and delivery notes for ${topic}.`.slice(
        0,
        500,
      ),
      provenance: fromFilename,
      rationale: 'Example summary assembled from a local template.',
      decision: 'pending',
    },
    {
      id: 'projectType',
      field: 'projectType',
      label: 'Project type',
      value: 'Knowledge platform',
      provenance: 'Workspace demo defaults. Not inferred from uploaded content.',
      rationale: 'Common project type used in this demo.',
      decision: 'pending',
    },
    {
      id: 'frontendTechnologies',
      field: 'frontendTechnologies',
      label: 'Frontend technologies',
      value: ['Next.js', 'React'],
      provenance: 'Workspace demo defaults. Not inferred from uploaded content.',
      rationale: 'Example stack matching this application.',
      decision: 'pending',
    },
    {
      id: 'backendTechnologies',
      field: 'backendTechnologies',
      label: 'Backend technologies',
      value: ['FastAPI', 'Python'],
      provenance: 'Workspace demo defaults. Not inferred from uploaded content.',
      rationale: 'Example stack matching this application.',
      decision: 'pending',
    },
    {
      id: 'database',
      field: 'database',
      label: 'Database',
      value: 'PostgreSQL',
      provenance: 'Workspace demo defaults. Not inferred from uploaded content.',
      rationale: 'Example database value for review only.',
      decision: 'pending',
    },
  ];
}

export function runDemoAnalysis(
  values: ProjectFormValues,
  files: readonly ProjectSourceFile[],
  delayMs = 850,
): Promise<ProjectWizardSuggestion[]> {
  return new Promise((resolve) => {
    window.setTimeout(() => resolve(createDemoSuggestions(values, files)), delayMs);
  });
}

export function formatSuggestionValue(value: string | string[]): string {
  return Array.isArray(value) ? value.join(', ') : value;
}

export function parseEditedSuggestionValue(
  field: keyof ProjectFormValues,
  raw: string,
): string | string[] {
  if (field === 'frontendTechnologies' || field === 'backendTechnologies') {
    return raw
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);
  }

  return raw;
}

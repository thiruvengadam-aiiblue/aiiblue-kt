import { describe, expect, it, vi } from 'vitest';

import type {
  ProjectFormValues,
  ProjectSourceFile,
} from '../types/project.types';
import {
  createDemoSuggestions,
  formatSuggestionValue,
  parseEditedSuggestionValue,
  runDemoAnalysis,
} from './project-analyzer';

const values: ProjectFormValues = {
  name: '',
  shortDescription: '',
  detailedDescription: '',
  projectType: '',
  status: 'PLANNING',
  startDate: '2026-01-01',
  endDate: '',
  frontendTechnologies: [],
  backendTechnologies: [],
  database: '',
  orm: '',
  infrastructure: '',
  architectureDescription: '',
  apiType: '',
  authenticationMethod: '',
  additionalTechnicalNotes: '',
};

const source: ProjectSourceFile = {
  id: 'asset-1',
  file: new File(['content'], 'api-notes.md', { type: 'text/markdown' }),
  name: 'api-notes.md',
  size: 7,
  storable: true,
};

describe('demo project analyzer', () => {
  it('creates deterministic sample suggestions with provenance', () => {
    const first = createDemoSuggestions(values, [source]);
    const second = createDemoSuggestions(values, [source]);

    expect(first).toEqual(second);
    expect(first[0]?.value).toBe('api notes knowledge base');
    expect(first[0]?.provenance).toContain('api-notes.md');
    expect(first[0]?.provenance).toContain('No file contents were read');
    expect(first.every((suggestion) => suggestion.decision === 'pending')).toBe(true);
  });

  it('resolves locally after the demo delay without network calls', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const promise = runDemoAnalysis(values, [], 0);
    const suggestions = await promise;

    expect(suggestions).toHaveLength(6);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('formats and parses edited suggestion values', () => {
    expect(formatSuggestionValue(['Next.js', 'React'])).toBe('Next.js, React');
    expect(
      parseEditedSuggestionValue('frontendTechnologies', 'Svelte, Vue'),
    ).toEqual(['Svelte', 'Vue']);
    expect(parseEditedSuggestionValue('name', 'Renamed')).toBe('Renamed');
  });
});

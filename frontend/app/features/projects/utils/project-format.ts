import {
  PROJECT_FILE_CATEGORY_LABELS,
  PROJECT_STATUS_LABELS,
} from '../constants/projects.constants';
import type { ProjectFileCategory, ProjectStatus } from '../types/project.types';

const DATE_FORMAT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  timeZone: 'UTC',
});

const DATE_TIME_FORMAT = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'UTC',
});

export function formatProjectDate(value: string | null): string {
  if (!value) return 'Not set';

  const date = new Date(value.length === 10 ? `${value}T00:00:00Z` : value);
  if (Number.isNaN(date.getTime())) return 'Not available';

  return DATE_FORMAT.format(date);
}

export function formatProjectDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';

  return DATE_TIME_FORMAT.format(date);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;

  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unitIndex = 0;

  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }

  return `${value >= 10 ? value.toFixed(0) : value.toFixed(1)} ${units[unitIndex]}`;
}

export function projectStatusLabel(status: ProjectStatus): string {
  return PROJECT_STATUS_LABELS[status];
}

export function projectFileCategoryLabel(category: ProjectFileCategory): string {
  return PROJECT_FILE_CATEGORY_LABELS[category];
}

export function sourceFileKind(name: string): 'pdf' | 'docx' | 'markdown' | 'text' {
  const extension = name.toLowerCase().split('.').pop();
  if (extension === 'pdf') return 'pdf';
  if (extension === 'docx') return 'docx';
  if (extension === 'md') return 'markdown';
  return 'text';
}

'use client';

import { useRef, useState, type ChangeEvent } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Loader2,
  Pencil,
  ShieldAlert,
  Sparkles,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';

import { PageContainer } from '@/components/layout/page-container';
import { PageHeader } from '@/components/layout/page-header';
import { Badge } from '@/components/ui/badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import {
  hasPermission,
  PERMISSIONS,
  useAuth,
} from '@/features/auth';
import { cn } from '@/lib/utils';

import {
  PROJECT_MAX_WIZARD_ASSETS,
  PROJECT_SOURCE_EXTENSIONS,
  PROJECT_UPLOADABLE_SOURCE_EXTENSIONS,
  PROJECT_STATUS_FORM_OPTIONS,
  PROJECT_WIZARD_STEPS,
  type ProjectWizardStepId,
} from '../constants/projects.constants';
import {
  useCreateProject,
  useUploadProjectFiles,
} from '../hooks/use-projects';
import {
  projectFormSchema,
  type ProjectCreationResult,
  type ProjectFormValues,
  type ProjectSourceFile,
  type ProjectWizardSuggestion,
} from '../types/project.types';
import {
  formatSuggestionValue,
  parseEditedSuggestionValue,
  runDemoAnalysis,
} from '../utils/project-analyzer';
import { formatFileSize, sourceFileKind } from '../utils/project-format';
import { getProjectsErrorMessage } from '../utils/project-errors';

const TODAY = new Date().toISOString().slice(0, 10);

const DEFAULT_VALUES: ProjectFormValues = {
  name: '',
  shortDescription: '',
  detailedDescription: '',
  projectType: '',
  status: 'PLANNING',
  startDate: TODAY,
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

type CreationMethod = 'blank' | 'assisted';
type AnalysisStatus = 'idle' | 'running' | 'done';
type UploadStatus = ProjectCreationResult['uploads'][number]['status'];

function WizardAccessDenied() {
  return (
    <PageContainer>
      <PageHeader
        title="New project"
        description="Project creation is restricted to administrators."
        breadcrumbs={[{ label: 'Workspace' }, { label: 'Projects', href: '/projects' }, { label: 'New project' }]}
      />
      <Card className="flex flex-col items-center px-6 py-16 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-warning/10 text-warning">
          <ShieldAlert className="size-5" aria-hidden="true" />
        </span>
        <h2 className="mt-5 text-base font-semibold text-foreground" role="alert">
          Administrator access required
        </h2>
        <p className="mt-2 max-w-md text-sm text-muted-foreground">
          Ask an administrator to create the project and assign you to it.
        </p>
        <ButtonLink href="/projects" variant="outline" className="mt-6">
          Back to projects
        </ButtonLink>
      </Card>
    </PageContainer>
  );
}

function TechnologyField({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  error?: string;
}) {
  const [draft, setDraft] = useState('');

  function addDraft() {
    const entries = draft
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);
    if (entries.length === 0) return;

    const next = [...value];
    for (const entry of entries) {
      if (!next.includes(entry)) next.push(entry);
    }
    onChange(next.slice(0, 30));
    setDraft('');
  }

  return (
    <div>
      <Input
        label={label}
        placeholder="Type a technology and press Enter"
        value={draft}
        error={error}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault();
            addDraft();
          }
        }}
        rightElement={
          <Button size="sm" variant="secondary" onClick={addDraft}>
            Add
          </Button>
        }
      />
      {value.length > 0 ? (
        <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={`${label} added`}>
          {value.map((entry) => (
            <li key={entry}>
              <button
                type="button"
                onClick={() => onChange(value.filter((item) => item !== entry))}
                className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-xs text-foreground transition-colors hover:border-danger/40 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`Remove ${entry}`}
              >
                {entry}
                <X className="size-3" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function Stepper({ activeStep }: { activeStep: ProjectWizardStepId }) {
  const activeIndex = PROJECT_WIZARD_STEPS.findIndex(
    (step) => step.id === activeStep,
  );

  return (
    <nav aria-label="Project creation steps">
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {PROJECT_WIZARD_STEPS.map((step, index) => {
          const complete = index < activeIndex;
          const current = index === activeIndex;

          return (
            <li key={step.id}>
              <div
                aria-current={current ? 'step' : undefined}
                className={cn(
                  'rounded-lg border px-3 py-2.5 transition-colors',
                  current
                    ? 'border-primary/30 bg-primary/10'
                    : complete
                      ? 'border-success/25 bg-success/5'
                      : 'border-border/70 bg-surface/50',
                )}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'flex size-5 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold',
                      current
                        ? 'bg-primary text-primary-foreground'
                        : complete
                          ? 'bg-success text-success-foreground'
                          : 'bg-muted text-muted-foreground',
                    )}
                    aria-hidden="true"
                  >
                    {complete ? <Check className="size-3" /> : index + 1}
                  </span>
                  <span className="min-w-0 truncate text-xs font-medium text-foreground">
                    {step.label}
                  </span>
                </div>
                <p className="mt-1 hidden text-[11px] text-muted-foreground sm:block">
                  {step.hint}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export function ProjectWizard() {
  const { user } = useAuth();
  const reduceMotion = useReducedMotion();
  const [stepIndex, setStepIndex] = useState(0);
  const [method, setMethod] = useState<CreationMethod>('blank');
  const [assets, setAssets] = useState<ProjectSourceFile[]>([]);
  const [analysisStatus, setAnalysisStatus] = useState<AnalysisStatus>('idle');
  const [suggestions, setSuggestions] = useState<ProjectWizardSuggestion[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [result, setResult] = useState<ProjectCreationResult | null>(null);
  const [creationError, setCreationError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const form = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: DEFAULT_VALUES,
    mode: 'onSubmit',
  });

  const frontendTechnologies = useWatch({
    control: form.control,
    name: 'frontendTechnologies',
  });
  const backendTechnologies = useWatch({
    control: form.control,
    name: 'backendTechnologies',
  });

  const createProject = useCreateProject();
  const uploadFiles = useUploadProjectFiles();
  const canManage = hasPermission(user, PERMISSIONS.MANAGE_PROJECTS);

  if (!canManage) return <WizardAccessDenied />;

  const step = PROJECT_WIZARD_STEPS[stepIndex];
  const storableAssets = assets.filter((asset) => asset.storable);

  function goTo(index: number) {
    setStepIndex(Math.max(0, Math.min(index, PROJECT_WIZARD_STEPS.length - 1)));
  }

  function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;

    setAssets((current) => {
      const remaining = PROJECT_MAX_WIZARD_ASSETS - current.length;
      const accepted = files.slice(0, Math.max(0, remaining)).map((file, index) => {
        const extension = `.${file.name.toLowerCase().split('.').pop() ?? ''}`;
        return {
          id: `asset-${Date.now()}-${index}-${file.name}`,
          file,
          name: file.name,
          size: file.size,
          storable: (
            PROJECT_UPLOADABLE_SOURCE_EXTENSIONS as readonly string[]
          ).includes(extension),
        };
      });
      return [...current, ...accepted];
    });

    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function analyze() {
    setAnalysisStatus('running');
    const generated = await runDemoAnalysis(form.getValues(), assets, 700);
    setSuggestions(generated);
    setAnalysisStatus('done');
  }

  function decide(id: string, decision: ProjectWizardSuggestion['decision']) {
    setSuggestions((current) =>
      current.map((suggestion) =>
        suggestion.id === id ? { ...suggestion, decision } : suggestion,
      ),
    );
  }

  function beginEdit(suggestion: ProjectWizardSuggestion) {
    setEditingId(suggestion.id);
    setEditValue(formatSuggestionValue(suggestion.editedValue ?? suggestion.value));
  }

  function saveEdit(id: string) {
    setSuggestions((current) =>
      current.map((suggestion) =>
        suggestion.id === id
          ? {
              ...suggestion,
              decision: 'edited',
              editedValue: parseEditedSuggestionValue(suggestion.field, editValue),
            }
          : suggestion,
      ),
    );
    setEditingId(null);
  }

  function applySuggestion(suggestion: ProjectWizardSuggestion) {
    const raw = suggestion.editedValue ?? suggestion.value;
    const text = formatSuggestionValue(raw);

    switch (suggestion.field) {
      case 'name':
        form.setValue('name', text, { shouldValidate: true });
        break;
      case 'shortDescription':
        form.setValue('shortDescription', text, { shouldValidate: true });
        break;
      case 'projectType':
        form.setValue('projectType', text, { shouldValidate: true });
        break;
      case 'database':
        form.setValue('database', text, { shouldValidate: true });
        break;
      case 'frontendTechnologies':
        form.setValue(
          'frontendTechnologies',
          text.split(',').map((entry) => entry.trim()).filter(Boolean),
          { shouldValidate: true },
        );
        break;
      case 'backendTechnologies':
        form.setValue(
          'backendTechnologies',
          text.split(',').map((entry) => entry.trim()).filter(Boolean),
          { shouldValidate: true },
        );
        break;
      default:
        break;
    }

    decide(suggestion.id, 'accepted');
  }

  async function goForward() {
    if (step.id === 'review') {
      const valid = await form.trigger();
      if (!valid) return;
    }
    goTo(stepIndex + 1);
  }

  async function uploadOne(
    projectId: string,
    asset: ProjectSourceFile,
    onProgress: (progress: number) => void,
  ) {
    await uploadFiles.mutateAsync({
      projectId,
      files: [asset.file],
      category: 'DOCUMENTATION',
      description: `Imported from ${asset.name} during project creation`,
      onProgress,
    });
  }

  function updateUpload(name: string, patch: Partial<ProjectCreationResult['uploads'][number]>) {
    setResult((current) =>
      current
        ? {
            ...current,
            uploads: current.uploads.map((upload) =>
              upload.name === name ? { ...upload, ...patch } : upload,
            ),
          }
        : current,
    );
  }

  async function create() {
    const valid = await form.trigger();
    if (!valid) {
      goTo(3);
      return;
    }

    setIsCreating(true);
    setCreationError(null);

    try {
      const project = await createProject.mutateAsync(form.getValues());
      const uploads = storableAssets.map((asset) => ({
        name: asset.name,
        status: 'pending' as UploadStatus,
        progress: 0,
      }));
      setResult({ project, uploads });

      for (const asset of storableAssets) {
        updateUpload(asset.name, { status: 'uploading', progress: 0 });
        try {
          await uploadOne(project.id, asset, (progress) =>
            updateUpload(asset.name, { progress }),
          );
          updateUpload(asset.name, { status: 'success', progress: 100 });
        } catch (error) {
          updateUpload(asset.name, {
            status: 'failed',
            progress: 0,
            error: getProjectsErrorMessage(error),
          });
        }
      }

      toast.success({
        title: 'Project created',
        description: `${project.name} is ready.`,
      });
    } catch (error) {
      setCreationError(getProjectsErrorMessage(error));
    } finally {
      setIsCreating(false);
    }
  }

  async function retryFailed() {
    if (!result) return;

    const failed = result.uploads.filter((upload) => upload.status === 'failed');
    const failedAssets = storableAssets.filter((asset) =>
      failed.some((upload) => upload.name === asset.name),
    );

    for (const asset of failedAssets) {
      updateUpload(asset.name, { status: 'uploading', progress: 0, error: undefined });
      try {
        await uploadOne(result.project.id, asset, (progress) =>
          updateUpload(asset.name, { progress }),
        );
        updateUpload(asset.name, { status: 'success', progress: 100 });
      } catch (error) {
        updateUpload(asset.name, {
          status: 'failed',
          progress: 0,
          error: getProjectsErrorMessage(error),
        });
      }
    }
  }

  const failedCount = result?.uploads.filter((upload) => upload.status === 'failed').length ?? 0;

  return (
    <PageContainer>
      <PageHeader
        title="Create a project"
        description="Set up a project workspace in five steps. Demo analysis is optional and never calls an AI service."
        breadcrumbs={[
          { label: 'Workspace' },
          { label: 'Projects', href: '/projects' },
          { label: 'New project' },
        ]}
        actions={
          <ButtonLink href="/projects" variant="ghost">
            Cancel
          </ButtonLink>
        }
      />

      <Stepper activeStep={step.id} />

      <form
        noValidate
        onSubmit={(event) => event.preventDefault()}
        className="space-y-5"
      >
        <AnimatePresence mode="wait" initial={false}>
          <m.div
            key={step.id}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.18, ease: 'easeOut' }}
          >
            {step.id === 'method' ? (
              <Card className="p-5 sm:p-6">
                <h2 className="text-lg font-semibold text-foreground">
                  How do you want to start?
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Both paths use the same five-step flow. You can edit every
                  detail before anything is saved.
                </p>
                <fieldset className="mt-5 grid gap-3 sm:grid-cols-2">
                  <legend className="sr-only">Creation method</legend>
                  {[
                    {
                      id: 'blank' as CreationMethod,
                      title: 'Start from a blank brief',
                      description:
                        'Enter the project details yourself. Sources remain optional.',
                    },
                    {
                      id: 'assisted' as CreationMethod,
                      title: 'Use demo-assisted setup',
                      description:
                        'Attach sample sources and review clearly labeled example suggestions.',
                    },
                  ].map((option) => (
                    <label
                      key={option.id}
                      className={cn(
                        'flex cursor-pointer gap-3 rounded-lg border p-4 transition-colors focus-within:ring-2 focus-within:ring-ring',
                        method === option.id
                          ? 'border-primary/40 bg-primary/5'
                          : 'border-border/70 bg-surface/50 hover:border-primary/25',
                      )}
                    >
                      <input
                        type="radio"
                        name="creationMethod"
                        value={option.id}
                        checked={method === option.id}
                        onChange={() => setMethod(option.id)}
                        className="mt-1 accent-[var(--primary)]"
                      />
                      <span>
                        <span className="block text-sm font-medium text-foreground">
                          {option.title}
                        </span>
                        <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                          {option.description}
                        </span>
                      </span>
                    </label>
                  ))}
                </fieldset>
              </Card>
            ) : null}

            {step.id === 'sources' ? (
              <Card className="p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">
                      Add optional sources
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      Select PDF, DOCX, Markdown, or TXT files. Files stay in your
                      browser until the final step.
                    </p>
                  </div>
                  <Badge variant="outline">Optional</Badge>
                </div>

                <div className="mt-5 rounded-lg border border-dashed border-border bg-surface/50 p-5">
                  <Input
                    ref={fileInputRef}
                    type="file"
                    label="Source files"
                    multiple
                    accept={PROJECT_SOURCE_EXTENSIONS.join(',')}
                    onChange={handleFiles}
                    helperText="Up to 10 files. DOCX can guide the demo analysis but cannot be stored by the current backend."
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    className="mt-3"
                    leftIcon={UploadCloud}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    Choose files
                  </Button>
                </div>

                {assets.length > 0 ? (
                  <ul className="mt-5 divide-y divide-border/70" aria-label="Selected sources">
                    {assets.map((asset) => (
                      <li
                        key={asset.id}
                        className="flex flex-wrap items-center gap-3 py-3 first:pt-0"
                      >
                        <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary-hover">
                          <FileText className="size-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground">
                            {asset.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {sourceFileKind(asset.name)} · {formatFileSize(asset.size)}
                          </p>
                        </div>
                        {asset.storable ? (
                          <Badge variant="outline">Can upload</Badge>
                        ) : (
                          <Badge className="border-transparent bg-warning/10 text-warning">
                            Analysis only
                          </Badge>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          aria-label={`Remove ${asset.name}`}
                          onClick={() =>
                            setAssets((current) =>
                              current.filter((item) => item.id !== asset.id),
                            )
                          }
                        >
                          <Trash2 className="size-4" aria-hidden="true" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </Card>
            ) : null}

            {step.id === 'analysis' ? (
              <Card className="p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-foreground">
                      Demo project analysis
                    </h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {method === 'blank'
                        ? 'This uses only the brief you entered.'
                        : `This uses filenames from ${assets.length} selected source(s).`}
                    </p>
                  </div>
                  <Badge className="border-transparent bg-warning/10 text-warning">
                    <Sparkles className="size-3" aria-hidden="true" />
                    Simulated
                  </Badge>
                </div>

                <div className="mt-4 rounded-lg border border-warning/25 bg-warning/5 px-4 py-3 text-sm leading-relaxed text-foreground">
                  <strong className="font-semibold">Demo only.</strong> These are
                  sample suggestions generated locally from filenames and the
                  workspace template. No document content is read, no network
                  request is made, and no AI service is called. Verify every
                  value before accepting it.
                </div>

                {analysisStatus !== 'done' ? (
                  <div className="mt-5">
                    <Button
                      type="button"
                      leftIcon={analysisStatus === 'running' ? Loader2 : Sparkles}
                      loading={analysisStatus === 'running'}
                      onClick={() => void analyze()}
                    >
                      Run demo analysis
                    </Button>
                    {analysisStatus === 'running' ? (
                      <div
                        className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-muted"
                        role="progressbar"
                        aria-label="Demo analysis progress"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={reduceMotion ? 100 : undefined}
                      >
                        <m.div
                          className="h-full rounded-full bg-primary"
                          initial={reduceMotion ? false : { width: '4%' }}
                          animate={{ width: '100%' }}
                          transition={{ duration: reduceMotion ? 0 : 0.7, ease: 'easeOut' }}
                        />
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="mt-5 space-y-2">
                    <p className="text-sm font-medium text-foreground" role="status">
                      {suggestions.length} sample suggestions are ready for review.
                    </p>
                    {suggestions.map((suggestion) => (
                      <div
                        key={suggestion.id}
                        className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-surface/60 px-3 py-2.5 text-sm"
                      >
                        <span className="text-muted-foreground">{suggestion.label}</span>
                        <Badge variant="outline">
                          {suggestion.decision === 'pending'
                            ? 'Not reviewed'
                            : suggestion.decision === 'rejected'
                              ? 'Rejected'
                              : 'Ready to apply'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            ) : null}

            {step.id === 'review' ? (
              <div className="space-y-5">
                <Card className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg font-semibold text-foreground">
                        Review and accept suggestions
                      </h2>
                      <p className="mt-1 text-sm text-muted-foreground">
                        Apply accepted values to the form, or edit them first.
                        Nothing is sent to the server until the final step.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="secondary"
                      leftIcon={Check}
                      disabled={!suggestions.some(
                        (suggestion) =>
                          suggestion.decision === 'accepted' ||
                          suggestion.decision === 'edited',
                      )}
                      onClick={() =>
                        suggestions.forEach((suggestion) => {
                          if (
                            suggestion.decision === 'accepted' ||
                            suggestion.decision === 'edited'
                          ) {
                            applySuggestion(suggestion);
                          }
                        })
                      }
                    >
                      Apply accepted
                    </Button>
                  </div>

                  {suggestions.length === 0 ? (
                    <p className="mt-4 rounded-lg border border-border/70 bg-surface/60 px-4 py-3 text-sm text-muted-foreground">
                      No demo suggestions yet. You can continue with your own
                      details.
                    </p>
                  ) : (
                    <ul className="mt-5 space-y-3" aria-label="Demo suggestions">
                      {suggestions.map((suggestion) => (
                        <li
                          key={suggestion.id}
                          className={cn(
                            'rounded-lg border p-4 transition-colors',
                            suggestion.decision === 'rejected'
                              ? 'border-border/60 bg-surface/40 opacity-70'
                              : 'border-border bg-surface/60',
                          )}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-foreground">
                                {suggestion.label}
                              </p>
                              <p className="mt-1 break-words text-sm text-muted-foreground">
                                {editingId === suggestion.id ? null :
                                  formatSuggestionValue(
                                    suggestion.editedValue ?? suggestion.value,
                                  )}
                              </p>
                              <p className="mt-2 text-xs text-muted-foreground">
                                <span className="font-medium text-foreground">
                                  Provenance:
                                </span>{' '}
                                {suggestion.provenance}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {suggestion.rationale}
                              </p>
                            </div>
                            <Badge
                              variant={
                                suggestion.decision === 'accepted' ||
                                suggestion.decision === 'edited'
                                  ? 'primary'
                                  : 'outline'
                              }
                            >
                              {suggestion.decision}
                            </Badge>
                          </div>

                          {editingId === suggestion.id ? (
                            <div className="mt-3">
                              <Input
                                label={`Edit ${suggestion.label}`}
                                value={editValue}
                                onChange={(event) => setEditValue(event.target.value)}
                              />
                              <div className="mt-2 flex gap-2">
                                <Button
                                  type="button"
                                  size="sm"
                                  onClick={() => saveEdit(suggestion.id)}
                                >
                                  Save edit
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => setEditingId(null)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="mt-3 flex flex-wrap gap-2">
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                leftIcon={Check}
                                onClick={() => applySuggestion(suggestion)}
                              >
                                Accept
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                leftIcon={Pencil}
                                onClick={() => beginEdit(suggestion)}
                              >
                                Edit
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                leftIcon={X}
                                onClick={() => decide(suggestion.id, 'rejected')}
                              >
                                Reject
                              </Button>
                            </div>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>

                <Card className="space-y-4 p-5 sm:p-6">
                  <h3 className="text-sm font-semibold text-foreground">
                    Project details
                  </h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                      label="Project name"
                      error={form.formState.errors.name?.message}
                      {...form.register('name')}
                    />
                    <Input
                      label="Project type"
                      error={form.formState.errors.projectType?.message}
                      {...form.register('projectType')}
                    />
                  </div>
                  <Textarea
                    label="Short description"
                    rows={2}
                    error={form.formState.errors.shortDescription?.message}
                    {...form.register('shortDescription')}
                  />
                  <div className="grid gap-4 sm:grid-cols-3">
                    <Input
                      type="date"
                      label="Start date"
                      error={form.formState.errors.startDate?.message}
                      {...form.register('startDate')}
                    />
                    <Input
                      type="date"
                      label="End date"
                      error={form.formState.errors.endDate?.message}
                      {...form.register('endDate')}
                    />
                    <Controller
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <Select
                          label="Status"
                          options={PROJECT_STATUS_FORM_OPTIONS}
                          value={field.value}
                          onValueChange={field.onChange}
                        />
                      )}
                    />
                  </div>
                  <Textarea
                    label="Detailed description"
                    rows={4}
                    error={form.formState.errors.detailedDescription?.message}
                    {...form.register('detailedDescription')}
                  />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <TechnologyField
                      label="Frontend technologies"
                      value={frontendTechnologies}
                      onChange={(value) =>
                        form.setValue('frontendTechnologies', value, {
                          shouldValidate: true,
                        })
                      }
                      error={form.formState.errors.frontendTechnologies?.message}
                    />
                    <TechnologyField
                      label="Backend technologies"
                      value={backendTechnologies}
                      onChange={(value) =>
                        form.setValue('backendTechnologies', value, {
                          shouldValidate: true,
                        })
                      }
                      error={form.formState.errors.backendTechnologies?.message}
                    />
                  </div>

                  <details className="group rounded-lg border border-border/70 bg-surface/40 p-4">
                    <summary className="cursor-pointer text-sm font-medium text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                      Technical details (optional)
                    </summary>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <Input label="Database" {...form.register('database')} />
                      <Input label="ORM" {...form.register('orm')} />
                      <Input label="Infrastructure" {...form.register('infrastructure')} />
                      <Input label="API type" {...form.register('apiType')} />
                      <Input
                        label="Authentication method"
                        {...form.register('authenticationMethod')}
                      />
                    </div>
                    <div className="mt-4 space-y-4">
                      <Textarea
                        label="Architecture description"
                        rows={3}
                        {...form.register('architectureDescription')}
                      />
                      <Textarea
                        label="Additional technical notes"
                        rows={3}
                        {...form.register('additionalTechnicalNotes')}
                      />
                    </div>
                  </details>
                </Card>
              </div>
            ) : null}

            {step.id === 'create' ? (
              <div className="space-y-5">
                <Card className="p-5 sm:p-6">
                  <h2 className="text-lg font-semibold text-foreground">
                    Create and upload
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    The project is created first. Each eligible source is then
                    uploaded separately so one failure does not block the rest.
                  </p>

                  <dl className="mt-5 grid gap-4 sm:grid-cols-3">
                    <div>
                      <dt className="text-xs text-muted-foreground">Project</dt>
                      <dd className="mt-1 break-words text-sm font-medium text-foreground">
                        {form.getValues('name') || 'Untitled project'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Type</dt>
                      <dd className="mt-1 text-sm font-medium text-foreground">
                        {form.getValues('projectType') || 'Not set'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Assets</dt>
                      <dd className="mt-1 text-sm font-medium text-foreground">
                        {storableAssets.length} eligible ·{' '}
                        {assets.length - storableAssets.length} analysis only
                      </dd>
                    </div>
                  </dl>

                  {creationError ? (
                    <div
                      role="alert"
                      className="mt-5 flex items-start gap-2 rounded-lg border border-danger/20 bg-danger/5 px-3 py-2.5 text-sm text-danger"
                    >
                      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <span>{creationError}</span>
                    </div>
                  ) : null}

                  {!result ? (
                    <Button
                      type="button"
                      className="mt-5"
                      loading={isCreating}
                      onClick={() => void create()}
                    >
                      Create project
                    </Button>
                  ) : (
                    <div className="mt-5 space-y-4">
                      <div className="rounded-lg border border-success/25 bg-success/5 px-4 py-3 text-sm text-foreground">
                        Project created successfully.{' '}
                        <ButtonLink
                          href={`/projects/${result.project.id}`}
                          variant="ghost"
                          size="sm"
                          className="px-1"
                        >
                          Open project
                        </ButtonLink>
                      </div>

                      {result.uploads.length > 0 ? (
                        <ul className="divide-y divide-border/70" aria-label="Upload results">
                          {result.uploads.map((upload) => (
                            <li key={upload.name} className="py-3 first:pt-0">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="truncate text-sm text-foreground">
                                  {upload.name}
                                </span>
                                <Badge
                                  variant={
                                    upload.status === 'success'
                                      ? 'primary'
                                      : upload.status === 'failed'
                                        ? 'outline'
                                        : 'neutral'
                                  }
                                  className={
                                    upload.status === 'failed'
                                      ? 'border-transparent bg-danger/10 text-danger'
                                      : undefined
                                  }
                                >
                                  {upload.status}
                                </Badge>
                              </div>
                              {upload.status === 'uploading' ? (
                                <div
                                  className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
                                  role="progressbar"
                                  aria-label={`Upload progress for ${upload.name}`}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  aria-valuenow={upload.progress}
                                >
                                  <div
                                    className="h-full rounded-full bg-primary transition-[width]"
                                    style={{ width: `${upload.progress}%` }}
                                  />
                                </div>
                              ) : null}
                              {upload.error ? (
                                <p className="mt-1 text-xs text-danger" role="alert">
                                  {upload.error}
                                </p>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      ) : null}

                      {failedCount > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => void retryFailed()}
                          >
                            Retry {failedCount} failed upload
                            {failedCount === 1 ? '' : 's'}
                          </Button>
                          <ButtonLink href={`/projects/${result.project.id}`}>
                            Continue to project
                          </ButtonLink>
                        </div>
                      ) : (
                        <ButtonLink href={`/projects/${result.project.id}`}>
                          Continue to project
                        </ButtonLink>
                      )}
                    </div>
                  )}
                </Card>
              </div>
            ) : null}
          </m.div>
        </AnimatePresence>

        {step.id !== 'create' || !result ? (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
            <Button
              type="button"
              variant="outline"
              leftIcon={ArrowLeft}
              disabled={stepIndex === 0}
              onClick={() => goTo(stepIndex - 1)}
            >
              Back
            </Button>
            {step.id === 'analysis' && analysisStatus === 'done' ? (
              <Button
                type="button"
                variant="ghost"
                onClick={() => goTo(stepIndex + 1)}
              >
                Skip suggestions
              </Button>
            ) : null}
            {step.id === 'review' ? (
              <Button
                type="button"
                rightIcon={ArrowRight}
                onClick={() => void goForward()}
              >
                Continue to create
              </Button>
            ) : (
              <Button
                type="button"
                rightIcon={ArrowRight}
                disabled={step.id === 'analysis' && analysisStatus === 'idle'}
                onClick={() => void goForward()}
              >
                Next
              </Button>
            )}
          </div>
        ) : null}
      </form>
    </PageContainer>
  );
}

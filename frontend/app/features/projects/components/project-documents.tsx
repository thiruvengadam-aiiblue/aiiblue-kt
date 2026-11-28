'use client';

import { useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  Download,
  Eye,
  FileText,
  Paperclip,
  Trash2,
  UploadCloud,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';

import { downloadProjectFile } from '../api/projects.api';
import {
  PROJECT_FILE_CATEGORY_OPTIONS,
  PROJECT_FILE_FILTER_OPTIONS,
  PROJECT_MAX_FILES_PER_UPLOAD,
  PROJECT_STORABLE_EXTENSIONS,
} from '../constants/projects.constants';
import {
  useDeleteProjectFile,
  useProjectFiles,
  useUploadProjectFiles,
} from '../hooks/use-projects';
import type {
  ProjectFile,
  ProjectFileCategory,
} from '../types/project.types';
import {
  formatFileSize,
  formatProjectDateTime,
  projectFileCategoryLabel,
} from '../utils/project-format';
import { getProjectsErrorMessage } from '../utils/project-errors';

const PAGE_SIZE = 12;

function fileKey(file: File): string {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

function isStorable(name: string): boolean {
  const extension = `.${name.toLowerCase().split('.').pop() ?? ''}`;
  return (PROJECT_STORABLE_EXTENSIONS as readonly string[]).includes(extension);
}

type ProjectDocumentsProps = {
  projectId: string;
  canManage: boolean;
};

export function ProjectDocuments({ projectId, canManage }: ProjectDocumentsProps) {
  const [category, setCategory] = useState<ProjectFileCategory | null>(null);
  const [page, setPage] = useState(1);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadCategory, setUploadCategory] =
    useState<ProjectFileCategory>('DOCUMENTATION');
  const [description, setDescription] = useState('');
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectFile | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const filesQuery = useProjectFiles(projectId, {
    category,
    page,
    pageSize: PAGE_SIZE,
  });
  const upload = useUploadProjectFiles();
  const removeFile = useDeleteProjectFile();
  const files = filesQuery.data?.items ?? [];
  const total = filesQuery.data?.total ?? 0;
  const start = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const end = Math.min(page * PAGE_SIZE, total);

  function handleFileSelection(event: ChangeEvent<HTMLInputElement>) {
    const incoming = Array.from(event.target.files ?? []);
    if (incoming.length === 0) return;

    const invalid = incoming.filter((file) => !isStorable(file.name));
    const docx = invalid.filter((file) =>
      file.name.toLowerCase().endsWith('.docx'),
    );
    const accepted = incoming
      .filter((file) => isStorable(file.name))
      .slice(0, PROJECT_MAX_FILES_PER_UPLOAD - selectedFiles.length);

    setSelectedFiles((current) =>
      [...current, ...accepted].slice(0, PROJECT_MAX_FILES_PER_UPLOAD),
    );

    if (docx.length > 0) {
      setSelectionError(
        'DOCX files cannot be stored by the current backend. They were not added.',
      );
    } else if (invalid.length > 0) {
      setSelectionError('Some files have unsupported extensions and were not added.');
    } else {
      setSelectionError(null);
    }

    event.target.value = '';
  }

  function resetUpload() {
    setSelectedFiles([]);
    setDescription('');
    setProgress({});
    setUploadErrors({});
    setSelectionError(null);
  }

  async function uploadBatch(filesToUpload: File[]) {
    setIsUploading(true);
    let succeeded = 0;
    const nextErrors: Record<string, string> = {};

    for (const file of filesToUpload) {
      const key = fileKey(file);
      setProgress((current) => ({ ...current, [key]: 0 }));
      setUploadErrors((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });

      try {
        await upload.mutateAsync({
          projectId,
          files: [file],
          category: uploadCategory,
          description,
          onProgress: (value) =>
            setProgress((current) => ({ ...current, [key]: value })),
        });
        setProgress((current) => ({ ...current, [key]: 100 }));
        succeeded += 1;
      } catch (error) {
        nextErrors[key] = getProjectsErrorMessage(error);
        setUploadErrors((current) => ({ ...current, [key]: nextErrors[key] }));
      }
    }

    setIsUploading(false);

    if (succeeded > 0) {
      toast.success({
        title: `${succeeded} file${succeeded === 1 ? '' : 's'} uploaded`,
        description: 'The project asset list has been updated.',
      });
    }

    const failedKeys = Object.keys(nextErrors);
    if (failedKeys.length > 0) {
      toast.warning({
        title: 'Some files could not be uploaded',
        description: 'Review the errors and retry the failed files.',
      });
    } else {
      resetUpload();
      setUploadOpen(false);
    }
  }

  async function handleDownload(file: ProjectFile, attachment: boolean) {
    try {
      const blob = await downloadProjectFile(projectId, file.id, attachment);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      if (attachment) {
        anchor.download = file.originalFilename;
      } else {
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
      }
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error({
        title: 'Download failed',
        description: getProjectsErrorMessage(error),
      });
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;

    try {
      await removeFile.mutateAsync({
        projectId,
        fileId: deleteTarget.id,
      });
      toast.success({
        title: 'File deleted',
        description: `${deleteTarget.originalFilename} was removed.`,
      });
      setDeleteTarget(null);
    } catch (error) {
      toast.error({
        title: 'Delete failed',
        description: getProjectsErrorMessage(error),
      });
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-foreground">
            Documents & assets
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Store project references. File contents are never shown in lists or
            API responses.
          </p>
        </div>
        {canManage ? (
          <Button
            leftIcon={UploadCloud}
            onClick={() => setUploadOpen(true)}
          >
            Upload files
          </Button>
        ) : null}
      </div>

      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-full max-w-xs">
            <Select
              label="Category"
              options={PROJECT_FILE_FILTER_OPTIONS}
              value={category ?? ''}
              onValueChange={(value) => {
                setCategory((value || null) as ProjectFileCategory | null);
                setPage(1);
              }}
            />
          </div>
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {filesQuery.isFetching ? 'Updating files...' : `${total} file(s)`}
          </p>
        </div>

        {filesQuery.isPending ? (
          <div className="mt-5 space-y-2" role="status" aria-label="Loading files">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} height={64} shape="rect" />
            ))}
          </div>
        ) : filesQuery.isError ? (
          <div
            role="alert"
            className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/20 bg-danger/5 px-4 py-3 text-sm text-danger"
          >
            <span>{getProjectsErrorMessage(filesQuery.error)}</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void filesQuery.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : files.length === 0 ? (
          <div className="mt-5 flex flex-col items-center rounded-lg border border-dashed border-border px-6 py-12 text-center">
            <Paperclip className="size-5 text-muted-foreground" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-foreground">
              No files in this category
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {canManage
                ? 'Upload documentation, diagrams, or technical references.'
                : 'An administrator can upload project files.'}
            </p>
          </div>
        ) : (
          <ul className="mt-5 divide-y divide-border/70" aria-label="Project files">
            {files.map((file) => (
              <li
                key={file.id}
                className="flex flex-wrap items-center gap-3 py-3.5 first:pt-0"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary-hover">
                  <FileText className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">
                    {file.originalFilename}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatFileSize(file.fileSize)} ·{' '}
                    {formatProjectDateTime(file.createdAt)}
                  </p>
                  {file.description ? (
                    <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                      {file.description}
                    </p>
                  ) : null}
                </div>
                <Badge variant="outline">
                  {projectFileCategoryLabel(file.category)}
                </Badge>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`View ${file.originalFilename}`}
                    onClick={() => void handleDownload(file, false)}
                  >
                    <Eye className="size-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Download ${file.originalFilename}`}
                    onClick={() => void handleDownload(file, true)}
                  >
                    <Download className="size-4" aria-hidden="true" />
                  </Button>
                  {canManage ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete ${file.originalFilename}`}
                      onClick={() => setDeleteTarget(file)}
                    >
                      <Trash2 className="size-4 text-danger" aria-hidden="true" />
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}

        {total > PAGE_SIZE ? (
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-border/70 pt-4">
            <p className="text-xs text-muted-foreground" aria-live="polite">
              Showing {start}-{end} of {total}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((current) => current - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={end >= total}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        ) : null}
      </Card>

      <Dialog
        open={uploadOpen}
        onOpenChange={(open) => {
          if (!isUploading) {
            setUploadOpen(open);
            if (!open) resetUpload();
          }
        }}
        title="Upload project files"
        description="PDF, Markdown, TXT, images, CSV, and JSON are supported. Choose one category for this batch."
        size="lg"
        footer={
          <>
            <Button
              variant="outline"
              disabled={isUploading}
              onClick={() => {
                setUploadOpen(false);
                resetUpload();
              }}
            >
              Cancel
            </Button>
            <Button
              loading={isUploading}
              disabled={selectedFiles.length === 0}
              onClick={() => void uploadBatch(selectedFiles)}
            >
              Upload {selectedFiles.length || ''}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            type="file"
            label="Files"
            multiple
            onChange={handleFileSelection}
            accept={PROJECT_STORABLE_EXTENSIONS.join(',')}
            helperText={`Up to ${PROJECT_MAX_FILES_PER_UPLOAD} files per batch.`}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              label="Category"
              options={PROJECT_FILE_CATEGORY_OPTIONS}
              value={uploadCategory}
              onValueChange={(value) =>
                setUploadCategory(value as ProjectFileCategory)
              }
            />
            <Textarea
              label="Description (optional)"
              rows={2}
              maxLength={500}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>

          {selectionError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-warning/25 bg-warning/5 px-3 py-2.5 text-sm text-warning"
            >
              <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{selectionError}</span>
            </div>
          ) : null}

          {selectedFiles.length > 0 ? (
            <ul className="space-y-2" aria-label="Files selected for upload">
              {selectedFiles.map((file) => {
                const key = fileKey(file);
                const value = progress[key] ?? 0;
                const error = uploadErrors[key];

                return (
                  <li
                    key={key}
                    className="rounded-lg border border-border/70 bg-surface/60 px-3 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm text-foreground">
                        {file.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {formatFileSize(file.size)}
                      </span>
                    </div>
                    {(isUploading || value > 0) && !error ? (
                      <div
                        className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
                        role="progressbar"
                        aria-label={`Upload progress for ${file.name}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={value}
                      >
                        <div
                          className="h-full rounded-full bg-primary transition-[width]"
                          style={{ width: `${value}%` }}
                        />
                      </div>
                    ) : null}
                    {error ? (
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-danger" role="alert">
                          {error}
                        </p>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isUploading}
                          onClick={() => void uploadBatch([file])}
                        >
                          Retry
                        </Button>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      </Dialog>

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !removeFile.isPending) setDeleteTarget(null);
        }}
        title="Delete file"
        description={
          deleteTarget
            ? `${deleteTarget.originalFilename} will be removed from this project. This cannot be undone.`
            : undefined
        }
        footer={
          <>
            <Button
              variant="outline"
              disabled={removeFile.isPending}
              onClick={() => setDeleteTarget(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              loading={removeFile.isPending}
              onClick={() => void handleDelete()}
            >
              Delete file
            </Button>
          </>
        }
      />
    </div>
  );
}

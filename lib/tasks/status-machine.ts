import {
  ExportStatus,
  TaskStatus,
} from "@prisma/client";

import type { ExportStatusValue, TaskStatusValue } from "@/lib/constants";

const taskTransitions: Record<TaskStatusValue, TaskStatusValue[]> = {
  draft: ["queued"],
  queued: ["generating", "failed"],
  generating: ["success", "failed"],
  success: ["queued"],
  failed: ["queued"],
};

const exportTransitions: Record<ExportStatusValue, ExportStatusValue[]> = {
  draft: ["queued"],
  queued: ["processing", "failed"],
  processing: ["success", "failed"],
  success: ["queued"],
  failed: ["queued"],
};

export function canTransitionTaskStatus(
  from: TaskStatusValue,
  to: TaskStatusValue,
) {
  return taskTransitions[from].includes(to);
}

export function canTransitionExportStatus(
  from: ExportStatusValue,
  to: ExportStatusValue,
) {
  return exportTransitions[from].includes(to);
}

export function taskStatusToValue(status: TaskStatus): TaskStatusValue {
  return status.toLowerCase() as TaskStatusValue;
}

export function exportStatusToValue(status: ExportStatus): ExportStatusValue {
  return status.toLowerCase() as ExportStatusValue;
}

export function assertTaskTransition(from: TaskStatus, to: TaskStatus) {
  if (!canTransitionTaskStatus(taskStatusToValue(from), taskStatusToValue(to))) {
    throw new Error(`Invalid task status transition: ${from} -> ${to}`);
  }
}

export function assertExportTransition(from: ExportStatus, to: ExportStatus) {
  if (
    !canTransitionExportStatus(exportStatusToValue(from), exportStatusToValue(to))
  ) {
    throw new Error(`Invalid export status transition: ${from} -> ${to}`);
  }
}

import {
  createWorkflowCheckpoint,
  recordCheckpointTask,
  type WorkflowCheckpoint,
  type WorkflowCheckpointStore,
} from "@lucid-softworks/workflow-checkpoint";

type MaybePromise<T> = T | PromiseLike<T>;

export type WorkflowCheckpointStoreFactory = () => MaybePromise<{
  readonly store: WorkflowCheckpointStore;
  readonly close?: () => MaybePromise<void>;
}>;

export class WorkflowStoreContractError extends Error {
  override readonly name = "WorkflowStoreContractError";
}

function assertEqual(actual: unknown, expected: unknown, label: string): void {
  if (actual !== expected)
    throw new WorkflowStoreContractError(
      `Expected ${label} to be ${String(expected)}, received ${String(actual)}`,
    );
}

export function createWorkflowStoreFixture(
  executionId = "workflow-store-contract",
): WorkflowCheckpoint {
  return recordCheckpointTask(
    createWorkflowCheckpoint(executionId, "contract-flow", "fingerprint", 1),
    "first",
    { nested: true },
    2,
  );
}

export function assertWorkflowCheckpoint(
  actual: WorkflowCheckpoint | undefined,
  expected: WorkflowCheckpoint,
): void {
  if (actual === undefined)
    throw new WorkflowStoreContractError("Expected checkpoint, received none");
  assertEqual(actual.executionId, expected.executionId, "execution ID");
  assertEqual(actual.workflowId, expected.workflowId, "workflow ID");
  assertEqual(actual.fingerprint, expected.fingerprint, "fingerprint");
  assertEqual(actual.updatedAt, expected.updatedAt, "updated timestamp");
  assertEqual(
    JSON.stringify(actual.completionOrder),
    JSON.stringify(expected.completionOrder),
    "completion order",
  );
  assertEqual(
    JSON.stringify(actual.completed),
    JSON.stringify(expected.completed),
    "completed outputs",
  );
}

/** Exercises missing reads, insertion, replacement, and idempotent deletion. */
export async function verifyWorkflowCheckpointStore(
  factory: WorkflowCheckpointStoreFactory,
): Promise<void> {
  const fixture = await factory();
  const checkpoint = createWorkflowStoreFixture();
  try {
    await fixture.store.delete(checkpoint.executionId);
    assertEqual(
      await fixture.store.load(checkpoint.executionId),
      undefined,
      "missing checkpoint",
    );
    await fixture.store.save(checkpoint);
    assertWorkflowCheckpoint(
      await fixture.store.load(checkpoint.executionId),
      checkpoint,
    );
    const updated = recordCheckpointTask(checkpoint, "second", 42, 3);
    await fixture.store.save(updated);
    assertWorkflowCheckpoint(
      await fixture.store.load(checkpoint.executionId),
      updated,
    );
    assertEqual(
      await fixture.store.delete(checkpoint.executionId),
      true,
      "first deletion",
    );
    assertEqual(
      await fixture.store.delete(checkpoint.executionId),
      false,
      "second deletion",
    );
  } finally {
    await fixture.close?.();
  }
}

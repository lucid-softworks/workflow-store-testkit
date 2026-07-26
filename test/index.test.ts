import {
  type WorkflowCheckpoint,
  type WorkflowCheckpointStore,
} from "@lucid-softworks/workflow-checkpoint";
import { describe, expect, it } from "vitest";

import {
  assertWorkflowCheckpoint,
  createWorkflowStoreFixture,
  verifyWorkflowCheckpointStore,
  WorkflowStoreContractError,
} from "../src/index.js";

class TestStore implements WorkflowCheckpointStore {
  value: WorkflowCheckpoint | undefined;

  load(): WorkflowCheckpoint | undefined {
    return this.value;
  }

  save(checkpoint: WorkflowCheckpoint): void {
    this.value = checkpoint;
  }

  delete(): boolean {
    const existed = this.value !== undefined;
    this.value = undefined;
    return existed;
  }
}

describe("workflow store testkit", () => {
  it("verifies a conforming store and closes its fixture", async () => {
    let closed = false;
    await verifyWorkflowCheckpointStore(() => ({
      close: () => {
        closed = true;
      },
      store: new TestStore(),
    }));
    expect(closed).toBe(true);
  });

  it("creates fixtures and reports every checkpoint mismatch", () => {
    const expected = createWorkflowStoreFixture("run");
    expect(() => assertWorkflowCheckpoint(undefined, expected)).toThrow(
      WorkflowStoreContractError,
    );
    for (const actual of [
      { ...expected, executionId: "other" },
      { ...expected, workflowId: "other" },
      { ...expected, fingerprint: "other" },
      { ...expected, updatedAt: 99 },
      { ...expected, completionOrder: [] },
      { ...expected, completed: {} },
    ])
      expect(() => assertWorkflowCheckpoint(actual, expected)).toThrow(
        WorkflowStoreContractError,
      );
  });

  it("closes failing fixtures", async () => {
    let closed = false;
    const store = new TestStore();
    store.load = () => createWorkflowStoreFixture("wrong");
    await expect(
      verifyWorkflowCheckpointStore(() => ({
        close: () => {
          closed = true;
        },
        store,
      })),
    ).rejects.toThrow(WorkflowStoreContractError);
    expect(closed).toBe(true);
  });
});

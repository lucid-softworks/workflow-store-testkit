# `@lucid-softworks/workflow-store-testkit`

Framework-neutral fixtures and contract verification for
`WorkflowCheckpointStore` implementations.

```ts
import { verifyWorkflowCheckpointStore } from "@lucid-softworks/workflow-store-testkit";
import type {
  WorkflowCheckpoint,
  WorkflowCheckpointStore,
} from "@lucid-softworks/workflow-checkpoint";

class MemoryStore implements WorkflowCheckpointStore {
  checkpoint: WorkflowCheckpoint | undefined;

  load() {
    return this.checkpoint;
  }

  save(checkpoint: WorkflowCheckpoint) {
    this.checkpoint = checkpoint;
  }

  delete() {
    const existed = this.checkpoint !== undefined;
    this.checkpoint = undefined;
    return existed;
  }
}

await verifyWorkflowCheckpointStore(async () => ({
  store: new MemoryStore(),
}));
```

The verifier covers missing reads, insertion, replacement, deletion, and
idempotent deletion. Failures throw `WorkflowStoreContractError`.

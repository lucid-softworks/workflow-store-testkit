# `@lucid-softworks/workflow-store-testkit`

Framework-neutral fixtures and contract verification for
`WorkflowCheckpointStore` implementations.

```ts
import { verifyWorkflowCheckpointStore } from "@lucid-softworks/workflow-store-testkit";

await verifyWorkflowCheckpointStore(async () => ({
  store: await createStore(),
  close: () => database.close(),
}));
```

The verifier covers missing reads, insertion, replacement, deletion, and
idempotent deletion. Failures throw `WorkflowStoreContractError`.

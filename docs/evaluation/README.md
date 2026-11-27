# Evaluation providers

The local evaluation package accepts a valid product manifest, an optional matching Verify report, and a caller-selected evaluation provider. The built-in citation review identifies the evidence a publisher supplied and the supported capabilities without functional citations. Each result carries the subject, date, available and missing evidence, evaluation method, observations and limitations. The catalog ranker reads its own reviewed receipts. Assessment text never changes an offer or enters ranking.

```ts
import { evaluateProduct } from '../../packages/evaluation/src/index.ts';
const result = await evaluateProduct(product, { report });
```

A trusted application can implement `EvaluationProvider` in its own process. For a subjective AI assessment its method must declare `kind: "subjective-ai"`, provider, model identifier and methodology. The adapter receives a copy of the prepared input. The host validates its returned observations and limitations, and attaches the original subject and evidence. Unsupported claims by a model remain subjective commentary. Explicitly label any privately supplied test record with its actual provenance.

The package ships one deterministic provider. A test double exercises the custom provider contract. Network adapters for commercial models or local inference, credential storage and public publication of assessments are future work. An integrator implementing optional BYOM would supply credentials and obtain any data-sharing consent within its own application. No provider access or inference cost is required for this release.

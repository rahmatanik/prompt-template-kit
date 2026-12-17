# prompt-template-kit

[![CI](https://github.com/rahmatanik/prompt-template-kit/actions/workflows/ci.yml/badge.svg)](https://github.com/rahmatanik/prompt-template-kit/actions/workflows/ci.yml) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white) ![Node](https://img.shields.io/badge/node-%3E%3D22.6-339933?logo=node.js&logoColor=white) ![Zero deps](https://img.shields.io/badge/dependencies-0-brightgreen) ![License](https://img.shields.io/badge/license-MIT-blue)

Small, dependency-free helpers for the prompt plumbing every LLM app ends up writing: templates
that fail loudly on missing data, token budgets, and few-shot formatting.

```ts
import { compile, trimToBudget, fewShot, estimateTokens } from "prompt-template-kit";

const t = compile("Summarize for {audience|a general reader}:\n\n{article}");
t.variables;               // [{ name: "audience", required: false, … }, { name: "article", required: true }]
t.render({ article });     // throws MissingVariablesError listing *every* absent variable

const body = trimToBudget(article, 3000);        // whole paragraphs, cut cleanly, ends with "…"
const shots = fewShot(examples, { inputLabel: "Ticket", outputLabel: "Category" });
```

## Syntax

- `{name}` required · `{name|default text}` optional · `\{name}` literal braces
- Objects are inserted as pretty-printed JSON; `null`/`undefined`/empty strings count as missing

## Note on token counts

`estimateTokens` is a fast heuristic (≈ 4 characters per token). For exact numbers use your
provider's tokenizer; this is for budgeting and guard rails.

## License

MIT © Rahmat Ullah

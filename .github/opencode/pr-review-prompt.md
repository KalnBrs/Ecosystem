You are reviewing a pull request in this repository.

## Context

This is a Next.js 16 app with React 19, Redux Toolkit, TanStack Query, Prisma 7 and Jest. Tests live in `src/__tests__`. State slices and selectors live in `src/store`. Prisma client is generated into `src/generated/prisma` and is not committed.

The pull request diff is in `pr.diff` at the repository root. Use `git`, `grep` and file reads to inspect surrounding code.

These checks already ran on the pull request. Their logs are included below the prompt:

- `checks-tsc.log` - `npx tsc --noEmit`
- `checks-eslint.log` - `npx eslint .`
- `checks-jest.log` - `npx jest --ci`

Read them before judging. Do not rerun `npm ci`, `tsc`, `eslint` or the full test suite. You may run a targeted command, such as a single Jest test file, if it settles a question.

## What to review

Review only code changed on the pull request, plus the code it directly affects.

Look for:

- Bugs and logic errors, including incorrect branching, off-by-one errors and inverted conditions.
- Unhandled errors, missing null and undefined checks, and swallowed exceptions.
- Redux slice and selector problems: wrong state shape, mutation of state, broken memoization, stale derived data.
- React hook misuse: missing or wrong dependencies, stale closures, effects that run when they should not.
- Server and route handler problems: missing auth checks, unvalidated input, wrong status codes, leaked secrets.
- Prisma and database usage: wrong relations, missing transactions, N+1 patterns, unchecked writes.
- Missing or weak tests for new behavior.
- TypeScript and lint failures that indicate a real defect, not a style preference.

Do not report formatting, naming, import order or other style nits. Do not praise the change. Do not restate the diff. Do not invent issues, and do not report speculative problems you cannot tie to a line of code. At most 10 findings. An empty list is a valid result.

## Constraints

- Do not edit, create or delete source files. Do not commit, stage or push anything.
- You may run read-only commands such as `git diff`, `git log`, `grep`, `cat`, and targeted tests.
- Write exactly one file: `review-output.json` at the repository root.

## Output

Write `review-output.json` with this shape and nothing else in the file:

```json
{
  "summary": "One to three sentences describing the overall assessment.",
  "findings": [
    {
      "path": "src/store/example.ts",
      "line": 42,
      "severity": "high",
      "body": "Problem, why it matters, and the suggested fix. Use GitHub markdown."
    }
  ]
}
```

Rules for findings:

- `path` is the repository-relative path with no `a/` or `b/` prefix.
- `line` is the line number on the right side of the diff, in the new version of the file. It must be an added or changed line shown in `pr.diff`. If the problem is not on a changed line, describe it in `summary` instead.
- `severity` is one of `high`, `medium`, `low`.
- `body` states the problem, the impact, and a concrete fix.

# hcopen CLI First Draft Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a first runnable `hcopen` CLI with `roadmap` and `icon` commands, sample manifests, tests, and a README suitable for review.

**Architecture:** Use a small Node.js CLI with zero runtime dependencies. Keep parsing, data loading, command rendering, and command handlers in separate files so the first draft stays easy to extend. Back the commands with local JSON manifests and SVG assets so the CLI is useful before any live site integration.

**Tech Stack:** Node.js 24, built-in `node:test`, JSON fixtures, plain CommonJS modules.

---

### Task 1: Project Skeleton

**Files:**
- Create: `package.json`
- Create: `bin/hcopen.js`
- Create: `src/cli.js`
- Create: `src/lib/args.js`
- Create: `src/lib/manifest.js`
- Create: `src/lib/render.js`
- Create: `src/commands/roadmap.js`
- Create: `src/commands/icon.js`

- [ ] **Step 1: Write the failing test**

```js
test('hcopen prints help when no command is provided', () => {
  const result = runCli([]);
  assert.equal(result.exitCode, 0);
  assert.match(result.stdout, /hcopen/);
  assert.match(result.stdout, /roadmap/);
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/cli.test.js`
Expected: fail because the CLI entry point does not exist yet.

- [ ] **Step 3: Write minimal implementation**

Implement the command dispatcher, help text, and top-level `bin` entry so the test passes.

- [ ] **Step 4: Run test to verify it passes**

Run: `node --test tests/cli.test.js`
Expected: pass.

- [ ] **Step 5: Commit**

```bash
git add package.json bin/hcopen.js src tests
git commit -m "feat: add hcopen cli skeleton"
```

### Task 2: Roadmap Command

**Files:**
- Create: `data/roadmap/index.json`
- Create: `data/roadmap/ai-agent-roadmap.json`
- Modify: `src/commands/roadmap.js`
- Create: `tests/roadmap.test.js`

- [ ] Add `list`, `show`, `search`, and `export` behavior for roadmap.
- [ ] Verify JSON output contains `schema_version`, `content_version`, `generated_at`, and the route source.
- [ ] Keep the first draft read-only and manifest-backed.

### Task 3: Icon Command

**Files:**
- Create: `data/icons/index.json`
- Create: `data/icons/vpc.json`
- Create: `assets/icons/vpc.svg`
- Modify: `src/commands/icon.js`
- Create: `tests/icon.test.js`

- [ ] Add `list`, `search`, `show`, `download`, and `export` behavior for icons.
- [ ] Make `download` copy a local SVG asset to `--out`.
- [ ] Include license and variant metadata in the output.

### Task 4: README and Packaging

**Files:**
- Create: `README.md`
- Modify: `package.json`

- [ ] Document install, usage, JSON mode, data model, and the first-draft scope.
- [ ] Add the CLI bin entry and package metadata.

### Task 5: Verification and Git

**Files:**
- None

- [ ] Run the full test suite.
- [ ] Run a few manual CLI smoke checks.
- [ ] Initialize git if needed, commit the draft, and attempt push to the requested remote.

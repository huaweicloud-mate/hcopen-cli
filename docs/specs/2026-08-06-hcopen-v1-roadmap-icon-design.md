# hcopen V1 Design: `roadmap` and `icon`

- Product: `hcopen`
- Scope: V1 only
- Commands: `hcopen roadmap`, `hcopen icon`
- Audience: developers and agents
- Status: draft

## 1. Background

The site at `open.topxtopx.com` is a Huawei Cloud open-capability portal. In the Agent era, the site should not only be readable by humans, but also callable by software agents. A CLI is the most practical first interface because it is:

- scriptable
- versionable
- testable
- easy to compose with agents
- able to emit stable JSON

V1 should focus on the two highest-value read-only surfaces:

- learning paths (`roadmap`)
- icon assets (`icon`)

The `skills` surface is intentionally out of scope for V1.

## 2. Goals

1. Turn the roadmap page into a machine-readable learning-path catalog.
2. Turn the icon page into a machine-readable icon asset catalog.
3. Keep the website UI for humans, while publishing a stable CLI contract for agents.
4. Avoid HTML scraping as the primary contract.
5. Support both human-readable output and JSON output.

## 3. Non-goals

- No write operations in V1.
- No login/authentication flow.
- No direct KooCLI execution.
- No `skills` lifecycle support in V1.
- No account-scoped personalization.
- No editing content from the CLI.

## 4. Product Principles

1. **HTML is presentation, not contract.** The CLI must consume a manifest or API, not fragile DOM structure.
2. **Stable identifiers matter.** Every roadmap path, step, icon, and asset variant needs a persistent ID.
3. **Default to readable, not noisy.** Human output should be concise; `--json` should be exact.
4. **Agent-first metadata.** Every item should include enough context for an agent to decide what to do next.
5. **Version everything.** Output must include `schema_version`, `content_version`, and `generated_at`.

## 5. Command Surface

### 5.1 `hcopen roadmap`

Purpose: expose learning paths as structured, agent-consumable content.

Recommended subcommands:

- `hcopen roadmap list`
- `hcopen roadmap show <path-id>`
- `hcopen roadmap search <keyword>`
- `hcopen roadmap export <path-id> --format json`

Core use cases:

- discover available learning paths
- inspect one path in detail
- extract JSON for downstream agent workflows
- map each step to a small-grained best practice

### 5.2 `hcopen icon`

Purpose: expose icon catalog metadata and asset retrieval.

Recommended subcommands:

- `hcopen icon list`
- `hcopen icon search <keyword>`
- `hcopen icon show <icon-id>`
- `hcopen icon download <icon-id>`
- `hcopen icon export <icon-id> --format json`

Core use cases:

- find icons by service, meaning, or tag
- inspect metadata and license info
- fetch the correct asset variant for a UI or agent workflow

## 6. Output Contract

### 6.1 Global output rules

- Default output: human-readable if attached to a terminal.
- `--json`: always emit machine-readable JSON.
- `--format`: support `text`, `json`, and where useful `markdown`.
- `--quiet`: suppress extra commentary and emit only the primary payload.

Every JSON payload should include:

```json
{
  "schema_version": "1.0",
  "content_version": "2026-08-06",
  "generated_at": "2026-08-06T00:00:00+08:00",
  "source": {
    "site": "open.topxtopx.com",
    "route": "/openplatform/..."
  }
}
```

### 6.2 Roadmap JSON shape

Top-level fields:

- `id`
- `title`
- `summary`
- `audience`
- `difficulty`
- `estimated_minutes`
- `tags`
- `prerequisites`
- `steps[]`
- `related_icons[]`
- `related_skills[]`

Step fields:

- `id`
- `title`
- `intent`
- `description`
- `inputs[]`
- `outputs[]`
- `verification[]`
- `recommended_skill_refs[]`
- `automation_level`
- `notes`

The key design choice is that each step should be small enough for an agent to act on without reading the whole article.

### 6.3 Icon JSON shape

Top-level fields:

- `id`
- `name`
- `service`
- `meaning`
- `tags[]`
- `license`
- `variants[]`
- `source_url`

Variant fields:

- `format` (`svg`, `png`, etc.)
- `style` (`line`, `filled`, etc.)
- `size`
- `download_url`
- `checksum`
- `width`
- `height`

## 7. Data Model

### 7.1 Roadmap entity

A roadmap path is a sequence of guided steps for a scenario. It should answer:

- what problem this path solves
- what the prerequisites are
- what the agent should do first
- how to verify each step
- whether a step should be a reusable Skill

Recommended fields for each path:

- `id`
- `slug`
- `title`
- `summary`
- `domain`
- `scenario`
- `audience`
- `difficulty`
- `estimated_minutes`
- `steps[]`
- `related_resources[]`
- `skill_alignment[]`

### 7.2 Icon entity

An icon is a semantic asset, not just a file. It should answer:

- what service or capability it represents
- what meaning it conveys
- what formats are available
- where the asset comes from
- whether it can be safely reused

Recommended fields for each icon:

- `id`
- `name`
- `service`
- `meaning`
- `tags[]`
- `license`
- `variants[]`
- `usage_examples[]`

## 8. Content Pipeline

### 8.1 Source of truth

The website pages remain the human-readable source, but V1 should publish a machine-readable manifest alongside them.

Recommended pattern:

- author content in the site source
- generate manifests during build
- publish manifests to a stable URL
- let the CLI read the manifest or cached copy

### 8.2 No runtime DOM scraping

The CLI should not depend on parsing HTML at runtime. That would make the contract brittle and hard to version.

Instead, the site should expose explicit JSON artifacts, for example:

- `roadmap.index.json`
- `roadmap/{id}.json`
- `icons.index.json`
- `icons/{id}.json`

## 9. Command Behavior

### 9.1 `roadmap list`

Returns a catalog of learning paths with minimal summary data.

Useful for:

- discovery
- autocomplete
- agent routing

### 9.2 `roadmap show`

Returns a single path with step detail and skill alignment.

Useful for:

- reading a path end to end
- feeding a scenario planner
- turning a path into a checklist or Skill candidate

### 9.3 `roadmap search`

Searches title, summary, tags, and step intent.

Useful for:

- finding the right path by scenario
- agent retrieval

### 9.4 `icon list`

Returns the icon catalog with stable IDs and service grouping.

### 9.5 `icon search`

Searches by service name, meaning, tag, style, or ID.

### 9.6 `icon show`

Returns icon metadata and downloadable variants.

### 9.7 `icon download`

Fetches the chosen asset variant.

Recommended default behavior:

- if a terminal is attached, prompt for variant only when ambiguous
- if `--json` is used, return download metadata instead of raw binary

## 10. Error Handling

Standard failures:

- `404`: unknown roadmap path or icon id
- `422`: invalid filter, unsupported format, or ambiguous query
- `503`: manifest unavailable or upstream asset unavailable
- `500`: internal parse or generation failure

Recommended exit codes:

- `0`: success
- `1`: generic error
- `2`: not found
- `3`: validation error
- `4`: upstream unavailable

Error messages should be short and actionable.

## 11. Caching and Versioning

The CLI should cache read-only manifests locally to improve speed and resilience.

Rules:

- cache by `content_version`
- invalidate when manifest version changes
- show `source_revision` in output when available
- keep cache transparent to the user

## 12. Security and Licensing

For `icon`, metadata must include license and permitted usage. The CLI should never hide this.

For both commands:

- no credentials in V1
- no secret material
- no hidden side effects

## 13. Acceptance Criteria

V1 is good enough when:

1. `hcopen roadmap list` returns a stable path catalog.
2. `hcopen roadmap show <id>` returns structured step data.
3. `hcopen roadmap export <id> --json` returns parseable JSON with version fields.
4. `hcopen icon search <keyword>` returns matching icons reliably.
5. `hcopen icon show <id>` returns variants, source, and license.
6. `hcopen icon download <id>` retrieves the expected asset variant.
7. The website pages and CLI outputs share the same underlying content source.

## 14. Out of Scope for V1

- `hcopen skills`
- publish/install workflows
- agent execution of a full Skill
- writeback to the site
- KooCLI integration beyond future adapter design

## 15. V2 Hooks

This V1 should leave room for future growth:

- `roadmap` can emit `recommended_skill_refs`
- `icon` can be reused by future Skills and templates
- a future `skills` command can consume roadmap step metadata
- a future KooCLI adapter can map roadmap steps into executable cloud operations

## 16. Recommendation

For V1, keep the surface small and sharp:

- `roadmap` = structured learning paths
- `icon` = semantic asset catalog
- both read-only
- both JSON-first
- both backed by versioned manifests, not HTML scraping

That gives the site an Agent-friendly spine without overbuilding the first release.

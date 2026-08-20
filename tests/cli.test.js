const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { spawnSync } = require('node:child_process');

const rootDir = path.resolve(__dirname, '..');
const binPath = path.join(rootDir, 'bin', 'hcopen.js');
const dataDir = path.join(rootDir, 'data');

function runCli(args, overrides = {}) {
  const env = overrides.env || process.env;
  const result = spawnSync(process.execPath, [binPath, ...args], {
    cwd: overrides.cwd || rootDir,
    encoding: 'utf8',
    env,
  });

  return {
    exitCode: result.status ?? 1,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
  };
}

function parseJson(stdout) {
  return JSON.parse(stdout.trim());
}

test('prints help when no command is provided', () => {
  const result = runCli([]);

  assert.equal(result.exitCode, 0);
  assert.match(result.stdout, /hcopen/i);
  assert.match(result.stdout, /roadmap/i);
  assert.match(result.stdout, /icon/i);
});

test('roadmap list returns a structured catalog', () => {
  const result = runCli(['roadmap', 'list', '--json']);

  assert.equal(result.exitCode, 0);

  const payload = parseJson(result.stdout);
  assert.equal(payload.command, 'roadmap list');
  assert.equal(payload.schema_version, '1.0');
  assert.equal(payload.source.route, '/openplatform/ai-agent-roadmap.html');
  assert.equal(payload.items.length, 1);
  assert.equal(payload.items[0].id, 'ai-agent-roadmap');
  assert.equal(payload.items[0].title, 'AI Agent Roadmap');
});

test('roadmap show returns roadmap steps and skill references', () => {
  const result = runCli(['roadmap', 'show', 'ai-agent-roadmap', '--json']);

  assert.equal(result.exitCode, 0);

  const payload = parseJson(result.stdout);
  assert.equal(payload.command, 'roadmap show');
  assert.equal(payload.item.id, 'ai-agent-roadmap');
  assert.ok(Array.isArray(payload.item.steps));
  assert.ok(payload.item.steps.length >= 3);
  assert.ok(payload.item.steps[0].recommended_skill_refs.length >= 1);
});

test('roadmap search finds the roadmap by keyword', () => {
  const result = runCli(['roadmap', 'search', 'agent', '--json']);

  assert.equal(result.exitCode, 0);

  const payload = parseJson(result.stdout);
  assert.equal(payload.command, 'roadmap search');
  assert.equal(payload.items.length, 1);
  assert.equal(payload.items[0].id, 'ai-agent-roadmap');
});

test('icon list returns a structured catalog', () => {
  const result = runCli(['icon', 'list', '--json']);

  assert.equal(result.exitCode, 0);

  const payload = parseJson(result.stdout);
  assert.equal(payload.command, 'icon list');
  assert.equal(payload.source.route, '/openplatform/icons.html');
  assert.equal(payload.items.length, 2);
  assert.equal(payload.items[0].id, 'open-capability');
});

test('icon show returns variants and license information', () => {
  const result = runCli(['icon', 'show', 'open-capability', '--json']);

  assert.equal(result.exitCode, 0);

  const payload = parseJson(result.stdout);
  assert.equal(payload.command, 'icon show');
  assert.equal(payload.item.id, 'open-capability');
  assert.equal(payload.item.license.type, 'proprietary');
  assert.ok(payload.item.variants.length >= 1);
  assert.ok(payload.item.variants[0].download_url.endsWith('.svg'));
});

test('icon search finds icons by semantic keyword', () => {
  const result = runCli(['icon', 'search', 'portal', '--json']);

  assert.equal(result.exitCode, 0);

  const payload = parseJson(result.stdout);
  assert.equal(payload.command, 'icon search');
  assert.equal(payload.items.length, 1);
  assert.equal(payload.items[0].id, 'open-capability');
});

test('icon download copies the requested asset to an output file', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hcopen-cli-'));
  const outputPath = path.join(tempDir, 'downloaded.svg');
  const result = runCli(['icon', 'download', 'open-capability', '--out', outputPath, '--json']);

  assert.equal(result.exitCode, 0);

  const payload = parseJson(result.stdout);
  assert.equal(payload.command, 'icon download');
  assert.equal(payload.download.icon_id, 'open-capability');
  assert.equal(payload.download.written_to, outputPath);
  assert.equal(fs.existsSync(outputPath), true);

  const svg = fs.readFileSync(outputPath, 'utf8');
  assert.match(svg, /<svg/i);
});

test('icon download accepts an output directory', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hcopen-cli-'));
  const result = runCli(['icon', 'download', 'open-capability', '--out', tempDir, '--json']);

  assert.equal(result.exitCode, 0);

  const payload = parseJson(result.stdout);
  const expectedPath = path.join(tempDir, 'open-capability.svg');
  assert.equal(payload.download.written_to, expectedPath);
  assert.equal(fs.existsSync(expectedPath), true);
});

test('uses package data when invoked outside the project directory', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hcopen-cwd-'));

  const result = runCli(['icon', 'list', '--json'], {
    cwd: tempDir,
  });

  assert.equal(result.exitCode, 0);

  const payload = parseJson(result.stdout);
  assert.equal(payload.command, 'icon list');
  assert.equal(payload.items[0].id, 'open-capability');
});

test('invalid icon command returns a helpful error instead of reading user cwd data', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hcopen-cwd-'));

  const result = runCli(['icon', 'out', 'C://'], {
    cwd: tempDir,
  });

  assert.equal(result.exitCode, 1);
  assert.match(result.stderr, /unknown icon command: out/);
  assert.match(result.stderr, /hcopen icon download <id> --out <file>/);
});

test('icon download writes into the current directory when --out is omitted', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hcopen-download-'));

  const result = runCli(['icon', 'download', 'open-capability', '--json'], {
    cwd: tempDir,
  });

  assert.equal(result.exitCode, 0);

  const payload = parseJson(result.stdout);
  const expectedPath = path.join(tempDir, 'open-capability.svg');
  assert.equal(payload.download.written_to, expectedPath);
  assert.equal(fs.existsSync(expectedPath), true);
});

test('icon export writes a JSON file when --out is provided', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hcopen-export-'));
  const outputPath = path.join(tempDir, 'open-capability.json');

  const result = runCli(['icon', 'export', 'open-capability', '--out', outputPath, '--json'], {
    cwd: tempDir,
  });

  assert.equal(result.exitCode, 0);

  const payload = parseJson(result.stdout);
  assert.equal(payload.command, 'icon export');
  assert.equal(payload.written_to, outputPath);
  assert.equal(fs.existsSync(outputPath), true);

  const exported = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
  assert.equal(exported.command, 'icon export');
  assert.equal(exported.item.id, 'open-capability');
});

test('roadmap export writes a JSON file when --out is provided', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hcopen-export-'));
  const outputPath = path.join(tempDir, 'ai-agent-roadmap.json');

  const result = runCli(['roadmap', 'export', 'ai-agent-roadmap', '--out', outputPath, '--json'], {
    cwd: tempDir,
  });

  assert.equal(result.exitCode, 0);

  const payload = parseJson(result.stdout);
  assert.equal(payload.command, 'roadmap export');
  assert.equal(payload.written_to, outputPath);
  assert.equal(fs.existsSync(outputPath), true);

  const exported = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
  assert.equal(exported.command, 'roadmap export');
  assert.equal(exported.item.id, 'ai-agent-roadmap');
});

test('template list returns roadmaps as templateable items', () => {
  const result = runCli(['template', 'list', '--json']);

  assert.equal(result.exitCode, 0);

  const payload = parseJson(result.stdout);
  assert.equal(payload.command, 'template list');
  assert.equal(payload.schema_version, '1.0');
  assert.ok(Array.isArray(payload.items));
  assert.equal(payload.items.length, 1);
  assert.equal(payload.items[0].id, 'ai-agent-roadmap');
  assert.equal(payload.items[0].title, 'AI Agent Roadmap');
});

test('template export generates a KooCLI-compatible ZIP', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hcopen-template-'));

  const result = runCli(['template', 'export', 'ai-agent-roadmap', '--out', tempDir, '--json']);

  assert.equal(result.exitCode, 0);

  const payload = parseJson(result.stdout);
  assert.equal(payload.command, 'template export');
  assert.equal(payload.export.template_id, 'ai-agent-roadmap');
  assert.ok(fs.existsSync(payload.export.written_to), 'ZIP file should exist');
  assert.ok(payload.export.written_to.endsWith('-koocli-template.zip'));
  assert.ok(payload.export.bytes > 0, 'ZIP should not be empty');
});

test('template export generates ZIP with README.md and .sh inside', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hcopen-template-'));

  const result = runCli(['template', 'export', 'ai-agent-roadmap', '--out', tempDir]);
  assert.equal(result.exitCode, 0);

  const zipPath = path.join(tempDir, 'ai-agent-roadmap-koocli-template.zip');
  assert.ok(fs.existsSync(zipPath));

  // Use a child process to list ZIP contents (works on Node 18+ via tar or powershell)
  const { execSync } = require('child_process');
  let zipListing;

  // Try to list zip contents
  zipListing = require('child_process').execSync(
    `powershell -NoProfile -Command "& { Add-Type -Assembly System.IO.Compression.FileSystem; $zip = [System.IO.Compression.ZipFile]::OpenRead('${zipPath.replace(/'/g, "''")}'); $zip.Entries.FullName; $zip.Dispose() }"`,
    { encoding: 'utf8', timeout: 15000 }
  ).trim();

  assert.match(zipListing, /README\.md/);
  assert.match(zipListing, /ai-agent-roadmap\.sh/);
});

test('template export all generates ZIPs for all roadmaps', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hcopen-template-all-'));

  const result = runCli(['template', 'export', 'all', '--out', tempDir, '--json']);

  assert.equal(result.exitCode, 0);

  const payload = parseJson(result.stdout);
  assert.equal(payload.command, 'template export-all');
  assert.ok(Array.isArray(payload.exports));
  assert.equal(payload.exports.length, 1);
  assert.equal(payload.exports[0].template_id, 'ai-agent-roadmap');
});

test('template list text output is human-readable', () => {
  const result = runCli(['template', 'list']);

  assert.equal(result.exitCode, 0);
  assert.match(result.stdout, /KooCLI-compatible templates/);
  assert.match(result.stdout, /ai-agent-roadmap/);
});

test('template export missing id returns error', () => {
  const result = runCli(['template', 'export']);

  assert.equal(result.exitCode, 3);
  assert.match(result.stderr, /template export requires a roadmap id/);
});

test('template export unknown id returns error', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hcopen-template-'));

  const result = runCli(['template', 'export', 'nonexistent-roadmap', '--out', tempDir]);

  assert.equal(result.exitCode, 2);
  assert.match(result.stderr, /nonexistent-roadmap not found/);
});

test('unknown template command returns error', () => {
  const result = runCli(['template', 'unknown-cmd']);

  assert.equal(result.exitCode, 1);
  assert.match(result.stderr, /unknown template command/);
});

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const { loadSectionIndex, loadSectionItem } = require('../lib/manifest');
const { createEnvelope, toJson, renderTemplateList } = require('../lib/render');

function crc32(input) {
  let crc = 0xffffffff;
  const table = new Int32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c;
  }
  for (let i = 0; i < input.length; i++) {
    crc = table[(crc ^ input[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeU16(buf, offset, value) {
  buf.writeUInt16LE(value, offset);
}

function writeU32(buf, offset, value) {
  buf.writeUInt32LE(value, offset);
}

function buildZipSync(files, outputPath) {
  const localHeaders = [];
  const centralHeaders = [];
  const dataBuffers = [];
  let offset = 0;

  for (const { name, data } of files) {
    const nameBuf = Buffer.from(name, 'utf8');
    const compressed = zlib.deflateRawSync(data, { level: 9 });
    const checksum = crc32(data);

    // Local file header (30 bytes + name length)
    const localHeader = Buffer.alloc(30 + nameBuf.length);
    localHeader.write('PK\x03\x04', 0); // signature
    writeU16(localHeader, 4, 20);       // version needed
    writeU16(localHeader, 6, 0);        // flags
    writeU16(localHeader, 8, 8);        // compression: deflate
    writeU16(localHeader, 10, 0);       // mod time
    writeU16(localHeader, 12, 0);       // mod date
    writeU32(localHeader, 14, checksum);
    writeU32(localHeader, 18, compressed.length);
    writeU32(localHeader, 22, data.length);
    writeU16(localHeader, 26, nameBuf.length);
    writeU16(localHeader, 28, 0);       // extra field length
    nameBuf.copy(localHeader, 30);

    // Central directory header (46 bytes + name length)
    const centralHeader = Buffer.alloc(46 + nameBuf.length);
    centralHeader.write('PK\x01\x02', 0);
    writeU16(centralHeader, 4, 20);     // version made by
    writeU16(centralHeader, 6, 20);     // version needed
    writeU16(centralHeader, 8, 0);      // flags
    writeU16(centralHeader, 10, 8);     // compression
    writeU16(centralHeader, 12, 0);     // mod time
    writeU16(centralHeader, 14, 0);     // mod date
    writeU32(centralHeader, 16, checksum);
    writeU32(centralHeader, 20, compressed.length);
    writeU32(centralHeader, 24, data.length);
    writeU16(centralHeader, 28, nameBuf.length);
    writeU16(centralHeader, 30, 0);     // extra
    writeU16(centralHeader, 32, 0);     // comment
    writeU16(centralHeader, 34, 0);     // disk
    writeU16(centralHeader, 36, 0);     // internal attrs
    writeU32(centralHeader, 38, 0);     // external attrs
    writeU32(centralHeader, 42, offset);
    nameBuf.copy(centralHeader, 46);

    localHeaders.push(localHeader);
    centralHeaders.push(centralHeader);
    dataBuffers.push(compressed);

    offset += localHeader.length + compressed.length;
  }

  // EOCD record
  const centralOffset = offset;
  const centralSize = centralHeaders.reduce((s, h) => s + h.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.write('PK\x05\x06', 0);
  writeU16(eocd, 4, 0);                // disk
  writeU16(eocd, 6, 0);                // disk of central
  writeU16(eocd, 8, files.length);     // entries on disk
  writeU16(eocd, 10, files.length);    // total entries
  writeU32(eocd, 12, centralSize);
  writeU32(eocd, 16, centralOffset);
  writeU16(eocd, 20, 0);               // comment length

  const buffers = [];
  for (let i = 0; i < files.length; i++) {
    buffers.push(localHeaders[i]);
    buffers.push(dataBuffers[i]);
  }
  for (const ch of centralHeaders) {
    buffers.push(ch);
  }
  buffers.push(eocd);

  const full = Buffer.concat(buffers);
  fs.writeFileSync(outputPath, full);
  return full.length;
}

function generateKooCliReadme(roadmap) {
  const stepsLines = roadmap.steps.map((step, index) => {
    const stepNum = index + 1;
    return [
      `### Step ${stepNum}: ${step.title}`,
      '',
      step.description,
      '',
      `**Inputs:** ${step.inputs.join(', ')}`,
      `**Outputs:** ${step.outputs.join(', ')}`,
      `**Verification:** ${step.verification.join(', ')}`,
      '',
    ].join('\n');
  });

  return [
    `# ${roadmap.title}`,
    '',
    '## Template Description',
    '',
    roadmap.summary,
    '',
    `This template guides you through ${roadmap.steps.length} steps to complete the scenario.`,
    '',
    `**Difficulty:** ${roadmap.difficulty}`,
    `**Estimated Time:** ${roadmap.estimated_minutes} minutes`,
    `**Audience:** ${roadmap.audience.join(', ')}`,
    '',
    '## Prerequisites',
    '',
    '- KooCLI installed and configured with AK/SK',
    '- Basic knowledge of Huawei Cloud services',
    ...roadmap.prerequisites.map((p) => `- ${p}`),
    '',
    '## Steps',
    '',
    stepsLines.join('\n\n'),
    '## How to Run',
    '',
    '```bash',
    `bash ${roadmap.id}.sh`,
    '```',
    '',
    '## Cleanup',
    '',
    'Each step in the script includes rollback guidance. Follow the cleanup instructions at each stage if needed.',
    '',
  ].join('\n');
}

function generateKooCliScript(roadmap) {
  const scriptLines = [
    '#!/bin/bash',
    '',
    `# ${roadmap.title}`,
    `# ${roadmap.summary}`,
    '#',
    '# Prerequisites:',
    ...roadmap.prerequisites.map((p) => `#   - ${p}`),
    '#',
    '# This script was generated by hcopen, based on open.topxtopx.com roadmaps.',
    '',
    'set -e',
    '',
    `echo '=== ${roadmap.id}: ${roadmap.title} ==='`,
    'echo ""',
    '',
  ];

  roadmap.steps.forEach((step, index) => {
    const stepNum = index + 1;
    scriptLines.push(
      `# ---------------------------------------------------------------`,
      `# Step ${stepNum}: ${step.title}`,
      `# ${step.intent}`,
      `# ---------------------------------------------------------------`,
      `echo ""`,
      `echo "--- Step ${stepNum}: ${step.title} ---"`,
      `echo "${step.description}"`,
      `echo ""`,
      ``,
      `# Inputs: ${step.inputs.join(', ')}`,
      `# Outputs: ${step.outputs.join(', ')}`,
      ``,
      `# >>>>> User action required <<<<<`,
      `# ${step.verification.join(' ; ')}`,
      ``,
      `if [ $? -ne 0 ]; then`,
      `  echo "[ERROR] Step ${stepNum} failed. See notes: ${step.notes}"`,
      `  exit 1`,
      `fi`,
      ``,
      `echo "[OK] Step ${stepNum} completed."`,
      ``,
    );
  });

  scriptLines.push(
    `echo ""`,
    `echo "=== ${roadmap.title} completed ==="`,
  );

  return scriptLines.join('\n');
}

function buildTemplateZipSync(roadmap, outputPath) {
  const readme = Buffer.from(generateKooCliReadme(roadmap), 'utf8');
  const script = Buffer.from(generateKooCliScript(roadmap), 'utf8');

  return buildZipSync([
    { name: 'README.md', data: readme },
    { name: `${roadmap.id}.sh`, data: script },
  ], outputPath);
}

function runTemplateExportOne(roadmapId, dataDir, targetDir, format) {
  const item = loadSectionItem(dataDir, 'roadmap', roadmapId);
  const zipName = `${item.id}-koocli-template.zip`;
  const outputPath = path.resolve(targetDir, zipName);

  fs.mkdirSync(targetDir, { recursive: true });

  const bytes = buildTemplateZipSync(item, outputPath);

  const result = {
    template_id: item.id,
    title: item.title,
    written_to: outputPath,
    bytes,
  };

  if (format === 'json') {
    const envelope = createEnvelope({
      command: 'template export',
      manifest: {
        schema_version: '1.0',
        content_version: '',
        generated_at: new Date().toISOString(),
        source: { site: 'open.topxtopx.com', route: '/openplatform/roadmap.html' },
      },
      data: { export: result },
    });
    return { exitCode: 0, stdout: toJson(envelope), stderr: '' };
  }

  return {
    exitCode: 0,
    stdout: `Exported KooCLI template: ${outputPath} (${bytes} bytes)\n`,
    stderr: '',
  };
}

function runTemplateExportAll(dataDir, targetDir, format) {
  const index = loadSectionIndex(dataDir, 'roadmap');
  const items = index.items || [];

  if (items.length === 0) {
    return {
      exitCode: 0,
      stdout: 'No roadmaps available to export.\n',
      stderr: '',
    };
  }

  const results = [];
  let hasError = false;

  for (const item of items) {
    try {
      const roadmap = loadSectionItem(dataDir, 'roadmap', item.id);
      const zipName = `${roadmap.id}-koocli-template.zip`;
      const outputPath = path.resolve(targetDir, zipName);

      fs.mkdirSync(targetDir, { recursive: true });

      const bytes = buildTemplateZipSync(roadmap, outputPath);
      results.push({ template_id: item.id, title: item.title, written_to: outputPath, bytes });
    } catch (error) {
      hasError = true;
      results.push({ template_id: item.id, title: item.title, error: error.message });
    }
  }

  if (format === 'json') {
    const envelope = createEnvelope({
      command: 'template export-all',
      manifest: {
        schema_version: '1.0',
        content_version: '',
        generated_at: new Date().toISOString(),
        source: { site: 'open.topxtopx.com', route: '/openplatform/roadmap.html' },
      },
      data: { exports: results },
    });
    return { exitCode: hasError ? 1 : 0, stdout: toJson(envelope), stderr: '' };
  }

  const lines = results.map((r) => {
    if (r.error) {
      return `  FAIL ${r.template_id}: ${r.error}`;
    }
    return `  OK   ${r.written_to} (${r.bytes} bytes)`;
  });

  return {
    exitCode: hasError ? 1 : 0,
    stdout: `Exported ${results.length} KooCLI template(s):\n${lines.join('\n')}\n`,
    stderr: '',
  };
}

function runTemplateExport(argv, options, context) {
  const subject = argv[1];
  const targetDir = options.out ? path.resolve(context.cwd, options.out) : context.cwd;

  if (!subject) {
    return {
      exitCode: 3,
      stdout: '',
      stderr: 'template export requires a roadmap id or "all"\n',
    };
  }

  const format = options.format || 'text';

  if (subject === 'all') {
    return runTemplateExportAll(context.dataDir, targetDir, format);
  }

  try {
    return runTemplateExportOne(subject, context.dataDir, targetDir, format);
  } catch (error) {
    return {
      exitCode: 2,
      stdout: '',
      stderr: `roadmap ${subject} not found\n`,
    };
  }
}

function runTemplate(argv, options, context) {
  const action = argv[0];
  const knownActions = new Set(['list', 'export']);

  if (!action || action === '--help') {
    return {
      exitCode: 0,
      stdout: '',
      stderr: '',
      help: true,
    };
  }

  if (!knownActions.has(action)) {
    return {
      exitCode: 1,
      stdout: '',
      stderr: `unknown template command: ${action}\nTry: hcopen template list\n`,
    };
  }

  const format = options.format || 'text';

  if (action === 'list') {
    const index = loadSectionIndex(context.dataDir, 'roadmap');
    const baseManifest = {
      schema_version: index.schema_version || '1.0',
      content_version: index.content_version,
      generated_at: index.generated_at,
      source: index.source,
    };

    const items = (index.items || []).map((item) => ({
      id: item.id,
      title: item.title,
      summary: item.summary,
      difficulty: item.difficulty,
      estimated_minutes: item.estimated_minutes,
    }));

    const envelope = createEnvelope({
      command: 'template list',
      manifest: baseManifest,
      data: { items },
    });

    return {
      exitCode: 0,
      stdout: format === 'json' ? toJson(envelope) : renderTemplateList(items),
      stderr: '',
    };
  }

  if (action === 'export') {
    return runTemplateExport(argv, options, context);
  }
}

module.exports = {
  runTemplate,
};
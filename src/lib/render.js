function createEnvelope({ command, manifest, data }) {
  return {
    schema_version: manifest.schema_version || '1.0',
    content_version: manifest.content_version,
    generated_at: manifest.generated_at,
    source: manifest.source,
    command,
    ...data,
  };
}

function toJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function renderHelp() {
  return [
    'hcopen - 华为云开放能力官网 CLI',
    '',
    '用法:',
    '  hcopen <command> <subcommand> [options]',
    '',
    '命令:',
    '  roadmap   学习路径和最佳实践',
    '  icon      图标资源库',
    '',
    '常用选项:',
    '  --json            输出 JSON',
    '  --data-dir <dir>   指定本地 manifest 目录',
    '  --out <file>       下载到指定文件',
  ].join('\n') + '\n';
}

function renderGroupHelp(group) {
  if (group === 'roadmap') {
    return [
      'hcopen roadmap - 学习路径',
      '',
      '用法:',
      '  hcopen roadmap list',
      '  hcopen roadmap show <id>',
      '  hcopen roadmap search <keyword>',
      '  hcopen roadmap export <id>',
    ].join('\n') + '\n';
  }

  if (group === 'icon') {
    return [
      'hcopen icon - 图标资源库',
      '',
      '用法:',
      '  hcopen icon list',
      '  hcopen icon show <id>',
      '  hcopen icon search <keyword>',
      '  hcopen icon download <id>',
      '  hcopen icon export <id>',
    ].join('\n') + '\n';
  }

  return renderHelp();
}

function renderRoadmapList(items) {
  const lines = ['Roadmap catalog:'];

  if (!items.length) {
    lines.push('  (empty)');
    return `${lines.join('\n')}\n`;
  }

  for (const item of items) {
    lines.push(`  - ${item.id}: ${item.title}`);
  }

  return `${lines.join('\n')}\n`;
}

function renderRoadmapShow(item) {
  const lines = [
    `Roadmap: ${item.title}`,
    `ID: ${item.id}`,
    `Summary: ${item.summary}`,
    `Difficulty: ${item.difficulty}`,
    '',
    'Steps:',
  ];

  for (const step of item.steps || []) {
    lines.push(`  ${step.id}. ${step.title}`);
  }

  return `${lines.join('\n')}\n`;
}

function renderIconList(items) {
  const lines = ['Icon catalog:'];

  if (!items.length) {
    lines.push('  (empty)');
    return `${lines.join('\n')}\n`;
  }

  for (const item of items) {
    lines.push(`  - ${item.id}: ${item.name} (${item.service})`);
  }

  return `${lines.join('\n')}\n`;
}

function renderIconShow(item) {
  const lines = [
    `Icon: ${item.name}`,
    `ID: ${item.id}`,
    `Service: ${item.service}`,
    `Meaning: ${item.meaning}`,
    `License: ${item.license.type}`,
    '',
    'Variants:',
  ];

  for (const variant of item.variants || []) {
    lines.push(`  - ${variant.format} ${variant.style} ${variant.size} -> ${variant.download_url}`);
  }

  return `${lines.join('\n')}\n`;
}

function renderDownload(download) {
  return `Downloaded ${download.icon_id} -> ${download.written_to}\n`;
}

function renderError(message) {
  return `${message}\n`;
}

module.exports = {
  createEnvelope,
  toJson,
  renderHelp,
  renderGroupHelp,
  renderRoadmapList,
  renderRoadmapShow,
  renderIconList,
  renderIconShow,
  renderDownload,
  renderError,
};

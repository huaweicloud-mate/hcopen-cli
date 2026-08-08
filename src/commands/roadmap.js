const { loadSectionIndex, loadSectionItem, searchItems } = require('../lib/manifest');
const {
  createEnvelope,
  toJson,
  renderRoadmapList,
  renderRoadmapShow,
} = require('../lib/render');

function runRoadmap(argv, options, context) {
  const action = argv[0];
  const subject = argv[1];
  const knownActions = new Set(['list', 'search', 'show', 'export']);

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
      stderr: `unknown roadmap command: ${action}\nTry: hcopen roadmap list\n`,
    };
  }

  const index = loadSectionIndex(context.dataDir, 'roadmap');
  const baseManifest = {
    schema_version: index.schema_version || '1.0',
    content_version: index.content_version,
    generated_at: index.generated_at,
    source: index.source,
  };
  const format = options.format || 'text';

  if (action === 'list') {
    const items = index.items || [];
    const envelope = createEnvelope({
      command: 'roadmap list',
      manifest: baseManifest,
      data: { items },
    });

    return {
      exitCode: 0,
      stdout: format === 'json' ? toJson(envelope) : renderRoadmapList(items),
      stderr: '',
    };
  }

  if (action === 'search') {
    if (!subject) {
      return {
        exitCode: 3,
        stdout: '',
        stderr: 'roadmap search requires a keyword\n',
      };
    }

    const items = searchItems(index.items || [], subject, [
      'id',
      'slug',
      'title',
      'summary',
      'audience',
      'difficulty',
      'tags',
      'prerequisites',
      'related_icons',
      'related_skills',
    ]);
    const envelope = createEnvelope({
      command: 'roadmap search',
      manifest: baseManifest,
      data: { query: subject, items },
    });

    return {
      exitCode: 0,
      stdout: format === 'json' ? toJson(envelope) : renderRoadmapList(items),
      stderr: '',
    };
  }

  if (action === 'show' || action === 'export') {
    if (!subject) {
      return {
        exitCode: 3,
        stdout: '',
        stderr: `${action} requires a roadmap id\n`,
      };
    }

    try {
      const item = loadSectionItem(context.dataDir, 'roadmap', subject);
      const envelope = createEnvelope({
        command: `roadmap ${action}`,
        manifest: item,
        data: { item },
      });

      return {
        exitCode: 0,
        stdout: format === 'json' ? toJson(envelope) : renderRoadmapShow(item),
        stderr: '',
      };
    } catch (error) {
      return {
        exitCode: 2,
        stdout: '',
        stderr: `roadmap ${subject} not found\n`,
      };
    }
  }

  return {
    exitCode: 1,
    stdout: '',
    stderr: `unknown roadmap command: ${action}\n`,
  };
}

module.exports = {
  runRoadmap,
};

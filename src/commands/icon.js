const fs = require('node:fs');
const path = require('node:path');

const { loadSectionIndex, loadSectionItem, searchItems } = require('../lib/manifest');
const {
  createEnvelope,
  toJson,
  renderIconList,
  renderIconShow,
  renderDownload,
} = require('../lib/render');

function pickVariant(item, requestedVariant) {
  if (!item.variants || item.variants.length === 0) {
    return null;
  }

  if (!requestedVariant) {
    return item.variants[0];
  }

  return item.variants.find((variant) => variant.id === requestedVariant || variant.format === requestedVariant) || item.variants[0];
}

function resolveOutputPath(cwd, out, assetPath) {
  const fileName = path.basename(assetPath);

  if (!out) {
    return path.resolve(cwd, fileName);
  }

  const resolvedOut = path.resolve(cwd, out);

  if (fs.existsSync(resolvedOut) && fs.statSync(resolvedOut).isDirectory()) {
    return path.join(resolvedOut, fileName);
  }

  return resolvedOut;
}

function resolveExportPath(cwd, out, defaultFileName) {
  if (!out) {
    return null;
  }

  const resolvedOut = path.resolve(cwd, out);

  if (fs.existsSync(resolvedOut) && fs.statSync(resolvedOut).isDirectory()) {
    return path.join(resolvedOut, defaultFileName);
  }

  return resolvedOut;
}

function runIcon(argv, options, context) {
  const action = argv[0];
  const subject = argv[1];
  const knownActions = new Set(['list', 'search', 'show', 'export', 'download']);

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
      stderr: `unknown icon command: ${action}\nTry: hcopen icon download <id> --out <file>\n`,
    };
  }

  const index = loadSectionIndex(context.dataDir, 'icons');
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
      command: 'icon list',
      manifest: baseManifest,
      data: { items },
    });

    return {
      exitCode: 0,
      stdout: format === 'json' ? toJson(envelope) : renderIconList(items),
      stderr: '',
    };
  }

  if (action === 'search') {
    if (!subject) {
      return {
        exitCode: 3,
        stdout: '',
        stderr: 'icon search requires a keyword\n',
      };
    }

    const items = searchItems(index.items || [], subject, [
      'id',
      'name',
      'service',
      'meaning',
      'tags',
      'source_url',
    ]);
    const envelope = createEnvelope({
      command: 'icon search',
      manifest: baseManifest,
      data: { query: subject, items },
    });

    return {
      exitCode: 0,
      stdout: format === 'json' ? toJson(envelope) : renderIconList(items),
      stderr: '',
    };
  }

  if (action === 'show' || action === 'export' || action === 'download') {
    if (!subject) {
      return {
        exitCode: 3,
        stdout: '',
        stderr: `${action} requires an icon id\n`,
      };
    }

    let item;

    try {
      item = loadSectionItem(context.dataDir, 'icons', subject);
    } catch (error) {
      return {
        exitCode: 2,
        stdout: '',
        stderr: `icon ${subject} not found\n`,
      };
    }

    if (action === 'download') {
      const variant = pickVariant(item, options.variant);

      if (!variant) {
        return {
          exitCode: 3,
          stdout: '',
          stderr: `icon ${subject} has no downloadable variants\n`,
        };
      }

      const rootDir = path.resolve(context.dataDir, '..');
      const sourcePath = path.join(rootDir, variant.asset_path);
      const outPath = resolveOutputPath(context.cwd, options.out, variant.asset_path);

      try {
        fs.mkdirSync(path.dirname(outPath), { recursive: true });
        fs.copyFileSync(sourcePath, outPath);
      } catch (error) {
        return {
          exitCode: 1,
          stdout: '',
          stderr: `failed to write icon ${subject}: ${error.message}\n`,
        };
      }

      const download = {
        icon_id: item.id,
        variant: {
          id: variant.id,
          format: variant.format,
          style: variant.style,
          size: variant.size,
          download_url: variant.download_url,
        },
        written_to: outPath,
        bytes: fs.statSync(outPath).size,
      };

      const envelope = createEnvelope({
        command: 'icon download',
        manifest: item,
        data: { download },
      });

      return {
        exitCode: 0,
        stdout: format === 'json' ? toJson(envelope) : renderDownload(download),
        stderr: '',
      };
    }

    if (action === 'export') {
      const exportPath = resolveExportPath(context.cwd, options.out, `${item.id}.json`);
      const envelope = createEnvelope({
        command: 'icon export',
        manifest: item,
        data: { item },
      });

      if (exportPath) {
        try {
          fs.mkdirSync(path.dirname(exportPath), { recursive: true });
          fs.writeFileSync(exportPath, toJson(envelope), 'utf8');
        } catch (error) {
          return {
            exitCode: 1,
            stdout: '',
            stderr: `failed to write icon export ${subject}: ${error.message}\n`,
          };
        }

        const exported = createEnvelope({
          command: 'icon export',
          manifest: item,
          data: { item, written_to: exportPath },
        });

        return {
          exitCode: 0,
          stdout: format === 'json' ? toJson(exported) : toJson(exported),
          stderr: '',
        };
      }

      return {
        exitCode: 0,
        stdout: toJson(envelope),
        stderr: '',
      };
    }

    const envelope = createEnvelope({
      command: `icon ${action}`,
      manifest: item,
      data: { item },
    });

    return {
      exitCode: 0,
      stdout: format === 'json' ? toJson(envelope) : renderIconShow(item),
      stderr: '',
    };
  }

  return {
    exitCode: 1,
    stdout: '',
    stderr: `unknown icon command: ${action}\n`,
  };
}

module.exports = {
  runIcon,
};

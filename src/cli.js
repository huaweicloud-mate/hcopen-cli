const path = require('node:path');

const { parseArgs } = require('./lib/args');
const { renderHelp, renderGroupHelp, renderError } = require('./lib/render');
const { runRoadmap } = require('./commands/roadmap');
const { runIcon } = require('./commands/icon');
const { runTemplate } = require('./commands/template');

function main(argv, runtime = {}) {
  const { options, positionals } = parseArgs(argv);
  const cwd = runtime.cwd || process.cwd();
  const env = runtime.env || process.env;
  const packageDataDir = path.join(__dirname, '..', 'data');
  const dataDir = options.dataDir || env.HCOPEN_DATA_DIR || packageDataDir;

  if (options.help || positionals.length === 0) {
    return {
      exitCode: 0,
      stdout: renderHelp(),
      stderr: '',
    };
  }

  const [group, ...rest] = positionals;

  if (group === 'roadmap') {
    const result = runRoadmap(rest, options, { cwd, dataDir });
    if (result.help) {
      return {
        exitCode: 0,
        stdout: renderGroupHelp('roadmap'),
        stderr: '',
      };
    }
    return result;
  }

  if (group === 'icon') {
    const result = runIcon(rest, options, { cwd, dataDir });
    if (result.help) {
      return {
        exitCode: 0,
        stdout: renderGroupHelp('icon'),
        stderr: '',
      };
    }
    return result;
  }

  if (group === 'template') {
    const result = runTemplate(rest, options, { cwd, dataDir });
    if (result.help) {
      return {
        exitCode: 0,
        stdout: renderGroupHelp('template'),
        stderr: '',
      };
    }
    return result;
  }

  return {
    exitCode: 1,
    stdout: '',
    stderr: renderError(`unknown command: ${group}`),
  };
}

module.exports = {
  main,
};

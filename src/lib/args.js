function parseArgs(argv) {
  const options = {
    format: 'text',
    dataDir: undefined,
    out: undefined,
    variant: undefined,
    help: false,
    quiet: false,
  };

  const positionals = [];

  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];

    if (token === '--json') {
      options.format = 'json';
      continue;
    }

    if (token === '--help' || token === '-h') {
      options.help = true;
      continue;
    }

    if (token === '--quiet') {
      options.quiet = true;
      continue;
    }

    if (token === '--format') {
      options.format = argv[index + 1];
      index += 1;
      continue;
    }

    if (token.startsWith('--format=')) {
      options.format = token.slice('--format='.length);
      continue;
    }

    if (token === '--data-dir') {
      options.dataDir = argv[index + 1];
      index += 1;
      continue;
    }

    if (token.startsWith('--data-dir=')) {
      options.dataDir = token.slice('--data-dir='.length);
      continue;
    }

    if (token === '--out') {
      options.out = argv[index + 1];
      index += 1;
      continue;
    }

    if (token.startsWith('--out=')) {
      options.out = token.slice('--out='.length);
      continue;
    }

    if (token === '--variant') {
      options.variant = argv[index + 1];
      index += 1;
      continue;
    }

    if (token.startsWith('--variant=')) {
      options.variant = token.slice('--variant='.length);
      continue;
    }

    positionals.push(token);
  }

  if (options.format === 'json') {
    options.quiet = true;
  }

  return { options, positionals };
}

module.exports = {
  parseArgs,
};

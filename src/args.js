/**
 * @typedef {object} ParsedArgs
 * @property {'help' | 'version' | 'demo' | 'check' | 'usage'} command
 * @property {string} [dir]
 * @property {boolean} json
 * @property {string} [error]
 */

/**
 * @param {string[]} argv
 * @returns {ParsedArgs}
 */
export function parseArgs(argv) {
  const args = argv.slice(2);
  if (args.some((a) => a === '--help' || a === '-h')) {
    return { command: 'help', json: false };
  }
  if (args.some((a) => a === '--version' || a === '-v')) {
    return { command: 'version', json: false };
  }

  let json = false;
  let demo = false;
  /** @type {string[]} */
  const positionals = [];

  for (let i = 0; i < args.length; i += 1) {
    const a = args[i];
    if (a === '--json') {
      json = true;
      continue;
    }
    if (a === '--demo') {
      demo = true;
      continue;
    }
    if (a.startsWith('-') && a !== '-') {
      return { command: 'usage', json, error: `unknown option: ${a}` };
    }
    positionals.push(a);
  }

  if (demo) {
    if (positionals.length > 0) {
      return {
        command: 'usage',
        json,
        error: '--demo does not take a command or directory; run adstxtguard --demo',
      };
    }
    return { command: 'demo', json };
  }

  if (positionals[0] === 'check') {
    const rest = positionals.slice(1);
    if (rest.length > 1) {
      return { command: 'usage', json, error: 'too many arguments for check' };
    }
    return { command: 'check', dir: rest[0] || '.', json };
  }

  if (positionals.length === 0) {
    return {
      command: 'usage',
      json,
      error: 'missing command. Use adstxtguard check, adstxtguard --demo, or adstxtguard --help',
    };
  }

  return { command: 'usage', json, error: `unknown command: ${positionals[0]}` };
}

import { EXIT_FAIL, EXIT_OK } from './constants.js';

/**
 * @param {import('./check.js').Finding[]} findings
 * @returns {number}
 */
export function exitCodeForReport(findings) {
  if (findings.some((f) => f.severity === 'error')) return EXIT_FAIL;
  return EXIT_OK;
}

/**
 * @param {import('./check.js').CheckReport} report
 * @returns {string}
 */
export function formatHuman(report) {
  const lines = [];
  lines.push('adstxtguard check');
  lines.push(`Directory: ${report.dir}`);
  lines.push(
    `Scanned: ${report.scanned}  Skipped: ${report.skipped}  Parse errors: ${report.parseErrors}  Cross-check: ${report.crossCheckRan ? 'yes' : 'no'}`,
  );
  if (report.error) {
    lines.push(`Error: ${report.error}`);
  }
  lines.push('');
  if (!report.findings || report.findings.length === 0) {
    if (report.scanned === 0 && report.parseErrors === 0) {
      lines.push('No ads.txt, app-ads.txt, or sellers.json files found (scanned=0).');
    } else {
      lines.push('No findings.');
    }
  } else {
    for (const finding of report.findings) {
      const loc = finding.location ? ` ${finding.location}` : '';
      const label = finding.severity === 'warning' ? 'WARNING' : 'ERROR';
      const shown = finding.value ? ` (${finding.value})` : '';
      lines.push(`${label} ${finding.id} [${finding.path}]${loc}: ${finding.message}${shown}`);
    }
  }
  lines.push('');
  const errors = (report.findings || []).filter((f) => f.severity === 'error').length;
  const warnings = (report.findings || []).filter((f) => f.severity === 'warning').length;
  if (report.ok) {
    if (report.scanned === 0) {
      lines.push('Result: PASS (scanned=0)');
    } else if (warnings > 0) {
      lines.push(`Result: PASS (${warnings} warning${warnings === 1 ? '' : 's'})`);
    } else {
      lines.push('Result: PASS');
    }
  } else {
    const warnPart = warnings > 0 ? `, ${warnings} warning${warnings === 1 ? '' : 's'}` : '';
    lines.push(`Result: FAIL (${errors} error${errors === 1 ? '' : 's'}${warnPart})`);
  }
  return `${lines.join('\n')}\n`;
}

/**
 * @param {object} report
 * @returns {string}
 */
export function formatJson(report) {
  return `${JSON.stringify(report, null, 2)}\n`;
}

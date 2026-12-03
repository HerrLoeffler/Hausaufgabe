import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { getEnvironment } from './environments.mjs';
import { buildLegalPages } from './build-legal-pages.mjs';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const destination = process.argv[2];
const environment = getEnvironment(process.argv[3] || 'staging');
if (!destination || !path.isAbsolute(destination)) throw new Error('An absolute, empty build directory is required.');
const output = path.join(destination, 'public');
await fs.mkdir(output, { recursive: true });
if ((await fs.readdir(output)).length) throw new Error('Build directory must be empty.');
const config = await fs.readFile(path.join(root, environment.configFile), 'utf8');
if (!config.includes(`projectId: "${environment.projectId}"`) || !config.includes(`appEnvironment = "${environment.name}"`)) throw new Error('Firebase configuration contradicts the explicit release environment.');
const files = [
  'school-export-context.mjs','school-export-ui.mjs','school-work-export.mjs','school-class-export.mjs','school-export-check.html','school-export-check.mjs','school-export-check.css','wilma-export-review-state.mjs','assets/vendor/pdf-lib-1.17.1.min.js','assets/vendor/jszip-3.10.1.min.js','assets/vendor/fontkit-1.1.1.min.js','assets/fonts/NotoSans-Regular.ttf','assets/fonts/NotoSans-LICENSE.txt','assets/vendor/fontkit-LICENSE.txt','assets/vendor/pdf-lib-LICENSE.md','assets/vendor/jszip-LICENSE.markdown',
  'auth-brand-alignment.css', 'question-feedback-client.mjs', 'legal-content.de.json', 'legal-pages.css',
  'page-feedback-image.mjs', 'assets/vendor/html2canvas-1.4.1.min.js', 'assets/vendor/html2canvas-LICENSE.txt', 'feedback-image-view.mjs', 'visual-feedback-capture.mjs', 'review-image.mjs', 'review-capture.mjs', 'review-mode.mjs', 'review-store.mjs', 'review-mode.css', 'functions/lib/review-checks.json',
  'diagnostics.mjs', 'admin-log-tools.mjs', 'bug-ops.mjs', 'student-submit-confirm.mjs', 'practice-solution-publication.mjs', 'publish-review.mjs', 'publish-review-state.mjs', 'publish-review.css', 'secure-audio-publication.mjs', 'guest-tour-port.mjs', 'index.html', 'startup.js', 'staging-short-login.mjs', 'gradecrew-entry-flow.js', 'shared/math-display.mjs', 'shared/answer-completion.mjs', 'shared/i18n/i18n-core.mjs', 'shared/i18n/browser-runtime.mjs', 'shared/i18n/messages-de-DE.mjs', 'shared/i18n/messages-en-GB.mjs', 'shared/i18n/extensions-en-GB-crew.mjs', 'shared/i18n/assessment-locale.mjs', 'shared/i18n/assessment-locale-ui.mjs', 'shared/i18n/bootstrap.mjs', 'app.js', 'teacher-grading-summary.mjs', 'teacher-review-write.mjs', 'wilma-answer-review.mjs', 'wilma-auto-review.mjs', 'wilma-answer-review.css', 'wilma-decision-client.mjs', 'wilma-decision-state.mjs', 'wilma-review-client.mjs', 'wilma-review-source.mjs', 'wilma-review-context.mjs', 'wilma-task-contract.mjs', 'wilma-extended-contract.mjs', 'wilma-visual-contract.mjs', 'interface.js', 'styles.css', 'generated/gradecrew-design-tokens.css', 'generated/gradecrew-assets.js', 'design-system.css', 'gradecrew-brand.css', 'gradecrew-logo.css', 'crew-clay.css', 'workspace.css', 'gradecrew-dashboard-foundation.css', 'gradecrew-auth-startscreen.css', 'gradecrew-auth-startscreen-polish.css', 'gradecrew-tour.css', 'tutorial-choice-v1.css',
  'ai-json-tools.js', 'ai-client.js', 'quick-remy-bridge.js', 'auth-profile.js', 'ui-enhancements.js', 'visual-enhancements.js', 'mobile-viewport-polish.js', 'first-guide-responsive.js', 'crew-tour-responsive.js', 'first-guide-guard.js', 'crew-tour-hardening.js', 'crew-tour-gc22-polish.js', 'crew-tour-gc23-polish.js', 'crew-tour-gc24-polish.js', 'crew-tour-gc25-final-polish.js', 'crew-tour-gc26-story-polish.js', 'student-attempt-guard.js', 'remy-ai-help.js', 'crew-telemetry-client.mjs', 'crew-statistics-admin.mjs', 'admin-account-actions.mjs', 'admin-test-account-bootstrap.mjs', 'admin-test-account-controls.mjs', 'crew-assistant-ui.js', 'crew-assistant-core.js', 'crew-assistant-core.mjs', 'emmi-whole-test-revision.mjs', 'teacher-copy-polish.js', 'gradecrew-tour.js', 'gradecrew-tour-v7.js', 'gradecrew-tour-v8.js', 'tutorial-ordering-guard.js', 'gate-e-lab.js', 'assessment-receipt-check.mjs', 'gradecrew-brand.js',
  'layout-enhancements.js', 'variant-enhancements.js', 'tutorial-variant-fallback.js', 'admin-ai-access.js',
  'editor-drafts.js', 'ai-review-state.js', 'ordering-grading.mjs', 'secure-assessment-teacher-polish.js',
  'secure-student.html', 'secure-student-navigation.mjs', 'secure-student.js', 'secure-student.css', 'secure-assessment-client.js', 'secure-draft-persistence.js', 'secure-deadline-guard.js', 'secure-result-policy.js', 'secure-solution-release.js',
  'assets/vendor/qrcodejs-1.0.0.min.js', 'assets/vendor/qrcodejs-LICENSE.txt'
];
files.push(
  'shared/public-entry-shell.mjs', 'shared/public-entry-shell.css', 'generated/public-entry-shell.js',
  'tutorial-signins.mjs', 'dashboard-tutorial-entry.mjs',
  'gradecrew-workspace-upgrade.mjs',
  'gradecrew-workspace-upgrade.css',
  'gradecrew-hero-copy.mjs',
  'gradecrew-hero-demo.mjs',
  'gradecrew-hero-demo-flow.mjs',
  'gradecrew-hero-scene.css',
  'assets/gradecrew/crew-classroom-v3.webp', 'assets/gradecrew/crew-classroom-wide-v4.png',
  'assets/gradecrew/remy-test-creation-typewriter.png', 'assets/gradecrew/remy-test-input-microphone.png',
  'assets/gradecrew/cuddly-hedgehog.webp', 'assets/gradecrew/crew-dashboard-lineup-c-r-e-w-alpha.png',
  'assets/gradecrew/coco-help-phone.png', 'assets/gradecrew/remy-new-test-button.png',
  'assets/gradecrew/trash-bin-3d.png', 'assets/gradecrew/remy-new-test-tablet.png',
  'assets/gradecrew/remy-create-choice.png', 'assets/gradecrew/remy-microphone.png',
  'assets/gradecrew/emmi-colors.png', 'assets/gradecrew/wilma-grading.png',
  'assets/gradecrew/coco-login-heart-17.png',
  'assets/gradecrew/coco-footer-run-10.png', 'assets/gradecrew/remy-footer-run-10.png',
  'assets/gradecrew/emmi-footer-run-10.png', 'assets/gradecrew/wilma-footer-run-10.png',
  'assets/gradecrew/coco-footer-guide.png', 'assets/gradecrew/remy-footer-create.png',
  'assets/gradecrew/emmi-footer-improve.png', 'assets/gradecrew/wilma-footer-grade.png',
  'assets/gradecrew/coco-footer-letter-c-v5.png', 'assets/gradecrew/remy-footer-letter-r-v4.png',
  'assets/gradecrew/emmi-footer-letter-e-v2.png', 'assets/gradecrew/wilma-footer-letter-w-v2.png',
  'assets/gradecrew/coco-footer-glance-v4.png', 'assets/gradecrew/emmi-footer-glance.png',
  'assets/gradecrew/wilma-footer-glance.png', 'assets/gradecrew/wilma-worksheet-flying.png'
);
for (const name of await fs.readdir(path.join(root, 'assets/gradecrew'))) {
  if (name.endsWith('.svg')) files.push(`assets/gradecrew/${name}`);
}
for (const name of files) {
  const target = path.join(output, name);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.copyFile(path.join(root, name), target);
}
// The public homepage is isolated from the existing teacher/student application.
async function homepageFiles(dir, prefix = 'homepage') {
  const result = [];
  for (const entry of await fs.readdir(dir, {withFileTypes:true})) {
    const name = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) result.push(...await homepageFiles(path.join(dir, entry.name), name));
    else if (!entry.name.includes('.test.') && /\.(html|css|js|mjs|png|svg|mp3|wav)$/.test(entry.name)) result.push(name);
  }
  return result;
}
for (const name of await homepageFiles(path.join(root, 'homepage'))) {
  await fs.mkdir(path.dirname(path.join(output, name)), {recursive:true});
  await fs.copyFile(path.join(root, name), path.join(output, name));
  files.push(name);
}
const originalIndex = await fs.readFile(path.join(output, 'index.html'), 'utf8');
await fs.writeFile(path.join(output, 'workspace.html'), originalIndex);
files.push('workspace.html');
const appVersion = originalIndex.match(/name="app-version" content="([^"]+)"/)[1];
const homepage = await fs.readFile(path.join(output, 'homepage/index.html'), 'utf8');
await fs.writeFile(path.join(output, 'index.html'), homepage.replace('</head>', `<meta name="app-version" content="${appVersion}"></head>`));
files.push(...await buildLegalPages(root, output));
await fs.writeFile(path.join(output, 'firebase-config.js'), config);
files.push('firebase-config.js');
for (const name of files.filter(name => /\.(js|mjs|html|css)$/.test(name))) {
  const content = await fs.readFile(path.join(output, name), 'utf8');
  const references = [
    ...content.matchAll(/["'](\.\.?\/[^"'`\s]+\.(?:js|mjs)(?:\?[^"']*)?)["']/g),
    ...content.matchAll(/(?:src|href)=["']([^"']+\.(?:js|mjs|css|svg|png|webp)(?:\?[^"']*)?)["']/g),
    ...content.matchAll(/url\(["']?([^\s)'"`]+\.(?:svg|png|webp))["']?\)/g)
  ];
  for (const [, reference] of references) {
    if (/^https?:/.test(reference) || reference.includes('${')) continue;
    const normalized = reference.split(/[?#]/)[0];
    const target = normalized.startsWith('/') ? path.join(output, normalized.slice(1)) : path.resolve(path.dirname(path.join(output, name)), normalized);
    if (!target.startsWith(output + path.sep)) throw new Error(`Reference outside build: ${reference}`);
    await fs.access(target).catch(() => { throw new Error(`Missing asset in ${name}: ${reference}`); });
  }
}
const hashes = {};
for (const name of files.sort()) hashes[name] = createHash('sha256').update(await fs.readFile(path.join(output, name))).digest('hex');
const html = await fs.readFile(path.join(output, 'index.html'), 'utf8');
const version = html.match(/name="app-version" content="([^"]+)"/)[1];
const app = await fs.readFile(path.join(output, 'app.js'), 'utf8');
if (!app.includes(`APP_VERSION = "${version}"`)) throw new Error('App and HTML versions differ.');
const release = { project: environment.projectId, environment: environment.name, version, commit: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim(), files: hashes };
await fs.writeFile(path.join(output, 'release.json'), JSON.stringify(release, null, 2) + '\n');
await fs.writeFile(path.join(destination, 'firebase.json'), JSON.stringify({ hosting: {
  site: environment.projectId, public: 'public', ignore: ['**/.*'],
  headers: [{ source: '**', headers: [{ key: 'Cache-Control', value: 'no-cache' }] }]
} }, null, 2) + '\n');
console.log(`${environment.name} build verified: ${version}, ${files.length} files, ${environment.projectId}.`);

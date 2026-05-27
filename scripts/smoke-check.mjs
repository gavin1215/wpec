// WPEC Local Smoke Check — no network, no AI, no real API key
import { existsSync, readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

let passed = 0;
let failed = 0;

function check(label, fn) {
  try {
    fn();
    passed++;
  } catch (e) {
    console.log(`  FAIL ${label}: ${e.message}`);
    failed++;
  }
}

console.log('WPEC Local Smoke Check\n');

// 1. Core files
check('package.json', () => { if (!existsSync(resolve(root, 'package.json'))) throw new Error('missing'); });
check('README.md', () => { if (!existsSync(resolve(root, '..', 'README.md'))) throw new Error('missing'); });
check('.env.example', () => { if (!existsSync(resolve(root, '.env.example'))) throw new Error('missing'); });

// 2. Docs
check('docs/HANDOFF.md', () => { if (!existsSync(resolve(root, '..', 'docs', 'HANDOFF.md'))) throw new Error('missing'); });
check('docs/PROJECT_BLUEPRINT.md', () => { if (!existsSync(resolve(root, '..', 'docs', 'PROJECT_BLUEPRINT.md'))) throw new Error('missing'); });

// 3. Server
check('server/aiClient.ts', () => { if (!existsSync(resolve(root, 'server', 'aiClient.ts'))) throw new Error('missing'); });

// 4. Core views
const views = ['Dashboard', 'ConversationPractice', 'FeedbackPanel', 'TrainingSummary', 'PhraseLibrary', 'TrainingHistory'];
views.forEach((v) => {
  check(`src/views/${v}.tsx`, () => { if (!existsSync(resolve(root, 'src', 'views', `${v}.tsx`))) throw new Error('missing'); });
});

// 5. AI service
check('src/services/ai/aiService.ts', () => { if (!existsSync(resolve(root, 'src', 'services', 'ai', 'aiService.ts'))) throw new Error('missing'); });

// 6. .env.example contains required vars
check('.env.example has AI vars', () => {
  const content = readFileSync(resolve(root, '.env.example'), 'utf-8');
  const required = ['AI_PROVIDER', 'AI_API_KEY', 'AI_BASE_URL', 'AI_MODEL', 'AI_AUTH_HEADER'];
  required.forEach((v) => { if (!content.includes(v)) throw new Error(`missing ${v}`); });
});

// 7. README has launch instructions
check('README has start instructions', () => {
  const content = readFileSync(resolve(root, '..', 'README.md'), 'utf-8');
  if (!content.includes('npm run dev') && !content.includes('npm install')) throw new Error('missing launch docs');
});

// 8. Data files exist
const dataFiles = ['scenarios.json', 'customer-roles.json', 'phrases.json', 'vocabulary.json'];
dataFiles.forEach((f) => {
  check(`src/data/${f}`, () => { if (!existsSync(resolve(root, 'src', 'data', f))) throw new Error('missing'); });
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);

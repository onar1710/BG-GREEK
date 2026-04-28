import fs from 'node:fs';
import path from 'node:path';

function loadEnvFromFileIfPresent() {
  const candidates = ['.env', '.ENV'];
  for (const filename of candidates) {
    const envPath = path.join(process.cwd(), filename);
    if (!fs.existsSync(envPath)) continue;
    try {
      const content = fs.readFileSync(envPath, 'utf8');
      for (const rawLine of content.split(/\r?\n/)) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;
        const withoutExport = line.startsWith('export ') ? line.slice('export '.length).trim() : line;
        const eqIndex = withoutExport.indexOf('=');
        if (eqIndex === -1) continue;
        const key = withoutExport.slice(0, eqIndex).trim();
        let value = withoutExport.slice(eqIndex + 1).trim();
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
          value = value.slice(1, -1);
        }
        if (key && !(key in process.env)) process.env[key] = value;
      }
      return;
    } catch {
      return;
    }
  }
}

loadEnvFromFileIfPresent();

const token = process.env.REPLICATE_API_TOKEN;
if (!token) {
  console.error('Error: REPLICATE_API_TOKEN no está configurado (usa .env o variable de entorno).');
  process.exit(1);
}

const MODEL = 'black-forest-labs/flux-schnell';
const OUTPUT_DIR = path.resolve(process.cwd(), 'public', 'images');

const SOURCE_DIR = path.resolve(process.cwd(), 'src', 'pages', 'greek-recipes');
const CONTENT_ARTICLES_DIR = path.resolve(process.cwd(), 'src', 'content', 'articles');

const PROMPTS_BY_FILEBASE = {
  'chicken-souvlaki-recipe':
    'Realistic food photography, Greek chicken souvlaki skewers with grill marks on a wooden board, lemon wedges, oregano, tzatziki bowl, tomatoes and red onion on the side, outdoor grill or bright kitchen background, natural light, shallow depth of field, 16:9',
  'greek-vegetarian-pastitsio':
    'Realistic food photography, Greek vegetarian pastitsio in a ceramic baking dish on a rustic wooden kitchen table, golden bechamel top slightly browned, steam rising, oregano and nutmeg, Mediterranean kitchen background, soft natural window light, shallow depth of field, 16:9',
  'greek-pastitsio-recipe':
    'Realistic food photography, classic Greek pastitsio slice served on a plate, layers of pasta and rich meat sauce with thick golden bechamel top, parsley garnish, rustic Mediterranean kitchen background, soft natural window light, shallow depth of field, 16:9',
  'greek-vegan-dolmades':
    'Realistic food photography, Greek vegan dolmades (stuffed grape leaves) plated with lemon wedges and fresh dill, olive oil glistening, small bowl of lemon-garlic sauce, white marble countertop, bright natural light, 16:9',
  'greek-vegetarian-stuffed-peppers':
    'Realistic food photography, Greek vegetarian gemista stuffed peppers and tomatoes in a baking tray, rice and herbs filling visible, olive oil sheen, roasted edges, Mediterranean herbs scattered, warm home kitchen lighting, 16:9',
  'greek-vegetable-dishes':
    'Realistic food photography, Greek briam roasted Mediterranean vegetables in a large enamel roasting pan, zucchini eggplant potatoes tomatoes layered, caramelized edges, olive oil and oregano, rustic kitchen scene, 16:9',
  'greek-yogurt-recipes':
    'Realistic food photography, bowl of thick Greek yogurt with honey drizzle and walnuts, side of fresh berries, wooden spoon, linen napkin, bright airy kitchen, soft natural light, 16:9',
  'greek-gyro-recipe':
    'Realistic food photography, Greek gyro pita wrap cut in half, juicy sliced meat, tzatziki, tomatoes, red onion, fries inside, parchment paper wrap, street food style, natural daylight, 16:9',
  'greek-souvlaki-pita':
    'Realistic food photography, Greek chicken souvlaki in warm pita with tzatziki, tomatoes, red onion and oregano, grill marks visible, rustic wooden board, bright natural light, 16:9',
  'greek-pita-bread-recipe':
    'Realistic food photography, stack of warm homemade Greek pita breads on a linen cloth, slight char bubbles, olive oil and oregano on the side, wooden table, soft window light, 16:9',
  'greek-pita-sandwiches':
    'Realistic food photography, assortment of Greek pita sandwiches on a table, different fillings (gyro, souvlaki, falafel-style), bowls of tzatziki and chopped salad, Mediterranean colors, natural daylight, 16:9',
  'greek-vegan-moussaka':
    'Realistic food photography, Greek vegan moussaka in a baking dish, layers of eggplant and potatoes with lentil tomato ragù, creamy vegan béchamel top browned, fresh herbs, rustic kitchen background, 16:9',
  'greek-moussaka-recipe':
    'Realistic food photography, classic Greek moussaka slice on a plate, layered eggplant and meat sauce with thick béchamel, lightly browned top, parsley garnish, warm Mediterranean kitchen lighting, 16:9',
  'greek-spanakopita-recipe':
    'Realistic food photography, spanakopita (Greek spinach feta pie) with flaky golden phyllo layers, cut pieces on a wooden board, crumbs and herbs, bright natural light, 16:9',
  'greek-legume-recipes':
    'Realistic food photography, Greek lentil soup (fakes) in a bowl with olive oil drizzle and red wine vinegar, crusty bread on the side, rustic table, steam rising, soft natural window light, 16:9',
  'greek-salmon-recipes':
    'Realistic food photography, Greek-style salmon fillet with lemon, olive oil and oregano, served with Greek salad and roasted potatoes, bright natural light, 16:9',
  'greek-sheet-pan-dinners':
    'Realistic food photography, Greek sheet pan dinner on a baking tray: chicken pieces, potatoes, cherry tomatoes, olives, red onion, oregano and lemon wedges, golden roasted edges, overhead angle, 16:9',
  '30-minute-greek-meals':
    'Realistic food photography, quick Greek meal spread on a kitchen counter: Greek salad bowl, pita, tzatziki, grilled chicken, lemon wedges, minimal prep vibe, bright natural light, 16:9',
  'greek-recipes-beginners':
    'Realistic food photography, beginner Greek cooking essentials on a countertop: olive oil, lemons, garlic, oregano, feta, olives, tomatoes, pita bread, simple clean composition, bright natural light, 16:9',
  'quick-greek-dinner-ideas':
    'Realistic food photography, easy weeknight Greek dinner on the table: grilled protein, Greek salad, pita, tzatziki, lemon, cozy home setting, warm but natural lighting, 16:9',
  'healthy-greek-recipes':
    'Realistic food photography, healthy Greek bowl with grilled chicken, cucumber tomato salad, olives, feta, quinoa or rice, lemon and olive oil dressing, clean bright background, 16:9',
  'greek-pita-recipes':
    'Realistic food photography, Greek pita and bread assortment, homemade pitas, flatbreads, small bowls of tzatziki and olive oil, Mediterranean table styling, natural light, 16:9',
  'greek-vegetarian-recipes':
    'Realistic food photography, Greek vegetarian mezze spread: roasted vegetables, dolmades, Greek salad, hummus-style dip, pita, olives, colorful Mediterranean table, bright natural light, 16:9',
  'authentic-greek-recipes':
    'Realistic food photography, authentic Greek mezze table: olives, feta, tomatoes, cucumbers, grilled meats, lemon, olive oil, rustic tavern style, warm natural light, 16:9',
  'easy-greek-recipes':
    'Realistic food photography, easy Greek dinner ideas on a table: Greek salad, pita, tzatziki, roasted chicken, simple weeknight styling, bright natural light, 16:9',
  'greek-chicken-recipes':
    'Realistic food photography, assortment of Greek chicken dishes: souvlaki skewers, lemon potatoes, tzatziki, pita, Greek salad, Mediterranean table spread, natural light, 16:9',
  'ancient-greek-recipes':
    'Realistic food photography, ancient Greek inspired food still life: rustic bread, olives, figs, honey, clay amphora and ceramic bowls on a stone table, warm natural light, 16:9',
};

function titleFromFileBase(fileBase) {
  return fileBase
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (m) => m.toUpperCase());
}

function buildFallbackPrompt(fileBase, kind) {
  const title = titleFromFileBase(fileBase);
  const lower = fileBase.toLowerCase();
  if (kind === 'diet') {
    if (lower.includes('keto')) {
      return 'Realistic editorial photography, ketogenic diet concept: avocado, eggs, salmon, olive oil, nuts on a clean white surface, minimal styling, natural light, shallow depth of field, 16:9';
    }
    if (lower.includes('paleo')) {
      return 'Realistic editorial photography, paleo diet concept: grass-fed meat, sweet potato, mixed vegetables, nuts and berries on a rustic wooden board, natural light, shallow depth of field, 16:9';
    }
    if (lower.includes('vegan')) {
      return 'Realistic editorial photography, vegan diet concept: colorful plant-based bowl with chickpeas, quinoa, leafy greens, tomatoes, avocado, seeds, bright clean background, natural light, shallow depth of field, 16:9';
    }
    if (lower.includes('anti-inflammatory')) {
      return 'Realistic editorial photography, anti-inflammatory diet concept: salmon, olive oil, turmeric, ginger, berries, leafy greens, walnuts on a clean surface, natural light, shallow depth of field, 16:9';
    }
    if (lower.includes('carnivore')) {
      return 'Realistic editorial photography, carnivore diet concept: ribeye steak, eggs, butter, salt on a dark stone board, moody natural light, shallow depth of field, 16:9';
    }
    return `Realistic editorial photography, ${title} nutrition concept, fresh whole foods on a clean minimal background, natural light, shallow depth of field, 16:9`;
  }
  if (kind === 'fitness') {
    if (lower.includes('kegel')) {
      return 'Realistic editorial photography, wellness and pelvic floor training concept: person in comfortable athletic wear doing gentle yoga on a mat, calm home setting, natural light, shallow depth of field, 16:9';
    }
    if (lower.includes('triceps')) {
      return 'Realistic editorial photography, triceps workout concept: athlete doing triceps dips or cable pushdowns in a gym, focused expression, clean composition, natural light, shallow depth of field, 16:9';
    }
    if (lower.includes('crossword') || lower.includes('aptitude') || lower.includes('test')) {
      return 'Realistic editorial photography, problem-solving and testing concept: pencil, notebook, clean desk, minimal study setup, natural light, shallow depth of field, 16:9';
    }
    return `Realistic editorial photography, ${title} fitness concept, modern gym or home workout setting, natural light, shallow depth of field, 16:9`;
  }
  if (kind === 'recipes') {
    return `Realistic food photography, ${title}, plated dish on a wooden table, appetizing styling, natural light, shallow depth of field, 16:9`;
  }
  if (lower.includes('recipes')) {
    return `Realistic food photography, Greek ${title} collection concept on a table, multiple small dishes and ingredients, Mediterranean colors, bright natural light, shallow depth of field, 16:9`;
  }
  if (lower.includes('ideas') || lower.includes('meals') || lower.includes('dinners')) {
    return `Realistic food photography, Greek ${title} concept, weeknight table with simple Mediterranean dishes, clean styling, natural light, 16:9`;
  }
  return `Realistic food photography, Greek ${title}, Mediterranean kitchen background, soft natural window light, shallow depth of field, 16:9`;
}

function getPromptForFileBase(fileBase, kind) {
  return PROMPTS_BY_FILEBASE[fileBase] ?? buildFallbackPrompt(fileBase, kind);
}

function collectImageFileBasesFromGreekRecipesPages() {
  const results = new Set();
  if (!fs.existsSync(SOURCE_DIR)) return [];
  const entries = fs.readdirSync(SOURCE_DIR, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!entry.name.toLowerCase().endsWith('.astro')) continue;
    const fullPath = path.join(SOURCE_DIR, entry.name);
    const content = fs.readFileSync(fullPath, 'utf8');
    const regex = /\/images\/([a-z0-9-]+)\.(png|jpg|jpeg|webp)/gi;
    for (const match of content.matchAll(regex)) {
      const base = match[1];
      if (base) results.add(base);
    }
  }
  return [...results];
}

function walkFiles(rootDir) {
  const results = [];
  if (!fs.existsSync(rootDir)) return results;
  const stack = [rootDir];
  while (stack.length) {
    const current = stack.pop();
    const entries = fs.readdirSync(current, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(current, entry.name);
      if (entry.isDirectory()) {
        stack.push(fullPath);
        continue;
      }
      if (!entry.isFile()) continue;
      results.push(fullPath);
    }
  }
  return results;
}

function kindFromContentFilePath(filePath) {
  const rel = path.relative(CONTENT_ARTICLES_DIR, filePath);
  const parts = rel.split(path.sep).filter(Boolean);
  const top = (parts[0] ?? '').toLowerCase();
  if (top === 'diet') return 'diet';
  if (top === 'fitness') return 'fitness';
  if (top === 'recipes') return 'recipes';
  return 'content';
}

function collectImageFileBasesFromContentArticles() {
  const map = new Map();
  for (const filePath of walkFiles(CONTENT_ARTICLES_DIR)) {
    const lower = filePath.toLowerCase();
    if (!(lower.endsWith('.md') || lower.endsWith('.mdx'))) continue;
    const content = fs.readFileSync(filePath, 'utf8');
    const kind = kindFromContentFilePath(filePath);
    const regex = /\/images\/([a-z0-9-]+)\.(png|jpg|jpeg|webp)/gi;
    for (const match of content.matchAll(regex)) {
      const base = match[1];
      if (!base) continue;
      if (!map.has(base)) map.set(base, kind);
    }
  }
  return map;
}

const fileBaseKindMap = new Map();
for (const fileBase of collectImageFileBasesFromGreekRecipesPages()) fileBaseKindMap.set(fileBase, 'greek');
for (const [fileBase, kind] of collectImageFileBasesFromContentArticles()) {
  if (!fileBaseKindMap.has(fileBase)) fileBaseKindMap.set(fileBase, kind);
}

const items = [...fileBaseKindMap.entries()].map(([fileBase, kind]) => ({
  fileBase,
  prompt: getPromptForFileBase(fileBase, kind),
}));

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let cachedModelVersionId;

async function getLatestModelVersionId(model) {
  if (cachedModelVersionId) return cachedModelVersionId;
  const [owner, name] = model.split('/');
  if (!owner || !name) throw new Error(`Invalid model id: ${model}`);

  const res = await fetch(`https://api.replicate.com/v1/models/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`, {
    headers: {
      Authorization: `Token ${token}`,
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Replicate model lookup failed: ${res.status} ${res.statusText}${text ? ` - ${text}` : ''}`);
  }

  const json = await res.json();
  const versionId = json?.latest_version?.id;
  if (!versionId) throw new Error('Could not resolve latest_version.id for model');
  cachedModelVersionId = versionId;
  return versionId;
}

async function replicateCreatePrediction({ prompt }) {
  const version = await getLatestModelVersionId(MODEL);
  for (let attempt = 0; attempt < 8; attempt++) {
    const res = await fetch('https://api.replicate.com/v1/predictions', {
      method: 'POST',
      headers: {
        Authorization: `Token ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        version,
        input: {
          prompt,
          num_outputs: 1,
          aspect_ratio: '16:9',
          output_format: 'png',
          output_quality: 100,
        },
      }),
    });

    if (res.status === 429) {
      let retryAfterSeconds = 10;
      const headerRetry = res.headers.get('retry-after');
      if (headerRetry && Number.isFinite(Number(headerRetry))) retryAfterSeconds = Number(headerRetry);
      try {
        const body = await res.json();
        if (Number.isFinite(Number(body?.retry_after))) retryAfterSeconds = Number(body.retry_after);
      } catch {
        // ignore
      }
      await sleep((retryAfterSeconds + 1) * 1000);
      continue;
    }

    if (!res.ok) {
      const text = await res.text().catch(() => '');
      throw new Error(
        `Replicate create prediction failed: ${res.status} ${res.statusText}${text ? ` - ${text}` : ''}`
      );
    }

    return res.json();
  }

  throw new Error('Replicate create prediction failed: exceeded retries');
}

async function replicateGetPrediction(id) {
  const res = await fetch(`https://api.replicate.com/v1/predictions/${encodeURIComponent(id)}`, {
    headers: {
      Authorization: `Token ${token}`,
    },
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Replicate get prediction failed: ${res.status} ${res.statusText}${text ? ` - ${text}` : ''}`);
  }

  return res.json();
}

async function waitForPrediction(id) {
  let delayMs = 1200;
  for (let i = 0; i < 120; i++) {
    const pred = await replicateGetPrediction(id);
    if (pred.status === 'succeeded') return pred;
    if (pred.status === 'failed' || pred.status === 'canceled') {
      const detail = pred?.error ? ` - ${pred.error}` : '';
      throw new Error(`Prediction ${pred.status}${detail}`);
    }
    await sleep(delayMs);
    delayMs = Math.min(Math.round(delayMs * 1.25), 4000);
  }
  throw new Error('Prediction timeout');
}

async function downloadToFile(url, outPath) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed: ${res.status} ${res.statusText}`);
  const arrayBuffer = await res.arrayBuffer();
  fs.writeFileSync(outPath, Buffer.from(arrayBuffer));
}

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

for (const item of items) {
  const outPath = path.join(OUTPUT_DIR, `${item.fileBase}.png`);
  if (fs.existsSync(outPath)) {
    console.log(`SKIP: ${path.relative(process.cwd(), outPath)}`);
    continue;
  }
  console.log(`Generando: ${item.fileBase}.png`);
  const created = await replicateCreatePrediction({ prompt: item.prompt });
  const predictionId = created?.id;
  if (!predictionId) throw new Error('Replicate did not return a prediction id');
  const done = await waitForPrediction(predictionId);
  const output = done?.output;
  const imageUrl = Array.isArray(output) ? output[0] : output;
  if (!imageUrl) throw new Error('Replicate did not return an image URL');
  await downloadToFile(imageUrl, outPath);
  console.log(`OK: ${path.relative(process.cwd(), outPath)}`);
  await sleep(9000);
}

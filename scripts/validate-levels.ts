import { readFileSync } from 'node:fs';
import { getLevel, levelIds } from '../src/levels/registry';
import { validateLevel } from '../src/levels/validation';

let failed = false;
for (const id of levelIds()) {
  const level = getLevel(id);
  const errors = validateLevel(level.json);
  if (errors.length) {
    failed = true;
    console.error(`Level ${id} failed validation:`);
    for (const error of errors) console.error(`  - ${error}`);
  } else {
    console.info(`Level ${id}: OK (${level.surfaces.length} surfaces, ${level.gems.length} gems)`);
  }
}
const raw = JSON.parse(readFileSync('src/levels/frostfall-coast/level.json', 'utf8'));
const rawErrors = validateLevel(raw);
if (rawErrors.length) {
  failed = true;
  console.error('Committed level.json failed validation:');
  for (const error of rawErrors) console.error(`  - ${error}`);
}
if (failed) process.exit(1);
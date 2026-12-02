import { writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = dirname(fileURLToPath(import.meta.url));
const path = process.env.STUDYSWAP_STORE || join(root, 'data', 'store.json');
const sessions = [
  { id: 'S1', title: 'Algebra', projectDay: 8, time: '16:00', capacity: 3 },
  { id: 'S2', title: 'Resume review', projectDay: 9, time: '17:00', capacity: 2 },
  { id: 'S3', title: 'Python', projectDay: 10, time: '16:00', capacity: 4 }
];
mkdirSync(dirname(path), { recursive: true });
writeFileSync(`${path}.tmp`, `${JSON.stringify({ sessions, bookings: [] }, null, 2)}\n`, { mode: 0o600 });
renameSync(`${path}.tmp`, path);
console.log(`StudySwap reset complete: ${path}`);

// From the repository root run node server/node_modules/tsx/dist/cli.mjs scripts/refresh-sample-audit.ts
import { writeFileSync } from 'node:fs';
import { analyseATS } from '../server/src/engine/ats';
import { getSampleCv } from '../web/src/data/sampleCv';

const result = analyseATS(getSampleCv());
if (!result.audit) throw new Error('The sample CV audit failed');
writeFileSync('web/src/data/sampleAudit.json', JSON.stringify(result, null, 2) + '\n');

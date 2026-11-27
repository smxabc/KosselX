import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {exportInvoices} from './export.ts';

const sample=[{number:'INV,"Q4"',date:'2026-11-27',total:'42.50',currency:'EUR'}];
const expected='"number","date","total","currency"\r\n"INV,""Q4""","2026-11-27","42.50","EUR"\r\n';
assert.equal(exportInvoices(sample),expected);
assert.equal(exportInvoices([]),'"number","date","total","currency"\r\n');
const digest=(name:string)=>createHash('sha256').update(readFileSync(new URL(name,import.meta.url))).digest('hex');
console.log(JSON.stringify({
  productId:'ledgerleaf',productVersion:'0.1.0',capability:'data-export',kind:'developer-functional',
  origin:'KosselX fictional catalog fixture author',status:'PASS',timestamp:new Date().toISOString(),
  runtime:process.version,sourceSha256:digest('./export.ts'),checkSha256:digest('./check.ts'),
  command:'node --experimental-strip-types examples/demo-products/ledgerleaf/check.ts',
  checks:['Four-column CSV export preserves literal quotes and commas in a synthetic invoice number.','An empty list produces the header.'],
  limitations:['Only the isolated authored CSV export fixture was executed.','The desktop application, PDF invoicing, spreadsheet formula handling and production deployment were not tested.']
},null,2));

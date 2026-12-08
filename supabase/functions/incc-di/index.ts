import * as XLSX from 'npm:xlsx@0.18.5';
import { createInccDiHandler } from './handler.ts';

Deno.serve(createInccDiHandler({ readWorkbook: bytes => {
  const workbook = XLSX.read(bytes, { type: 'array', cellDates: true });
  return XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[workbook.SheetNames[0]], { header: 1, defval: null });
} }));

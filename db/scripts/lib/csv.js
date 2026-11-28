// 공유 스프레드시트에서 내려받은 CSV 읽기·쓰기. 여러 값은 "|"로 구분한다(db/AGENTS.md 8절).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';

export const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'data');

export const COLUMNS = {
  places: [
    'id',
    'name',
    'region',
    'summary',
    'ages',
    'purposes',
    'companions',
    'fee',
    'hours',
    'priceDate',
    'restaurantIds',
    'stayIds',
  ],
  restaurants: ['id', 'name', 'menu', 'priceMin', 'priceMax'],
  stays: ['id', 'name', 'type', 'priceMin', 'priceMax'],
};
// 직접 입력(manual-*) 행에만 쓰는 추가 열
export const MANUAL_COLUMNS = ['address', 'lat', 'lng', 'tel', 'image', 'description'];

export function readCsv(path) {
  if (!existsSync(path)) return null;
  return parse(readFileSync(path, 'utf8'), {
    columns: true,
    bom: true,
    skip_empty_lines: true,
    trim: true,
  });
}

// 엑셀에서도 한글이 깨지지 않게 BOM을 붙인다
export function writeCsv(path, rows, columns) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, stringify(rows, { header: true, columns, bom: true }));
}

export const splitList = (value) =>
  String(value ?? '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

export const joinList = (list) => (list ?? []).join('|');

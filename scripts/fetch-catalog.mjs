// Забирает товары из рабочего приложения Apps Script и обновляет data/catalog.json.
// Запускается по расписанию в GitHub Actions, поэтому браузерные ограничения (CORS/JSONP) не мешают.
import fs from 'node:fs';

const BASE = process.env.CATALOG_SOURCE || 'https://script.google.com/macros/s/AKfycbyEOnX6teO0pN5tFeYYrJVYWC5YfQT_9b9zUGJsgjShze-M9akoXAy9dS4Q2JHrkFSP/exec';
const OUT = 'data/catalog.json';
const WAREHOUSES = { bl: 'bl', vl: 'vl' };

async function loadWarehouse(wh) {
  const url = `${BASE}?api=products&w=${wh}&cb=cb&r=${Date.now()}`;
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw new Error(`HTTP ${res.status} для склада ${wh}`);
  const text = await res.text();
  const json = JSON.parse(text.replace(/^cb\(/, '').replace(/\)$/, ''));
  if (!json || !Array.isArray(json.products)) throw new Error(`неожиданный ответ для ${wh}`);
  return json.products;
}

const result = { updatedAt: new Date().toISOString() };
for (const wh of Object.keys(WAREHOUSES)) {
  result[wh] = await loadWarehouse(wh);
  console.log(`${wh}: ${result[wh].length} позиций`);
}

fs.mkdirSync('data', { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(result), 'utf8');
console.log(`записано ${OUT}: ${Math.round(fs.statSync(OUT).size / 1024)} КБ`);

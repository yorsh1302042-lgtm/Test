const fs = require('fs');
const path = require('path');

const esPath = path.join(__dirname, '..', 'i18n', 'es.json');
const enPath = path.join(__dirname, '..', 'i18n', 'en.json');

function loadJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function saveJson(p, obj) {
  fs.writeFileSync(p, JSON.stringify(obj, null, 2) + '\n', 'utf8');
}

function flatten(obj, prefix = '') {
  return Object.keys(obj).reduce((acc, key) => {
    const val = obj[key];
    const newKey = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      Object.assign(acc, flatten(val, newKey));
    } else {
      acc[newKey] = val;
    }
    return acc;
  }, {});
}

function unflatten(flat) {
  const result = {};
  Object.keys(flat).forEach(k => {
    const parts = k.split('.');
    let cur = result;
    parts.forEach((p, idx) => {
      if (idx === parts.length - 1) {
        cur[p] = flat[k];
      } else {
        cur[p] = cur[p] || {};
        cur = cur[p];
      }
    });
  });
  return result;
}

function sync() {
  const es = loadJson(esPath);
  const en = loadJson(enPath);

  const flatEs = flatten(es);
  const flatEn = flatten(en);

  let added = 0;
  Object.keys(flatEs).forEach(k => {
    if (!(k in flatEn)) {
      flatEn[k] = flatEs[k];
      added++;
    }
  });

  if (added > 0) {
    const merged = unflatten(flatEn);
    saveJson(enPath, merged);
    console.log(`Added ${added} keys to en.json from es.json`);
  } else {
    console.log('No keys to add; en.json already has all keys from es.json');
  }
}

sync();

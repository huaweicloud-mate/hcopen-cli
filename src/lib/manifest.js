const fs = require('node:fs');
const path = require('node:path');

function loadJson(filePath) {
  const text = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(text);
}

function loadSectionIndex(dataDir, section) {
  return loadJson(path.join(dataDir, section, 'index.json'));
}

function loadSectionItem(dataDir, section, id) {
  return loadJson(path.join(dataDir, section, `${id}.json`));
}

function searchableText(value) {
  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  if (Array.isArray(value)) {
    return value.map(searchableText).join(' ');
  }

  if (typeof value === 'object') {
    return Object.values(value).map(searchableText).join(' ');
  }

  return '';
}

function getValueByPath(object, pathExpression) {
  return pathExpression.split('.').reduce((current, key) => {
    if (current === null || current === undefined) {
      return undefined;
    }

    return current[key];
  }, object);
}

function searchItems(items, query, fields) {
  const needle = String(query || '').trim().toLowerCase();

  if (!needle) {
    return [];
  }

  const selectedFields = Array.isArray(fields) && fields.length > 0 ? fields : null;

  return items.filter((item) => {
    const haystack = selectedFields
      ? selectedFields.map((field) => searchableText(getValueByPath(item, field))).join(' ')
      : searchableText(item);

    return haystack.toLowerCase().includes(needle);
  });
}

module.exports = {
  loadJson,
  loadSectionIndex,
  loadSectionItem,
  getValueByPath,
  searchItems,
  searchableText,
};

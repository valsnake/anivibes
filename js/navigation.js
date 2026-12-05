function readFiltersFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const filters = {};
  for (const key of filterKeys) {
    const value = params.get(key) || '';
    filters[key] = animeList.some((anime) => anime.filters[key].includes(value))
      ? value
      : '';
  }
  filters.q = params.get('q') || '';
  const view = params.get('list');
  filters.list = view === 'saved' || view === 'watched' ? view : '';
  const sort = params.get('sort') || '';
  filters.sort = Object.hasOwn(sortOptions, sort) ? sort : '';
  return filters;
}

function createPageUrl(page, filters, extra = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, ...extra })) {
    if (value !== '' && value != null) params.set(key, String(value));
  }
  const query = params.toString();
  return page + (query ? '?' + query : '');
}

function readSelectionLimit() {
  const value = Number(new URLSearchParams(window.location.search).get('limit'));
  return Number.isInteger(value) && value >= 8 ? Math.min(value, animeList.length) : 8;
}

function restoreFilterValues(panel, filters) {
  for (const key of filterKeys) {
    panel.querySelector('[name="' + key + '"]').value = filters[key];
  }
}

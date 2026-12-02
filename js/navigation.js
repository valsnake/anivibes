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

function restoreFilterValues(panel, filters) {
  for (const key of filterKeys) {
    panel.querySelector('[name="' + key + '"]').value = filters[key];
  }
}

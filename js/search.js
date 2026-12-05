const searchForm = document.querySelector('.header-search');
const searchInput = document.querySelector('#site-search');
const searchResults = document.createElement('div');
searchResults.id = 'site-search-results';
searchResults.className = 'search-results glass';
searchResults.setAttribute('role', 'listbox');
searchResults.setAttribute('aria-label', 'Подсказки поиска');
searchResults.hidden = true;
searchForm.append(searchResults);
searchInput.value = readFiltersFromUrl().q;
searchInput.setAttribute('role', 'combobox');
searchInput.setAttribute('aria-autocomplete', 'list');
searchInput.setAttribute('aria-controls', searchResults.id);
searchInput.setAttribute('aria-expanded', 'false');
let selectedSearchOption = -1;

function closeSearch() {
  searchResults.hidden = true;
  searchInput.setAttribute('aria-expanded', 'false');
  searchInput.removeAttribute('aria-activedescendant');
  selectedSearchOption = -1;
}

function currentSearchFilters() {
  const panel = document.querySelector('#catalog-filters') || document.querySelector('#selection-form');
  if (!panel) return readFiltersFromUrl();
  const filters = getFilterValues(panel);
  const activeList = document.querySelector('[data-library-view][aria-pressed="true"]');
  if (activeList) filters.list = activeList.dataset.libraryView;
  const sort = document.querySelector('[name="sort"]');
  if (sort) {
    filters.sort = sort.value;
    filters.limit = readSelectionLimit();
  }
  return filters;
}

function updateSearch() {
  const query = searchInput.value.trim();
  if (!query) {
    searchResults.replaceChildren();
    closeSearch();
    return;
  }
  const filters = { ...currentSearchFilters(), q: query };
  const candidates = filterLibrary(filterAnime(animeList, { ...filters, q: '' }), filters.list);
  const suggestions = searchSuggestions(candidates, query);
  searchResults.replaceChildren();
  selectedSearchOption = -1;
  searchInput.removeAttribute('aria-activedescendant');
  if (!suggestions.length) {
    const empty = document.createElement('p');
    empty.className = 'search-empty';
    empty.setAttribute('role', 'status');
    empty.textContent = 'Совпадений нет. Попробуйте другое название или измените условия.';
    searchResults.append(empty);
  }
  for (const [index, anime] of suggestions.entries()) {
    const link = document.createElement('a');
    link.className = 'search-option';
    link.id = 'search-option-' + index;
    link.href = createPageUrl('anime.html', filters, { id: anime.id, from: 'catalog' });
    link.setAttribute('role', 'option');
    link.setAttribute('aria-selected', 'false');
    link.tabIndex = -1;
    const poster = document.createElement('img');
    poster.className = 'search-thumbnail';
    poster.src = anime.poster;
    poster.alt = '';
    poster.width = 36;
    poster.height = 48;
    const title = document.createElement('span');
    title.textContent = anime.title;
    link.append(poster, title);
    searchResults.append(link);
  }
  searchResults.hidden = false;
  searchInput.setAttribute('aria-expanded', 'true');
}

searchInput.addEventListener('input', updateSearch);
searchInput.addEventListener('focus', () => {
  if (searchInput.value.trim()) updateSearch();
});
searchInput.addEventListener('click', () => {
  if (searchResults.hidden && searchInput.value.trim()) updateSearch();
});
searchInput.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') { event.preventDefault(); closeSearch(); return; }
  if (event.key === 'Tab') { closeSearch(); return; }
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (searchResults.hidden) updateSearch();
    if (searchResults.hidden) return;
    const options = [...searchResults.querySelectorAll('[role="option"]')];
    if (!options.length) return;
    const direction = event.key === 'ArrowDown' ? 1 : -1;
    if (selectedSearchOption === -1) {
      selectedSearchOption = direction === 1 ? 0 : options.length - 1;
    } else {
      selectedSearchOption = (selectedSearchOption + direction + options.length) % options.length;
    }
    options.forEach((option, index) => option.setAttribute('aria-selected', String(index === selectedSearchOption)));
    searchInput.setAttribute('aria-activedescendant', options[selectedSearchOption].id);
    options[selectedSearchOption].scrollIntoView({ block: 'nearest' });
  }
  if (event.key === 'Enter' && !searchResults.hidden && selectedSearchOption >= 0) {
    event.preventDefault();
    searchResults.querySelectorAll('[role="option"]')[selectedSearchOption].click();
  }
});
searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  closeSearch();
  if (document.querySelector('#catalog-filters')) return;
  const filters = { ...currentSearchFilters(), q: searchInput.value.trim() };
  window.location.href = createPageUrl('catalog.html', filters);
});
searchForm.addEventListener('focusout', (event) => {
  if (!searchForm.contains(event.relatedTarget)) closeSearch();
});
document.addEventListener('pointerdown', (event) => {
  if (!searchForm.contains(event.target)) closeSearch();
});
for (const panel of document.querySelectorAll('#catalog-filters, #selection-form')) {
  panel.addEventListener('change', closeSearch);
  panel.querySelector('.text-button').addEventListener('click', closeSearch);
}
for (const button of document.querySelectorAll('[data-library-view], #reset-catalog-empty')) {
  button.addEventListener('click', closeSearch);
}
document.querySelector('[name="sort"]')?.addEventListener('change', closeSearch);
window.addEventListener('pageshow', (event) => {
  if (event.persisted) closeSearch();
});
window.addEventListener('storage', (event) => {
  if (event.key === storageKey || event.key === null) closeSearch();
});
searchInput.disabled = false;

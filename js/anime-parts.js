const partsStorageKey = 'anivibes-parts-v1';
let partsStorageMessage = '';

function readPartChecks() {
  try {
    const stored = localStorage.getItem(partsStorageKey);
    if (stored === null) return new Set();
    const ids = JSON.parse(stored);
    if (!Array.isArray(ids)) throw new Error('Invalid part checks');
    const availableIds = animeList.flatMap((item) => item.parts)
      .filter((part) => part.status !== 'anons').map((part) => part.id);
    return new Set(ids.filter((id) => availableIds.includes(id)));
  } catch {
    partsStorageMessage = 'Не удалось загрузить отметки выпусков. Можно отмечать их в этой вкладке.';
    return new Set();
  }
}

const watchedParts = readPartChecks();

function runtimeSummary(anime) {
  let minutes = 0;
  let partial = false;
  for (const part of anime.parts) {
    if (part.status !== 'released' && part.status !== 'ongoing') continue;
    const count = part.status === 'ongoing' ? part.episodesAired
      : part.episodes || part.episodesAired || (part.type === 'movie' ? 1 : 0);
    if (!count) {
      partial = true;
      continue;
    }
    if (part.totalMinutes != null && part.status === 'released') minutes += part.totalMinutes;
    else if (part.minutes > 0) minutes += part.minutes * count;
    else partial = true;
  }
  return { minutes, partial };
}

function partElement(tag, className = '', text = '') {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  return element;
}

function partIcon(name) {
  const image = document.createElement('img');
  image.src = 'assets/icons/' + name + '.svg';
  image.alt = '';
  image.width = 23;
  image.height = 23;
  return image;
}

function partPlural(number, one, few, many) {
  const lastTwo = number % 100;
  const last = number % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return many;
  return last === 1 ? one : last >= 2 && last <= 4 ? few : many;
}

function partMetadata(part) {
  const types = { series: 'Сериал', movie: 'Фильм', ona: 'ONA', ova: 'OVA', special: 'Спецвыпуск' };
  const states = { released: 'Выпущено', ongoing: 'Выходит', anons: 'Анонс' };
  const values = [types[part.type], part.year || 'Дата уточняется'];
  if (['series', 'ona', 'ova'].includes(part.type)) {
    if (part.episodes) values.push(part.episodes + ' ' + partPlural(part.episodes, 'серия', 'серии', 'серий'));
    else if (part.status === 'ongoing') values.push('вышло серий: ' + part.episodesAired);
    else values.push('число серий уточняется');
    if (part.minutes) values.push(part.minutes + ' мин / серия');
    else if (part.minuteRange) values.push(part.minuteRange.join('–') + ' мин / серия');
  } else if (part.minutes) {
    values.push(part.minutes + ' мин' + (part.episodes > 1 ? ' × ' + part.episodes : ''));
  }
  values.push(states[part.status] || 'Статус уточняется');
  return values.join(' · ');
}

function releaseKey(part) {
  if (typeof part.airedOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(part.airedOn)) {
    const date = new Date(part.airedOn + 'T00:00:00Z');
    if (!Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === part.airedOn) return part.airedOn;
  }
  return part.year ? part.year + '-99-99' : '9999-99-99';
}

function releaseLabel(part) {
  const key = releaseKey(part);
  if (key.endsWith('-99-99')) return part.year ? part.year + ' · точная дата неизвестна' : 'Дата выхода уточняется';
  return new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' })
    .format(new Date(key + 'T00:00:00Z'));
}

function createPartRow(part, chronological = false) {
  const row = partElement('li', 'part-row' + (chronological ? ' chronology-row' : ''));
  if (chronological) row.append(partElement('p', 'chronology-date', releaseLabel(part)));
  const title = partElement('a', 'part-row__title', part.title);
  title.href = part.sourceUrl;
  title.target = '_blank';
  title.rel = 'noopener noreferrer';
  row.append(title, partElement('p', 'muted', partMetadata(part)));
  const label = partElement('label', 'part-check');
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.dataset.partCheck = part.id;
  checkbox.checked = watchedParts.has(part.id);
  checkbox.disabled = part.status === 'anons';
  checkbox.setAttribute('aria-label', 'Просмотрено: ' + part.title);
  const text = part.status === 'anons' ? 'Ещё не вышло'
    : part.status === 'ongoing' ? 'Просмотрено всё вышедшее' : 'Просмотрено';
  label.append(checkbox, partElement('span', '', text));
  row.append(label);
  return row;
}

function createPartsAccordion(group) {
  const accordion = partElement('details', 'parts-accordion glass');
  accordion.id = 'parts-' + group.key;
  const summary = document.createElement('summary');
  const count = partElement('span', 'parts-count', String(group.parts.length));
  count.setAttribute('aria-label', 'Количество выпусков: ' + group.parts.length);
  const action = partElement('span', 'disclosure-action');
  const arrow = partIcon('chevron-down');
  arrow.className = 'disclosure-chevron';
  action.append(partElement('span', 'when-open', 'Свернуть'), partElement('span', 'when-closed', 'Открыть'), arrow);
  summary.append(partIcon(group.icon), partElement('span', '', group.title), count, action);
  accordion.append(summary);
  if (group.parts.length === 0) {
    accordion.append(partElement('p', 'parts-empty', 'В проверенном списке пока нет таких выпусков.'));
  } else {
    const wrapper = partElement('div', 'release-route');
    const list = partElement('ol', 'part-rows release-route__list');
    list.setAttribute('aria-label', 'Выпуски по порядку');
    group.parts.forEach((part, index) => {
      const row = createPartRow(part);
      const number = partElement('span', 'release-route__number', String(index + 1));
      number.setAttribute('aria-hidden', 'true');
      row.prepend(number);
      list.append(row);
    });
    wrapper.append(list);
    accordion.append(wrapper);
  }
  return accordion;
}

function showPartsView(view) {
  for (const button of document.querySelectorAll('[data-parts-view]')) {
    button.setAttribute('aria-pressed', String(button.dataset.partsView === view));
  }
  document.querySelector('#anime-parts').hidden = view !== 'groups';
  document.querySelector('#anime-chronology').hidden = view !== 'timeline';
  document.querySelector('#release-route-hint').hidden = view !== 'groups';
}

function renderParts(anime) {
  const isSeason = (part) => part.type === 'series';
  const groups = [
    { key: 'seasons', title: 'Сезоны', icon: 'layers', parts: anime.parts.filter(isSeason) },
    { key: 'movies', title: 'Фильмы', icon: 'clapperboard', parts: anime.parts.filter((part) => part.type === 'movie') },
    { key: 'extras', title: 'OVA и дополнения', icon: 'disc', parts: anime.parts.filter((part) => !isSeason(part) && part.type !== 'movie') }
  ];
  document.querySelector('#anime-parts').replaceChildren(...groups.map(createPartsAccordion));
  const list = partElement('ol', 'chronology-list');
  const ordered = [...anime.parts].sort((a, b) => releaseKey(a).localeCompare(releaseKey(b)) || a.title.localeCompare(b.title, 'ru'));
  let previousYear;
  for (const part of ordered) {
    const year = part.year || 'Дата уточняется';
    const row = createPartRow(part, true);
    if (year !== previousYear) {
      row.prepend(partElement('h3', 'chronology-year', String(year)));
      previousYear = year;
    }
    list.append(row);
  }
  const note = partElement('p', 'chronology-note', 'По дате начала выхода. Это не обязательный сюжетный порядок просмотра.');
  document.querySelector('#anime-chronology').replaceChildren(note, list);
  document.querySelector('#parts-note').textContent = anime.partNote;
  document.querySelector('#parts-storage-status').textContent = partsStorageMessage;
  showPartsView('groups');
  const source = document.createElement('li');
  const provider = anime.source?.provider || 'Shikimori';
  const link = partElement('a', 'text-link', provider + ' — сведения о выпусках');
  link.href = anime.source?.url || anime.parts[0].sourceUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  source.append(link);
  document.querySelector('#anime-sources').replaceChildren(source);
  const sourceDate = anime.source ? new Intl.DateTimeFormat('ru-RU', { dateStyle: 'long', timeZone: 'UTC' })
    .format(new Date(anime.source.fetchedAt)) : '18 ноября 2026 года';
  const prefix = anime.source?.status === 'snapshot' ? 'Сохранённый снимок от '
    : anime.source?.status === 'partial' ? 'Частично обновлено на ' : 'Данные на ';
  document.querySelector('#source-date').textContent = prefix + sourceDate;
  document.querySelector('#anime-sources-section').open = false;
}

for (const button of document.querySelectorAll('[data-parts-view]')) {
  button.addEventListener('click', () => showPartsView(button.dataset.partsView));
}

document.querySelector('#parts-section').addEventListener('change', (event) => {
  const checkbox = event.target;
  const id = checkbox.dataset.partCheck;
  if (!id || checkbox.disabled) return;
  if (checkbox.checked) watchedParts.add(id);
  else watchedParts.delete(id);
  for (const input of document.querySelectorAll('[data-part-check]')) {
    if (input.dataset.partCheck === id) input.checked = checkbox.checked;
  }
  try {
    localStorage.setItem(partsStorageKey, JSON.stringify([...watchedParts]));
    partsStorageMessage = '';
  } catch {
    partsStorageMessage = 'Браузер не сохранил отметки выпусков. Они останутся только до перезагрузки страницы.';
  }
  document.querySelector('#parts-storage-status').textContent = partsStorageMessage;
});

document.querySelector('#show-sources').addEventListener('click', () => {
  document.querySelector('#anime-sources-section').open = true;
});

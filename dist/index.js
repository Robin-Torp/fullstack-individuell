const API = {
    countries: 'https://date.nager.at/api/v3/AvailableCountries',
    holidays: (year, code) => `https://date.nager.at/api/v3/PublicHolidays/${year}/${code}`,
};
// Local Storage helper
const LS_KEYS = {
    country: 'hv.country',
    year: 'hv.year',
    cache: (key) => `hv.cache.${key}`,
    favorites: 'hv.favorites',
};
function save(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}
function load(key) {
    const raw = localStorage.getItem(key);
    if (!raw)
        return null;
    try {
        return JSON.parse(raw);
    }
    catch {
        return null;
    }
}
function getCached(key, maxAgeMs) {
    const entry = load(LS_KEYS.cache(key));
    if (!entry)
        return null;
    return Date.now() - entry.cachedAt < maxAgeMs ? entry.data : null;
}
function setCached(key, data) {
    const entry = { data, cachedAt: Date.now() };
    save(LS_KEYS.cache(key), entry);
}
async function getJSON(url) {
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok)
        throw new Error(`${res.status} ${res.statusText}`);
    return (await res.json());
}
// DOM
const yearInput = document.getElementById('year');
const countrySelect = document.getElementById('country');
const onlyUpcoming = document.getElementById('onlyUpcoming');
const searchInput = document.getElementById('search');
const tableBody = document.querySelector('#holidays tbody');
const statusEl = document.getElementById('status');
const countEl = document.getElementById('count');
//State
const now = new Date();
const defaultYear = Number(load(LS_KEYS.year)) || now.getFullYear();
const defaultCountry = load(LS_KEYS.country) || 'SE';
const favorites = new Set(load(LS_KEYS.favorites) || []);
yearInput.value = String(defaultYear);
function setStatus(msg) {
    statusEl.textContent = msg;
}
function renderRow(h) {
    const favKey = h.date;
    const isFav = favorites.has(favKey);
    return `
        <tr data-date="${h.date}" data-name="${h.name.toLowerCase()} ${h.localName.toLowerCase()}">
        <td class="date">${h.date}</td>
        <td>
            <section class="name">${h.localName}</section>
            <section class="sub">${h.name}</section>
        </td>
        <td>${h.types.join(', ')}</td>
        <td class="center">
            <button class="fav ${isFav ? 'on' : ''}" aria-pressed="${isFav}" data-key="${favKey}">
                ${isFav ? '★' : '☆'}
            </button>
        </td>
    </tr>`;
}
function applyFilters() {
    const term = searchInput.value.trim().toLocaleLowerCase();
    const onlyUp = onlyUpcoming.checked;
    let visible = 0;
    const todayStr = new Date().toISOString().slice(0, 10);
    document
        .querySelectorAll('#holidays tbody tr')
        .forEach((tr) => {
        const date = tr.getAttribute('data-date') ?? '';
        const haystack = tr.getAttribute('data-name') ?? '';
        const matchesSearch = term === '' || haystack.includes(term);
        const matchesUpcoming = !onlyUp || date >= todayStr;
        const show = matchesSearch && matchesUpcoming;
        tr.style.display = show ? 'table-row' : 'none';
        if (show)
            visible++;
    });
    countEl.textContent = String(visible);
}
function wireInteractions() {
    countrySelect.addEventListener('change', () => {
        save(LS_KEYS.country, countrySelect.value);
        refresh();
    });
    yearInput.addEventListener('change', () => {
        const yr = Number(yearInput.value) || now.getFullYear();
        save(LS_KEYS.year, yr);
        refresh();
    });
    onlyUpcoming.addEventListener('change', applyFilters);
    searchInput.addEventListener('input', applyFilters);
    tableBody.addEventListener('click', (e) => {
        const target = e.target;
        if (target.matches('button.fav')) {
            const key = target.getAttribute('data-key');
            if (!key)
                return;
            if (favorites.has(key))
                favorites.delete(key);
            else
                favorites.add(key);
            save(LS_KEYS.favorites, Array.from(favorites));
            target.classList.toggle('on');
            target.textContent = target.classList.contains('on') ? '★' : '☆';
        }
    });
}
async function loadCountries() {
    const cacheKey = 'countries';
    const cached = getCached(cacheKey, 1000 * 60 * 60 * 24 * 30);
    const countries = cached ?? (await getJSON(API.countries));
    if (!cached)
        setCached(cacheKey, countries);
    countrySelect.innerHTML = countries
        .map((c) => `<option value="${c.countryCode}">${c.name} (${c.countryCode})</option>`)
        .join('');
    countrySelect.value = defaultCountry;
}
async function loadHolidays(year, code) {
    const key = `holidays.${year}.${code}`;
    const cached = getCached(key, 1000 * 60 * 60 * 24);
    if (cached)
        return cached;
    const data = await getJSON(API.holidays(year, code));
    setCached(key, data);
    return data;
}
async function refresh() {
    const year = Number(yearInput.value) || now.getFullYear();
    const code = countrySelect.value;
    setStatus('Hämtar Helgdagar...');
    try {
        const holidays = await loadHolidays(year, code);
        tableBody.innerHTML = holidays.map(renderRow).join('');
        countEl.textContent = String(holidays.length);
        applyFilters();
        setStatus(holidays.length === 0 ? 'Inga helgdagar hittades.' : '');
    }
    catch (err) {
        setStatus(`Kunde inte hämta data: ${err.message}`);
    }
}
async function main() {
    wireInteractions();
    await loadCountries();
    await refresh();
}
window.addEventListener('DOMContentLoaded', () => {
    void main();
});
export {};
//# sourceMappingURL=index.js.map
const API = '/api';

let token = localStorage.getItem('token') || null;
let login = localStorage.getItem('login') || null;
let favorites = new Set();
let allMatches = [];
async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(API + path, { ...options, headers });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || `Ошибка ${response.status}`);
  }
  return data;
}

const authForms = document.getElementById('auth-forms');
const authLogged = document.getElementById('auth-logged');
const authError = document.getElementById('auth-error');
const loginInput = document.getElementById('login-input');
const passwordInput = document.getElementById('password-input');

function saveSession(newToken, newLogin) {
  token = newToken;
  login = newLogin;
  localStorage.setItem('token', token);
  localStorage.setItem('login', login);
}

function clearSession() {
  token = null;
  login = null;
  favorites = new Set();
  localStorage.removeItem('token');
  localStorage.removeItem('login');
}

function renderAuth() {
  authForms.classList.toggle('hidden', !!token);
  authLogged.classList.toggle('hidden', !token);
  document.getElementById('user-login').textContent = login || '';
  document.getElementById('fav-filter-label').classList.toggle('hidden', !token);
  document.getElementById('fav-hint').classList.toggle('hidden', !!token);
}

async function authAction(path) {
  authError.textContent = '';
  try {
    const data = await api(path, {
      method: 'POST',
      body: JSON.stringify({
        login: loginInput.value.trim(),
        password: passwordInput.value,
      }),
    });
    saveSession(data.token, data.login);
    await loadFavorites();
    renderAuth();
    renderTable();
    renderMatches();
  } catch (err) {
    authError.textContent = err.message;
  }
}

document.getElementById('login-btn').addEventListener('click', () => authAction('/login'));
document.getElementById('register-btn').addEventListener('click', () => authAction('/register'));

document.getElementById('logout-btn').addEventListener('click', () => {
  clearSession();
  renderAuth();
  renderTable();
  renderMatches();
});

async function loadTable() {
  const rows = await api('/table');
  renderTable(rows);
}

function renderTable(rows) {
  const tbody = document.getElementById('table-body');

  if (!rows) {
    loadTable();
    return;
  }

  tbody.innerHTML = '';

  for (const row of rows) {
    const tr = document.createElement('tr');
    if (favorites.has(row.teamId)) tr.classList.add('favorite');

    const star = token
      ? `<button class="fav-btn ${favorites.has(row.teamId) ? 'active' : ''}"
                 title="Избранное" onclick="toggleFavorite(${row.teamId})">★</button>`
      : '';

    tr.innerHTML = `
      <td>${row.place}</td>
      <td>${row.team}</td>
      <td>${row.games}</td>
      <td>${row.wins}</td>
      <td>${row.draws}</td>
      <td>${row.losses}</td>
      <td>${row.goalsFor}</td>
      <td>${row.goalsAgainst}</td>
      <td><strong>${row.points}</strong></td>
      <td>${star}</td>`;
    tbody.appendChild(tr);
  }
}

async function loadFavorites() {
  if (!token) {
    favorites = new Set();
    return;
  }
  const list = await api('/favorites');
  favorites = new Set(list.map((team) => team.id));
}

async function toggleFavorite(teamId) {
  if (favorites.has(teamId)) {
    await api(`/favorites/${teamId}`, { method: 'DELETE' });
    favorites.delete(teamId);
  } else {
    await api('/favorites', { method: 'POST', body: JSON.stringify({ teamId }) });
    favorites.add(teamId);
  }
  renderTable();
  renderMatches();
}
window.toggleFavorite = toggleFavorite;

const teamFilter = document.getElementById('team-filter');
const favFilter = document.getElementById('fav-filter');

async function loadMatches() {
  allMatches = await api('/matches');
  renderMatches();
}

async function loadTeamFilter() {
  const teams = await api('/teams');
  for (const team of teams) {
    const option = document.createElement('option');
    option.value = team.name;
    option.textContent = team.name;
    teamFilter.appendChild(option);
  }
}

function renderMatches() {
  const list = document.getElementById('matches-list');
  list.innerHTML = '';

  const selected = teamFilter.value;
  const onlyFavorites = token && favFilter.checked;

  let filtered = allMatches;
  if (selected) {
    filtered = filtered.filter((m) => m.home === selected || m.away === selected);
  }
  if (onlyFavorites) {
    filtered = filtered.filter((m) => {
      const home = teamIdByName(m.home);
      const away = teamIdByName(m.away);
      return favorites.has(home) || favorites.has(away);
    });
  }

  if (filtered.length === 0) {
    list.innerHTML = '<li>Матчи не найдены</li>';
    return;
  }

  filtered.sort((a, b) => b.tour - a.tour || b.id - a.id);

  for (const match of filtered) {
    const li = document.createElement('li');
    li.innerHTML = `
      <span class="tour-badge">${match.tour}-й тур</span>
      <span>${match.home} — ${match.away}</span>
      <span class="score">${match.homeScore}:${match.awayScore}</span>`;
    list.appendChild(li);
  }
}

let teamsCache = [];
function teamIdByName(name) {
  const team = teamsCache.find((t) => t.name === name);
  return team ? team.id : -1;
}

teamFilter.addEventListener('change', renderMatches);
favFilter.addEventListener('change', renderMatches);

(async function init() {
  renderAuth();
  try {
    teamsCache = await api('/teams');
    await loadTeamFilter();
    if (token) await loadFavorites();
    await loadTable();
    await loadMatches();
  } catch (err) {
    console.error('Не удалось загрузить данные:', err);
  }
})();

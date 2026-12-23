const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const Container = require('./container');
const DbService = require('./services/dbService');
const TeamService = require('./services/teamService');
const MatchService = require('./services/matchService');
const TableService = require('./services/tableService');
const UserService = require('./services/userService');
const FavoriteService = require('./services/favoriteService');

const container = new Container();

container.register('dbService', DbService);
container.register('teamService', TeamService);
container.register('matchService', MatchService, ['teamService']);
container.register('tableService', TableService, ['teamService', 'matchService']);
container.register('userService', UserService, ['dbService']);
container.register('favoriteService', FavoriteService, ['userService', 'teamService']);

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1e6) reject(new Error('Слишком большое тело запроса'));
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('Некорректный JSON'));
      }
    });
    req.on('error', reject);
  });
}

function getLogin(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  return container.get('userService').getLoginByToken(token);
}

async function handleRegister(req, res) {
  const { login, password } = await readBody(req);
  if (!login || !password) {
    return sendJson(res, 400, { error: 'Нужны login и password' });
  }
  const token = await container.get('userService').register(login, password);
  if (!token) {
    return sendJson(res, 409, { error: 'Пользователь с таким логином уже существует' });
  }
  sendJson(res, 201, { token, login });
}

async function handleLogin(req, res) {
  const { login, password } = await readBody(req);
  const token = await container.get('userService').login(login, password);
  if (!token) {
    return sendJson(res, 401, { error: 'Неверный логин или пароль' });
  }
  sendJson(res, 200, { token, login });
}

function handleTeams(req, res) {
  sendJson(res, 200, container.get('teamService').getAll());
}

function handleMatches(req, res, url) {
  const teamFilter = url.searchParams.get('team');
  sendJson(res, 200, container.get('matchService').getAll(teamFilter));
}

function handleTable(req, res) {
  sendJson(res, 200, container.get('tableService').getTable());
}

async function handleGetFavorites(req, res) {
  const login = getLogin(req);
  if (!login) return sendJson(res, 401, { error: 'Нужно войти на сайт' });
  const favorites = await container.get('favoriteService').getFavorites(login);
  sendJson(res, 200, favorites);
}

async function handleAddFavorite(req, res) {
  const login = getLogin(req);
  if (!login) return sendJson(res, 401, { error: 'Нужно войти на сайт' });
  const { teamId } = await readBody(req);
  const ok = await container.get('favoriteService').addFavorite(login, teamId);
  if (!ok) return sendJson(res, 404, { error: 'Команда не найдена' });
  sendJson(res, 200, { ok: true });
}

async function handleDeleteFavorite(req, res, teamId) {
  const login = getLogin(req);
  if (!login) return sendJson(res, 401, { error: 'Нужно войти на сайт' });
  await container.get('favoriteService').removeFavorite(login, teamId);
  sendJson(res, 200, { ok: true });
}


const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const PUBLIC_DIR = path.join(__dirname, 'public');

function serveStatic(req, res, url) {
  let pathname = decodeURIComponent(url.pathname);
  if (pathname === '/') pathname = '/index.html';

  const filePath = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    return sendJson(res, 403, { error: 'Доступ запрещён' });
  }

  fs.readFile(filePath, (err, content) => {
    if (err) {
      return sendJson(res, 404, { error: 'Страница не найдена' });
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
    res.end(content);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  try {
    if (url.pathname.startsWith('/api/')) {
      if (req.method === 'POST' && url.pathname === '/api/register') return await handleRegister(req, res);
      if (req.method === 'POST' && url.pathname === '/api/login') return await handleLogin(req, res);
      if (req.method === 'GET' && url.pathname === '/api/teams') return handleTeams(req, res);
      if (req.method === 'GET' && url.pathname === '/api/matches') return handleMatches(req, res, url);
      if (req.method === 'GET' && url.pathname === '/api/table') return handleTable(req, res);
      if (req.method === 'GET' && url.pathname === '/api/favorites') return await handleGetFavorites(req, res);
      if (req.method === 'POST' && url.pathname === '/api/favorites') return await handleAddFavorite(req, res);

      const favMatch = url.pathname.match(/^\/api\/favorites\/(\d+)$/);
      if (req.method === 'DELETE' && favMatch) return await handleDeleteFavorite(req, res, Number(favMatch[1]));

      return sendJson(res, 404, { error: 'Ручка не найдена' });
    }

    return serveStatic(req, res, url);
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Ошибка сервера' });
  }
});

const args = process.argv.slice(2);
function getArg(name, fallback) {
  const index = args.indexOf(`--${name}`);
  return index !== -1 && args[index + 1] ? args[index + 1] : fallback;
}
const PORT = Number(process.env.PORT || getArg('port', 3000));
const HOST = process.env.HOST || getArg('host', 'localhost');

(async function start() {
  
  await container.get('dbService').connect();

  server.listen(PORT, HOST, () => {
    console.log(`Сервер «Казанская лига» запущен: http://${HOST}:${PORT}`);
  });
})();

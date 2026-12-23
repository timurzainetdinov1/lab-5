const crypto = require('node:crypto');

class UserService {
  constructor(dbService) {
    this.db = dbService;
    this.sessions = {}; // token -> login (в памяти)
  }

  hashPassword(password) {
    return crypto.createHash('sha256').update(password).digest('hex');
  }

  async register(login, password) {
    const existing = await this.db.query('SELECT login FROM users WHERE login = ?', [login]);
    if (existing.length > 0) {
      return null;
    }
    await this.db.query(
      'INSERT INTO users (login, password_hash) VALUES (?, ?)',
      [login, this.hashPassword(password)]
    );
    return this.createSession(login);
  }

  async login(login, password) {
    const rows = await this.db.query('SELECT password_hash FROM users WHERE login = ?', [login]);
    if (rows.length === 0) {
      return null;
    }
    if (rows[0].password_hash !== this.hashPassword(password)) {
      return null;
    }
    return this.createSession(login);
  }

  createSession(login) {
    const token = crypto.randomUUID();
    this.sessions[token] = login;
    return token;
  }

  getLoginByToken(token) {
    return this.sessions[token] || null;
  }

  async getFavorites(login) {
    const rows = await this.db.query('SELECT team_id FROM favorites WHERE login = ?', [login]);
    return rows.map((row) => row.team_id);
  }

  async addFavorite(login, teamId) {
    await this.db.query(
      'INSERT IGNORE INTO favorites (login, team_id) VALUES (?, ?)',
      [login, teamId]
    );
    return true;
  }

  async removeFavorite(login, teamId) {
    await this.db.query('DELETE FROM favorites WHERE login = ? AND team_id = ?', [login, teamId]);
    return true;
  }
}

module.exports = UserService;

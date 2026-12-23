const mysql = require('mysql2/promise');
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

class DbService {
  constructor() {
    this.pool = null;
  }
  async connect() {
    for (let attempt = 1; attempt <= 30; attempt++) {
      try {
        this.pool = mysql.createPool({
          host: 'db',              // имя сервиса из docker-compose
          user: 'root',
          password: 'rootpass',
          database: 'kazan_league',
          waitForConnections: true,
          connectionLimit: 5,
          allowPublicKeyRetrieval: true,
        });
        await this.pool.query('SELECT 1');
        console.log('Подключение к MySQL установлено');
        break;
      } catch (err) {
        console.log('MySQL еще не готов, попытка ' + attempt + '/30');
        await sleep(2000);
      }
    }

    if (!this.pool) {
      throw new Error('Не удалось подключиться к MySQL');
    }

    await this.createTables();
  }

  async createTables() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        login VARCHAR(50) PRIMARY KEY,
        password_hash VARCHAR(64) NOT NULL
      )
    `);

    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS favorites (
        login VARCHAR(50) NOT NULL,
        team_id INT NOT NULL,
        PRIMARY KEY (login, team_id)
      )
    `);
  }

  async query(sql, params) {
    const [rows] = await this.pool.query(sql, params);
    return rows;
  }
}

module.exports = DbService;

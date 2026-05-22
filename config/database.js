const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '../db.json');

function readDB() {
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify({ users: {}, shop: { vips: [], cargos: [] } }, null, 2));
  }
  return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
}

function writeDB(data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

function ensureUser(userId) {
  const db = readDB();
  if (!db.users[userId]) {
    db.users[userId] = { saldo: 0, mensagens: 0, tempoCall: 0, joinTime: null };
    writeDB(db);
  }
}

module.exports = { readDB, writeDB, ensureUser };
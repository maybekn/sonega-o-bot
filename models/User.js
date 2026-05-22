const { readDB, writeDB, ensureUser } = require('../config/database');

module.exports = {
  get: (userId) => {
    ensureUser(userId);
    return readDB().users[userId];
  },
  update: (userId, callback) => {
    ensureUser(userId);
    const db = readDB();
    callback(db.users[userId]);
    writeDB(db);
  }
};
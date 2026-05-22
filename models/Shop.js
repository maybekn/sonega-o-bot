const { readDB, writeDB } = require('../config/database');

module.exports = {
  getShop: () => {
    const db = readDB();
    return db.shop;
  },
  addItem: (tipo, item) => {
    const db = readDB();
    if (tipo === 'vip') db.shop.vips.push(item);
    else db.shop.cargos.push(item);
    writeDB(db);
  },
  removeItem: (nome) => {
    const db = readDB();
    db.shop.vips = db.shop.vips.filter(i => i.nome !== nome);
    db.shop.cargos = db.shop.cargos.filter(i => i.nome !== nome);
    writeDB(db);
  }
};
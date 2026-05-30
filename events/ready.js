const { readDB, writeDB } = require('../config/database');

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    console.log(`🤖 Bot conectado com sucesso como: ${client.user.tag}`);

    const guild = client.guilds.cache.first();
    if (!guild) return console.log("❌ Nenhum servidor encontrado.");

    try {
      await guild.members.fetch();
      
      const db = readDB();
      if (!db.users) db.users = {};
      if (!db.lastCleanup) db.lastCleanup = Date.now();

      // Adiciona novos membros e inicializa o contador zerado
      guild.members.cache.forEach(member => {
        if (member.user.bot) return;
        if (!db.users[member.id]) {
          db.users[member.id] = {
            mensagens: 0,
            tempoCall: 0,
            saldo: 0,
            lastMessageAt: Date.now()
          };
        }
      });

      // Remove IDs de quem saiu do servidor
      Object.keys(db.users).forEach(userId => {
        if (!guild.members.cache.has(userId)) {
          delete db.users[userId];
        }
      });
      writeDB(db);
      console.log("✅ Banco de dados sincronizado e atualizado!");

      // Verificação a cada 15 dias para inatividade de 5 dias
      const quinzeDiasMs = 15 * 24 * 60 * 60 * 1000;
      const cincoDiasMs = 5 * 24 * 60 * 60 * 1000;

      if (Date.now() - db.lastCleanup >= quinzeDiasMs) {
        console.log("🧹 Executando rotina quinzenal de inatividade...");
        db.lastCleanup = Date.now();

        for (const userId of Object.keys(db.users)) {
          const userData = db.users[userId];
          const ultimaMensagem = userData.lastMessageAt || 0;

          if (Date.now() - ultimaMensagem >= cincoDiasMs) {
            const membro = guild.members.cache.get(userId);
            
            if (membro && membro.kickable) {
              await membro.kick('Inatividade: 5 dias sem enviar mensagens no servidor.').catch(err => {
                console.error(`Erro ao expulsar membro ${userId}:`, err);
              });
            }
            delete db.users[userId];
          }
        }
        writeDB(db);
        console.log("🧹 Limpeza concluída!");
      }

    } catch (error) {
      console.error("Erro na sincronização inicial:", error);
    }
  }
};
const User = require('../models/User');

module.exports = {
  name: 'messageCreate',
  async execute(message, client) {
    if (message.author.bot || !message.guild) return;

    // Salva o ID do usuário se for novo, soma +1 mensagem e atualiza o visto por último
    User.update(message.author.id, (userData) => {
      userData.mensagens = (userData.mensagens || 0) + 1;
      userData.lastMessageAt = Date.now(); // Registra que ele mandou mensagem ativa agora
    });

    if (!message.content.startsWith('!')) return;

    const args = message.content.slice(1).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();

    const command = client.commands.get(commandName);
    if (!command) return;

    try {
      await command.execute(message, args);
    } catch (error) {
      console.error(error);
    }
  }
};
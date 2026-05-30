const User = require('../models/User');

module.exports = {
  name: 'messageCreate',
  async execute(message, client) {
    if (message.author.bot || !message.guild) return;

    // Ganho de mensagens por chat (Garante que a propriedade exista antes de somar)
    User.update(message.author.id, (userData) => {
      userData.mensagens = (userData.mensagens || 0) + 1;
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
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
  name: 'setuploja',
  async execute(message) {
    const ADMIN_ID = process.env.ADMIN_ID || "1503881377211355249";
    if (message.author.id !== ADMIN_ID) return;

    const embedLoja = new EmbedBuilder()
      .setTitle("🛒 LOJINHA SONEGAÇÃO")
      .setDescription("Converta seu tempo em call ou suas mensagens enviadas em moedas para comprar VIPs ou Cargos exclusivos em nosso servidor!")
      .setColor("#2b2d31");

    const botoes = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('painel_comprar').setLabel('Comprar Algo').setStyle(ButtonStyle.Secondary).setEmoji('🛒'),
      new ButtonBuilder().setCustomId('painel_converter').setLabel('Converter').setStyle(ButtonStyle.Secondary).setEmoji('🔄'),
      new ButtonBuilder().setCustomId('painel_saldo').setLabel('Meu Saldo').setStyle(ButtonStyle.Secondary).setEmoji('💳')
    );

    await message.channel.send({ embeds: [embedLoja], components: [botoes] });
    try { await message.delete(); } catch (e) {}
  }
};
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
  name: 'setuploja',
  async execute(message) {
    const ADMIN_ID = process.env.ADMIN_ID || "1503881377211355249";
    if (message.author.id !== ADMIN_ID) return;

    const embedLoja = new EmbedBuilder()
      .setColor('#010101')
      .setDescription(`
# <:icon11:1510099718263541810> ***Lojinha - gg/apego!***
*Converta suas mensagens no chat ou seu tempo em call e adquira vantagens exclusivas!*

# ***VIPS***
*Compre vips especiais para ter vantagens unicas e um destaque extremamente chamativo no seu perfil!*

# ***Cargos***
*Compre cargos para ter destaque no seu perfil! (Pessoas com qualquer VIP pode criar e vender um cargo personalizado!)*
      `.trim());

    const botoes = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId('painel_comprar')
        .setLabel('Buy')
        .setStyle(ButtonStyle.Secondary),
        
      new ButtonBuilder()
        .setCustomId('painel_converter')
        .setLabel('Converter')
        .setStyle(ButtonStyle.Secondary),
        
      new ButtonBuilder()
        .setCustomId('painel_saldo')
        .setLabel('Saldo')
        .setStyle(ButtonStyle.Secondary)
    );

    await message.channel.send({ embeds: [embedLoja], components: [botoes] });
    try { await message.delete(); } catch (e) {}
  }
};
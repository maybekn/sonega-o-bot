const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
  name: 'setuploja',
  async execute(message) {
    const ADMIN_ID = process.env.ADMIN_ID || "1503881377211355249";
    if (message.author.id !== ADMIN_ID) return;

    const embedPainel = new EmbedBuilder()
      .setColor('#2b2d31')
      .setImage('https://cdn.discordapp.com/attachments/1505392172554256437/1506490101620805662/56F72B68-F9C9-4992-8C70-3CBE0591F446.gif')
      .setDescription(`
# <:icon3:1505564970124050643> LOJINHA DA SONEGAÇÃO!

# > <:icon2:1505564934958747843> Converta suas mensagens no chat ou seu tempo em call e adquira vantagens exclusvas na Sonegação!

# VIPS
> Compre vips especiais para ter vantagens unicas e um destaque extremamente chamativo no seu perfil!


# Cargos
> Compre cargos para ter destaque no seu perfil! (Pessoas com qualquer VIP pode criar e vender um cargo personalizado!)
      `);

    const rowBotoes = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('painel_comprar').setLabel('Comprar Algo').setStyle(ButtonStyle.Secondary).setEmoji('1505565153779912884'), 
      new ButtonBuilder().setCustomId('painel_converter').setLabel('Converter').setStyle(ButtonStyle.Secondary).setEmoji('🔄'),
      new ButtonBuilder().setCustomId('painel_saldo').setLabel('Meu Saldo').setStyle(ButtonStyle.Secondary).setEmoji('1505565153779912884')
    );

    await message.channel.send({ embeds: [embedPainel], components: [rowBotoes] });
    try { await message.delete(); } catch (e) {}
  }
};
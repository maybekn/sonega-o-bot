const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits } = require('discord.js');

module.exports = {
  name: 'setupvoice',
  async execute(message) {
    const ADMIN_ID = process.env.ADMIN_ID || "1503881377211355249";
    if (message.author.id !== ADMIN_ID) return;

    const guild = message.guild;

    try {
      const categoria = await guild.channels.create({
        name: '／',
        type: ChannelType.GuildCategory,
      });

      const canalInterface = await guild.channels.create({
        name: '／int',
        type: ChannelType.GuildText,
        parent: categoria.id,
        permissionOverwrites: [
          {
            id: guild.roles.everyone.id,
            deny: [PermissionFlagsBits.SendMessages],
            allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory]
          }
        ]
      });

      await guild.channels.create({
        name: 'crie',
        type: ChannelType.GuildVoice,
        parent: categoria.id,
      });

      const embedVoice = new EmbedBuilder()
        .setColor('#010101')
        .setDescription(`
# ***VoiceMaster - gg/apego***

***Botoes para usar:***
<:icon3:1510071071942905877> — ***Trancar o canal de voz***
<:icon4:1510071109498962032> — ***Destrancar o canal de voz***
<:icon1:1510071007225057330> — ***Ocultar o canal de voz (Invisível)***
<:icon2:1510071038824812556> — ***Revelar o canal de voz (Visível)***
<:icon9:1510071409421058158> — ***Reivindicar a posse do canal de voz***
<:icon8:1510071378710106193> — ***Ver informações do canal de voz***
<:icon5:1510071298758541423> — ***Aumentar o limite de usuários***
<:icon6:1510071322368020621> — ***Diminuir o limite de usuários***
<:icon7:1510071358992683018> — ***Renomear o canal de voz***
<:icon10:1510071447295365260> — ***Deletar o canal de voz***
        `.trim());

      const fileira1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('vm_lock').setEmoji('<:icon3:1510071071942905877>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_unlock').setEmoji('<:icon4:1510071109498962032>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_ghost').setEmoji('<:icon1:1510071007225057330>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_reveal').setEmoji('<:icon2:1510071038824812556>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_claim').setEmoji('<:icon9:1510071409421058158>').setStyle(ButtonStyle.Secondary)
      );

      const fileira2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('vm_info').setEmoji('<:icon8:1510071378710106193>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_mais').setEmoji('<:icon5:1510071298758541423>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_menos').setEmoji('<:icon6:1510071322368020621>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_rename').setEmoji('<:icon7:1510071358992683018>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_delete').setEmoji('<:icon10:1510071447295365260>').setStyle(ButtonStyle.Secondary)
      );

      await canalInterface.send({ embeds: [embedVoice], components: [fileira1, fileira2] });
      try { await message.delete(); } catch (e) {}

    } catch (error) {
      console.error(error);
    }
  }
};
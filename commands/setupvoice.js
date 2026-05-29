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
<:trancado:1509968883853955255> — ***Trancar o canal de voz***
<:destrancado:1509968930192621711> — ***Destrancar o canal de voz***
<:sem_ver:1509968795018723418> — ***Ocultar o canal de voz (Invisível)***
<:vendo:1509968841927819485> — ***Revelar o canal de voz (Visível)***
<:coroa:1509969711520026744> — ***Reivindicar a posse do canal de voz***
<:folha:1509969404148973719> — ***Ver informações do canal de voz***
<:mais:1509968969769947288> — ***Aumentar o limite de usuários***
<:icon15:1509647273426948228> — ***Diminuir o limite de usuários***
<:renomear:1509969159738494976> — ***Renomear o canal de voz***
<:lixeira:1509969753601605662> — ***Deletar o canal de voz***
        `.trim());

      // Organizados em fileiras de no máximo 5 botões por linha
      const fileira1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('vm_lock').setEmoji('<:trancado:1509968883853955255>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_unlock').setEmoji('<:destrancado:1509968930192621711>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_ghost').setEmoji('<:sem_ver:1509968795018723418>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_reveal').setEmoji('<:vendo:1509968841927819485>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_claim').setEmoji('<:coroa:1509969711520026744>').setStyle(ButtonStyle.Secondary)
      );

      const fileira2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('vm_info').setEmoji('<:folha:1509969404148973719>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_mais').setEmoji('<:mais:1509968969769947288>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_menos').setEmoji('<:icon15:1509647273426948228>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_rename').setEmoji('<:renomear:1509969159738494976>').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_delete').setEmoji('<:lixeira:1509969753601605662>').setStyle(ButtonStyle.Secondary)
      );

      await canalInterface.send({ embeds: [embedVoice], components: [fileira1, fileira2] });
      try { await message.delete(); } catch (e) {}

    } catch (error) {
      console.error(error);
    }
  }
};
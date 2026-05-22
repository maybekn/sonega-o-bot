const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits } = require('discord.js');

module.exports = {
  name: 'setupvoice',
  async execute(message) {
    const ADMIN_ID = process.env.ADMIN_ID || "1503881377211355249";
    
    if (message.author.id !== ADMIN_ID) {
      return message.reply('❌ Você não tem permissão para usar este comando.');
    }

    const guild = message.guild;

    try {
      // 1. Cria a Categoria do Voice Master
      const categoria = await guild.channels.create({
        name: '🎙️ Voice Master',
        type: ChannelType.GuildCategory,
      });

      // 2. Cria o canal de texto "interface"
      const canalInterface = await guild.channels.create({
        name: 'interface',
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

      // 3. Cria o canal de voz "Crie sua call"
      await guild.channels.create({
        name: '➕ Crie sua call',
        type: ChannelType.GuildVoice,
        parent: categoria.id,
      });

      // 4. Monta o Embed da Interface com a cor #2b2d31
      const embedVoice = new EmbedBuilder()
        .setTitle("VoiceMaster Interface")
        .setDescription("Configure seu canal de voz para que ele fique da forma que você deseja!")
        .setColor("#2b2d31")
        .addFields({
          name: "Botoes para usar:",
          value: `
🔒 — **Trancar** o canal de voz
🔓 — **Destrancar** o canal de voz
👻 — **Ocultar** o canal de voz (Invisível)
👁️ — **Revelar** o canal de voz (Visível)
👑 — **Reivindicar** a posse do canal de voz
📋 — **Ver informações** do canal de voz
➕ — **Aumentar** o limite de usuários
➖ — **Diminuir** o limite de usuários
📝 — **Renomear** o canal de voz
🗑️ — **Deletar** o canal de voz
          `
        });

      // 5. Organiza as duas fileiras de botões do painel
      const fileira1 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('vm_lock').setEmoji('🔒').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_unlock').setEmoji('🔓').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_ghost').setEmoji('👻').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_reveal').setEmoji('👁️').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_claim').setEmoji('👑').setStyle(ButtonStyle.Secondary)
      );

      const fileira2 = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('vm_info').setEmoji('📋').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_mais').setEmoji('➕').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_menos').setEmoji('➖').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_rename').setEmoji('📝').setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId('vm_delete').setEmoji('🗑️').setStyle(ButtonStyle.Secondary)
      );

      await canalInterface.send({ embeds: [embedVoice], components: [fileira1, fileira2] });

      try { await message.delete(); } catch (e) {}

      return message.channel.send(`✅ **Sistema Voice Master configurado com sucesso!**`);

    } catch (error) {
      console.error(error);
      return message.reply('❌ Ocorreu um erro ao criar a estrutura do Voice Master. Verifique se possuo a permissão de "Gerenciar Canais".');
    }
  }
};
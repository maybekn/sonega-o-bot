const { ChannelType, PermissionFlagsBits } = require('discord.js');
const Voice = require('../models/Voice');

module.exports = {
  name: 'voiceStateUpdate',
  async execute(oldState, newState) {
    const member = newState.member;
    if (!member || member.user.bot) return;

    // Quando entra em um canal de voz
    if (newState.channelId && newState.channel.name === 'crie') {
      try {
        const canalCriado = await newState.guild.channels.create({
          name: `${member.user.username}`, // Apenas o nome do usuário puro
          type: ChannelType.GuildVoice,
          parent: newState.channel.parentId,
          permissionOverwrites: [
            {
              id: member.id,
              allow: [PermissionFlagsBits.Connect, PermissionFlagsBits.Speak, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.DeafenMembers]
            }
          ]
        });

        // Registra internamente no Voice Manager a posse da sala
        Voice.activeRooms.set(canalCriado.id, member.id);

        // Move o membro automaticamente para a nova call
        await member.voice.setChannel(canalCriado).catch(() => {});
      } catch (err) {
        console.error("Erro ao gerar canal dinâmico:", err);
      }
    }

    // Limpeza automática ao sair da call ou se ela ficar vazia
    if (oldState.channelId) {
      const canalAntigo = oldState.channel;
      if (canalAntigo && canalAntigo.name !== 'crie' && canalAntigo.parentId === newState.channel?.parentId || (oldState.channel?.parent?.name === '／')) {
        if (canalAntigo.members.size === 0) {
          Voice.activeRooms.delete(canalAntigo.id);
          await canalAntigo.delete().catch(() => {});
        }
      }
    }
  }
};
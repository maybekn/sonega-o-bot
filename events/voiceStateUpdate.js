const { ChannelType, PermissionFlagsBits } = require('discord.js');
const User = require('../models/User');
const Voice = require('../models/Voice');

module.exports = {
  name: 'voiceStateUpdate',
  async execute(oldState, newState) {
    const { member, guild } = newState;
    if (!member || member.user.bot) return;

    // Sistema de Contagem de Tempo em Call (Mantido intacto)
    if (!oldState.channelId && newState.channelId) {
      User.update(member.id, (userData) => { userData.joinTime = Date.now(); });
    } 
    else if (oldState.channelId && !newState.channelId) {
      const userData = User.get(member.id);
      if (userData && userData.joinTime) {
        const minutesGanhos = Math.floor((Date.now() - userData.joinTime) / 60000);
        User.update(member.id, (u) => {
          u.tempoCall += minutesGanhos;
          u.joinTime = null;
        });
      }
    }

    // Criador Dinâmico por Nome do Canal (Detecta o canal "➕ Crie sua call")
    if (newState.channel && newState.channel.name.startsWith('➕')) {
      try {
        const novaSala = await guild.channels.create({
          name: `🎙️ Call de ${member.user.username}`,
          type: ChannelType.GuildVoice,
          parent: newState.channel.parentId,
          permissionOverwrites: [
            { id: guild.roles.everyone.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.Connect] },
            { id: member.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.Connect, PermissionFlagsBits.Speak, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.DeafenMembers, PermissionFlagsBits.MoveMembers] }
          ]
        });

        await newState.setChannel(novaSala);
        Voice.activeRooms.set(novaSala.id, member.id);
      } catch (e) { console.error(e); }
    }

    // Limpeza de Call Vazia (Mantido intacto)
    if (oldState.channelId && oldState.channelId !== newState.channelId) {
      const canalAntigo = guild.channels.cache.get(oldState.channelId);
      if (canalAntigo && Voice.activeRooms.has(canalAntigo.id) && canalAntigo.members.size === 0) {
        Voice.activeRooms.delete(canalAntigo.id);
        await canalAntigo.delete().catch(() => {});
      }
    }
  }
};
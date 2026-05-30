const { ChannelType, PermissionFlagsBits } = require('discord.js');
const Voice = require('../models/Voice');
const User = require('../models/User');

// Armazena temporariamente em memória o milissegundo exato que o usuário entrou em call
const entradaCall = new Map();

module.exports = {
  name: 'voiceStateUpdate',
  async execute(oldState, newState) {
    const member = newState.member || oldState.member;
    if (!member || member.user.bot) return;

    const userId = member.id;

    // --- LOGICA DE CONTAR TEMPO EM CALL ---
    // Se entrou em qualquer call (e não estava em uma antes)
    if (!oldState.channelId && newState.channelId) {
      entradaCall.set(userId, Date.now());
    }

    // Se saiu totalmente de uma call ou mudou de sala
    if (oldState.channelId && (!newState.channelId || oldState.channelId !== newState.channelId)) {
      const momentoEntrada = entradaCall.get(userId);

      if (momentoEntrada) {
        const tempoPassadoMs = Date.now() - momentoEntrada;
        // Converte o tempo para minutos inteiros
        const minutosGanhos = Math.floor(tempoPassadoMs / 1000 / 60);

        if (minutosGanhos > 0) {
          User.update(userId, (userData) => {
            userData.tempoCall = (userData.tempoCall || 0) + minutosGanhos;
          });
        }

        // Se mudou de sala, reinicia o cronômetro para o canal novo. Se desconectou, remove da memória.
        if (newState.channelId) {
          entradaCall.set(userId, Date.now());
        } else {
          entradaCall.delete(userId);
        }
      }
    }

    // --- LOGICA DO VOICEMASTER (GERENCIAR CANAIS) ---
    // Quando entra no canal "crie"
    if (newState.channelId && newState.channel.name === 'crie') {
      try {
        const canalCriado = await newState.guild.channels.create({
          name: `${member.user.username}`,
          type: ChannelType.GuildVoice,
          parent: newState.channel.parentId,
          permissionOverwrites: [
            {
              id: member.id,
              allow: [PermissionFlagsBits.Connect, PermissionFlagsBits.Speak, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.DeafenMembers]
            }
          ]
        });

        Voice.activeRooms.set(canalCriado.id, member.id);
        
        // Atribui o tempo de início na nova call criada dinamicamente
        entradaCall.set(userId, Date.now());

        await member.voice.setChannel(canalCriado).catch(() => {});
      } catch (err) {
        console.error("Erro ao gerar canal dinâmico:", err);
      }
    }

    // Limpeza automática se o canal ficar vazio
    if (oldState.channelId) {
      const canalAntigo = oldState.channel;
      if (canalAntigo && canalAntigo.name !== 'crie' && (canalAntigo.parentId === newState.channel?.parentId || oldState.channel?.parent?.name === '／')) {
        if (canalAntigo.members.size === 0) {
          Voice.activeRooms.delete(canalAntigo.id);
          await canalAntigo.delete().catch(() => {});
        }
      }
    }
  }
};
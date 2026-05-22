const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const User = require('../models/User');
const Shop = require('../models/Shop');
const Voice = require('../models/Voice');

module.exports = {
  name: 'interactionCreate',
  async execute(interaction) {
    const ADMIN_ID = process.env.ADMIN_ID || "1503881377211355249";
    const userDb = User.get(interaction.user.id);

    // --- INTERAÇÕES DOS BOTÕES DO VOICEMASTER ---
    if (interaction.isButton() && interaction.customId.startsWith('vm_')) {
      const acao = interaction.customId.replace('vm_', '');
      const canalVoz = interaction.member.voice.channel;
      
      if (!canalVoz) {
        return interaction.reply({ content: '❌ Você precisa estar conectado em uma call criada pelo sistema para usar este painel.', ephemeral: true });
      }

      const donoId = Voice.activeRooms.get(canalVoz.id);

      if (acao === 'claim') {
        if (donoId === interaction.user.id) {
          return interaction.reply({ content: '⚠️ Você já é o proprietário desta sala.', ephemeral: true });
        }
        const donoAntigoNaCall = canalVoz.members.has(donoId);
        if (!donoAntigoNaCall) {
          Voice.activeRooms.set(canalVoz.id, interaction.user.id);
          await canalVoz.setName(`🎙️ Call de ${interaction.user.username}`).catch(() => {});
          return interaction.reply({ content: '👑 Você assumiu a posse desta sala com sucesso!', ephemeral: true });
        } else {
          return interaction.reply({ content: '❌ Você não pode reivindicar esta sala enquanto o proprietário atual estiver nela.', ephemeral: true });
        }
      }

      if (!donoId || donoId !== interaction.user.id) {
        return interaction.reply({ content: '❌ Você não possui a propriedade deste canal de voz.', ephemeral: true });
      }

      switch (acao) {
        case 'lock':
          await canalVoz.permissionOverwrites.edit(interaction.guild.roles.everyone.id, { Connect: false });
          return interaction.reply({ content: '🔒 Sala trancada para novos membros!', ephemeral: true });

        case 'unlock':
          await canalVoz.permissionOverwrites.edit(interaction.guild.roles.everyone.id, { Connect: true });
          return interaction.reply({ content: '🔓 Sala aberta para todos!', ephemeral: true });

        case 'ghost':
          await canalVoz.permissionOverwrites.edit(interaction.guild.roles.everyone.id, { ViewChannel: false });
          return interaction.reply({ content: '👻 Sala ocultada do menu de canais!', ephemeral: true });

        case 'reveal':
          await canalVoz.permissionOverwrites.edit(interaction.guild.roles.everyone.id, { ViewChannel: true });
          return interaction.reply({ content: '👁️ Sala agora está visível para todos!', ephemeral: true });

        case 'mais': {
          const limite = canalVoz.userLimit;
          if (limite === 99) return interaction.reply({ content: '⚠️ Limite máximo permitido atingido (99).', ephemeral: true });
          const novoLimite = limite === 0 ? (canalVoz.members.size + 1) : (limite + 1);
          await canalVoz.setUserLimit(novoLimite > 99 ? 99 : novoLimite);
          return interaction.reply({ content: `➕ Vagas aumentadas para **${canalVoz.userLimit}**!`, ephemeral: true });
        }

        case 'menos': {
          const limite = canalVoz.userLimit;
          if (limite === 1) return interaction.reply({ content: '⚠️ O limite mínimo é de 1 vaga.', ephemeral: true });
          if (limite === 0) return interaction.reply({ content: '⚠️ Defina um limite numérico antes de diminuir vagas.', ephemeral: true });
          await canalVoz.setUserLimit(limite - 1);
          return interaction.reply({ content: `➖ Vagas reduzidas para **${canalVoz.userLimit}**!`, ephemeral: true });
        }

        case 'rename': {
          await interaction.reply({ content: '📝 Digite o novo nome para a sua call no chat aqui abaixo:', ephemeral: true });
          const filtro = m => m.author.id === interaction.user.id;
          const coletor = await interaction.channel.awaitMessages({ filter: filtro, max: 1, time: 30000 });
          
          if (coletor.size > 0) {
            const novoNome = coletor.first().content;
            await canalVoz.setName(novoNome).catch(() => {});
            try { await coletor.first().delete(); } catch(e) {}
            return interaction.followUp({ content: `✅ Canal renomeado com sucesso para **${novoNome}**!`, ephemeral: true });
          }
          return;
        }

        case 'delete':
          Voice.activeRooms.delete(canalVoz.id);
          await canalVoz.delete().catch(() => {});
          return interaction.reply({ content: `🗑️ Seu canal de voz foi deletado e limpo com sucesso!`, ephemeral: true });

        case 'info': {
          const totalMembros = canalVoz.members.size;
          const limiteTexto = canalVoz.userLimit === 0 ? 'Sem Limite' : `${canalVoz.userLimit} usuários`;
          const embedInfo = new EmbedBuilder()
            .setColor('#2b2d31')
            .setTitle('📋 Detalhes do Canal')
            .addFields(
              { name: 'Dono Atual:', value: `<@${donoId}>`, inline: true },
              { name: 'Membros Conectados:', value: `\`${totalMembros}\``, inline: true },
              { name: 'Capacidade Limite:', value: `\`${limiteTexto}\``, inline: true }
            );
          return interaction.reply({ embeds: [embedInfo], ephemeral: true });
        }
      }
    }

    // --- INTERAÇÕES DOS BOTÕES DA LOJA ---
    if (interaction.isButton()) {
      if (interaction.customId === 'painel_comprar') {
        const shopData = Shop.getShop();

        const embedComprar = new EmbedBuilder()
          .setColor('#2b2d31')
          .setDescription(`# Menu de Categorias\n\nVIPs à venda: \`${shopData.vips ? shopData.vips.length : 0} tipos\`\nCargos à venda: \`${shopData.cargos ? shopData.cargos.length : 0} tipos\`\n\n> *Escolha a categoria abaixo para abrir os produtos disponíveis.*`);

        const menuCategorias = new StringSelectMenuBuilder()
          .setCustomId('menu_categorias')
          .setPlaceholder('Selecione uma categoria')
          .addOptions(
            new StringSelectMenuOptionBuilder().setLabel('Visualizar VIPs (Cargos VIP)').setValue('cat_vips'),
            new StringSelectMenuOptionBuilder().setLabel('Visualizar Cargos normais').setValue('cat_cargos')
          );

        return interaction.reply({ embeds: [embedComprar], components: [new ActionRowBuilder().addComponents(menuCategorias)], ephemeral: true });
      }

      if (interaction.customId === 'painel_converter') {
        const horas = Math.floor(userDb.tempoCall / 60);
        const minutos = userDb.tempoCall % 60;

        const embedConv = new EmbedBuilder()
          .setColor('#2b2d31')
          .setDescription(`
# <:icon9:1506486580917833751> **Conversões - Sonegação**
> 1000 mensagens <:icon9:1506486580917833751> 1000 moedas
> 1 hora (call) <:icon9:1506486580917833751> 250 moedas

# 💳 **Suas Estatísticas:**
> **Saldo Disponível:** \`${userDb.saldo} moedas\`
> **Tempo em Call:** \`${horas}h ${minutos}m\`
> **Total Mensagens:** \`${userDb.mensagens}\`
          `);

        const rowConvBotoes = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId('exec_conv_msg').setLabel('Converter Mensagens').setStyle(ButtonStyle.Secondary),
          new ButtonBuilder().setCustomId('exec_conv_tempo').setLabel('Converter Tempo').setStyle(ButtonStyle.Secondary),
          new ButtonBuilder().setCustomId('exec_conv_tudo').setLabel('Converter Tudo').setStyle(ButtonStyle.Secondary)
        );
        return interaction.reply({ embeds: [embedConv], components: [rowConvBotoes], ephemeral: true });
      }

      if (interaction.customId === 'painel_saldo') {
        const horas = Math.floor(userDb.tempoCall / 60);
        const minutos = userDb.tempoCall % 60;
        
        const embedSaldo = new EmbedBuilder()
          .setColor('#2b2d31')
          .setDescription(`
# 💳 **Suas Estatísticas:**
> **Saldo Disponível:** \`${userDb.saldo} moedas\`
> **Tempo em Call:** \`${horas}h ${minutos}m\`
> **Total Mensagens:** \`${userDb.mensagens}\`
          `);
        return interaction.reply({ embeds: [embedSaldo], ephemeral: true });
      }

      if (interaction.customId === 'exec_conv_msg') {
        if (userDb.mensagens < 1000) return interaction.reply({ content: '⚠️ Mensagens insuficientes.', ephemeral: true });
        User.update(interaction.user.id, (u) => { u.mensagens -= 1000; u.saldo += 1000; });
        return interaction.reply({ content: '✅ Convertido com sucesso!', ephemeral: true });
      }
      if (interaction.customId === 'exec_conv_tempo') {
        if (userDb.tempoCall < 60) return interaction.reply({ content: '⚠️ Tempo insuficiente.', ephemeral: true });
        User.update(interaction.user.id, (u) => { u.tempoCall -= 60; u.saldo += 250; });
        return interaction.reply({ content: '✅ Tempo convertido com sucesso!', ephemeral: true });
      }
      if (interaction.customId === 'exec_conv_tudo') {
        let conv = false;
        User.update(interaction.user.id, (u) => {
          if (u.mensagens >= 1000) { let m = Math.floor(u.mensagens/1000); u.mensagens -= m*1000; u.saldo += m*1000; conv = true; }
          if (u.tempoCall >= 60) { let t = Math.floor(u.tempoCall/60); u.tempoCall -= t*60; u.saldo += t*250; conv = true; }
        });
        if (conv) return interaction.reply({ content: '✅ Tudo foi convertido!', ephemeral: true });
        else return interaction.reply({ content: '⚠️ Você não possui saldo acumulado suficiente para conversão.', ephemeral: true });
      }
    }

    // --- INTERAÇÕES DE MENUS E PAINEL ADMINISTRATIVO ---
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId === 'painel_admin_opcoes') {
        if (interaction.user.id !== ADMIN_ID) return interaction.reply({ content: "❌ Sem permissão.", ephemeral: true });
        const escolha = interaction.values[0];
        const filtro = m => m.author.id === interaction.user.id;

        if (escolha === 'adm_adicionar') {
          await interaction.update({ content: "📝 **[Passo 1/5]** Digite o Nome do Produto (ex: VIP Ouro):", embeds: [], components: [] });
          const cNome = await interaction.channel.awaitMessages({ filter: filtro, max: 1, time: 60000 });
          if (!cNome.size) return;
          const nome = cNome.first().content; try { await cNome.first().delete(); } catch(e) {}

          await interaction.editReply({ content: "🗂️ **[Passo 2/5]** Escolha o tipo de produto. Digite `VIP` ou `Cargo`:" });
          const cTipo = await interaction.channel.awaitMessages({ filter: filtro, max: 1, time: 60000 });
          if (!cTipo.size) return;
          const tipo = cTipo.first().content.toLowerCase() === 'vip' ? 'vips' : 'cargos'; try { await cTipo.first().delete(); } catch(e) {}

          await interaction.editReply({ content: "🆔 **[Passo 3/5]** Insira o ID exato do cargo no Discord correspondente a este item:" });
          const cIdCargo = await interaction.channel.awaitMessages({ filter: filtro, max: 1, time: 60000 });
          if (!cIdCargo.size) return;
          const roleId = cIdCargo.first().content.trim(); try { await cIdCargo.first().delete(); } catch(e) {}

          await interaction.editReply({ content: "💰 **[Passo 4/5]** Digite o preço em moedas:" });
          const cPreco = await interaction.channel.awaitMessages({ filter: filtro, max: 1, time: 60000 });
          if (!cPreco.size) return;
          const preco = parseInt(cPreco.first().content); try { await cPreco.first().delete(); } catch(e) {}

          await interaction.editReply({ content: "📦 **[Passo 5/5]** O estoque será limitado? Digite **S** para Sim ou **N** para Não (Estoque Infinito):" });
          const cRespEstoque = await interaction.channel.awaitMessages({ filter: filtro, max: 1, time: 60000 });
          if (!cRespEstoque.size) return;
          const resp = cRespEstoque.first().content.toUpperCase().trim(); try { await cRespEstoque.first().delete(); } catch(e) {}

          let estoque = "infinito";
          if (resp === 'S') {
            await interaction.editReply({ content: "🔢 Quantas unidades quer colocar no estoque inicial?" });
            const cQtd = await interaction.channel.awaitMessages({ filter: filtro, max: 1, time: 60000 });
            if (cQtd.size) {
              estoque = parseInt(cQtd.first().content) || 0;
              try { await cQtd.first().delete(); } catch(e) {}
            }
          }

          const dbGlobal = require('../config/database').readDB();
          if(!dbGlobal.shop) dbGlobal.shop = { vips: [], cargos: [] };
          
          dbGlobal.shop[tipo].push({ nome, roleId, preco, estoque });
          require('../config/database').writeDB(dbGlobal);

          return interaction.editReply({ content: `✅ Produto **${nome}** (Atrelado ao Cargo ID: ${roleId}) cadastrado com sucesso! Estoque: \`${estoque}\`.`, ephemeral: true });
        }

        if (escolha === 'adm_remover') {
          await interaction.update({ content: "🗑️ Digite o Nome exato do item que deseja remover do banco de dados:", embeds: [], components: [] });
          const cRem = await interaction.channel.awaitMessages({ filter: filtro, max: 1, time: 60000 });
          if (!cRem.size) return;
          const nomeRemover = cRem.first().content; try { await cRem.first().delete(); } catch(e) {}

          const dbGlobal = require('../config/database').readDB();
          if(dbGlobal.shop) {
            if(dbGlobal.shop.vips) dbGlobal.shop.vips = dbGlobal.shop.vips.filter(v => v.nome !== nomeRemover);
            if(dbGlobal.shop.cargos) dbGlobal.shop.cargos = dbGlobal.shop.cargos.filter(c => c.nome !== nomeRemover);
          }
          require('../config/database').writeDB(dbGlobal);

          return interaction.editReply({ content: `🗑️ O item **${nomeRemover}** foi completamente deletado da loja.`, ephemeral: true });
        }
      }

      if (interaction.customId === 'menu_categorias') {
        const categoria = interaction.values[0];
        const shopData = Shop.getShop();
        
        if (categoria === 'cat_vips') {
          if (!shopData.vips || shopData.vips.length === 0) return interaction.reply({ content: '❌ Não há VIPs disponíveis no momento.', ephemeral: true });
          const menu = new StringSelectMenuBuilder().setCustomId('menu_compra_vips').setPlaceholder('Escolha qual VIP comprar');
          shopData.vips.forEach(v => {
            const txtEstoque = v.estoque === "infinito" ? "Infinito" : `${v.estoque} un`;
            menu.addOptions(new StringSelectMenuOptionBuilder().setLabel(v.nome).setDescription(`Preço: ${v.preco} moedas | Estoque: ${txtEstoque}`).setValue(`buy_vip_${v.nome}`));
          });
          return interaction.reply({ content: '🛒 Escolha o plano VIP desejado:', components: [new ActionRowBuilder().addComponents(menu)], ephemeral: true });
        }
        
        if (categoria === 'cat_cargos') {
          if (!shopData.cargos || shopData.cargos.length === 0) return interaction.reply({ content: '❌ Não há cargos normais disponíveis no momento.', ephemeral: true });
          const menu = new StringSelectMenuBuilder().setCustomId('menu_compra_cargos').setPlaceholder('Escolha qual Cargo comprar');
          shopData.cargos.forEach(c => {
            const txtEstoque = c.estoque === "infinito" ? "Infinito" : `${c.estoque} un`;
            menu.addOptions(new StringSelectMenuOptionBuilder().setLabel(c.nome).setDescription(`Preço: ${c.preco} moedas | Estoque: ${txtEstoque}`).setValue(`buy_cargo_${c.nome}`));
          });
          return interaction.reply({ content: '🛒 Selecione o cargo que você quer comprar:', components: [new ActionRowBuilder().addComponents(menu)], ephemeral: true });
        }
      }

      if (interaction.customId === 'menu_compra_vips' || interaction.customId === 'menu_compra_cargos') {
        const isVip = interaction.customId === 'menu_compra_vips';
        const itemNome = interaction.values[0].replace(isVip ? 'buy_vip_' : 'buy_cargo_', '');
        const shopData = Shop.getShop();
        const listaProdutos = isVip ? shopData.vips : shopData.cargos;
        const item = listaProdutos.find(p => p.nome === itemNome);

        if (!item) return interaction.reply({ content: '❌ Produto não encontrado.', ephemeral: true });
        if (item.estoque !== "infinito" && item.estoque <= 0) return interaction.reply({ content: '❌ Esse item está esgotado no momento!', ephemeral: true });
        if (userDb.saldo < item.preco) return interaction.reply({ content: `❌ Saldo insuficiente. Você precisa de \`${item.preco}\` moedas.`, ephemeral: true });

        // Validação se o cargo existe no servidor do Discord
        const cargoAlvo = interaction.guild.roles.cache.get(item.roleId);
        if (!cargoAlvo) return interaction.reply({ content: '❌ Ocorreu um erro interno: o cargo associado a este produto não existe mais neste servidor. Avise um Administrador.', ephemeral: true });

        // Validação da hierarquia de cargos (Evita falhas críticas de permissão)
        const maiorCargoBot = interaction.guild.members.me.roles.highest;
        if (cargoAlvo.position >= maiorCargoBot.position) {
          return interaction.reply({ 
            content: `❌ **Erro de Configuração:** Eu não posso gerenciar o cargo **${cargoAlvo.name}** porque ele está em uma posição igual ou superior ao meu próprio cargo na lista de papéis do servidor.\n\n⚠️ *Para corrigir, suba o cargo do Bot para o topo da lista nas configurações do Discord.*`, 
            ephemeral: true 
          });
        }

        // Tenta atribuir o cargo ao usuário
        try {
          await interaction.member.roles.add(cargoAlvo);
        } catch (err) {
          console.error(err);
          return interaction.reply({ content: '❌ Falha crítica ao tentar aplicar o cargo. Verifique se possuo a permissão ativa de "Gerenciar Cargos".', ephemeral: true });
        }

        // Deduz as moedas do usuário após a validação bem-sucedida do cargo
        User.update(interaction.user.id, (u) => { u.saldo -= item.preco; });

        // Atualiza estoque no banco de dados se não for infinito
        const globalDb = require('../config/database').readDB();
        const target = isVip ? globalDb.shop.vips.find(v => v.nome === itemNome) : globalDb.shop.cargos.find(c => c.nome === itemNome);
        if (target && target.estoque !== "infinito") {
          target.estoque -= 1;
        }
        require('../config/database').writeDB(globalDb);

        return interaction.reply({ content: `🎉 Compra realizada com sucesso! O cargo **${cargoAlvo.name}** foi atribuído à sua conta!`, ephemeral: true });
      }
    }
  }
};
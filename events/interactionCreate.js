const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const User = require('../models/User');
const Shop = require('../models/Shop');
const Voice = require('../models/Voice');
const { readDB, writeDB } = require('../config/database'); // Importação correta corrigida aqui

module.exports = {
  name: 'interactionCreate',
  async execute(interaction) {
    const ADMIN_ID = process.env.ADMIN_ID || "1503881377211355249";
    const userDb = User.get(interaction.user.id) || { mensagens: 0, tempoCall: 0, saldo: 0 };

    // --- INTERAÇÕES DO VOICEMASTER ---
    if (interaction.isButton() && interaction.customId.startsWith('vm_')) {
      const acao = interaction.customId.replace('vm_', '');
      const canalVoz = interaction.member.voice.channel;
      
      if (!canalVoz) {
        return interaction.reply({ content: 'Você precisa estar conectado em uma call criada pelo sistema para usar este painel.', ephemeral: true });
      }

      const donoId = Voice.activeRooms.get(canalVoz.id);

      if (acao === 'claim') {
        if (donoId === interaction.user.id) {
          return interaction.reply({ content: 'Você já é o proprietário desta sala.', ephemeral: true });
        }
        const donoAntigoNaCall = canalVoz.members.has(donoId);
        if (!donoAntigoNaCall) {
          Voice.activeRooms.set(canalVoz.id, interaction.user.id);
          await canalVoz.setName(`${interaction.user.username}`).catch(() => {});
          return interaction.reply({ content: 'Você assumiu a posse desta sala!', ephemeral: true });
        } else {
          return interaction.reply({ content: 'Você não pode reivindicar esta sala enquanto o proprietário atual estiver nela.', ephemeral: true });
        }
      }

      if (!donoId || donoId !== interaction.user.id) {
        return interaction.reply({ content: 'Você não possui a propriedade deste canal de voz.', ephemeral: true });
      }

      switch (acao) {
        case 'lock':
          await canalVoz.permissionOverwrites.edit(interaction.guild.roles.everyone.id, { Connect: false });
          return interaction.reply({ content: 'Sala trancada com sucesso!', ephemeral: true });

        case 'unlock':
          await canalVoz.permissionOverwrites.edit(interaction.guild.roles.everyone.id, { Connect: true });
          return interaction.reply({ content: 'Sala destrancada com sucesso!', ephemeral: true });

        case 'ghost':
          await canalVoz.permissionOverwrites.edit(interaction.guild.roles.everyone.id, { ViewChannel: false });
          return interaction.reply({ content: 'Sala ocultada com sucesso!', ephemeral: true });

        case 'reveal':
          await canalVoz.permissionOverwrites.edit(interaction.guild.roles.everyone.id, { ViewChannel: true });
          return interaction.reply({ content: 'Sala agora está visível!', ephemeral: true });

        case 'info': {
          const proprietario = interaction.guild.members.cache.get(donoId);
          const limitTxt = canalVoz.userLimit === 0 ? 'Infinito' : `${canalVoz.userLimit} usuários`;
          return interaction.reply({ content: `**Informações do Canal:**\n> **Dono:** ${proprietario ? proprietario.user.username : 'Desconhecido'}\n> **Limite:** \`${limitTxt}\`\n> **Conectados:** \`${canalVoz.members.size}\``, ephemeral: true });
        }

        case 'mais': {
          const limite = canalVoz.userLimit;
          if (limite === 99) return interaction.reply({ content: 'Limite máximo atingido (99).', ephemeral: true });
          const novoLimite = limite === 0 ? (canalVoz.members.size + 1) : (limite + 1);
          await canalVoz.setUserLimit(novoLimite > 99 ? 99 : novoLimite);
          return interaction.reply({ content: `Vagas aumentadas para **${canalVoz.userLimit}**!`, ephemeral: true });
        }

        case 'menos': {
          const limite = canalVoz.userLimit;
          if (limite === 1) return interaction.reply({ content: 'O limite mínimo é de 1 vaga.', ephemeral: true });
          if (limite === 0) return interaction.reply({ content: 'Defina um limite numérico antes.', ephemeral: true });
          await canalVoz.setUserLimit(limite - 1);
          return interaction.reply({ content: `Vagas reduzidas para **${canalVoz.userLimit}**!`, ephemeral: true });
        }

        case 'rename': {
          await interaction.reply({ content: 'Digite o novo nome simples para sua call:', ephemeral: true });
          const filtro = m => m.author.id === interaction.user.id;
          const coletor = await interaction.channel.awaitMessages({ filter: filtro, max: 1, time: 30000 });
          
          if (coletor.size > 0) {
            const novoNome = coletor.first().content.replace(/[^a-zA-Z0-9 ]/g, '');
            await canalVoz.setName(novoNome).catch(() => {});
            try { await coletor.first().delete(); } catch(e) {}
            return interaction.followUp({ content: `Canal renomeado para **${novoNome}**!`, ephemeral: true });
          }
          return;
        }

        case 'delete':
          Voice.activeRooms.delete(canalVoz.id);
          await canalVoz.delete().catch(() => {});
          return interaction.reply({ content: 'Seu canal foi deletado com sucesso!', ephemeral: true });
      }
    }

    // --- INTERAÇÕES DOS BOTÕES DA LOJA ---
    if (interaction.isButton()) {
      if (interaction.customId === 'painel_comprar') {
        const shopData = Shop.getShop();

        const embedComprar = new EmbedBuilder()
          .setColor('#010101')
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
        const tempoTotal = userDb.tempoCall || 0;
        const horas = Math.floor(tempoTotal / 60);
        const minutos = tempoTotal % 60;

        return interaction.reply({ content: `
> ***<:icon14:1510099806230679723>  Conversões - .gg/apego***

> ***1000 mensagens <:icon12:1510099744469286942> 1000 moedas***
> ***1 hora (call) <:icon12:1510099744469286942> 250 moedas***

> <:icon15:1510099844214292702> ***Suas Estatísticas:***

> <:icon12:1510099744469286942> ***Tempo em Call:*** \`${horas}h ${minutos}m\`
> <:icon12:1510099744469286942> ***Total Mensagens:*** \`${userDb.mensagens || 0}\`
        `.trim(), components: [
          new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('exec_conv_msg').setLabel('Converter Mensagens').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId('exec_conv_tempo').setLabel('Converter Tempo').setStyle(ButtonStyle.Secondary),
            new ButtonBuilder().setCustomId('exec_conv_tudo').setLabel('Converter Tudo').setStyle(ButtonStyle.Secondary)
          )
        ], ephemeral: true });
      }

      if (interaction.customId === 'painel_saldo') {
        const tempoTotal = userDb.tempoCall || 0;
        const horas = Math.floor(tempoTotal / 60);
        const minutos = tempoTotal % 60;
        
        return interaction.reply({ content: `
> ***Saldo - .gg/apego***

> <:icon15:1510099844214292702> ***Suas Estatísticas:***

> <:icon12:1510099744469286942> ***Saldo Disponível:*** \`${userDb.saldo || 0} moedas\`
> <:icon12:1510099744469286942> ***Tempo em Call:*** \`${horas}h ${minutos}m\`
> <:icon12:1510099744469286942> ***Total Mensagens:*** \`${userDb.mensagens || 0}\`
        `.trim(), ephemeral: true });
      }

      if (interaction.customId === 'exec_conv_msg') {
        if ((userDb.mensagens || 0) < 1000) return interaction.reply({ content: 'Mensagens insuficientes para realizar a conversão.', ephemeral: true });
        User.update(interaction.user.id, (u) => { u.mensagens -= 1000; u.saldo = (u.saldo || 0) + 1000; });
        return interaction.reply({ content: 'Mensagens convertidas com sucesso!', ephemeral: true });
      }
      
      if (interaction.customId === 'exec_conv_tempo') {
        if ((userDb.tempoCall || 0) < 60) return interaction.reply({ content: 'Tempo em call insuficiente para realizar a conversão.', ephemeral: true });
        User.update(interaction.user.id, (u) => { u.tempoCall -= 60; u.saldo = (u.saldo || 0) + 250; });
        return interaction.reply({ content: 'Tempo de call convertido com sucesso!', ephemeral: true });
      }
      
      if (interaction.customId === 'exec_conv_tudo') {
        let conv = false;
        User.update(interaction.user.id, (u) => {
          if (u.mensagens >= 1000) { let m = Math.floor(u.mensagens/1000); u.mensagens -= m*1000; u.saldo = (u.saldo || 0) + m*1000; conv = true; }
          if (u.tempoCall >= 60) { let t = Math.floor(u.tempoCall/60); u.tempoCall -= t*60; u.saldo = (u.saldo || 0) + t*250; conv = true; }
        });
        if (conv) return interaction.reply({ content: 'Todo o seu saldo acumulado foi convertido com sucesso!', ephemeral: true });
        else return interaction.reply({ content: 'Você não possui saldo acumulado suficiente para converter.', ephemeral: true });
      }
    }

    // --- REPOSTAS DA SELEÇÃO DE ITENS ---
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId === 'menu_categorias') {
        const categoria = interaction.values[0];
        const shopData = Shop.getShop();
        
        if (categoria === 'cat_vips') {
          if (!shopData.vips || shopData.vips.length === 0) return interaction.reply({ content: 'Não há produtos VIP cadastrados na loja no momento.', ephemeral: true });
          const menu = new StringSelectMenuBuilder().setCustomId('menu_compra_vips').setPlaceholder('Escolha qual VIP comprar');
          shopData.vips.forEach(v => {
            const txtEstoque = v.estoque === "infinito" ? "Infinito" : `${v.estoque} un`;
            menu.addOptions(new StringSelectMenuOptionBuilder().setLabel(v.nome).setDescription(`Preço: ${v.preco} moedas | Estoque: ${txtEstoque}`).setValue(`buy_vip_${v.nome}`));
          });
          return interaction.reply({ content: 'Selecione o cargo que você quer adquirir:', components: [new ActionRowBuilder().addComponents(menu)], ephemeral: true });
        }
        
        if (categoria === 'cat_cargos') {
          if (!shopData.cargos || shopData.cargos.length === 0) return interaction.reply({ content: 'Não há cargos comuns cadastrados na loja no momento.', ephemeral: true });
          const menu = new StringSelectMenuBuilder().setCustomId('menu_compra_cargos').setPlaceholder('Escolha qual Cargo comprar');
          shopData.cargos.forEach(c => {
            const txtEstoque = c.estoque === "infinito" ? "Infinito" : `${c.estoque} un`;
            menu.addOptions(new StringSelectMenuOptionBuilder().setLabel(c.nome).setDescription(`Preço: ${c.preco} moedas | Estoque: ${txtEstoque}`).setValue(`buy_cargo_${c.nome}`));
          });
          return interaction.reply({ content: 'Selecione o cargo que você quer adquirir:', components: [new ActionRowBuilder().addComponents(menu)], ephemeral: true });
        }
      }

      if (interaction.customId === 'menu_compra_vips' || interaction.customId === 'menu_compra_cargos') {
        const isVip = interaction.customId === 'menu_compra_vips';
        const itemNome = interaction.values[0].replace(isVip ? 'buy_vip_' : 'buy_cargo_', '');
        const shopData = Shop.getShop();
        const listaProdutos = isVip ? shopData.vips : shopData.cargos;
        const item = listaProdutos.find(p => p.nome === itemNome);

        if (!item) return interaction.reply({ content: 'Produto não encontrado no catálogo.', ephemeral: true });
        if (item.estoque !== "infinito" && item.estoque <= 0) return interaction.reply({ content: 'Desculpe, este item encontra-se esgotado!', ephemeral: true });
        if (userDb.saldo < item.preco) return interaction.reply({ content: `Saldo de moedas insuficiente (\`${item.preco}\` moedas necessárias).`, ephemeral: true });

        const cargoAlvo = interaction.guild.roles.cache.get(item.roleId);
        if (!cargoAlvo) return interaction.reply({ content: 'O cargo associado a este item sumiu do servidor. Entre em contato com a gerência.', ephemeral: true });

        const maiorCargoBot = interaction.guild.members.me.roles.highest;
        if (cargoAlvo.position >= maiorCargoBot.position) {
          return interaction.reply({ content: `Falha na Hierarquia: Coloque a role do Bot acima do cargo **${cargoAlvo.name}** nas configurações locais.`, ephemeral: true });
        }

        try { await interaction.member.roles.add(cargoAlvo); } catch (err) { return interaction.reply({ content: 'Ocorreu uma falha interna do Discord ao aplicar o cargo.', ephemeral: true }); }

        User.update(interaction.user.id, (u) => { u.saldo -= item.preco; });

        const globalDb = readDB(); // Corrigido para usar a função global importada corretamente
        const target = isVip ? globalDb.shop.vips.find(v => v.nome === itemNome) : globalDb.shop.cargos.find(c => c.nome === itemNome);
        if (target && target.estoque !== "infinito") target.estoque -= 1;
        writeDB(globalDb); // Corrigido para usar a função global importada corretamente

        return interaction.reply({ content: `Parabéns! O cargo **${cargoAlvo.name}** foi adicionado ao seu perfil com sucesso!`, ephemeral: true });
      }
    }
  }
};
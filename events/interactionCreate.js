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
        return interaction.reply({ content: '<:lixeira:1509969753601605662> Você precisa estar conectado em uma call criada pelo sistema para usar este painel.', ephemeral: true });
      }

      const donoId = Voice.activeRooms.get(canalVoz.id);

      if (acao === 'claim') {
        if (donoId === interaction.user.id) {
          return interaction.reply({ content: '<:coroa:1509969711520026744> Você já é o proprietário desta sala.', ephemeral: true });
        }
        const donoAntigoNaCall = canalVoz.members.has(donoId);
        if (!donoAntigoNaCall) {
          Voice.activeRooms.set(canalVoz.id, interaction.user.id);
          await canalVoz.setName(`${interaction.user.username}`).catch(() => {});
          return interaction.reply({ content: '<:coroa:1509969711520026744> Você assumiu a posse desta sala!', ephemeral: true });
        } else {
          return interaction.reply({ content: '<:lixeira:1509969753601605662> Você não pode reivindicar esta sala enquanto o proprietário atual estiver nela.', ephemeral: true });
        }
      }

      if (!donoId || donoId !== interaction.user.id) {
        return interaction.reply({ content: '<:lixeira:1509969753601605662> Você não possui a propriedade deste canal de voz.', ephemeral: true });
      }

      switch (acao) {
        case 'lock':
          await canalVoz.permissionOverwrites.edit(interaction.guild.roles.everyone.id, { Connect: false });
          return interaction.reply({ content: '<:trancado:1509968883853955255> Sala trancada com sucesso!', ephemeral: true });

        case 'unlock':
          await canalVoz.permissionOverwrites.edit(interaction.guild.roles.everyone.id, { Connect: true });
          return interaction.reply({ content: '<:destrancado:1509968930192621711> Sala destrancada com sucesso!', ephemeral: true });

        case 'ghost':
          await canalVoz.permissionOverwrites.edit(interaction.guild.roles.everyone.id, { ViewChannel: false });
          return interaction.reply({ content: '<:sem_ver:1509968795018723418> Sala ocultada com sucesso!', ephemeral: true });

        case 'reveal':
          await canalVoz.permissionOverwrites.edit(interaction.guild.roles.everyone.id, { ViewChannel: true });
          return interaction.reply({ content: '<:vendo:1509968841927819485> Sala agora está visível!', ephemeral: true });

        case 'info': {
          const proprietario = interaction.guild.members.cache.get(donoId);
          const limitTxt = canalVoz.userLimit === 0 ? 'Infinito' : `${canalVoz.userLimit} usuários`;
          return interaction.reply({ content: `<:folha:1509969404148973719> **Informações do Canal:**\n> **Dono:** ${proprietario ? proprietario.user.username : 'Desconhecido'}\n> **Limite:** \`${limitTxt}\`\n> **Conectados:** \`${canalVoz.members.size}\``, ephemeral: true });
        }

        case 'mais': {
          const limite = canalVoz.userLimit;
          if (limite === 99) return interaction.reply({ content: '<:mais:1509968969769947288> Limite máximo atingido (99).', ephemeral: true });
          const novoLimite = limite === 0 ? (canalVoz.members.size + 1) : (limite + 1);
          await canalVoz.setUserLimit(novoLimite > 99 ? 99 : novoLimite);
          return interaction.reply({ content: `<:mais:1509968969769947288> Vagas aumentadas para **${canalVoz.userLimit}**!`, ephemeral: true });
        }

        case 'menos': {
          const limite = canalVoz.userLimit;
          if (limite === 1) return interaction.reply({ content: '<:icon15:1509647273426948228> O limite mínimo é de 1 vaga.', ephemeral: true });
          if (limite === 0) return interaction.reply({ content: '<:icon15:1509647273426948228> Defina um limite numérico antes.', ephemeral: true });
          await canalVoz.setUserLimit(limite - 1);
          return interaction.reply({ content: '<:icon15:1509647273426948228> Vagas reduzidas para **${canalVoz.userLimit}**!', ephemeral: true });
        }

        case 'rename': {
          await interaction.reply({ content: '<:renomear:1509969159738494976> Digite o novo nome simples para sua call:', ephemeral: true });
          const filtro = m => m.author.id === interaction.user.id;
          const coletor = await interaction.channel.awaitMessages({ filter: filtro, max: 1, time: 30000 });
          
          if (coletor.size > 0) {
            const novoNome = coletor.first().content.replace(/[^a-zA-Z0-9 ]/g, '');
            await canalVoz.setName(novoNome).catch(() => {});
            try { await coletor.first().delete(); } catch(e) {}
            return interaction.followUp({ content: `<:renomear:1509969159738494976> Canal renomeado para **${novoNome}**!`, ephemeral: true });
          }
          return;
        }

        case 'delete':
          Voice.activeRooms.delete(canalVoz.id);
          await canalVoz.delete().catch(() => {});
          return interaction.reply({ content: `<:lixeira:1509969753601605662> Seu canal foi deletado com sucesso!`, ephemeral: true });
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
        const horas = Math.floor(userDb.tempoCall / 60);
        const minutos = userDb.tempoCall % 60;

        const embedConv = new EmbedBuilder()
          .setColor('#010101')
          .setDescription(`
# <:icon9:1506486580917833751> **Conversões - Apego**
> 1000 mensagens <:icon9:1506486580917833751> 1000 moedas
> 1 hora (call) <:icon9:1506486580917833751> 250 moedas

# <:estatisticas:1509971511635869781> **Suas Estatísticas:**
> <:moeda:1509971361521467530> **Saldo Disponível:** \`${userDb.saldo} moedas\`
> <:microfone:1509972701937402039> **Tempo em Call:** \`${horas}h ${minutos}m\`
> <:mensagem:1509973010516279347> **Total Mensagens:** \`${userDb.mensagens}\`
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
          .setColor('#010101')
          .setDescription(`
# <:estatisticas:1509971511635869781> **Suas Estatísticas:**
> <:moeda:1509971361521467530> **Saldo Disponível:** \`${userDb.saldo} moedas\`
> <:microfone:1509972701937402039> **Tempo em Call:** \`${horas}h ${minutos}m\`
> <:mensagem:1509973010516279347> **Total Mensagens:** \`${userDb.mensagens}\`
          `);
        return interaction.reply({ embeds: [embedSaldo], ephemeral: true });
      }

      if (interaction.customId === 'exec_conv_msg') {
        if (userDb.mensagens < 1000) return interaction.reply({ content: '<:icon9:1506486580917833751> Mensagens insuficientes para realizar a conversão.', ephemeral: true });
        User.update(interaction.user.id, (u) => { u.mensagens -= 1000; u.saldo += 1000; });
        return interaction.reply({ content: '<:icon9:1506486580917833751> Mensagens convertidas com sucesso!', ephemeral: true });
      }
      
      if (interaction.customId === 'exec_conv_tempo') {
        if (userDb.tempoCall < 60) return interaction.reply({ content: '<:icon9:1506486580917833751> Tempo em call insuficiente para realizar a conversão.', ephemeral: true });
        User.update(interaction.user.id, (u) => { u.tempoCall -= 60; u.saldo += 250; });
        return interaction.reply({ content: '<:icon9:1506486580917833751> Tempo de call convertido com sucesso!', ephemeral: true });
      }
      
      if (interaction.customId === 'exec_conv_tudo') {
        let conv = false;
        User.update(interaction.user.id, (u) => {
          if (u.mensagens >= 1000) { let m = Math.floor(u.mensagens/1000); u.mensagens -= m*1000; u.saldo += m*1000; conv = true; }
          if (u.tempoCall >= 60) { let t = Math.floor(u.tempoCall/60); u.tempoCall -= t*60; u.saldo += t*250; conv = true; }
        });
        if (conv) return interaction.reply({ content: '<:icon9:1506486580917833751> Todo o seu saldo acumulado foi convertido com sucesso!', ephemeral: true });
        else return interaction.reply({ content: '<:icon9:1506486580917833751> Você não possui saldo acumulado suficiente para converter.', ephemeral: true });
      }
    }

    // --- PAINEL ADMINISTRATIVO E SELEÇÃO DE CATEGORIAS ---
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId === 'painel_admin_opcoes') {
        if (interaction.user.id !== ADMIN_ID) return interaction.reply({ content: "<:lixeira:1509969753601605662> Sem permissão administrativa.", ephemeral: true });
        const escolha = interaction.values[0];
        const filtro = m => m.author.id === interaction.user.id;

        if (escolha === 'adm_adicionar') {
          await interaction.update({ content: "<:renomear:1509969159738494976> **[Passo 1/5]** Nome do Produto simples:", embeds: [], components: [] });
          const cNome = await interaction.channel.awaitMessages({ filter: filtro, max: 1, time: 60000 });
          if (!cNome.size) return;
          const nome = cNome.first().content; try { await cNome.first().delete(); } catch(e) {}

          await interaction.editReply({ content: "<:renomear:1509969159738494976> **[Passo 2/5]** Digite exatamente \`VIP\` ou \`Cargo\`:" });
          const cTipo = await interaction.channel.awaitMessages({ filter: filtro, max: 1, time: 60000 });
          if (!cTipo.size) return;
          const tipo = cTipo.first().content.toLowerCase() === 'vip' ? 'vips' : 'cargos'; try { await cTipo.first().delete(); } catch(e) {}

          await interaction.editReply({ content: "<:renomear:1509969159738494976> **[Passo 3/5]** Insira o ID numérico do cargo no Discord:" });
          const cIdCargo = await interaction.channel.awaitMessages({ filter: filtro, max: 1, time: 60000 });
          if (!cIdCargo.size) return;
          const roleId = cIdCargo.first().content.trim(); try { await cIdCargo.first().delete(); } catch(e) {}

          await interaction.editReply({ content: "<:moeda:1509971361521467530> **[Passo 4/5]** Preço em moedas:" });
          const cPreco = await interaction.channel.awaitMessages({ filter: filtro, max: 1, time: 60000 });
          if (!cPreco.size) return;
          const preco = parseInt(cPreco.first().content); try { await cPreco.first().delete(); } catch(e) {}

          await interaction.editReply({ content: "<:renomear:1509969159738494976> **[Passo 5/5]** Estoque limitado? (**S** para Sim / **N** para Infinito):" });
          const cRespEstoque = await interaction.channel.awaitMessages({ filter: filtro, max: 1, time: 60000 });
          if (!cRespEstoque.size) return;
          const resp = cRespEstoque.first().content.toUpperCase().trim(); try { await cRespEstoque.first().delete(); } catch(e) {}

          let estoque = "infinito";
          if (resp === 'S') {
            await interaction.editReply({ content: "<:mais:1509968969769947288> Quantidade inicial em estoque:" });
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

          return interaction.editReply({ content: `<:coroa:1509969711520026744> Produto **${nome}** cadastrado e adicionado com sucesso!`, ephemeral: true });
        }

        if (escolha === 'adm_remover') {
          await interaction.update({ content: "<:lixeira:1509969753601605662> Digite o nome exato do item para remover:", embeds: [], components: [] });
          const cRem = await interaction.channel.awaitMessages({ filter: filtro, max: 1, time: 60000 });
          if (!cRem.size) return;
          const nomeRemover = cRem.first().content; try { await cRem.first().delete(); } catch(e) {}

          const dbGlobal = require('../config/database').readDB();
          if(dbGlobal.shop) {
            if(dbGlobal.shop.vips) dbGlobal.shop.vips = dbGlobal.shop.vips.filter(v => v.nome !== nomeRemover);
            if(dbGlobal.shop.cargos) dbGlobal.shop.cargos = dbGlobal.shop.cargos.filter(c => c.nome !== nomeRemover);
          }
          require('../config/database').writeDB(dbGlobal);

          return interaction.editReply({ content: `<:lixeira:1509969753601605662> Item removido de catálogo com sucesso!`, ephemeral: true });
        }
      }

      if (interaction.customId === 'menu_categorias') {
        const categoria = interaction.values[0];
        const shopData = Shop.getShop();
        
        if (categoria === 'cat_vips') {
          if (!shopData.vips || shopData.vips.length === 0) return interaction.reply({ content: '<:lixeira:1509969753601605662> Não há produtos VIP cadastrados na loja no momento.', ephemeral: true });
          const menu = new StringSelectMenuBuilder().setCustomId('menu_compra_vips').setPlaceholder('Escolha qual VIP comprar');
          shopData.vips.forEach(v => {
            const txtEstoque = v.estoque === "infinito" ? "Infinito" : `${v.estoque} un`;
            menu.addOptions(new StringSelectMenuOptionBuilder().setLabel(v.nome).setDescription(`Preço: ${v.preco} moedas | Estoque: ${txtEstoque}`).setValue(`buy_vip_${v.nome}`));
          });
          return interaction.reply({ content: '<:icon7:1505565153779912884> Escolha o plano VIP desejado abaixo:', components: [new ActionRowBuilder().addComponents(menu)], ephemeral: true });
        }
        
        if (categoria === 'cat_cargos') {
          if (!shopData.cargos || shopData.cargos.length === 0) return interaction.reply({ content: '<:lixeira:1509969753601605662> Não há cargos comuns cadastrados na loja no momento.', ephemeral: true });
          const menu = new StringSelectMenuBuilder().setCustomId('menu_compra_cargos').setPlaceholder('Escolha qual Cargo comprar');
          shopData.cargos.forEach(c => {
            const txtEstoque = c.estoque === "infinito" ? "Infinito" : `${c.estoque} un`;
            menu.addOptions(new StringSelectMenuOptionBuilder().setLabel(c.nome).setDescription(`Preço: ${c.preco} moedas | Estoque: ${txtEstoque}`).setValue(`buy_cargo_${c.nome}`));
          });
          return interaction.reply({ content: '<:icon7:1505565153779912884> Selecione o cargo que você quer adquirir:', components: [new ActionRowBuilder().addComponents(menu)], ephemeral: true });
        }
      }

      if (interaction.customId === 'menu_compra_vips' || interaction.customId === 'menu_compra_cargos') {
        const isVip = interaction.customId === 'menu_compra_vips';
        const itemNome = interaction.values[0].replace(isVip ? 'buy_vip_' : 'buy_cargo_', '');
        const shopData = Shop.getShop();
        const listaProdutos = isVip ? shopData.vips : shopData.cargos;
        const item = listaProdutos.find(p => p.nome === itemNome);

        if (!item) return interaction.reply({ content: '<:lixeira:1509969753601605662> Produto não encontrado no catálogo.', ephemeral: true });
        if (item.estoque !== "infinito" && item.estoque <= 0) return interaction.reply({ content: '<:lixeira:1509969753601605662> Desculpe, este item encontra-se esgotado!', ephemeral: true });
        if (userDb.saldo < item.preco) return interaction.reply({ content: `<:lixeira:1509969753601605662> Saldo de moedas insuficiente (\`${item.preco}\` moedas necessárias).`, ephemeral: true });

        const cargoAlvo = interaction.guild.roles.cache.get(item.roleId);
        if (!cargoAlvo) return interaction.reply({ content: '<:lixeira:1509969753601605662> O cargo associado a este item sumiu do servidor. Entre em contato com a gerência.', ephemeral: true });

        const maiorCargoBot = interaction.guild.members.me.roles.highest;
        if (cargoAlvo.position >= maiorCargoBot.position) {
          return interaction.reply({ content: `<:lixeira:1509969753601605662> Falha na Hierarquia: Coloque a role do Bot acima do cargo **${cargoAlvo.name}** nas configurações locais.`, ephemeral: true });
        }

        try {
          await interaction.member.roles.add(cargoAlvo);
        } catch (err) {
          return interaction.reply({ content: '<:lixeira:1509969753601605662> Ocorreu uma falha interna do Discord ao aplicar o cargo.', ephemeral: true });
        }

        User.update(interaction.user.id, (u) => { u.saldo -= item.preco; });

        const globalDb = require('../config/database').readDB();
        const target = isVip ? globalDb.shop.vips.find(v => v.nome === itemNome) : globalDb.shop.cargos.find(c => c.nome === itemNome);
        if (target && target.estoque !== "infinito") {
          target.estoque -= 1;
        }
        require('../config/database').writeDB(globalDb);

        return interaction.reply({ content: `<:coroa:1509969711520026744> Parabéns! O cargo **${cargoAlvo.name}** foi adicionado ao seu perfil com sucesso!`, ephemeral: true });
      }
    }
  }
};
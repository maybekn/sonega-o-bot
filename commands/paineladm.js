const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');

module.exports = {
  name: 'paineladm',
  async execute(message) {
    const ADMIN_ID = process.env.ADMIN_ID || "1503881377211355249";
    if (message.author.id !== ADMIN_ID) return;

    // Atualizado com a cor #010101 (Preto puro)
    const embedPainel = new EmbedBuilder()
      .setTitle("⚙️ Painel Administrativo - Loja")
      .setDescription("Selecione uma das opções abaixo para gerenciar os produtos da loja.")
      .setColor("#010101");

    const menuPainel = new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('painel_admin_opcoes')
        .setPlaceholder('Escolha uma ação administrativa...')
        .addOptions([
          { label: '➕ Adicionar Item', value: 'adm_adicionar', description: 'Cadastrar um novo cargo ou VIP na loja' },
          { label: '🗑️ Remover Item', value: 'adm_remover', description: 'Retirar um item cadastrado' }
        ])
    );

    await message.reply({ embeds: [embedPainel], components: [menuPainel], ephemeral: true });
    try { await message.delete(); } catch (e) {}
  }
};
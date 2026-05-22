module.exports = {
  name: 'ready',
  once: true,
  execute(client) {
    console.log(`🚀 Sonegação local ligada! Luna operando como: ${client.user.tag}`);
  }
};
const express = require('express');
const path = require('path');
const packageInfo = require('./package.json');

const app = express();
const PORT = process.env.PORT || 10000;

app.disable('x-powered-by');
app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'healthy',
    app: 'BLACKJACK AI',
    version: packageInfo.version
  });
});

app.get('/api/status', (req, res) => {
  res.json({
    success: true,
    app: 'BLACKJACK AI',
    version: packageInfo.version,
    ruleset: 'NetEnt Classic Blackjack Touch',
    strategy: 'basic-strategy-reference'
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

if (require.main === module) {
  const server = app.listen(PORT, () => {
    console.log(`BLACKJACK AI v${packageInfo.version} actif sur le port ${server.address().port}`);
  });
}

module.exports = app;

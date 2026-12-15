const express = require('express');
const path = require('path');
const BlackjackRules = require('./rules');

const app = express();
const PORT = process.env.PORT || 10000;

// Évite qu'un navigateur mobile réutilise un ancien HTML ou des scripts périmés.
app.use((req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
});

app.use(express.static(path.join(__dirname, 'public')));

app.get('/rules.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'rules.js'));
});

app.get('/insurance.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'insurance.js'));
});

app.get('/strategy.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'strategy.js'));
});

app.get('/split-hands.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'split-hands.js'));
});

app.get('/dealer-odds.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'dealer-odds.js'));
});

app.get('/strategy-matrix.js', (req, res) => {
  res.sendFile(path.join(__dirname, 'strategy-matrix.js'));
});

app.get('/api/status', (req, res) => {
  res.json({
    success: true,
    app: 'BLACKJACK AI',
    version: '10.2.1',
    rules: BlackjackRules
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log('BLACKJACK AI actif sur le port ' + PORT);
});

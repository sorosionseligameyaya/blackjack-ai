const express = require('express');
const path = require('path');
const BlackjackRules = require('./rules');

const app = express();
const PORT = process.env.PORT || 10000;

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
    version: '10.0.0',
    rules: BlackjackRules
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log('BLACKJACK AI actif sur le port ' + PORT);
});

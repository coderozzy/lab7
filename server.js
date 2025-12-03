const express = require('express');
const WebSocket = require('ws');
const http = require('http');
const cors = require('cors');

const app = express();
const server = http.createServer(app);

app.use(cors());
app.use(express.json());

const enemyTypes = ['ork', 'goblin', 'troll'];
const baseStats = {
  ork: { strength: 12, stamina: 100 },
  goblin: { strength: 10, stamina: 100 },
  troll: { strength: 18, stamina: 100 },
};

app.get('/api/enemy', (req, res) => {
  const race = enemyTypes[Math.floor(Math.random() * enemyTypes.length)];
  const base = baseStats[race];
  
  const strength = base.strength + Math.floor(Math.random() * 6) - 2;
  const stamina = 80 + Math.floor(Math.random() * 41);
  
  res.json({
    race,
    strength: Math.max(1, strength),
    stamina: Math.max(1, stamina),
  });
});

const wss = new WebSocket.Server({ server });

const clients = new Set();

wss.on('connection', (ws) => {
  console.log('Client connected');
  clients.add(ws);

  const eventInterval = setInterval(() => {
    if (ws.readyState === WebSocket.OPEN) {
      if (Math.random() < 0.3) {
        const eventType = Math.random() < 0.5 ? 'strength_boost' : 'stamina_boost';
        
        let event;
        if (eventType === 'strength_boost') {
          const boost = Math.floor(Math.random() * 5) + 1;
          event = {
            type: 'strength_boost',
            value: boost,
            message: `⚡ MIRACULOUS EVENT: Enemy gains ${boost} strength!`,
          };
        } else {
          const boost = Math.floor(Math.random() * 20) + 10;
          event = {
            type: 'stamina_boost',
            value: boost,
            message: `💚 MIRACULOUS EVENT: Enemy recovers ${boost} stamina!`,
          };
        }
        
        ws.send(JSON.stringify(event));
        console.log('Sent random event:', event);
      }
    }
  }, 3000 + Math.random() * 5000);

  ws.on('close', () => {
    console.log('Client disconnected');
    clients.delete(ws);
    clearInterval(eventInterval);
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
    clients.delete(ws);
    clearInterval(eventInterval);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://0.0.0.0:${PORT}`);
  console.log(`WebSocket server running on ws://0.0.0.0:${PORT}`);
});


import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import { STARTING_DECK, ENEMIES, EVENT_POOL, CARD_POOL, MAX_ENERGY, HAND_SIZE, MAX_HAND_SIZE, shuffle, generateUUID } from './gameData.js';

const app = express();
app.use(cors());

const server = createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

// Basic room management
const rooms = {}; 

const createPlayer = (id, name, isAI = false) => ({
  id,
  name,
  isAI,
  maxHp: 80,
  currentHp: 80,
  block: 0,
  vulnerable: 0,
  weak: 0,
  energy: MAX_ENERGY,
  gold: 0,
  deck: STARTING_DECK.map(c => ({ ...c, instanceId: generateUUID() })),
  draw: [],
  hand: [],
  discard: [],
  exhaust: []
});

const getRoom = (roomId) => {
  if (!rooms[roomId]) {
    rooms[roomId] = {
      id: roomId,
      players: [],
      phase: 'LOBBY', // LOBBY, MAP, BATTLE, EVENT, REWARD, GAME_OVER, VICTORY
      floor: 1,
      messages: [],
      enemy: null,
      turn: 0,
      currentPlayerIndex: 0,
      currentEvent: null,
      rewardCards: []
    };
  }
  return rooms[roomId];
};

const broadcastState = (roomId) => {
  if (rooms[roomId]) {
    io.to(roomId).emit('gameState', rooms[roomId]);
  }
};

const logMessage = (room, msg) => {
  room.messages = [msg, ...room.messages].slice(0, 5);
  broadcastState(room.id);
};

const drawCards = (player, count) => {
  let cardsToDraw = count;
  while (cardsToDraw > 0 && player.hand.length < MAX_HAND_SIZE) {
    if (player.draw.length === 0) {
      if (player.discard.length === 0) break;
      player.draw = shuffle(player.discard);
      player.discard = [];
    }
    const card = player.draw.pop();
    if (card) {
      player.hand.push(card);
      cardsToDraw--;
    }
  }
};

const startBattle = (room) => {
  const floor = room.floor;
  const enemyData = ENEMIES[Math.min(Math.floor((floor - 1) / 3), ENEMIES.length - 1)];
  const hpVariance = Math.floor(Math.random() * 20) - 10;
  
  room.enemy = {
    ...enemyData,
    maxHp: enemyData.maxHp + hpVariance,
    currentHp: enemyData.maxHp + hpVariance,
    block: 0,
    vulnerable: 0,
    weak: 0,
    intent: "UNKNOWN",
    intentValue: 0,
  };
  
  room.players.forEach(p => {
    if(p.currentHp > 0) {
      p.block = 0;
      p.energy = MAX_ENERGY;
      p.vulnerable = 0;
      p.weak = 0;
      p.draw = shuffle([...p.deck]);
      p.hand = [];
      p.discard = [];
      p.exhaust = [];
      drawCards(p, HAND_SIZE);
    }
  });

  room.enemy = pickEnemyIntent(room.enemy, room.floor);
  room.turn = 1;
  room.currentPlayerIndex = 0;
  
  // Skip dead players
  while (room.currentPlayerIndex < room.players.length && room.players[room.currentPlayerIndex].currentHp <= 0) {
    room.currentPlayerIndex++;
  }
  
  room.phase = 'BATTLE';
  logMessage(room, `Battle started against ${room.enemy.name}!`);
  
  checkAITurn(room);
};

const pickEnemyIntent = (enemy, floor) => {
  const r = Math.random();
  let type = "ATTACK";
  let val = 0;
  if (r < 0.65) {
    type = "ATTACK";
    val = Math.floor(Math.random() * (5 + floor)) + 8;
  } else if (r < 0.9) {
    type = "DEFEND";
    val = 10 + Math.floor(floor * 2);
  } else {
    type = "BUFF";
    val = 0; 
  }
  return { ...enemy, intent: type, intentValue: val };
};

const nextTurn = (room) => {
  const currentPlayer = room.players[room.currentPlayerIndex];
  if (currentPlayer && currentPlayer.currentHp > 0) {
    currentPlayer.discard = [...currentPlayer.discard, ...currentPlayer.hand];
    currentPlayer.hand = [];
  }

  // Move to next alive player
  do {
    room.currentPlayerIndex++;
  } while (room.currentPlayerIndex < room.players.length && room.players[room.currentPlayerIndex].currentHp <= 0);

  if (room.currentPlayerIndex >= room.players.length) {
    // Enemy turn
    executeEnemyTurn(room);
  } else {
    // Next player's turn
    const nextPlayer = room.players[room.currentPlayerIndex];
    nextPlayer.energy = MAX_ENERGY;
    nextPlayer.block = 0;
    nextPlayer.vulnerable = Math.max(0, nextPlayer.vulnerable - 1);
    drawCards(nextPlayer, HAND_SIZE);
    broadcastState(room.id);
    checkAITurn(room);
  }
};

const executeEnemyTurn = (room) => {
  const enemy = room.enemy;
  if (!enemy || enemy.currentHp <= 0) return;

  const alivePlayers = room.players.filter(p => p.currentHp > 0);
  if (alivePlayers.length === 0) {
    room.phase = 'GAME_OVER';
    broadcastState(room.id);
    return;
  }

  if (enemy.intent === "ATTACK") {
    // Pick random alive player
    const target = alivePlayers[Math.floor(Math.random() * alivePlayers.length)];
    let damage = enemy.intentValue;
    if (target.vulnerable > 0) damage = Math.floor(damage * 1.5);
    
    const blockBlocked = Math.min(target.block, damage);
    const hpDamage = Math.max(0, damage - blockBlocked);
    
    target.currentHp = Math.max(0, target.currentHp - hpDamage);
    logMessage(room, `${enemy.name} attacks ${target.name} for ${hpDamage} damage!`);
    
    if (target.currentHp <= 0) {
      logMessage(room, `${target.name} has fallen!`);
    }
  } else if (enemy.intent === "DEFEND") {
    enemy.block += enemy.intentValue;
    logMessage(room, `${enemy.name} gains ${enemy.intentValue} block.`);
  } else if (enemy.intent === "BUFF") {
    logMessage(room, `${enemy.name} buffs itself.`);
  }

  setTimeout(() => {
    if (room.players.every(p => p.currentHp <= 0)) {
      room.phase = 'GAME_OVER';
    } else {
      room.turn++;
      room.enemy = pickEnemyIntent(room.enemy, room.floor);
      room.enemy.block = 0;
      room.enemy.vulnerable = Math.max(0, room.enemy.vulnerable - 1);
      
      room.currentPlayerIndex = 0;
      while (room.currentPlayerIndex < room.players.length && room.players[room.currentPlayerIndex].currentHp <= 0) {
        room.currentPlayerIndex++;
      }
      
      const firstPlayer = room.players[room.currentPlayerIndex];
      if (firstPlayer) {
        firstPlayer.energy = MAX_ENERGY;
        firstPlayer.block = 0;
        firstPlayer.vulnerable = Math.max(0, firstPlayer.vulnerable - 1);
        drawCards(firstPlayer, HAND_SIZE);
      }
    }
    broadcastState(room.id);
    checkAITurn(room);
  }, 1000);
};

const checkAITurn = (room) => {
  if (room.phase !== 'BATTLE') return;
  const currentPlayer = room.players[room.currentPlayerIndex];
  if (currentPlayer && currentPlayer.isAI && currentPlayer.currentHp > 0) {
    setTimeout(() => {
      // AI Logic: play random playable cards until out of energy, then end turn
      let played = false;
      for (let i = 0; i < currentPlayer.hand.length; i++) {
        const card = currentPlayer.hand[i];
        if (currentPlayer.energy >= card.cost) {
          playCard(room, currentPlayer.id, card.instanceId);
          played = true;
          break; // play one card, checkAITurn will be called again or nextTurn
        }
      }
      if (!played) {
        nextTurn(room);
      } else {
        setTimeout(() => checkAITurn(room), 1000); // Wait 1s between plays
      }
    }, 1500);
  }
};

const playCard = (room, playerId, cardInstanceId) => {
  if (room.phase !== 'BATTLE') return;
  const player = room.players[room.currentPlayerIndex];
  if (!player || player.id !== playerId || player.currentHp <= 0) return;

  const cardIndex = player.hand.findIndex(c => c.instanceId === cardInstanceId);
  if (cardIndex === -1) return;
  
  const card = player.hand[cardIndex];
  if (player.energy < card.cost) return;

  player.energy -= card.cost;
  player.hand.splice(cardIndex, 1);
  
  if (card.exhaust) {
    player.exhaust.push(card);
  } else {
    player.discard.push(card);
  }

  logMessage(room, `${player.name} plays ${card.name}.`);

  if (card.type === "ATTACK" && room.enemy) {
    let damage = card.value;
    if (room.enemy.vulnerable > 0) damage = Math.floor(damage * 1.5);
    
    let actualDamage = Math.max(0, damage - room.enemy.block);
    room.enemy.block = Math.max(0, room.enemy.block - damage);
    room.enemy.currentHp = Math.max(0, room.enemy.currentHp - actualDamage);
    
    if (card.id === "bash") room.enemy.vulnerable += 2;
    if (card.id === "feed" && room.enemy.currentHp <= 0) {
      player.maxHp += 3;
      player.currentHp += 3;
    }

    if (room.enemy.currentHp <= 0) {
      logMessage(room, `${room.enemy.name} defeated!`);
      setTimeout(() => {
        room.phase = 'REWARD';
        room.rewardCards = CARD_POOL.sort(() => 0.5 - Math.random()).slice(0, 3);
        const goldReward = Math.floor(Math.random() * 20) + 15;
        room.players.forEach(p => { if(p.currentHp > 0) p.gold += goldReward; });
        room.floor++;
        broadcastState(room.id);
      }, 1000);
    }
  } else if (card.type === "SKILL") {
    if (card.value > 0) {
      player.block += card.value;
    }
    if (card.description.includes("Draw")) {
      drawCards(player, 1);
    }
  }
  
  broadcastState(room.id);
};

const handleDisconnect = (socket) => {
  for (const roomId in rooms) {
    const room = rooms[roomId];
    const player = room.players.find(p => p.id === socket.id);
    if (player) {
      player.isAI = true;
      logMessage(room, `${player.name} disconnected. AI took over.`);
      broadcastState(roomId);
      
      // If it's this player's turn, trigger AI
      if (room.phase === 'BATTLE' && room.players[room.currentPlayerIndex] === player) {
        checkAITurn(room);
      }
    }
  }
};

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('joinRoom', ({ roomId, playerName }) => {
    socket.join(roomId);
    const room = getRoom(roomId);
    
    // Check if reconnecting by name
    const existingPlayer = room.players.find(p => p.name === playerName && p.isAI);
    if (existingPlayer) {
      existingPlayer.id = socket.id; // update ID
      existingPlayer.isAI = false;
      logMessage(room, `${playerName} reconnected!`);
    } else if (room.players.length < 4 && room.phase === 'LOBBY') {
      const newPlayer = createPlayer(socket.id, playerName);
      room.players.push(newPlayer);
      logMessage(room, `${playerName} joined the room.`);
    } else {
      socket.emit('error', 'Room full or game already started');
      return;
    }
    broadcastState(roomId);
  });

  socket.on('fillWithAI', (roomId) => {
    const room = getRoom(roomId);
    if (room && room.phase === 'LOBBY') {
      while (room.players.length < 4) {
        const aiPlayer = createPlayer(generateUUID(), `AI Bot ${room.players.length + 1}`, true);
        room.players.push(aiPlayer);
      }
      logMessage(room, `Room filled with AI bots.`);
      broadcastState(roomId);
    }
  });

  socket.on('startGame', (roomId) => {
    const room = getRoom(roomId);
    if (room && room.phase === 'LOBBY') {
      room.phase = 'MAP';
      logMessage(room, `Game started!`);
      broadcastState(roomId);
    }
  });

  socket.on('startBattle', (roomId) => {
    const room = getRoom(roomId);
    if (room && room.phase === 'MAP') {
      startBattle(room);
    }
  });

  socket.on('playCard', ({ roomId, cardInstanceId }) => {
    const room = getRoom(roomId);
    if (room) {
      playCard(room, socket.id, cardInstanceId);
    }
  });

  socket.on('endTurn', (roomId) => {
    const room = getRoom(roomId);
    if (room && room.phase === 'BATTLE') {
      const player = room.players[room.currentPlayerIndex];
      if (player && player.id === socket.id) {
        nextTurn(room);
      }
    }
  });

  socket.on('triggerEvent', (roomId) => {
    const room = getRoom(roomId);
    if (room && room.phase === 'MAP') {
      room.phase = 'EVENT';
      const randomEvent = EVENT_POOL[Math.floor(Math.random() * EVENT_POOL.length)];
      room.currentEvent = randomEvent;
      
      // Apply effect immediately to all alive players
      room.players.forEach(p => {
        if(p.currentHp <= 0) return;
        if (randomEvent.effectType === "HEAL") {
          p.currentHp = Math.min(p.maxHp, p.currentHp + randomEvent.value);
        } else if (randomEvent.effectType === "DAMAGE") {
          p.currentHp = Math.max(1, p.currentHp - randomEvent.value);
        } else if (randomEvent.effectType === "GOLD") {
          p.gold = Math.max(0, p.gold + randomEvent.value);
        }
      });
      broadcastState(roomId);
    }
  });

  socket.on('continueEvent', (roomId) => {
    const room = getRoom(roomId);
    if (room && room.phase === 'EVENT') {
      room.floor++;
      room.phase = 'MAP';
      broadcastState(roomId);
    }
  });

  socket.on('pickReward', ({ roomId, cardId }) => {
    const room = getRoom(roomId);
    if (room && room.phase === 'REWARD') {
      const card = CARD_POOL.find(c => c.id === cardId);
      if (card) {
        const player = room.players.find(p => p.id === socket.id);
        if (player) {
          player.deck.push({ ...card, instanceId: generateUUID() });
        }
      }
    }
  });

  socket.on('skipReward', (roomId) => {
    // We can let anyone skip for now to simplify
    const room = getRoom(roomId);
    if (room && room.phase === 'REWARD') {
      room.phase = 'MAP';
      broadcastState(roomId);
    }
  });

  socket.on('chatMessage', ({ roomId, message }) => {
    const room = getRoom(roomId);
    if (room) {
      const player = room.players.find(p => p.id === socket.id);
      const name = player ? player.name : 'Unknown';
      io.to(roomId).emit('chat', { sender: name, message });
    }
  });

  socket.on('quitGame', (roomId) => {
    const room = getRoom(roomId);
    if (room) {
      const player = room.players.find(p => p.id === socket.id);
      if (player) {
        player.isAI = true;
        logMessage(room, `${player.name} quit the game. AI took over.`);
        broadcastState(roomId);
        if (room.phase === 'BATTLE' && room.players[room.currentPlayerIndex] === player) {
          checkAITurn(room);
        }
      }
    }
  });

  socket.on('disconnect', () => {
    handleDisconnect(socket);
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

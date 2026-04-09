import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { io, Socket } from "socket.io-client";
import { 
  Sword, Shield, Heart, Zap, Sparkles, Skull, 
  Map as MapIcon, RotateCcw, Play, Hand, Search, 
  Flame, HelpCircle, Ban, Send, UserX, UserCheck, Languages
} from "lucide-react";
import { i18n } from "./i18n";

// --- Configuration & Types ---
type CardType = "ATTACK" | "SKILL" | "POWER";
type EnemyIntentType = "ATTACK" | "DEFEND" | "BUFF" | "UNKNOWN";
type GamePhase = "LOBBY" | "MAP" | "BATTLE" | "EVENT" | "REWARD" | "GAME_OVER" | "VICTORY";

interface Card {
  id: string;
  instanceId?: string;
  name: string;
  type: CardType;
  cost: number;
  value: number;
  description: string;
  rarity: "COMMON" | "RARE" | "LEGENDARY";
  exhaust?: boolean;
}

interface Entity {
  maxHp: number;
  currentHp: number;
  block: number;
  vulnerable: number;
  weak: number;
}

interface Player extends Entity {
  id: string;
  name: string;
  isAI: boolean;
  energy: number;
  gold: number;
  deck: Card[];
  draw: Card[];
  hand: Card[];
  discard: Card[];
  exhaust: Card[];
}

interface Enemy extends Entity {
  name: string;
  intent: EnemyIntentType;
  intentValue: number;
  imageEmoji: string;
}

interface GameEvent {
  id: string;
  title?: string;
  description?: string;
  effectType: "HEAL" | "DAMAGE" | "GOLD";
  value: number;
  buttonText?: string;
}

interface GameState {
  id: string;
  players: Player[];
  phase: GamePhase;
  floor: number;
  enemy: Enemy | null;
  turn: number;
  currentPlayerIndex: number;
  currentEvent: GameEvent | null;
  rewardCards: Card[];
}

interface FloatingText {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
}

const generateUUID = () => Math.random().toString(36).substring(2, 9);

// --- Components ---

const CardComponent: React.FC<{ card: Card, onClick: () => void, disabled: boolean, playable: boolean, lang: 'en'|'zh' }> = ({ card, onClick, disabled, playable, lang }) => {
  const getBorderColor = () => {
    switch (card.rarity) {
      case "LEGENDARY": return "border-yellow-400 shadow-yellow-500/50";
      case "RARE": return "border-blue-400 shadow-blue-500/50";
      default: return card.type === "ATTACK" ? "border-red-800" : "border-slate-600";
    }
  };

  const getBgColor = () => {
    if (card.type === "ATTACK") return "bg-gradient-to-br from-red-950 to-slate-900";
    if (card.type === "SKILL") return "bg-gradient-to-br from-blue-950 to-slate-900";
    return "bg-gradient-to-br from-yellow-950 to-slate-900";
  };

  const Icon = card.type === "ATTACK" ? Sword : (card.type === "SKILL" ? Shield : Zap);
  
  const cardData = i18n[lang].cards[card.id as keyof typeof i18n['en']['cards']] || { name: card.id, description: '' };

  return (
    <div
      onClick={!disabled && playable ? onClick : undefined}
      className={`
        relative w-40 h-60 rounded-xl border-[3px] ${getBorderColor()} ${getBgColor()}
        flex flex-col p-3 select-none transition-all duration-200 shadow-xl overflow-hidden
        ${playable && !disabled ? "cursor-pointer card-hover hover:border-white" : "opacity-60 grayscale-[0.8] cursor-not-allowed transform scale-95"}
      `}
    >
      <div className="absolute -top-3 -left-3 w-10 h-10 rounded-full bg-slate-900 border-2 border-blue-500 text-blue-300 flex items-center justify-center font-bold shadow-lg z-10 text-lg font-fantasy">
        {card.cost}
      </div>
      <div className="text-center font-fantasy font-bold text-sm mt-3 text-slate-100 mb-1 flex items-center justify-center uppercase tracking-wide text-shadow-sm">
        {cardData.name}
      </div>
      <div className="flex-1 flex items-center justify-center my-1 bg-black/40 rounded-lg border border-white/5 relative overflow-hidden group shadow-inner">
         <Icon size={56} className="text-white/80 drop-shadow-[0_0_10px_rgba(255,255,255,0.3)] group-hover:scale-110 transition-transform duration-500" />
      </div>
      <div className="text-center text-xs text-slate-200 font-medium leading-relaxed h-14 flex items-center justify-center px-1">
        {cardData.description}
      </div>
      <div className="mt-1 flex justify-between items-center text-[9px] text-slate-500 uppercase font-bold">
        <span>{card.type}</span>
        {card.exhaust && <span className="text-slate-400">Exhaust</span>}
      </div>
    </div>
  );
};

const EntityDisplay = ({ entity, isPlayer, intent, name, isAI, isCurrentTurn, dead, lang }: { entity: Entity, isPlayer: boolean, intent?: EnemyIntentType, name: string, isAI?: boolean, isCurrentTurn?: boolean, dead?: boolean, lang: 'en'|'zh' }) => {
  const hpPercent = Math.max(0, (entity.currentHp / entity.maxHp) * 100);
  
  let displayName = name;
  if (!isPlayer) {
    displayName = i18n[lang].enemies[(entity as any).id as keyof typeof i18n['en']['enemies']] || name;
  }
  
  return (
    <div className={`flex flex-col items-center w-48 relative transition-transform ${dead ? 'opacity-40 grayscale' : ''} ${isCurrentTurn ? 'scale-110 drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]' : ''}`}>
      <div className="relative mb-4">
        <div className={`text-7xl filter drop-shadow-2xl transition-all ${!isPlayer ? 'scale-x-[-1]' : ''}`}>
           {isPlayer ? (dead ? '☠️' : '🛡️') : (entity as Enemy).imageEmoji}
        </div>

        {entity.block > 0 && (
          <div className="absolute -bottom-2 -right-2 bg-blue-600 border-2 border-blue-300 text-white rounded-full min-w-[2.5rem] h-10 px-2 flex items-center justify-center font-bold shadow-lg z-10 animate-pulse">
            <Shield size={14} className="mr-1 fill-current" /> {entity.block}
          </div>
        )}

        <div className="absolute -left-8 top-0 flex flex-col gap-1">
          {entity.vulnerable > 0 && (
            <div className="bg-purple-900/80 border border-purple-500 text-purple-200 text-xs px-2 py-1 rounded-full flex items-center gap-1 shadow-sm" title="Takes 50% more damage">
               <Skull size={10} /> {entity.vulnerable}
            </div>
          )}
        </div>

        {!isPlayer && intent && !dead && (
          <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-800 border border-slate-500 px-3 py-1.5 rounded-xl flex items-center gap-2 shadow-lg z-20 min-w-[60px] justify-center enemy-intent">
             {intent === "ATTACK" && <><Sword size={18} className="text-red-400" /><span className="text-lg font-bold text-white">{(entity as Enemy).intentValue}</span></>}
             {intent === "DEFEND" && <><Shield size={18} className="text-blue-400" /></>}
             {intent === "BUFF" && <><Sparkles size={18} className="text-yellow-400" /></>}
             {intent === "UNKNOWN" && <><HelpCircle size={18} className="text-slate-400" /></>}
          </div>
        )}
      </div>

      <div className="w-full bg-slate-900 h-5 rounded-full border-2 border-slate-700 overflow-hidden relative shadow-inner">
        <div 
          className="h-full bg-gradient-to-r from-red-800 via-red-600 to-red-500 transition-all duration-500 ease-out"
          style={{ width: `${hpPercent}%` }}
        />
        <div className="absolute inset-0 flex items-center justify-center text-[10px] font-black text-white shadow-black drop-shadow-md tracking-wider">
          {entity.currentHp} / {entity.maxHp}
        </div>
      </div>
      
      <div className="mt-2 font-fantasy text-xl font-bold text-slate-200 tracking-wide text-shadow flex items-center gap-2">
        {displayName} {isAI && <span className="text-xs bg-slate-700 text-slate-300 px-1 rounded">AI</span>}
      </div>
    </div>
  );
};

// --- Main App ---

const App = () => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [roomInput, setRoomInput] = useState("");
  const [nameInput, setNameInput] = useState("");
  const [joined, setJoined] = useState(false);
  const [floatingTexts, setFloatingTexts] = useState<FloatingText[]>([]);
  const [chatMessages, setChatMessages] = useState<{sender: string, message: string}[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [showChat, setShowChat] = useState(true);
  const [lang, setLang] = useState<'en'|'zh'>('en');
  
  const t = i18n[lang].ui;

  useEffect(() => {
    const newSocket = io();
    setSocket(newSocket);

    newSocket.on("gameState", (state: GameState) => {
      setGameState(state);
    });

    newSocket.on("chat", (data: {sender: string, message: string}) => {
      setChatMessages(prev => [...prev, data]);
    });

    newSocket.on("error", (msg) => {
      alert(msg);
    });

    return () => {
      newSocket.disconnect();
    };
  }, []);

  const addFloatingText = (text: string, x: number, y: number, color: string = "text-white") => {
    const id = generateUUID();
    setFloatingTexts(prev => [...prev, { id, text, x, y, color }]);
    setTimeout(() => {
      setFloatingTexts(prev => prev.filter(ft => ft.id !== id));
    }, 1000);
  };

  const handleJoin = () => {
    if (!roomInput || !nameInput || !socket) return;
    socket.emit("joinRoom", { roomId: roomInput, playerName: nameInput });
    setJoined(true);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput || !socket || !gameState) return;
    socket.emit("chatMessage", { roomId: gameState.id, message: chatInput });
    setChatInput("");
  };

  if (!joined || !gameState) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-100 bg-black/90 z-50">
        <h1 className="text-7xl font-fantasy font-black mb-12 text-transparent bg-clip-text bg-gradient-to-b from-red-500 to-slate-900 drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]">
          {t.appTitle}
        </h1>
        <div className="bg-slate-900 p-8 rounded-xl border border-slate-700 w-96 shadow-2xl flex flex-col gap-6">
          <div>
            <label className="block text-slate-400 text-sm mb-2 uppercase tracking-wider">{t.playerName}</label>
            <input 
              type="text" 
              value={nameInput} 
              onChange={e => setNameInput(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded px-4 py-2 text-white focus:outline-none focus:border-red-500 transition-colors"
            />
          </div>
          <div>
            <label className="block text-slate-400 text-sm mb-2 uppercase tracking-wider">{t.roomID}</label>
            <input 
              type="text" 
              value={roomInput} 
              onChange={e => setRoomInput(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded px-4 py-2 text-white focus:outline-none focus:border-red-500 transition-colors"
            />
          </div>
          <button 
            onClick={handleJoin}
            className="w-full bg-red-900 hover:bg-red-800 text-white font-bold py-3 rounded tracking-widest border border-red-500 transition-colors mt-4"
          >
            {t.joinGame}
          </button>
          
          <button 
            onClick={() => setLang(l => l === 'en' ? 'zh' : 'en')}
            className="text-slate-400 text-sm hover:text-white transition-colors flex items-center justify-center gap-2 mt-2"
          >
            <Languages size={14} /> {lang === 'en' ? '中文' : 'English'}
          </button>
        </div>
      </div>
    );
  }

  const me = gameState.players.find(p => p.id === socket?.id);
  const myIndex = gameState.players.findIndex(p => p.id === socket?.id);
  const isMyTurn = gameState.phase === "BATTLE" && gameState.currentPlayerIndex === myIndex && !me?.isAI;

  const handlePlayCard = (card: Card) => {
    if (!isMyTurn || !socket) return;
    if (me.energy < card.cost) {
      addFloatingText(t.noEnergy, 30, 70, "text-red-500");
      return;
    }
    socket.emit("playCard", { roomId: gameState.id, cardInstanceId: card.instanceId });
  };

  const handleEndTurn = () => {
    if (isMyTurn && socket) {
      socket.emit("endTurn", gameState.id);
    }
  };

  // Chat UI Component
  const ChatBox = () => (
    <div className={`absolute left-4 bottom-4 w-80 bg-slate-900/90 border border-slate-700 rounded-lg flex flex-col transition-all duration-300 z-50 ${showChat ? 'h-64' : 'h-12 overflow-hidden'}`}>
      <div 
        className="h-12 bg-slate-800 flex items-center justify-between px-4 cursor-pointer"
        onClick={() => setShowChat(!showChat)}
      >
        <span className="font-bold text-slate-300">{t.teamChat}</span>
        <Send size={16} className="text-slate-400" />
      </div>
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2">
        {chatMessages.map((msg, i) => (
          <div key={i} className="text-sm">
            <span className="font-bold text-blue-400">{msg.sender}: </span>
            <span className="text-slate-200">{msg.message}</span>
          </div>
        ))}
      </div>
      <form onSubmit={handleSendChat} className="p-2 border-t border-slate-700 flex gap-2">
        <input 
          type="text" 
          value={chatInput}
          onChange={e => setChatInput(e.target.value)}
          className="flex-1 bg-slate-950 border border-slate-700 rounded px-2 py-1 text-sm text-white focus:outline-none"
          placeholder={t.message}
        />
        <button type="submit" className="bg-slate-700 px-3 rounded text-sm hover:bg-slate-600">{t.send}</button>
      </form>
    </div>
  );

  const TopBar = () => (
    <div className="h-20 bg-gradient-to-b from-slate-900/90 to-transparent flex items-center justify-between px-10 text-slate-200 z-10 w-full absolute top-0">
      <div className="flex items-center gap-8 font-bold text-lg">
        {me && (
          <>
            <div className="flex items-center gap-2 text-red-400 bg-slate-900/50 px-3 py-1 rounded-full border border-red-900/30">
              <Heart size={20} fill="currentColor" /> {me.currentHp}/{me.maxHp}
            </div>
            <div className="flex items-center gap-2 text-yellow-400 bg-slate-900/50 px-3 py-1 rounded-full border border-yellow-900/30">
              <Zap size={20} fill="currentColor" /> {me.energy}/3
            </div>
            <div className="flex items-center gap-2 text-amber-300 ml-4">
              <span className="text-yellow-500">$</span> {me.gold}
            </div>
          </>
        )}
      </div>
      <div className="font-fantasy tracking-[0.2em] text-slate-500 text-xl flex items-center gap-4">
        {t.floor} {gameState.floor}
        <button 
          onClick={() => socket?.emit("quitGame", gameState.id)}
          className="ml-4 text-sm bg-red-900/50 hover:bg-red-800/80 px-3 py-1 rounded border border-red-700/50 flex items-center gap-2"
          title="Quit Game (AI will take over)"
        >
          <UserX size={16} /> {t.quit}
        </button>
        <button 
          onClick={() => setLang(l => l === 'en' ? 'zh' : 'en')}
          className="ml-2 text-sm bg-slate-800/80 hover:bg-slate-700 px-3 py-1 rounded border border-slate-600/50 flex items-center gap-2"
        >
          <Languages size={16} /> {lang.toUpperCase()}
        </button>
      </div>
    </div>
  );

  if (gameState.phase === "LOBBY") {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-100 bg-black/90 z-50 relative">
        <h1 className="text-6xl font-fantasy font-black mb-8 text-white">ROOM: {gameState.id}</h1>
        <div className="bg-slate-900 p-8 rounded-xl border border-slate-700 w-[500px] shadow-2xl mb-8">
          <h2 className="text-xl font-bold mb-6 text-slate-300 border-b border-slate-700 pb-2">{t.players} ({gameState.players.length}/4)</h2>
          <div className="flex flex-col gap-4 mb-6">
            {gameState.players.map((p, i) => (
              <div key={p.id} className="flex items-center justify-between bg-slate-800 p-3 rounded border border-slate-600">
                <span className="font-bold flex items-center gap-2">
                  {p.id === socket?.id ? <span className="text-green-400">({t.you})</span> : null}
                  {p.name} 
                  {p.isAI && <span className="bg-slate-600 text-xs px-2 py-0.5 rounded text-slate-300">AI</span>}
                </span>
                <span className="text-slate-400 text-sm">{t.ready}</span>
              </div>
            ))}
            {[...Array(4 - gameState.players.length)].map((_, i) => (
              <div key={i} className="flex items-center justify-center bg-slate-950 p-3 rounded border border-slate-800 border-dashed text-slate-600">
                {t.waiting}
              </div>
            ))}
          </div>
          <div className="flex gap-4">
            <button 
              onClick={() => socket?.emit("fillWithAI", gameState.id)}
              disabled={gameState.players.length >= 4}
              className="flex-1 bg-slate-700 hover:bg-slate-600 text-white font-bold py-2 rounded transition-colors disabled:opacity-50"
            >
              {t.fillAI}
            </button>
            <button 
              onClick={() => socket?.emit("startGame", gameState.id)}
              className="flex-1 bg-green-700 hover:bg-green-600 text-white font-bold py-2 rounded transition-colors"
            >
              {t.startGame}
            </button>
          </div>
        </div>
        <ChatBox />
      </div>
    );
  }

  if (gameState.phase === "MAP") {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-100 bg-black/60 backdrop-blur-md relative">
        <TopBar />
        <div className="bg-slate-950/90 p-12 rounded-lg border border-slate-800 shadow-2xl max-w-2xl w-full text-center relative overflow-hidden mt-16">
          <h2 className="text-4xl font-fantasy mb-12 text-slate-200 tracking-widest">
            {t.floor} <span className="text-red-500">{gameState.floor}</span>
          </h2>
          <div className="grid grid-cols-2 gap-8 mb-12">
            <button 
              onClick={() => socket?.emit("startBattle", gameState.id)}
              className="h-56 rounded bg-gradient-to-t from-slate-900 to-slate-800 border border-slate-700 hover:border-red-500 hover:from-red-950/30 flex flex-col items-center justify-center gap-6 group transition-all duration-300"
            >
              <div className="p-5 rounded-full bg-black/40 group-hover:scale-110 transition-transform border border-slate-700 group-hover:border-red-500/50">
                 <Sword size={48} className="text-slate-400 group-hover:text-red-500 transition-colors" />
              </div>
              <span className="font-fantasy text-2xl text-slate-300 group-hover:text-red-100">{t.battle}</span>
            </button>
            <button 
              onClick={() => socket?.emit("triggerEvent", gameState.id)}
              className="h-56 rounded bg-gradient-to-t from-slate-900 to-slate-800 border border-slate-700 hover:border-purple-500 hover:from-purple-950/30 flex flex-col items-center justify-center gap-6 group transition-all duration-300"
            >
              <div className="p-5 rounded-full bg-black/40 group-hover:scale-110 transition-transform border border-slate-700 group-hover:border-purple-500/50">
                 <Search size={48} className="text-slate-400 group-hover:text-purple-500 transition-colors" />
              </div>
              <span className="font-fantasy text-2xl text-slate-300 group-hover:text-purple-100">{t.event}</span>
            </button>
          </div>
        </div>
        <ChatBox />
      </div>
    );
  }

  if (gameState.phase === "BATTLE") {
    return (
      <div className="relative h-full flex flex-col overflow-hidden bg-black/80">
        <TopBar />
        
        {floatingTexts.map(ft => (
          <div 
              key={ft.id}
              className={`absolute z-50 pointer-events-none animate-damage-number ${ft.color} text-shadow-md`}
              style={{ left: `${ft.x}%`, top: `${ft.y}%` }}
          >
              {ft.text}
          </div>
        ))}

        <div className="flex-1 relative flex flex-col items-center justify-center pt-24 pb-64">
          {/* Enemy Area */}
          <div className="mb-16">
            {gameState.enemy && (
              <EntityDisplay 
                entity={gameState.enemy} 
                isPlayer={false} 
                intent={gameState.enemy.intent} 
                name={gameState.enemy.name || (gameState.enemy as any).id}
                lang={lang}
              />
            )}
          </div>

          {/* Players Area */}
          <div className="flex justify-center gap-12 w-full px-12">
            {gameState.players.map((p, index) => (
              <EntityDisplay 
                key={p.id}
                entity={p} 
                isPlayer={true} 
                name={p.name}
                isAI={p.isAI}
                isCurrentTurn={gameState.currentPlayerIndex === index}
                dead={p.currentHp <= 0}
                lang={lang}
              />
            ))}
          </div>
        </div>

        {/* Hand / Controls Area */}
        <div className="absolute bottom-0 w-full h-[22rem] bg-gradient-to-t from-black via-slate-950/95 to-transparent flex flex-col items-center justify-end pb-6 z-20 pointer-events-none">
          
          <div className="absolute bottom-6 left-10 text-slate-500 font-bold flex flex-col items-center gap-2 group cursor-help pointer-events-auto">
            <div className="w-16 h-20 bg-slate-800 border-2 border-slate-600 rounded flex items-center justify-center text-xl shadow-lg">
               {me?.draw?.length || 0}
            </div>
            <span className="text-[10px] uppercase tracking-widest">{t.draw}</span>
          </div>

          <div className="absolute bottom-6 right-10 text-slate-500 font-bold flex flex-col items-center gap-2 group cursor-help pointer-events-auto">
             <div className="w-16 h-20 bg-slate-800 border-2 border-slate-600 rounded flex items-center justify-center text-xl shadow-lg">
                {me?.discard?.length || 0}
             </div>
             <span className="text-[10px] uppercase tracking-widest">{t.discard}</span>
          </div>

          {/* Hand */}
          <div className="flex items-end justify-center mb-10 h-64 w-full max-w-4xl mx-auto perspective-[1000px] pointer-events-auto">
             {me && me.hand.map((card, index) => {
               const total = me.hand.length;
               const center = (total - 1) / 2;
               const rotation = (index - center) * 4;
               const translateY = Math.abs(index - center) * 6;
               const translateX = (index - center) * -20;
               
               return (
                 <div 
                  key={card.instanceId} 
                  style={{ 
                    transform: `rotate(${rotation}deg) translateY(${translateY}px) translateX(${translateX}px)`,
                    zIndex: index + 10,
                    transformOrigin: "bottom center"
                  }}
                  className={`transition-all duration-300 ${isMyTurn ? "hover:!translate-y-[-50px] hover:!rotate-0 hover:!z-50 hover:scale-110" : ""}`}
                 >
                   <CardComponent 
                     card={card} 
                     playable={isMyTurn && me.energy >= card.cost} 
                     disabled={!isMyTurn} 
                     onClick={() => handlePlayCard(card)} 
                     lang={lang}
                   />
                 </div>
               );
             })}
          </div>

          {/* End Turn */}
          <button 
            onClick={handleEndTurn}
            disabled={!isMyTurn}
            className={`
               pointer-events-auto absolute right-36 bottom-12 px-8 py-3 font-bold uppercase tracking-widest rounded shadow-[0_0_15px_rgba(220,38,38,0.5)] border transition-all active:scale-95 active:shadow-none
               ${isMyTurn 
                 ? "bg-red-900 hover:bg-red-700 text-red-100 border-red-500" 
                 : "bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed grayscale"}
            `}
          >
            {isMyTurn ? t.endTurn : t.waitTurn}
          </button>

          {/* Combat Log */}
          <div className="absolute top-[-150px] left-10 w-64 pointer-events-none">
             {gameState.messages.map((msg, i) => (
               <div key={i} className="mb-2 text-sm text-slate-300 text-shadow bg-black/40 px-2 py-1 rounded inline-block animate-float-up">
                 {msg}
               </div>
             ))}
          </div>
        </div>
        <ChatBox />
      </div>
    );
  }

  if (gameState.phase === "REWARD") {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-black/90 backdrop-blur-xl z-50 absolute inset-0">
        <h2 className="text-5xl font-fantasy text-yellow-500 mb-12 drop-shadow-lg tracking-widest">{t.chooseReward}</h2>
        <div className="flex gap-10 mb-16 perspective-[1000px]">
           {gameState.rewardCards.map((card, i) => (
             <div key={i} className="hover:scale-110 transition-transform duration-300">
                <CardComponent 
                    card={card} 
                    playable={true} 
                    disabled={false} 
                    onClick={() => socket?.emit("pickReward", { roomId: gameState.id, cardId: card.id })} 
                    lang={lang}
                />
             </div>
           ))}
        </div>
        <button onClick={() => socket?.emit("skipReward", gameState.id)} className="text-slate-500 hover:text-white text-lg tracking-widest hover:underline">{t.skipReward}</button>
        <ChatBox />
      </div>
    );
  }

  if (gameState.phase === "EVENT") {
    const eventData = gameState.currentEvent ? (i18n[lang].events[gameState.currentEvent.id as keyof typeof i18n['en']['events']] || gameState.currentEvent) : null;
    
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-100 bg-black/80 backdrop-blur-md p-8 relative">
        <TopBar />
        {gameState.currentEvent && eventData && (
          <div className="max-w-xl w-full bg-slate-900 border border-slate-700 p-10 rounded shadow-2xl relative text-center flex flex-col items-center">
             <div className="mb-6 p-4 rounded-full bg-slate-800 border border-slate-600">
               {gameState.currentEvent.effectType === "HEAL" && <Heart size={48} className="text-green-400" />}
               {gameState.currentEvent.effectType === "DAMAGE" && <Skull size={48} className="text-red-400" />}
               {gameState.currentEvent.effectType === "GOLD" && <span className="text-4xl">💰</span>}
             </div>
             <h2 className="text-4xl font-fantasy mb-6 text-purple-200">{eventData.title || gameState.currentEvent.title}</h2>
             <p className="text-xl text-slate-300 leading-relaxed mb-8 font-serif italic">
               "{eventData.description || gameState.currentEvent.description}"
             </p>
             <button 
               onClick={() => socket?.emit("continueEvent", gameState.id)}
               className="px-12 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-600 hover:border-purple-400 rounded transition-all font-fantasy tracking-widest text-lg group"
             >
               <span className="group-hover:text-purple-200 transition-colors">{eventData.buttonText || gameState.currentEvent.buttonText}</span>
             </button>
          </div>
        )}
        <ChatBox />
      </div>
    );
  }

  if (gameState.phase === "GAME_OVER" || gameState.phase === "VICTORY") {
    return (
      <div className="flex flex-col items-center justify-center h-full text-slate-100 bg-black/90 z-50">
        <h1 className={`text-7xl font-fantasy mb-8 ${gameState.phase === "VICTORY" ? "text-yellow-400 drop-shadow-[0_0_20px_rgba(250,204,21,0.5)]" : "text-red-700 drop-shadow-[0_0_20px_rgba(185,28,28,0.5)]"}`}>
          {gameState.phase === "VICTORY" ? t.victory : t.youDied}
        </h1>
        <div className="bg-slate-900 p-8 rounded border border-slate-800 text-center mb-8 min-w-[300px]">
           <p className="text-slate-400 uppercase tracking-widest text-sm mb-2">{t.floorReached}</p>
           <p className="text-6xl font-black text-white">{gameState.floor}</p>
        </div>
        <button 
          onClick={() => window.location.reload()}
          className="px-10 py-4 border border-slate-600 hover:bg-slate-800 rounded font-fantasy tracking-wider hover:border-white transition-all"
        >
          {t.playAgain}
        </button>
      </div>
    );
  }

  return null;
};

const root = createRoot(document.getElementById("root")!);
root.render(<App />);

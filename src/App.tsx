/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Baby, 
  Gamepad2, 
  GraduationCap, 
  Briefcase, 
  Heart, 
  Home, 
  Users, 
  Trophy, 
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  User,
  UserRound,
  Volume2,
  VolumeX
} from 'lucide-react';
import confetti from 'canvas-confetti';

// --- Types ---

type Tile = {
  id: number;
  value: number; // Level 1, 2, 3... (2^value)
  x: number;
  y: number;
  mergedFrom?: Tile[];
  isNew?: boolean;
};

// --- Constants ---

const GRID_SIZE = 4;

const TILE_DATA: Record<number, { label: string; icon: React.ReactNode; color: string; textColor: string }> = {
  1: { label: 'Infant', icon: <Baby className="w-8 h-8" />, color: 'bg-blue-100', textColor: 'text-blue-600' },
  2: { label: 'Toddler', icon: <Gamepad2 className="w-8 h-8" />, color: 'bg-pink-100', textColor: 'text-pink-600' },
  3: { label: 'Student', icon: <GraduationCap className="w-8 h-8" />, color: 'bg-indigo-100', textColor: 'text-indigo-600' },
  4: { label: 'Graduate', icon: <Trophy className="w-8 h-8" />, color: 'bg-yellow-100', textColor: 'text-yellow-700' },
  5: { label: 'Professional', icon: <Briefcase className="w-8 h-8" />, color: 'bg-emerald-100', textColor: 'text-emerald-700' },
  6: { label: 'Dating', icon: <Heart className="w-8 h-8" />, color: 'bg-rose-100', textColor: 'text-rose-600' },
  7: { label: 'Partners', icon: <Users className="w-8 h-8" />, color: 'bg-violet-100', textColor: 'text-violet-700' },
  8: { label: 'Home', icon: <Home className="w-8 h-8" />, color: 'bg-orange-100', textColor: 'text-orange-700' },
  9: { label: 'Family', icon: <Users className="w-8 h-8" />, color: 'bg-cyan-100', textColor: 'text-cyan-700' },
  10: { label: 'Legacy', icon: <Trophy className="w-10 h-10" />, color: 'bg-amber-200', textColor: 'text-amber-800' },
};

// --- Helpers ---

const createEmptyGrid = () => Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null));

const getRandomEmptyCell = (grid: (Tile | null)[][]) => {
  const emptyCells = [];
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      if (!grid[y][x]) emptyCells.push({ x, y });
    }
  }
  if (emptyCells.length === 0) return null;
  return emptyCells[Math.floor(Math.random() * emptyCells.length)];
};

// --- Components ---

export default function App() {
  const [grid, setGrid] = useState<(Tile | null)[][]>(createEmptyGrid());
  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [won, setWon] = useState(false);
  const [isMuted, setIsMuted] = useState(true); // Default to muted for better UX on first load
  const nextId = useRef(0);

  // Audio Refs
  const bgMusicRef = useRef<HTMLAudioElement | null>(null);
  const slideSoundRef = useRef<HTMLAudioElement | null>(null);
  const mergeSoundRef = useRef<HTMLAudioElement | null>(null);
  const gameOverSoundRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    // Initialize audio
    bgMusicRef.current = new Audio('https://assets.mixkit.co/music/preview/mixkit-tech-house-vibes-130.mp3');
    bgMusicRef.current.loop = true;
    bgMusicRef.current.volume = 0.3;

    slideSoundRef.current = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-quick-jump-2845.mp3');
    mergeSoundRef.current = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-magic-notification-ring-2359.mp3');
    gameOverSoundRef.current = new Audio('https://assets.mixkit.co/sfx/preview/mixkit-arcade-retro-game-over-213.mp3');

    return () => {
      if (bgMusicRef.current) {
        bgMusicRef.current.pause();
        bgMusicRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (bgMusicRef.current) {
      if (!isMuted && !gameOver) {
        bgMusicRef.current.play().catch(e => console.log("Autoplay blocked", e));
      } else {
        bgMusicRef.current.pause();
      }
    }
  }, [isMuted, gameOver]);

  useEffect(() => {
    if (gameOver && !isMuted && gameOverSoundRef.current) {
      gameOverSoundRef.current.play();
    }
  }, [gameOver, isMuted]);

  const playSound = (soundRef: React.MutableRefObject<HTMLAudioElement | null>) => {
    if (!isMuted && soundRef.current) {
      soundRef.current.currentTime = 0;
      soundRef.current.play().catch(e => console.log("Sound play failed", e));
    }
  };

  const spawnTile = useCallback((currentGrid: (Tile | null)[][]) => {
    const cell = getRandomEmptyCell(currentGrid);
    if (!cell) return currentGrid;

    const newTile: Tile = {
      id: nextId.current++,
      value: Math.random() > 0.9 ? 2 : 1,
      x: cell.x,
      y: cell.y,
      isNew: true,
    };

    const newGrid = [...currentGrid.map(row => [...row])];
    newGrid[cell.y][cell.x] = newTile;
    return newGrid;
  }, []);

  const initGame = useCallback(() => {
    let newGrid = createEmptyGrid();
    newGrid = spawnTile(newGrid);
    newGrid = spawnTile(newGrid);
    setGrid(newGrid);
    setScore(0);
    setGameOver(false);
    setWon(false);
  }, [spawnTile]);

  useEffect(() => {
    initGame();
    const savedBest = localStorage.getItem('bestScore');
    if (savedBest) setBestScore(parseInt(savedBest));
  }, [initGame]);

  useEffect(() => {
    if (score > bestScore) {
      setBestScore(score);
      localStorage.setItem('bestScore', score.toString());
    }
  }, [score, bestScore]);

  const move = useCallback((direction: 'up' | 'down' | 'left' | 'right') => {
    if (gameOver) return;

    let moved = false;
    let newScore = score;
    const newGrid = createEmptyGrid();
    
    // Copy current tiles to a flat list for easier processing
    const tiles: Tile[] = [];
    grid.forEach((row, y) => row.forEach((tile, x) => {
      if (tile) tiles.push({ ...tile, x, y, mergedFrom: undefined, isNew: false });
    }));

    const isVertical = direction === 'up' || direction === 'down';
    const isForward = direction === 'right' || direction === 'down';

    // Sort tiles to process them in the correct order
    tiles.sort((a, b) => {
      if (isVertical) {
        return isForward ? b.y - a.y : a.y - b.y;
      }
      return isForward ? b.x - a.x : a.x - b.x;
    });

    const mergedIds = new Set<number>();
    let mergeHappened = false;

    tiles.forEach(tile => {
      let curX = tile.x;
      let curY = tile.y;

      while (true) {
        let nextX = curX + (direction === 'left' ? -1 : direction === 'right' ? 1 : 0);
        let nextY = curY + (direction === 'up' ? -1 : direction === 'down' ? 1 : 0);

        if (nextX < 0 || nextX >= GRID_SIZE || nextY < 0 || nextY >= GRID_SIZE) break;

        const target = newGrid[nextY][nextX];

        if (!target) {
          curX = nextX;
          curY = nextY;
          moved = true;
        } else if (target.value === tile.value && !mergedIds.has(target.id)) {
          // Merge
          target.value += 1;
          target.mergedFrom = [ { ...target }, { ...tile, x: nextX, y: nextY } ];
          mergedIds.add(target.id);
          newScore += Math.pow(2, target.value);
          moved = true;
          mergeHappened = true;
          if (target.value === 10 && !won) {
            setWon(true);
            confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
          }
          // We don't place the current tile, it's absorbed
          return;
        } else {
          break;
        }
      }

      newGrid[curY][curX] = { ...tile, x: curX, y: curY };
    });

    if (moved) {
      if (mergeHappened) {
        playSound(mergeSoundRef);
      } else {
        playSound(slideSoundRef);
      }
      const gridWithNew = spawnTile(newGrid);
      setGrid(gridWithNew);
      setScore(newScore);

      // Check for game over
      if (!getRandomEmptyCell(gridWithNew)) {
        let canMove = false;
        for (let y = 0; y < GRID_SIZE; y++) {
          for (let x = 0; x < GRID_SIZE; x++) {
            const t = gridWithNew[y][x];
            if (!t) continue;
            // Check neighbors
            const neighbors = [
              { x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }
            ];
            for (const n of neighbors) {
              if (n.x >= 0 && n.x < GRID_SIZE && n.y >= 0 && n.y < GRID_SIZE) {
                if (gridWithNew[n.y][n.x]?.value === t.value) {
                  canMove = true;
                  break;
                }
              }
            }
            if (canMove) break;
          }
          if (canMove) break;
        }
        if (!canMove) setGameOver(true);
      }
    }
  }, [grid, score, gameOver, spawnTile, won]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': move('up'); break;
        case 'ArrowDown': move('down'); break;
        case 'ArrowLeft': move('left'); break;
        case 'ArrowRight': move('right'); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [move]);

  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStart.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current) return;
    
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    touchStart.current = null;

    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (Math.max(absX, absY) > 30) {
      if (absX > absY) {
        move(dx > 0 ? 'right' : 'left');
      } else {
        move(dy > 0 ? 'down' : 'up');
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFCFB] flex flex-col items-center justify-center p-4 font-sans text-[#2D2D2D]">
      {/* Header */}
      <div className="w-full max-w-md flex justify-between items-end mb-8">
        <div>
          <h1 className="text-5xl font-bold tracking-tighter text-[#1A1A1A] mb-1">Duo</h1>
          <p className="text-sm font-medium uppercase tracking-widest text-gray-400">Life Journey Puzzle</p>
        </div>
        <div className="flex gap-2">
          <div className="bg-[#F3F1EE] px-4 py-2 rounded-2xl text-center min-w-[80px]">
            <div className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Score</div>
            <div className="text-xl font-bold text-[#1A1A1A]">{score}</div>
          </div>
          <div className="bg-[#F3F1EE] px-4 py-2 rounded-2xl text-center min-w-[80px]">
            <div className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Best</div>
            <div className="text-xl font-bold text-[#1A1A1A]">{bestScore}</div>
          </div>
        </div>
      </div>

      {/* Controls & Info */}
      <div className="w-full max-w-md flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center border-2 border-white">
              <User className="w-4 h-4 text-blue-500" />
            </div>
            <div className="w-8 h-8 rounded-full bg-pink-100 flex items-center justify-center border-2 border-white">
              <UserRound className="w-4 h-4 text-pink-500" />
            </div>
          </div>
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-tight">Merge to progress</span>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setIsMuted(!isMuted)}
            className="bg-[#F3F1EE] text-gray-600 p-3 rounded-2xl hover:scale-105 transition-transform active:scale-95 shadow-sm"
            title={isMuted ? "Unmute" : "Mute"}
          >
            {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button 
            onClick={initGame}
            className="bg-[#1A1A1A] text-white p-3 rounded-2xl hover:scale-105 transition-transform active:scale-95 shadow-lg shadow-black/10"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Game Board */}
      <div 
        className="relative bg-[#F3F1EE] p-3 rounded-[32px] shadow-inner w-full max-w-md aspect-square touch-none"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="grid grid-cols-4 grid-rows-4 gap-3 h-full w-full">
          {Array.from({ length: 16 }).map((_, i) => (
            <div key={i} className="bg-[#E8E4E0] rounded-2xl w-full h-full" />
          ))}
        </div>

        {/* Tiles Container */}
        <div className="absolute inset-3 pointer-events-none">
          <AnimatePresence>
            {grid.flat().map((tile: Tile | null) => tile && (
              <TileComponent key={tile.id} tile={tile} />
            ))}
          </AnimatePresence>
        </div>

        {/* Overlays */}
        <AnimatePresence>
          {gameOver && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute inset-0 bg-white/80 backdrop-blur-sm rounded-[32px] flex flex-col items-center justify-center z-20"
            >
              <h2 className="text-4xl font-bold text-[#1A1A1A] mb-2">Game Over</h2>
              <p className="text-gray-500 mb-6">The journey ends here.</p>
              <button 
                onClick={initGame}
                className="bg-[#1A1A1A] text-white px-8 py-3 rounded-2xl font-bold hover:scale-105 transition-transform"
              >
                Try Again
              </button>
            </motion.div>
          )}
          {won && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute inset-0 bg-amber-50/90 backdrop-blur-sm rounded-[32px] flex flex-col items-center justify-center z-20 border-4 border-amber-200"
            >
              <Trophy className="w-16 h-16 text-amber-500 mb-4" />
              <h2 className="text-4xl font-bold text-amber-900 mb-2">You Won!</h2>
              <p className="text-amber-700 mb-6 text-center px-8">You've reached the ultimate legacy!</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setWon(false)}
                  className="bg-amber-600 text-white px-6 py-3 rounded-2xl font-bold hover:scale-105 transition-transform"
                >
                  Keep Playing
                </button>
                <button 
                  onClick={initGame}
                  className="bg-white text-amber-900 border-2 border-amber-200 px-6 py-3 rounded-2xl font-bold hover:scale-105 transition-transform"
                >
                  New Game
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile Controls */}
      <div className="mt-8 grid grid-cols-3 gap-2 md:hidden">
        <div />
        <ControlButton icon={<ChevronUp />} onClick={() => move('up')} />
        <div />
        <ControlButton icon={<ChevronLeft />} onClick={() => move('left')} />
        <ControlButton icon={<ChevronDown />} onClick={() => move('down')} />
        <ControlButton icon={<ChevronRight />} onClick={() => move('right')} />
      </div>

      {/* Footer / Instructions */}
      <div className="mt-12 text-center max-w-xs">
        <p className="text-xs text-gray-400 leading-relaxed">
          Use your <span className="font-bold text-gray-500">arrow keys</span> or swipe to move tiles. 
          When two tiles of the same stage touch, they <span className="font-bold text-gray-500">merge into one!</span>
        </p>
      </div>
    </div>
  );
}

function ControlButton({ icon, onClick }: { icon: React.ReactNode; onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="w-14 h-14 bg-[#F3F1EE] rounded-2xl flex items-center justify-center text-gray-600 active:bg-gray-200 transition-colors shadow-sm"
    >
      {icon}
    </button>
  );
}

interface TileProps {
  tile: Tile;
}

const TileComponent: React.FC<{ tile: Tile }> = ({ tile }) => {
  const data = TILE_DATA[tile.value] || { label: '?', icon: null, color: 'bg-gray-200', textColor: 'text-gray-500' };
  
  return (
    <motion.div
      initial={tile.isNew ? { scale: 0, opacity: 0 } : false}
      animate={{ 
        left: (tile.x * 25) + '%', 
        top: (tile.y * 25) + '%',
        scale: 1,
        opacity: 1
      }}
      transition={{ type: 'spring', stiffness: 400, damping: 40 }}
      className="absolute p-1.5 w-1/4 h-1/4 z-10"
    >
      <div className={`w-full h-full ${data.color} rounded-2xl flex flex-col items-center justify-center shadow-md border-b-4 border-black/5 relative overflow-hidden`}>
        <div className={`${data.textColor} mb-1`}>
          {data.icon}
        </div>
        <span className={`text-[10px] font-black uppercase tracking-tighter ${data.textColor} opacity-80`}>
          {data.label}
        </span>
        
        {/* Subtle gender indicator based on ID parity for fun */}
        <div className={`absolute top-2 right-2 w-1.5 h-1.5 rounded-full ${tile.id % 2 === 0 ? 'bg-blue-400' : 'bg-pink-400'} opacity-40`} />
      </div>
    </motion.div>
  );
}

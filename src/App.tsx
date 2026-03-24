import React, { useState, useEffect, useRef, useCallback } from 'react';

// --- Types & Constants ---
type Point = { x: number; y: number };
const GRID_SIZE = 20;
const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION: Point = { x: 0, y: -1 }; // Up
const GAME_SPEED = 100; // Faster, more brutal

const TRACKS = [
  {
    id: 1,
    title: "S T R E A M _ 0 1 // C Y B E R",
    artist: "E N T I T Y _ A L P H A",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
  },
  {
    id: 2,
    title: "S T R E A M _ 0 2 // V O I D",
    artist: "E N T I T Y _ B E T A",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"
  },
  {
    id: 3,
    title: "S T R E A M _ 0 3 // N U L L",
    artist: "E N T I T Y _ G A M M A",
    url: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3"
  }
];

export default function App() {
  // --- Game State ---
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState<Point>(INITIAL_DIRECTION);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [isGamePaused, setIsGamePaused] = useState(false);

  // --- Music State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);

  // --- Refs for Game Loop to avoid dependency issues ---
  const directionRef = useRef(direction);
  const snakeRef = useRef(snake);
  const gameOverRef = useRef(gameOver);
  const isGamePausedRef = useRef(isGamePaused);
  const foodRef = useRef(food);

  // Update refs
  useEffect(() => { directionRef.current = direction; }, [direction]);
  useEffect(() => { snakeRef.current = snake; }, [snake]);
  useEffect(() => { gameOverRef.current = gameOver; }, [gameOver]);
  useEffect(() => { isGamePausedRef.current = isGamePaused; }, [isGamePaused]);
  useEffect(() => { foodRef.current = food; }, [food]);

  // --- Game Logic ---
  const generateFood = useCallback((currentSnake: Point[]): Point => {
    let newFood: Point;
    let isOccupied = true;
    while (isOccupied) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // eslint-disable-next-line no-loop-func
      isOccupied = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
    }
    return newFood!;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    setScore(0);
    setGameOver(false);
    setIsGamePaused(false);
    setFood(generateFood(INITIAL_SNAKE));
  };

  useEffect(() => {
    setFood(generateFood(INITIAL_SNAKE));
  }, [generateFood]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      if (e.key === ' ') {
        if (gameOverRef.current) {
          resetGame();
        } else {
          setIsGamePaused(p => !p);
        }
        return;
      }

      if (gameOverRef.current || isGamePausedRef.current) return;

      const currentDir = directionRef.current;
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (currentDir.y !== 1) setDirection({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          if (currentDir.y !== -1) setDirection({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (currentDir.x !== 1) setDirection({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (currentDir.x !== -1) setDirection({ x: 1, y: 0 });
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const moveSnake = () => {
      if (gameOverRef.current || isGamePausedRef.current) return;

      const prevSnake = snakeRef.current;
      const head = prevSnake[0];
      if (!head) return;

      const newHead = {
        x: head.x + directionRef.current.x,
        y: head.y + directionRef.current.y,
      };

      // Check wall collision
      if (
        newHead.x < 0 ||
        newHead.x >= GRID_SIZE ||
        newHead.y < 0 ||
        newHead.y >= GRID_SIZE
      ) {
        setGameOver(true);
        return;
      }

      // Check self collision
      if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
        setGameOver(true);
        return;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check food collision
      if (newHead.x === foodRef.current.x && newHead.y === foodRef.current.y) {
        setScore(s => s + 1); // 1 data packet per food
        setFood(generateFood(newSnake));
      } else {
        newSnake.pop(); // Remove tail if no food eaten
      }

      setSnake(newSnake);
    };

    const gameLoop = setInterval(moveSnake, GAME_SPEED);
    return () => clearInterval(gameLoop);
  }, [generateFood]);

  // --- Touch Controls ---
  const touchStartRef = useRef<{x: number, y: number} | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY
    };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current || gameOverRef.current || isGamePausedRef.current) return;

    const touchEndX = e.touches[0].clientX;
    const touchEndY = e.touches[0].clientY;

    const dx = touchEndX - touchStartRef.current.x;
    const dy = touchEndY - touchStartRef.current.y;

    if (Math.abs(dx) > Math.abs(dy)) {
      if (Math.abs(dx) > 30) {
        const currentDir = directionRef.current;
        if (dx > 0 && currentDir.x !== -1) setDirection({ x: 1, y: 0 });
        else if (dx < 0 && currentDir.x !== 1) setDirection({ x: -1, y: 0 });
        touchStartRef.current = null;
      }
    } else {
      if (Math.abs(dy) > 30) {
        const currentDir = directionRef.current;
        if (dy > 0 && currentDir.y !== -1) setDirection({ x: 0, y: 1 });
        else if (dy < 0 && currentDir.y !== 1) setDirection({ x: 0, y: -1 });
        touchStartRef.current = null;
      }
    }
  };

  // --- Music Logic ---
  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Audio play failed:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  
  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
    setIsPlaying(true);
  };
  
  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);
    setIsPlaying(true);
  };

  const handleTrackEnd = () => {
    nextTrack();
  };

  const currentTrack = TRACKS[currentTrackIndex];

  return (
    <div className="min-h-screen bg-black text-[#00FFFF] flex flex-col items-center justify-center p-4 font-sans selection:bg-[#FF00FF] selection:text-black overflow-hidden crt-flicker">
      
      <div className="scanlines" />
      <div className="static-noise" />

      <div className="z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-start relative screen-tear">
        
        {/* Left Column: Header & Music Player */}
        <div className="flex flex-col gap-8 lg:col-span-5">
          
          {/* Header */}
          <div className="text-left border-b-4 border-[#FF00FF] pb-4 mb-4">
            <h1 className="text-4xl md:text-5xl font-mono glitch" data-text="SYS.OVERRIDE">
              SYS.OVERRIDE
            </h1>
            <p className="text-[#FF00FF] text-xl font-mono mt-2 tracking-widest">
              // S N A K E _ E X E
            </p>
          </div>

          {/* Music Player */}
          <div className="brutal-border bg-black p-6 relative">
            <div className="absolute top-0 right-0 bg-[#00FFFF] text-black font-mono text-xs px-2 py-1">
              A U D I O _ S T R E A M
            </div>
            
            <audio 
              ref={audioRef} 
              src={currentTrack.url} 
              onEnded={handleTrackEnd}
              preload="auto"
            />

            <div className="flex flex-col gap-6 mt-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-mono text-[#FF00FF] animate-pulse">
                    {isPlaying ? "> TRANSMITTING..." : "> STANDBY"}
                  </span>
                </div>
                <h3 className="font-mono text-xl truncate text-[#00FFFF]">
                  {currentTrack.title}
                </h3>
                <p className="text-lg text-[#FF00FF] truncate mt-1">
                  {currentTrack.artist}
                </p>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-between border-t-2 border-dashed border-[#00FFFF] pt-4">
                <button 
                  onClick={prevTrack}
                  className="font-mono text-xl hover:text-[#FF00FF] hover:bg-[#00FFFF] px-2 transition-colors"
                >
                  [ &lt;&lt; ]
                </button>
                
                <button 
                  onClick={togglePlay}
                  className="font-mono text-2xl text-[#FF00FF] hover:text-black hover:bg-[#FF00FF] px-4 py-1 transition-colors border-2 border-[#FF00FF]"
                >
                  {isPlaying ? "[ || ]" : "[ > ]"}
                </button>
                
                <button 
                  onClick={nextTrack}
                  className="font-mono text-xl hover:text-[#FF00FF] hover:bg-[#00FFFF] px-2 transition-colors"
                >
                  [ &gt;&gt; ]
                </button>
              </div>

              {/* Volume Toggle */}
              <div className="flex justify-between items-center mt-2 font-mono text-sm">
                <span>VOL_CTRL:</span>
                <button 
                  onClick={() => setIsMuted(!isMuted)}
                  className="hover:bg-[#00FFFF] hover:text-black px-2"
                >
                  {isMuted ? "[ M U T E D ]" : "[ A C T I V E ]"}
                </button>
              </div>
            </div>
          </div>

          {/* Instructions */}
          <div className="hidden lg:block brutal-border-magenta bg-black p-5 text-lg font-mono">
            <p className="mb-4 text-[#00FFFF] border-b-2 border-[#00FFFF] pb-2">I N P U T _ M E T H O D S</p>
            <ul className="space-y-3 text-[#FF00FF]">
              <li>&gt; [W,A,S,D] : N A V I G A T E</li>
              <li>&gt; [SPACE]   : H A L T / R E S U M E</li>
            </ul>
          </div>

        </div>

        {/* Right Column: Game Board */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center w-full">
          
          {/* Score Board */}
          <div className="w-full max-w-[500px] flex justify-between items-end mb-4 px-2 font-mono">
            <div className="flex flex-col">
              <span className="text-[#FF00FF] mb-1">&gt; DATA_HARVESTED:</span>
              <span className="text-4xl text-[#00FFFF]">
                {score.toString().padStart(4, '0')}
              </span>
            </div>
            
            {isGamePaused && !gameOver && (
              <span className="text-[#FF00FF] text-xl animate-pulse bg-black px-2 border border-[#FF00FF]">
                [ P A U S E D ]
              </span>
            )}
          </div>

          {/* Game Canvas Container */}
          <div className="relative p-2 bg-black brutal-border w-full max-w-[500px]">
            
            <div 
              className="relative bg-[#050505] overflow-hidden grid touch-none w-full aspect-square z-10"
              style={{
                gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`,
              }}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onClick={() => {
                if (gameOver) resetGame();
                else setIsGamePaused(p => !p);
              }}
            >
              {/* Grid Lines */}
              <div className="absolute inset-0 pointer-events-none opacity-20"
                   style={{
                     backgroundImage: 'linear-gradient(#00FFFF 1px, transparent 1px), linear-gradient(90deg, #00FFFF 1px, transparent 1px)',
                     backgroundSize: `${100/GRID_SIZE}% ${100/GRID_SIZE}%`
                   }}
              />

              {/* Food */}
              <div 
                className="absolute bg-[#FF00FF] animate-pulse"
                style={{
                  width: `${100/GRID_SIZE}%`,
                  height: `${100/GRID_SIZE}%`,
                  left: `${(food.x / GRID_SIZE) * 100}%`,
                  top: `${(food.y / GRID_SIZE) * 100}%`,
                }}
              />

              {/* Snake */}
              {snake.map((segment, index) => {
                const isHead = index === 0;
                return (
                  <div 
                    key={`${segment.x}-${segment.y}-${index}`}
                    className={`absolute ${isHead ? 'bg-[#FF00FF] z-10' : 'bg-[#00FFFF]'}`}
                    style={{
                      width: `${100/GRID_SIZE}%`,
                      height: `${100/GRID_SIZE}%`,
                      left: `${(segment.x / GRID_SIZE) * 100}%`,
                      top: `${(segment.y / GRID_SIZE) * 100}%`,
                      border: '1px solid #000'
                    }}
                  />
                );
              })}

              {/* Game Over Overlay */}
              {gameOver && (
                <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center z-20 border-4 border-[#FF00FF]">
                  <h2 className="text-3xl sm:text-4xl font-mono text-[#FF00FF] mb-4 text-center px-4 glitch" data-text="FATAL_ERROR">
                    FATAL_ERROR
                  </h2>
                  <p className="text-[#00FFFF] font-mono mb-8 text-lg">
                    &gt; DATA_LOST: <span className="text-[#FF00FF]">{score}</span>
                  </p>
                  <button 
                    onClick={(e) => { e.stopPropagation(); resetGame(); }}
                    className="px-6 py-3 bg-black border-2 border-[#00FFFF] text-[#00FFFF] hover:bg-[#00FFFF] hover:text-black transition-colors font-mono text-xl"
                  >
                    [ I N I T I A T E _ R E B O O T ]
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Instructions */}
          <div className="mt-8 lg:hidden text-center text-lg text-[#FF00FF] font-mono">
            &gt; SWIPE: NAVIGATE <br/> &gt; TAP: HALT
          </div>

        </div>
      </div>
    </div>
  );
}

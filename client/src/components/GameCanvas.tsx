import { useEffect, useRef, useState } from 'react';
import { useToast } from "@/hooks/use-toast";

// --- Game Constants & Types ---
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const BOAT_Y = 80;
const HOOK_SIZE = 15;
const HOOK_SPEED = 5;

type FishType = 'good' | 'bad' | 'chest';

interface Entity {
  id: number;
  x: number;
  y: number;
  width: number;
  height: number;
  speed: number;
  type: FishType;
  subtype: string; // e.g., 'remora', 'polvo', 'tobias'
  points: number;
  direction: -1 | 1; // 1 = right, -1 = left
}

interface GameCanvasProps {
  onScore: (points: number) => void;
  onGameOver: () => void;
  onQuizTrigger: () => void;
  isPaused: boolean;
  score: number;
}

// Fish definitions based on the Sermon
const FISH_TYPES = [
  { type: 'good', subtype: 'tobias', points: 50, color: '#4CAF50', width: 60, height: 30, name: 'Peixe de Tobias' },
  { type: 'good', subtype: 'remora', points: 30, color: '#8BC34A', width: 40, height: 20, name: 'Rémora' },
  { type: 'good', subtype: 'torpedo', points: 40, color: '#CDDC39', width: 50, height: 25, name: 'Torpedo' },
  { type: 'good', subtype: 'quatro-olhos', points: 60, color: '#FFEB3B', width: 55, height: 28, name: 'Quatro-olhos' },
  { type: 'bad', subtype: 'polvo', points: -30, color: '#9C27B0', width: 70, height: 50, name: 'Polvo (Traidor)' }, // Ink effect
  { type: 'bad', subtype: 'roncador', points: -20, color: '#F44336', width: 65, height: 40, name: 'Roncador (Arrogante)' },
  { type: 'bad', subtype: 'voador', points: -25, color: '#FF5722', width: 50, height: 25, name: 'Voador (Vaidoso)' },
  { type: 'chest', subtype: 'chest', points: 0, color: '#FFC107', width: 40, height: 30, name: 'Tesouro' },
] as const;

export function GameCanvas({ onScore, onGameOver, onQuizTrigger, isPaused }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const { toast } = useToast();
  
  // Game State Refs (using refs for performance in loop)
  const boatX = useRef(CANVAS_WIDTH / 2);
  const hook = useRef({ x: CANVAS_WIDTH / 2, y: BOAT_Y + 20 });
  const entities = useRef<Entity[]>([]);
  const lastSpawnTime = useRef(0);
  const inkEffect = useRef(0); // Timer for ink effect
  const keysPressed = useRef<Record<string, boolean>>({});

  // Input Handling
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => { keysPressed.current[e.code] = true; };
    const handleKeyUp = (e: KeyboardEvent) => { keysPressed.current[e.code] = false; };
    
    const handleMouseMove = (e: MouseEvent) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const mouseX = (e.clientX - rect.left) * scaleX;
      const mouseY = (e.clientY - rect.top) * scaleY;
      
      // Update boat and hook
      boatX.current = Math.max(50, Math.min(CANVAS_WIDTH - 50, mouseX));
      hook.current.y = Math.max(BOAT_Y + 20, Math.min(CANVAS_HEIGHT - 20, mouseY));
    };

    const handleTouchMove = (e: TouchEvent) => {
      const canvas = canvasRef.current;
      if (!canvas || !e.touches[0]) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const touchX = (e.touches[0].clientX - rect.left) * scaleX;
      const touchY = (e.touches[0].clientY - rect.top) * scaleY;
      
      boatX.current = Math.max(50, Math.min(CANVAS_WIDTH - 50, touchX));
      hook.current.y = Math.max(BOAT_Y + 20, Math.min(CANVAS_HEIGHT - 20, touchY));
      e.preventDefault();
    };
    
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.addEventListener('mousemove', handleMouseMove);
      canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    }
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      if (canvas) {
        canvas.removeEventListener('mousemove', handleMouseMove);
        canvas.removeEventListener('touchmove', handleTouchMove);
      }
    };
  }, []);

  // Spawn Logic
  const spawnEntity = (timestamp: number) => {
    if (timestamp - lastSpawnTime.current > 1500) { // Spawn every 1.5s
      const template = FISH_TYPES[Math.floor(Math.random() * FISH_TYPES.length)];
      const direction = Math.random() > 0.5 ? 1 : -1;
      
      entities.current.push({
        id: Math.random(),
        x: direction === 1 ? -template.width : CANVAS_WIDTH + template.width,
        y: Math.random() * (CANVAS_HEIGHT - BOAT_Y - 100) + BOAT_Y + 50,
        width: template.width,
        height: template.height,
        speed: (Math.random() * 2 + 1) * direction,
        type: template.type as FishType,
        subtype: template.subtype,
        points: template.points,
        direction,
      });
      lastSpawnTime.current = timestamp;
    }
  };

  // Update Logic
  const update = (timestamp: number) => {
    if (isPaused) return;

    // 1. Move Hook based on Boat and User Input
    // Boat movement (Top constrained)
    if (keysPressed.current['ArrowLeft'] || keysPressed.current['KeyA']) boatX.current = Math.max(50, boatX.current - 5);
    if (keysPressed.current['ArrowRight'] || keysPressed.current['KeyD']) boatX.current = Math.min(CANVAS_WIDTH - 50, boatX.current + 5);

    // Hook movement (Down/Up/Swing)
    // The hook naturally follows the boat horizontally but can "swing" or be lowered
    const targetX = boatX.current;
    hook.current.x += (targetX - hook.current.x) * 0.1; // Smooth follow X
    
    if (keysPressed.current['ArrowDown'] || keysPressed.current['KeyS']) hook.current.y = Math.min(CANVAS_HEIGHT - 20, hook.current.y + HOOK_SPEED);
    if (keysPressed.current['ArrowUp'] || keysPressed.current['KeyW']) hook.current.y = Math.max(BOAT_Y + 20, hook.current.y - HOOK_SPEED);

    // 2. Move Entities
    entities.current.forEach(e => e.x += e.speed);
    
    // Remove off-screen entities
    entities.current = entities.current.filter(e => 
      (e.speed > 0 && e.x < CANVAS_WIDTH + 100) || 
      (e.speed < 0 && e.x > -100)
    );

    // 3. Collision Detection
    for (let i = entities.current.length - 1; i >= 0; i--) {
      const e = entities.current[i];
      // Circle-based collision for better feel
      const dx = hook.current.x - (e.x + e.width / 2);
      const dy = hook.current.y - (e.y + e.height / 2);
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      if (distance < (HOOK_SIZE + Math.min(e.width, e.height)) / 2) {
        // HIT!
        handleCatch(e);
        entities.current.splice(i, 1); // Remove fish
      }
    }

    // 4. Update Ink Effect
    if (inkEffect.current > 0) inkEffect.current -= 16; // Reduce by approx 1 frame in ms
  };

  const handleCatch = (entity: Entity) => {
    if (entity.type === 'chest') {
      onQuizTrigger();
    } else if (entity.subtype === 'polvo') {
      // Octpus ink!
      inkEffect.current = 5000; // 5 seconds of ink
      onScore(entity.points);
      toast({
        title: "Traidor!",
        description: "O Polvo lançou tinta nos teus olhos!",
        variant: "destructive",
      });
    } else {
      // Normal fish
      onScore(entity.points);
      
      const fishData = FISH_TYPES.find(f => f.subtype === entity.subtype);
      toast({
        title: fishData?.name || "Peixe",
        description: entity.points > 0 ? "Virtude capturada!" : "Vício capturado!",
        className: entity.points > 0 ? "bg-green-100 border-green-500" : "bg-red-100 border-red-500",
        duration: 1000,
      });
    }
  };

  // Draw Logic
  const draw = (ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw Sea Gradient (Background handled by CSS, but we need transparency clearness)
    
    // Draw Fishing Line
    ctx.beginPath();
    ctx.moveTo(boatX.current, BOAT_Y);
    ctx.lineTo(hook.current.x, hook.current.y);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw Hook
    ctx.beginPath();
    ctx.arc(hook.current.x, hook.current.y, HOOK_SIZE / 2, 0, Math.PI, false); // J shape-ish
    ctx.strokeStyle = '#FFD700'; // Gold hook
    ctx.lineWidth = 3;
    ctx.stroke();

    // Draw Entities
    entities.current.forEach(e => {
      const fishData = FISH_TYPES.find(f => f.subtype === e.subtype);
      
      ctx.save();
      ctx.translate(e.x, e.y);
      if (e.direction === -1) {
        ctx.scale(-1, 1); // Flip for left swimming
        ctx.translate(-e.width, 0);
      }

      if (e.type === 'chest') {
        // Draw Chest
        ctx.fillStyle = '#8D6E63';
        ctx.fillRect(0, 0, e.width, e.height);
        ctx.fillStyle = '#FFC107'; // Gold trim
        ctx.fillRect(0, 5, e.width, 5);
        ctx.fillRect(15, 10, 10, 10); // Lock
      } else if (e.subtype === 'polvo') {
        // Draw Octopus (Polvo) - Purple, many tentacles
        ctx.fillStyle = '#9C27B0';
        // Head
        ctx.beginPath();
        ctx.arc(e.width/2, 15, 18, 0, Math.PI * 2);
        ctx.fill();
        // Tentacles
        for (let j = 0; j < 8; j++) {
          ctx.beginPath();
          ctx.moveTo(e.width/2, 20);
          ctx.quadraticCurveTo(e.width/2 - 25 + j*6, 45 + Math.sin(Date.now()/200 + j)*8, e.width/2 - 35 + j*10, 55);
          ctx.lineWidth = 5;
          ctx.strokeStyle = '#9C27B0';
          ctx.stroke();
        }
        // Eyes
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(e.width/2 - 6, 12, 4, 0, Math.PI * 2);
        ctx.arc(e.width/2 + 6, 12, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(e.width/2 - 5, 12, 2, 0, Math.PI * 2);
        ctx.arc(e.width/2 + 5, 12, 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Draw Fish
        ctx.fillStyle = fishData?.color || '#999';
        
        if (e.subtype === 'roncador') {
          // Roncador - Massive head and huge open mouth
          ctx.beginPath();
          ctx.moveTo(0, e.height/2);
          ctx.lineTo(e.width * 0.4, 0);
          ctx.lineTo(e.width, 0);
          ctx.lineTo(e.width, e.height);
          ctx.lineTo(e.width * 0.4, e.height);
          ctx.closePath();
          ctx.fill();
          
          // Huge mouth
          ctx.fillStyle = '#4a0000';
          ctx.beginPath();
          ctx.moveTo(e.width, e.height * 0.3);
          ctx.lineTo(e.width - 25, e.height / 2);
          ctx.lineTo(e.width, e.height * 0.7);
          ctx.fill();
        } else if (e.subtype === 'pegador') {
          // Pegador - Very long, eel-like snake shape
          ctx.beginPath();
          ctx.moveTo(0, e.height/2);
          for(let x=0; x<=e.width; x+=5) {
            ctx.lineTo(x, e.height/2 + Math.sin(x*0.1 + Date.now()*0.01)*5);
          }
          ctx.lineWidth = 8;
          ctx.strokeStyle = ctx.fillStyle;
          ctx.stroke();
          // Head for pegador
          ctx.beginPath();
          ctx.arc(e.width, e.height/2, 6, 0, Math.PI*2);
          ctx.fill();
        } else if (e.subtype === 'quatro-olhos') {
          // Quatro-olhos - Rounder, bulbous with distinct eyes
          ctx.beginPath();
          ctx.arc(e.width/2, e.height/2, e.width/2.2, 0, Math.PI*2);
          ctx.fill();
        } else if (e.subtype === 'voador') {
          // Voador - Slimmer body
          ctx.beginPath();
          ctx.ellipse(e.width/2, e.height/2, e.width/2, e.height/4, 0, 0, 2 * Math.PI);
          ctx.fill();
        } else if (e.subtype === 'torpedo') {
          // Torpedo - Rectangle/Boxy shape like a battery
          ctx.fillRect(0, e.height/4, e.width, e.height/2);
        } else {
          // Default fish
          ctx.beginPath();
          ctx.ellipse(e.width/2, e.height/2, e.width/2, e.height/2, 0, 0, 2 * Math.PI);
          ctx.fill();
        }

        // Tail (except for pegador which has no standard tail)
        if (e.subtype !== 'pegador') {
          ctx.beginPath();
          ctx.moveTo(0, e.height/2);
          ctx.lineTo(-20, 0);
          ctx.lineTo(-20, e.height);
          ctx.fill();
        }

        // Eye(s) logic
        if (e.subtype === 'quatro-olhos') {
          ctx.fillStyle = 'white';
          // Upper eyes
          ctx.beginPath(); ctx.arc(e.width - 15, 10, 5, 0, 2*Math.PI); ctx.fill();
          ctx.beginPath(); ctx.arc(e.width - 25, 10, 5, 0, 2*Math.PI); ctx.fill();
          // Lower eyes
          ctx.beginPath(); ctx.arc(e.width - 15, 30, 5, 0, 2*Math.PI); ctx.fill();
          ctx.beginPath(); ctx.arc(e.width - 25, 30, 5, 0, 2*Math.PI); ctx.fill();
          
          ctx.fillStyle = 'black';
          ctx.beginPath(); ctx.arc(e.width - 14, 10, 2, 0, 2*Math.PI); ctx.fill();
          ctx.beginPath(); ctx.arc(e.width - 24, 10, 2, 0, 2*Math.PI); ctx.fill();
          ctx.beginPath(); ctx.arc(e.width - 14, 30, 2, 0, 2*Math.PI); ctx.fill();
          ctx.beginPath(); ctx.arc(e.width - 24, 30, 2, 0, 2*Math.PI); ctx.fill();
        } else if (e.subtype !== 'pegador' && e.subtype !== 'polvo') {
          ctx.fillStyle = 'white';
          ctx.beginPath();
          ctx.arc(e.width - 15, e.height/2 - 5, 6, 0, 2 * Math.PI);
          ctx.fill();
          ctx.fillStyle = 'black';
          ctx.beginPath();
          ctx.arc(e.width - 13, e.height/2 - 5, 3, 0, 2 * Math.PI);
          ctx.fill();
        }

        // Special visual features
        if (e.subtype === 'voador') {
          // Large, prominent wings
          ctx.fillStyle = 'rgba(200, 230, 255, 0.7)';
          ctx.beginPath();
          ctx.moveTo(e.width/2, e.height/2);
          ctx.lineTo(e.width/4, -25);
          ctx.lineTo(e.width/2 + 15, -15);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(e.width/2, e.height/2);
          ctx.lineTo(e.width/4, e.height + 25);
          ctx.lineTo(e.width/2 + 15, e.height + 15);
          ctx.fill();
        }

        if (e.subtype === 'torpedo') {
          // Electric sparks
          if (Date.now() % 400 < 200) {
            ctx.strokeStyle = '#ffff00';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(e.width, 0);
            ctx.lineTo(e.width+10, -10);
            ctx.lineTo(e.width+5, 0);
            ctx.stroke();
          }
        }

        /* 
           Remove visual indicator for Good/Bad
           ctx.fillStyle = e.type === 'good' ? '#4ade80' : '#f87171';
           ctx.beginPath();
           ctx.arc(e.width/2, -10, 5, 0, Math.PI * 2);
           ctx.fill();
        */
      }

      ctx.restore();
    });

    // Draw Boat
    ctx.fillStyle = '#5D4037';
    ctx.beginPath();
    ctx.arc(boatX.current, BOAT_Y, 40, 0, Math.PI, false);
    ctx.fill();
    // Saint Anthony (Simple representation)
    ctx.fillStyle = '#795548'; // Robe
    ctx.fillRect(boatX.current - 10, BOAT_Y - 50, 20, 50);
    ctx.fillStyle = '#FFCCBC'; // Face
    ctx.beginPath();
    ctx.arc(boatX.current, BOAT_Y - 60, 10, 0, 2 * Math.PI);
    ctx.fill();
    // Halo
    ctx.strokeStyle = '#FFD700';
    ctx.beginPath();
    ctx.ellipse(boatX.current, BOAT_Y - 75, 15, 5, 0, 0, 2 * Math.PI);
    ctx.stroke();
  };

  // Main Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const animate = (timestamp: number) => {
      spawnEntity(timestamp);
      update(timestamp);
      draw(ctx);
      requestRef.current = requestAnimationFrame(animate);
    };

    requestRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [isPaused, onScore, onQuizTrigger]); // Dependencies minimal to prevent restart loop

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-sea-gradient">
      {/* Ink Overlay */}
      <div 
        className={`ink-splatter ${inkEffect.current > 0 ? 'ink-active' : ''}`} 
        style={{ opacity: inkEffect.current > 0 ? 0.8 : 0 }}
      />
      
      <canvas 
        ref={canvasRef} 
        width={CANVAS_WIDTH} 
        height={CANVAS_HEIGHT}
        className="max-w-full max-h-full border-4 border-primary/20 rounded-xl shadow-2xl bg-opacity-20 backdrop-blur-sm"
      />
      
      <div className="absolute top-4 left-4 text-white/80 font-mono text-xs">
        Controls: Arrows / WASD
      </div>
    </div>
  );
}

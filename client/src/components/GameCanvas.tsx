import { useEffect, useRef } from 'react';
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
  subtype: string;
  points: number;
  direction: -1 | 1;
}

interface SplashText {
  text: string;
  color: string;
  x: number;
  y: number;
  opacity: number;
  scale: number;
  life: number;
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
  { type: 'good', subtype: 'tobias', points: 50, color: '#4CAF50', width: 60, height: 30, name: 'Peixe de Tobias', emoji: '🐟' },
  { type: 'good', subtype: 'remora', points: 30, color: '#8BC34A', width: 40, height: 20, name: 'Rémora', emoji: '🐟' },
  { type: 'good', subtype: 'torpedo', points: 40, color: '#CDDC39', width: 50, height: 25, name: 'Torpedo', emoji: '⚡' },
  { type: 'good', subtype: 'quatro-olhos', points: 60, color: '#FFEB3B', width: 55, height: 28, name: 'Quatro-olhos', emoji: '👁️' },
  { type: 'bad', subtype: 'polvo', points: -30, color: '#9C27B0', width: 70, height: 50, name: 'Polvo', emoji: '🐙' },
  { type: 'bad', subtype: 'roncador', points: -20, color: '#F44336', width: 65, height: 40, name: 'Roncador', emoji: '📢' },
  { type: 'bad', subtype: 'voador', points: -25, color: '#FF5722', width: 50, height: 25, name: 'Voador', emoji: '🦅' },
  { type: 'chest', subtype: 'chest', points: 0, color: '#FFC107', width: 40, height: 30, name: 'Pergaminho', emoji: '📜' },
] as const;

// Phase definitions
const PHASES = [
  { name: 'Capítulo I — O Exórdio', scoreThreshold: 0, spawnRate: 1800, speedMultiplier: 1 },
  { name: 'Capítulo II — As Virtudes', scoreThreshold: 150, spawnRate: 1400, speedMultiplier: 1.3 },
  { name: 'Capítulo III — Os Vícios', scoreThreshold: 350, spawnRate: 1100, speedMultiplier: 1.6 },
  { name: 'Capítulo IV — A Peroração', scoreThreshold: 600, spawnRate: 800, speedMultiplier: 2.0 },
];

function getCurrentPhase(score: number) {
  for (let i = PHASES.length - 1; i >= 0; i--) {
    if (score >= PHASES[i].scoreThreshold) return { phase: PHASES[i], index: i };
  }
  return { phase: PHASES[0], index: 0 };
}

export function GameCanvas({ onScore, onGameOver, onQuizTrigger, isPaused, score }: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const { toast } = useToast();

  // Game State Refs
  const boatX = useRef(CANVAS_WIDTH / 2);
  const hook = useRef({ x: CANVAS_WIDTH / 2, y: BOAT_Y + 20 });
  const entities = useRef<Entity[]>([]);
  const lastSpawnTime = useRef(0);
  const inkEffect = useRef(0);
  const keysPressed = useRef<Record<string, boolean>>({});
  const splashTexts = useRef<SplashText[]>([]);
  const phaseAnnounce = useRef<{ text: string; opacity: number; life: number } | null>(null);
  const lastPhaseIndex = useRef(0);
  const scoreRef = useRef(score);
  // Water animation
  const waterOffset = useRef(0);
  // Bubble particles
  const bubbles = useRef<Array<{ x: number; y: number; r: number; speed: number; opacity: number }>>([]);

  // Keep scoreRef in sync
  useEffect(() => { scoreRef.current = score; }, [score]);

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
    const { phase } = getCurrentPhase(scoreRef.current);
    if (timestamp - lastSpawnTime.current > phase.spawnRate) {
      const template = FISH_TYPES[Math.floor(Math.random() * FISH_TYPES.length)];
      const direction = Math.random() > 0.5 ? 1 : -1;
      const baseSpeed = (Math.random() * 2 + 1) * phase.speedMultiplier;

      entities.current.push({
        id: Math.random(),
        x: direction === 1 ? -template.width : CANVAS_WIDTH + template.width,
        y: Math.random() * (CANVAS_HEIGHT - BOAT_Y - 100) + BOAT_Y + 50,
        width: template.width,
        height: template.height,
        speed: baseSpeed * direction,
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

    // Check phase transitions
    const { index: currentPhaseIdx } = getCurrentPhase(scoreRef.current);
    if (currentPhaseIdx > lastPhaseIndex.current) {
      lastPhaseIndex.current = currentPhaseIdx;
      phaseAnnounce.current = {
        text: PHASES[currentPhaseIdx].name,
        opacity: 1,
        life: 180, // ~3 seconds
      };
    }

    // Boat & Hook movement
    if (keysPressed.current['ArrowLeft'] || keysPressed.current['KeyA']) boatX.current = Math.max(50, boatX.current - 5);
    if (keysPressed.current['ArrowRight'] || keysPressed.current['KeyD']) boatX.current = Math.min(CANVAS_WIDTH - 50, boatX.current + 5);
    const targetX = boatX.current;
    hook.current.x += (targetX - hook.current.x) * 0.1;
    if (keysPressed.current['ArrowDown'] || keysPressed.current['KeyS']) hook.current.y = Math.min(CANVAS_HEIGHT - 20, hook.current.y + HOOK_SPEED);
    if (keysPressed.current['ArrowUp'] || keysPressed.current['KeyW']) hook.current.y = Math.max(BOAT_Y + 20, hook.current.y - HOOK_SPEED);

    // Move Entities
    entities.current.forEach(e => e.x += e.speed);
    entities.current = entities.current.filter(e =>
      (e.speed > 0 && e.x < CANVAS_WIDTH + 100) ||
      (e.speed < 0 && e.x > -100)
    );

    // Collision Detection
    for (let i = entities.current.length - 1; i >= 0; i--) {
      const e = entities.current[i];
      const dx = hook.current.x - (e.x + e.width / 2);
      const dy = hook.current.y - (e.y + e.height / 2);
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (distance < (HOOK_SIZE + Math.min(e.width, e.height)) / 2) {
        handleCatch(e);
        entities.current.splice(i, 1);
      }
    }

    // Update Ink Effect
    if (inkEffect.current > 0) inkEffect.current -= 16;

    // Update Splash Texts
    splashTexts.current = splashTexts.current
      .map(s => ({ ...s, life: s.life - 1, opacity: s.opacity - 0.02, scale: s.scale + 0.015, y: s.y - 1 }))
      .filter(s => s.life > 0 && s.opacity > 0);

    // Update Phase Announcement
    if (phaseAnnounce.current) {
      phaseAnnounce.current.life -= 1;
      if (phaseAnnounce.current.life < 60) {
        phaseAnnounce.current.opacity -= 0.017;
      }
      if (phaseAnnounce.current.life <= 0) phaseAnnounce.current = null;
    }

    // Water animation
    waterOffset.current += 0.5;

    // Spawn bubbles
    if (Math.random() < 0.05) {
      bubbles.current.push({
        x: Math.random() * CANVAS_WIDTH,
        y: CANVAS_HEIGHT + 5,
        r: Math.random() * 4 + 2,
        speed: Math.random() * 0.8 + 0.3,
        opacity: Math.random() * 0.4 + 0.2,
      });
    }
    bubbles.current = bubbles.current
      .map(b => ({ ...b, y: b.y - b.speed, x: b.x + Math.sin(b.y * 0.05) * 0.3 }))
      .filter(b => b.y > BOAT_Y);
  };

  const handleCatch = (entity: Entity) => {
    const fishData = FISH_TYPES.find(f => f.subtype === entity.subtype);
    const name = fishData?.name || 'Peixe';

    if (entity.type === 'chest') {
      // Splash for chest
      splashTexts.current.push({
        text: `📜 ${name}!`,
        color: '#FFD700',
        x: entity.x + entity.width / 2,
        y: entity.y,
        opacity: 1,
        scale: 1,
        life: 60,
      });
      onQuizTrigger();
    } else if (entity.subtype === 'polvo') {
      inkEffect.current = 5000;
      onScore(entity.points);
      splashTexts.current.push({
        text: `🐙 ${name}!`,
        color: '#9C27B0',
        x: entity.x + entity.width / 2,
        y: entity.y,
        opacity: 1,
        scale: 1,
        life: 60,
      });
      toast({
        title: "Traidor!",
        description: "O Polvo lançou a Tinta da Dissimulação!",
        variant: "destructive",
      });
    } else {
      onScore(entity.points);
      const isGood = entity.points > 0;
      splashTexts.current.push({
        text: `${fishData?.emoji || '🐟'} ${name}!`,
        color: isGood ? '#4ade80' : '#f87171',
        x: entity.x + entity.width / 2,
        y: entity.y,
        opacity: 1,
        scale: 1,
        life: 70,
      });
    }
  };

  // Draw Logic
  const draw = (ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw water surface line (wavy)
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x < CANVAS_WIDTH; x += 5) {
      const waveY = BOAT_Y + 35 + Math.sin((x + waterOffset.current) * 0.03) * 4;
      if (x === 0) ctx.moveTo(x, waveY);
      else ctx.lineTo(x, waveY);
    }
    ctx.stroke();
    ctx.restore();

    // Draw bubbles
    bubbles.current.forEach(b => {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(173, 216, 230, ${b.opacity})`;
      ctx.fill();
    });

    // Draw Fishing Line
    ctx.beginPath();
    ctx.moveTo(boatX.current, BOAT_Y);
    ctx.lineTo(hook.current.x, hook.current.y);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw Hook (golden J)
    ctx.beginPath();
    ctx.arc(hook.current.x, hook.current.y, HOOK_SIZE / 2, 0, Math.PI, false);
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Hook glow
    ctx.beginPath();
    ctx.arc(hook.current.x, hook.current.y, HOOK_SIZE, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 215, 0, 0.1)';
    ctx.fill();

    // Draw Entities
    entities.current.forEach(e => {
      const fishData = FISH_TYPES.find(f => f.subtype === e.subtype);

      ctx.save();
      ctx.translate(e.x, e.y);
      if (e.direction === -1) {
        ctx.scale(-1, 1);
        ctx.translate(-e.width, 0);
      }

      if (e.type === 'chest') {
        // Draw Chest / Pergaminho with glow
        ctx.shadowColor = '#FFC107';
        ctx.shadowBlur = 15;
        ctx.fillStyle = '#8D6E63';
        ctx.fillRect(0, 0, e.width, e.height);
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#FFC107';
        ctx.fillRect(0, 5, e.width, 5);
        ctx.fillRect(15, 10, 10, 10);
        // Question mark
        ctx.fillStyle = '#FFF';
        ctx.font = 'bold 14px serif';
        ctx.textAlign = 'center';
        ctx.fillText('?', e.width / 2, e.height - 4);
      } else if (e.subtype === 'polvo') {
        // Draw Octopus
        ctx.fillStyle = '#9C27B0';
        ctx.beginPath();
        ctx.arc(e.width / 2, 15, 18, 0, Math.PI * 2);
        ctx.fill();
        for (let j = 0; j < 8; j++) {
          ctx.beginPath();
          ctx.moveTo(e.width / 2, 20);
          ctx.quadraticCurveTo(e.width / 2 - 25 + j * 6, 45 + Math.sin(Date.now() / 200 + j) * 8, e.width / 2 - 35 + j * 10, 55);
          ctx.lineWidth = 5;
          ctx.strokeStyle = '#9C27B0';
          ctx.stroke();
        }
        ctx.fillStyle = 'white';
        ctx.beginPath();
        ctx.arc(e.width / 2 - 6, 12, 4, 0, Math.PI * 2);
        ctx.arc(e.width / 2 + 6, 12, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'black';
        ctx.beginPath();
        ctx.arc(e.width / 2 - 5, 12, 2, 0, Math.PI * 2);
        ctx.arc(e.width / 2 + 5, 12, 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Draw Fish body
        ctx.fillStyle = fishData?.color || '#999';

        if (e.subtype === 'roncador') {
          ctx.beginPath();
          ctx.moveTo(0, e.height / 2);
          ctx.lineTo(e.width * 0.4, 0);
          ctx.lineTo(e.width, 0);
          ctx.lineTo(e.width, e.height);
          ctx.lineTo(e.width * 0.4, e.height);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#4a0000';
          ctx.beginPath();
          ctx.moveTo(e.width, e.height * 0.3);
          ctx.lineTo(e.width - 25, e.height / 2);
          ctx.lineTo(e.width, e.height * 0.7);
          ctx.fill();
        } else if (e.subtype === 'pegador') {
          ctx.beginPath();
          ctx.moveTo(0, e.height / 2);
          for (let x = 0; x <= e.width; x += 5) {
            ctx.lineTo(x, e.height / 2 + Math.sin(x * 0.1 + Date.now() * 0.01) * 5);
          }
          ctx.lineWidth = 8;
          ctx.strokeStyle = ctx.fillStyle;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(e.width, e.height / 2, 6, 0, Math.PI * 2);
          ctx.fill();
        } else if (e.subtype === 'quatro-olhos') {
          ctx.beginPath();
          ctx.arc(e.width / 2, e.height / 2, e.width / 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (e.subtype === 'voador') {
          ctx.beginPath();
          ctx.ellipse(e.width / 2, e.height / 2, e.width / 2, e.height / 4, 0, 0, 2 * Math.PI);
          ctx.fill();
        } else if (e.subtype === 'torpedo') {
          ctx.fillRect(0, e.height / 4, e.width, e.height / 2);
        } else {
          ctx.beginPath();
          ctx.ellipse(e.width / 2, e.height / 2, e.width / 2, e.height / 2, 0, 0, 2 * Math.PI);
          ctx.fill();
        }

        // Tail
        if (e.subtype !== 'pegador') {
          ctx.beginPath();
          ctx.moveTo(0, e.height / 2);
          ctx.lineTo(-20, 0);
          ctx.lineTo(-20, e.height);
          ctx.fill();
        }

        // Eyes
        if (e.subtype === 'quatro-olhos') {
          ctx.fillStyle = 'white';
          ctx.beginPath(); ctx.arc(e.width - 15, 10, 5, 0, 2 * Math.PI); ctx.fill();
          ctx.beginPath(); ctx.arc(e.width - 25, 10, 5, 0, 2 * Math.PI); ctx.fill();
          ctx.beginPath(); ctx.arc(e.width - 15, 30, 5, 0, 2 * Math.PI); ctx.fill();
          ctx.beginPath(); ctx.arc(e.width - 25, 30, 5, 0, 2 * Math.PI); ctx.fill();
          ctx.fillStyle = 'black';
          ctx.beginPath(); ctx.arc(e.width - 14, 10, 2, 0, 2 * Math.PI); ctx.fill();
          ctx.beginPath(); ctx.arc(e.width - 24, 10, 2, 0, 2 * Math.PI); ctx.fill();
          ctx.beginPath(); ctx.arc(e.width - 14, 30, 2, 0, 2 * Math.PI); ctx.fill();
          ctx.beginPath(); ctx.arc(e.width - 24, 30, 2, 0, 2 * Math.PI); ctx.fill();
        } else if (e.subtype !== 'pegador' && e.subtype !== 'polvo') {
          ctx.fillStyle = 'white';
          ctx.beginPath();
          ctx.arc(e.width - 15, e.height / 2 - 5, 6, 0, 2 * Math.PI);
          ctx.fill();
          ctx.fillStyle = 'black';
          ctx.beginPath();
          ctx.arc(e.width - 13, e.height / 2 - 5, 3, 0, 2 * Math.PI);
          ctx.fill();
        }

        // Special visual features
        if (e.subtype === 'voador') {
          ctx.fillStyle = 'rgba(200, 230, 255, 0.7)';
          ctx.beginPath();
          ctx.moveTo(e.width / 2, e.height / 2);
          ctx.lineTo(e.width / 4, -25);
          ctx.lineTo(e.width / 2 + 15, -15);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(e.width / 2, e.height / 2);
          ctx.lineTo(e.width / 4, e.height + 25);
          ctx.lineTo(e.width / 2 + 15, e.height + 15);
          ctx.fill();
        }
        if (e.subtype === 'torpedo') {
          if (Date.now() % 400 < 200) {
            ctx.strokeStyle = '#ffff00';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(e.width, 0);
            ctx.lineTo(e.width + 10, -10);
            ctx.lineTo(e.width + 5, 0);
            ctx.stroke();
          }
        }
      }

      ctx.restore();

      // ---- FLOATING LABEL (always visible, outside of the flip transform) ----
      ctx.save();
      const labelName = fishData?.name || 'Tesouro';
      const labelColor = e.type === 'good' ? 'rgba(76, 175, 80, 0.9)' : e.type === 'bad' ? 'rgba(244, 67, 54, 0.9)' : 'rgba(255, 193, 7, 0.95)';
      const labelBg = e.type === 'good' ? 'rgba(0,50,0,0.6)' : e.type === 'bad' ? 'rgba(80,0,0,0.6)' : 'rgba(80,60,0,0.7)';
      ctx.font = 'bold 11px "Lato", sans-serif';
      ctx.textAlign = 'center';
      const textWidth = ctx.measureText(labelName).width;
      const labelX = e.x + e.width / 2;
      const labelY = e.y - 10;
      // Background pill
      ctx.fillStyle = labelBg;
      const pillPad = 5;
      ctx.beginPath();
      ctx.roundRect(labelX - textWidth / 2 - pillPad, labelY - 10, textWidth + pillPad * 2, 16, 4);
      ctx.fill();
      // Text
      ctx.fillStyle = labelColor;
      ctx.fillText(labelName, labelX, labelY);
      ctx.restore();
    });

    // Draw Boat
    ctx.fillStyle = '#5D4037';
    ctx.beginPath();
    ctx.arc(boatX.current, BOAT_Y, 40, 0, Math.PI, false);
    ctx.fill();
    // Saint Anthony
    ctx.fillStyle = '#795548';
    ctx.fillRect(boatX.current - 10, BOAT_Y - 50, 20, 50);
    ctx.fillStyle = '#FFCCBC';
    ctx.beginPath();
    ctx.arc(boatX.current, BOAT_Y - 60, 10, 0, 2 * Math.PI);
    ctx.fill();
    // Halo
    ctx.strokeStyle = '#FFD700';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(boatX.current, BOAT_Y - 75, 15, 5, 0, 0, 2 * Math.PI);
    ctx.stroke();

    // ---- SPLASH TEXTS (fish name pops up at catch location) ----
    splashTexts.current.forEach(s => {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.opacity);
      ctx.font = `bold ${Math.round(18 * s.scale)}px "Cinzel", serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = s.color;
      ctx.shadowColor = 'rgba(0,0,0,0.7)';
      ctx.shadowBlur = 6;
      ctx.fillText(s.text, s.x, s.y);
      ctx.restore();
    });

    // ---- PHASE ANNOUNCEMENT ----
    if (phaseAnnounce.current && phaseAnnounce.current.opacity > 0) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, phaseAnnounce.current.opacity);
      ctx.font = 'bold 28px "Cinzel", serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFD700';
      ctx.shadowColor = 'rgba(0,0,0,0.8)';
      ctx.shadowBlur = 10;
      ctx.fillText(phaseAnnounce.current.text, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 30);
      ctx.font = '16px "Lato", sans-serif';
      ctx.fillStyle = '#FFF';
      ctx.fillText('A dificuldade aumentou!', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 5);
      ctx.restore();
    }

    // ---- PHASE INDICATOR (bottom center) ----
    const { phase: currentPhase, index: phaseIdx } = getCurrentPhase(scoreRef.current);
    ctx.save();
    ctx.font = '12px "Lato", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 215, 0, 0.8)';
    ctx.fillText(`${currentPhase.name}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 15);
    // Phase progress dots
    const dotStartX = CANVAS_WIDTH / 2 - (PHASES.length * 12) / 2;
    PHASES.forEach((_, i) => {
      ctx.beginPath();
      ctx.arc(dotStartX + i * 14 + 7, CANVAS_HEIGHT - 30, 4, 0, Math.PI * 2);
      ctx.fillStyle = i <= phaseIdx ? '#FFD700' : 'rgba(255,255,255,0.3)';
      ctx.fill();
    });
    ctx.restore();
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
  }, [isPaused, onScore, onQuizTrigger]);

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
        Controlos: Setas / WASD / Rato
      </div>
    </div>
  );
}

import { useState, useEffect } from "react";
import { GameCanvas } from "@/components/GameCanvas";
import { QuizModal } from "@/components/QuizModal";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useQuestions, useHighScores, useSubmitScore } from "@/hooks/use-game-api";
import { Loader2, Trophy, Play, RotateCcw, Anchor } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import confetti from "canvas-confetti";
import { Input } from "@/components/ui/input";

type GameState = 'menu' | 'playing' | 'paused' | 'quiz' | 'gameover';

export default function Game() {
  const [gameState, setGameState] = useState<GameState>('menu');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(120); // 2 minutes
  const [currentQuestion, setCurrentQuestion] = useState<any>(null);
  const [usedQuestionIds, setUsedQuestionIds] = useState<number[]>([]);
  const [playerName, setPlayerName] = useState("");
  const [showInstructions, setShowInstructions] = useState(false);
  
  const { data: questions, isLoading: isLoadingQuestions } = useQuestions();
  const { data: highScores, isLoading: isLoadingScores } = useHighScores();
  const submitScore = useSubmitScore();
  const { toast } = useToast();

  // Timer Logic
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (gameState === 'playing') {
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            setGameState('gameover');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [gameState]);

  const startGame = () => {
    setScore(0);
    setTimeLeft(120);
    setGameState('playing');
  };

  const handleScore = (points: number) => {
    setScore(prev => Math.max(0, prev + points));
  };

  const handleQuizTrigger = () => {
    if (!questions || questions.length === 0) return;
    
    // Filter out used questions
    const availableQuestions = questions.filter(q => !usedQuestionIds.includes(q.id));
    
    // If all questions used, reset or just pick from all
    const sourcePool = availableQuestions.length > 0 ? availableQuestions : questions;
    const randomQ = sourcePool[Math.floor(Math.random() * sourcePool.length)];
    
    setCurrentQuestion(randomQ);
    setUsedQuestionIds(prev => [...prev, randomQ.id]);
    setGameState('quiz');
  };

  const handleQuizAnswer = (isCorrect: boolean, points: number) => {
    if (isCorrect) {
      setScore(prev => prev + points);
      toast({
        title: "Correto!",
        description: `Ganhaste ${points} pontos de sabedoria!`,
        className: "bg-green-100 border-green-500",
      });
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#FFD700', '#F5E6D3']
      });
    } else {
      toast({
        title: "Incorreto",
        description: "Continua a estudar o Sermão!",
        variant: "destructive",
      });
    }
    setGameState('playing');
    setCurrentQuestion(null);
  };

  const handleGameOverSubmit = async () => {
    try {
      await submitScore.mutateAsync({ playerName, score });
      setGameState('menu');
    } catch (e) {
      // Error handled by hook
    }
  };

  useEffect(() => {
    if (gameState === 'gameover' && playerName.trim()) {
      handleGameOverSubmit();
    }
  }, [gameState]);

  if (isLoadingQuestions) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-sea-gradient text-white flex-col gap-4">
        <Loader2 className="w-12 h-12 animate-spin text-primary" />
        <h2 className="text-2xl font-display text-primary-foreground">Preparando o Barco...</h2>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen overflow-hidden">
      {/* HUD - Always visible during game */}
      {gameState !== 'menu' && (
        <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-start z-10 pointer-events-none">
          <Card className="bg-wood text-[#F5E6D3] border-amber-900/50 p-4 shadow-xl pointer-events-auto min-w-[150px]">
            <div className="text-xs uppercase tracking-wider opacity-70">Pontuação</div>
            <div className="text-3xl font-display font-bold text-[#FFD700]">{score}</div>
          </Card>
          
          <Card className={`p-4 shadow-xl pointer-events-auto min-w-[100px] border-2 ${timeLeft < 30 ? 'bg-red-900/80 border-red-500 animate-pulse' : 'bg-blue-900/80 border-blue-500'}`}>
            <div className="text-xs uppercase tracking-wider text-white/70">Tempo</div>
            <div className="text-3xl font-mono font-bold text-white">
              {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
            </div>
          </Card>
        </div>
      )}

      {/* Main Game Layer */}
      <GameCanvas 
        onScore={handleScore} 
        onGameOver={() => setGameState('gameover')}
        onQuizTrigger={handleQuizTrigger}
        isPaused={gameState !== 'playing'}
        score={score}
      />

      {/* Quiz Modal Overlay */}
      <QuizModal 
        isOpen={gameState === 'quiz'} 
        question={currentQuestion}
        onAnswer={handleQuizAnswer}
      />

      {/* Start Screen Menu */}
      {gameState === 'menu' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <Card className="max-w-2xl w-full bg-[#FFF8E1] border-8 border-[#5D4037] p-8 shadow-2xl relative overflow-hidden">
            {/* Decorative corners */}
            <div className="absolute top-0 left-0 w-16 h-16 border-t-8 border-l-8 border-[#5D4037] rounded-tl-xl" />
            <div className="absolute top-0 right-0 w-16 h-16 border-t-8 border-r-8 border-[#5D4037] rounded-tr-xl" />
            <div className="absolute bottom-0 left-0 w-16 h-16 border-b-8 border-l-8 border-[#5D4037] rounded-bl-xl" />
            <div className="absolute bottom-0 right-0 w-16 h-16 border-b-8 border-r-8 border-[#5D4037] rounded-br-xl" />

            <div className="text-center space-y-6 relative z-10">
              <Anchor className="w-16 h-16 mx-auto text-primary" />
              <h1 className="text-5xl font-display font-black text-[#5D4037] tracking-tight">
                Sermão aos Peixes
              </h1>
              <p className="text-xl font-hand text-muted-foreground max-w-lg mx-auto">
                Ajuda Santo António a pescar as virtudes e evitar os vícios.
              </p>
              
              <div className="max-w-md mx-auto space-y-4">
                <div className="space-y-2 text-left">
                  <label className="text-sm font-bold text-[#5D4037] uppercase tracking-wider ml-1">O teu nome</label>
                  <Input 
                    placeholder="Nome do Pescador" 
                    className="bg-white/60 border-[#5D4037]/20 text-lg py-6 focus:ring-primary/20"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    maxLength={15}
                  />
                </div>

                <div className="flex flex-col gap-3">
                  <Button 
                    size="sm" 
                    onClick={startGame}
                    disabled={!playerName.trim()}
                    className="bg-primary hover:bg-primary/90 text-lg px-6 py-4 rounded-lg font-display shadow-md hover:translate-y-[-1px] transition-all w-full min-h-0 h-12"
                  >
                    <Play className="mr-2 w-5 h-5" />
                    Iniciar Pesca
                  </Button>

                  <Button 
                    variant="outline"
                    onClick={() => setShowInstructions(!showInstructions)}
                    className="border-[#5D4037]/20 text-[#5D4037] hover:bg-white/40"
                  >
                    {showInstructions ? "Ocultar Instruções" : "Como Jogar"}
                  </Button>
                </div>

                {showInstructions && (
                  <div className="bg-white/40 p-6 rounded-xl border-2 border-[#5D4037]/20 text-left space-y-3 animate-in fade-in slide-in-from-top-4">
                    <h3 className="font-bold text-[#5D4037] text-center uppercase tracking-wider">Como Jogar</h3>
                    <ul className="text-sm space-y-2 text-[#5D4037]/80 list-disc pl-4">
                      <li>Usa o <b>rato</b> ou <b>toque</b> para mover o barco e o anzol.</li>
                      <li><b>Virtudes (Boas):</b> Peixe de Tobias, Rémora, Torpedo, Quatro-olhos.</li>
                      <li><b>Vícios (Maus):</b> Polvo, Roncador, Voador, Pegador.</li>
                      <li>Cuidado com o <b>Polvo</b>: ele solta tinta e tapa a visão!</li>
                      <li>Apanha <b>baús</b> para ganhar bónus respondendo a perguntas.</li>
                    </ul>
                  </div>
                )}
              </div>

              {/* Mini Leaderboard */}
              <div className="mt-8 pt-6 border-t-2 border-[#5D4037]/20">
                <h3 className="text-lg font-bold text-[#5D4037] flex items-center justify-center gap-2 mb-4">
                  <Trophy className="w-5 h-5 text-yellow-600" />
                  Melhores Pescadores
                </h3>
                <div className="bg-white/50 rounded-lg p-4 max-h-[150px] overflow-y-auto">
                  {isLoadingScores ? (
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                  ) : (
                    <table className="w-full text-left text-sm">
                      <tbody>
                        {highScores?.map((hs, i) => (
                          <tr key={hs.id} className="border-b border-[#5D4037]/10 last:border-0">
                            <td className="py-2 pl-2 font-bold text-[#5D4037] w-8">#{i + 1}</td>
                            <td className="py-2 text-foreground font-medium">{hs.playerName}</td>
                            <td className="py-2 pr-2 text-right font-mono font-bold text-primary">{hs.score}</td>
                          </tr>
                        ))}
                        {(!highScores || highScores.length === 0) && (
                          <tr><td colSpan={3} className="text-center py-4 text-muted-foreground italic">Ainda sem registos...</td></tr>
                        )}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Game Over Screen */}
      {gameState === 'gameover' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/80 backdrop-blur-md">
          <Card className="max-w-md w-full bg-wood text-[#F5E6D3] border-amber-900 p-8 shadow-2xl text-center space-y-6">
            <Trophy className="w-20 h-20 mx-auto text-[#FFD700] drop-shadow-lg" />
            
            <div>
              <h2 className="text-4xl font-display font-bold text-white mb-2">Fim da Pescaria!</h2>
              <div className="text-6xl font-bold font-mono text-[#FFD700] my-4 drop-shadow-md">
                {score}
              </div>
              <p className="text-white/70 font-hand text-lg">Pontos acumulados por {playerName}</p>
            </div>

            <div className="pt-4">
              <Button 
                variant="secondary" 
                onClick={() => setGameState('menu')}
                className="w-full h-12 text-lg font-bold"
              >
                Voltar ao Menu
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}

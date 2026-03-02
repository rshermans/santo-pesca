import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { QuestionResponse } from "@shared/routes";
import { useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface QuizModalProps {
  isOpen: boolean;
  question: QuestionResponse | null;
  onAnswer: (isCorrect: boolean, points: number) => void;
}

export function QuizModal({ isOpen, question, onAnswer }: QuizModalProps) {
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  if (!question) return null;

  const handleOptionSelect = (option: string) => {
    if (hasSubmitted) return;
    setSelectedOption(option);
  };

  const handleSubmit = () => {
    if (!selectedOption) return;
    setHasSubmitted(true);
    
    const isCorrect = selectedOption === question.correctAnswer;
    
    // Delay closing to show result
    setTimeout(() => {
      onAnswer(isCorrect, question.points);
      // Reset state for next time
      setSelectedOption(null);
      setHasSubmitted(false);
    }, 2000);
  };

  return (
    <Dialog open={isOpen}>
      <DialogContent className="sm:max-w-md bg-wood text-[#F5E6D3] border-amber-900/50">
        <DialogHeader>
          <DialogTitle className="text-2xl text-center text-[#FFD700] font-display tracking-widest drop-shadow-md">
            Desafio do Pergaminho
          </DialogTitle>
          <DialogDescription className="text-center text-white/70 font-hand text-lg">
            Responde corretamente para ganhar {question.points} pontos!
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <div className="p-4 bg-black/20 rounded-lg text-lg font-serif text-center leading-relaxed">
            {question.question}
          </div>

          <div className="grid gap-3">
            {question.options?.map((option, idx) => {
              const isSelected = selectedOption === option;
              const isCorrect = option === question.correctAnswer;
              
              let buttonStyle = "bg-white/10 hover:bg-white/20 text-[#F5E6D3] border-transparent";
              
              if (hasSubmitted) {
                if (isCorrect) buttonStyle = "bg-green-600/80 text-white border-green-400";
                else if (isSelected && !isCorrect) buttonStyle = "bg-red-600/80 text-white border-red-400";
              } else if (isSelected) {
                buttonStyle = "bg-[#FFD700]/20 border-[#FFD700] text-[#FFD700]";
              }

              return (
                <Button
                  key={idx}
                  variant="outline"
                  className={`w-full justify-start text-left h-auto py-3 px-4 font-body transition-all duration-300 border-2 ${buttonStyle}`}
                  onClick={() => handleOptionSelect(option)}
                  disabled={hasSubmitted}
                >
                  <span className="mr-3 font-bold opacity-50">{String.fromCharCode(65 + idx)}.</span>
                  {option}
                  {hasSubmitted && isCorrect && <CheckCircle2 className="ml-auto w-5 h-5 text-green-300" />}
                  {hasSubmitted && isSelected && !isCorrect && <XCircle className="ml-auto w-5 h-5 text-red-300" />}
                </Button>
              );
            })}
          </div>

          <AnimatePresence>
            {selectedOption && !hasSubmitted && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }} 
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
              >
                <Button 
                  onClick={handleSubmit} 
                  className="w-full bg-[#FFD700] text-amber-900 hover:bg-[#FFC107] font-bold text-lg shadow-lg hover:scale-[1.02] transition-transform"
                >
                  Confirmar Resposta
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
}

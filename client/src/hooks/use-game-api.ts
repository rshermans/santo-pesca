import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { STATIC_QUESTIONS, type Question } from "../lib/data";

export type HighScoreInput = {
  playerName: string;
  score: number;
};

export type HighScore = HighScoreInput & { id: number };

// ============================================
// GAME DATA HOOKS (Frontend Only)
// ============================================

export function useQuestions() {
  return useQuery({
    queryKey: ['questions'],
    queryFn: async (): Promise<Question[]> => {
      // Simulate slight delay for loading state
      await new Promise(resolve => setTimeout(resolve, 500));
      return STATIC_QUESTIONS;
    },
    staleTime: Infinity, // Questions don't change often
  });
}

function getLocalScores(): HighScore[] {
  try {
    const scores = localStorage.getItem('sermao-highscores');
    if (scores) {
      return JSON.parse(scores);
    }
  } catch (e) {
    console.error("Failed to parse local scores", e);
  }
  return [];
}

export function useHighScores() {
  return useQuery({
    queryKey: ['highScores'],
    queryFn: async (): Promise<HighScore[]> => {
      return getLocalScores().sort((a, b) => b.score - a.score).slice(0, 10);
    },
  });
}

export function useSubmitScore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: HighScoreInput) => {
      const currentScores = getLocalScores();
      const newScore: HighScore = { ...data, id: Date.now() };
      currentScores.push(newScore);
      currentScores.sort((a, b) => b.score - a.score);
      localStorage.setItem('sermao-highscores', JSON.stringify(currentScores.slice(0, 10)));
      return newScore;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['highScores'] });
    },
  });
}

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type HighScoreInput } from "@shared/routes";

// ============================================
// GAME DATA HOOKS
// ============================================

export function useQuestions() {
  return useQuery({
    queryKey: [api.questions.list.path],
    queryFn: async () => {
      const res = await fetch(api.questions.list.path);
      if (!res.ok) throw new Error("Failed to fetch questions");
      return api.questions.list.responses[200].parse(await res.json());
    },
    staleTime: Infinity, // Questions don't change often
  });
}

export function useHighScores() {
  return useQuery({
    queryKey: [api.highScores.list.path],
    queryFn: async () => {
      const res = await fetch(api.highScores.list.path);
      if (!res.ok) throw new Error("Failed to fetch high scores");
      return api.highScores.list.responses[200].parse(await res.json());
    },
  });
}

export function useSubmitScore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: HighScoreInput) => {
      const validated = api.highScores.create.input.parse(data);
      const res = await fetch(api.highScores.create.path, {
        method: api.highScores.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
      });
      
      if (!res.ok) {
        if (res.status === 400) {
          const error = api.highScores.create.responses[400].parse(await res.json());
          throw new Error(error.message);
        }
        throw new Error("Failed to submit score");
      }
      return api.highScores.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.highScores.list.path] });
    },
  });
}

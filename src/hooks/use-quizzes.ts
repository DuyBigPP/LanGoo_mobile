import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createQuiz, startQuiz } from "@/api/quizzes";

export const quizKeys = {
  list: ["quizzes"] as const,
  detail: (id: string) => ["quizzes", id] as const,
};

export function useCreateQuizMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createQuiz,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: quizKeys.list });
    },
  });
}

export function useStartQuizMutation() {
  return useMutation({ mutationFn: startQuiz });
}

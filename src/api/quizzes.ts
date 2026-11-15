import { api } from "@/api/client";
import type {
  CreateQuizDto,
  QuizDetailDto,
  QuizDto,
  QuizListDto,
  QuizStartDto,
} from "@/types/api";

export async function createQuiz(dto: CreateQuizDto): Promise<QuizDto> {
  // AI sinh đề có thể mất hơn 45s mặc định -> chờ tới 120s, không tự gửi lại
  const { data } = await api.post<QuizDto>("/v1/quizzes", dto, { timeout: 120_000 });
  return data;
}

export async function fetchQuizzes(
  params: { limit?: number; cursor?: string | null } = {},
): Promise<QuizListDto> {
  const { data } = await api.get<QuizListDto>("/v1/quizzes", {
    params: { limit: params.limit ?? 20, cursor: params.cursor ?? undefined },
  });
  return data;
}

export async function fetchQuiz(id: string): Promise<QuizDetailDto> {
  const { data } = await api.get<QuizDetailDto>(`/v1/quizzes/${id}`);
  return data;
}

export async function startQuiz(id: string): Promise<QuizStartDto> {
  const { data } = await api.post<QuizStartDto>(`/v1/quizzes/${id}/start`);
  return data;
}

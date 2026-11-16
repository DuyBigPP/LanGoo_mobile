import type { QuizContextDto, SessionItemDto, SessionQuizPromptDto } from "@/types/api";

/** Thời gian trả lời tối đa gửi lên API (Swagger: elapsed_ms ≤ 3.600.000). */
export const MAX_ELAPSED_MS = 3_600_000;

/** View-model gọn cho màn hình — chuẩn hoá từ SessionItemDto (word prompt / quiz prompt). */
export interface QuizItem {
  id: string;
  ordinal: number;
  kind: string;
  promptText: string;
  options: { text: string; index: number }[];
  left: { text: string; index: number }[];
  right: { text: string; index: number }[];
  /** M11.1: câu ngữ cảnh kèm vị trí từ khoá (v2: `target`, cũ: phẳng `start/end`) */
  context: QuizContextDto | null;
  answered: boolean;
  correctAnswer: string;
}

/** Nội dung trả lời một câu — khớp các trường của `AnswerSessionDto`. */
export interface QuestionPayload {
  option_index?: number;
  answer_text?: string;
  pairs?: { left_index: number; right_index: number }[];
}

export function toQuizItem(item: SessionItemDto): QuizItem {
  const prompt = item.prompt;
  // Word prompt có `question`, quiz prompt có `text` — phân biệt bằng `in`
  const wordPrompt = "question" in prompt ? prompt : null;
  const quizPrompt = wordPrompt ? null : (prompt as SessionQuizPromptDto);
  const options = (wordPrompt ? wordPrompt.options : quizPrompt?.options) ?? [];
  // Ghép cặp: BE cũ trả `left/right`, v2 có thể chỉ trả `options[].side`
  const quizOptions = quizPrompt?.options ?? [];
  const left = quizPrompt?.left ?? quizOptions.filter(option => option.side === "left");
  const right = quizPrompt?.right ?? quizOptions.filter(option => option.side === "right");
  const answer = item.correct_answer;

  return {
    id: item.id,
    ordinal: item.ordinal,
    kind: wordPrompt ? wordPrompt.kind : (quizPrompt?.kind ?? "multiple_choice"),
    promptText: wordPrompt ? wordPrompt.question.text : (quizPrompt?.text ?? ""),
    options,
    left,
    right,
    context: quizPrompt?.context ?? null,
    answered: Boolean(item.answered_at),
    correctAnswer: answer?.text ?? answer?.accepted?.join(" / ") ?? "",
  };
}

/**
 * Câu đang hiển thị: trong lúc hiện đúng/sai thì giữ câu vừa trả lời (`heldId`),
 * còn lại là câu chưa trả lời đầu tiên (bỏ các câu máy chủ tạm nghỉ).
 */
export function pickCurrentItem<T extends { id: string; answered: boolean }>(
  items: T[],
  skipped: Set<string>,
  heldId: string | null,
): T | null {
  const held = heldId ? items.find(item => item.id === heldId) : undefined;
  return held ?? items.find(item => !item.answered && !skipped.has(item.id)) ?? null;
}

/** Sàn chung của máy chủ: 2 từ hợp lệ. Chỉ là gợi ý — máy chủ mới là nơi kiểm nguồn (ghép cặp cần 4 từ/câu). */
export const QUIZ_MIN_ITEMS = 2;
const QUIZ_COUNTS = [5, 10, 15, 20];

/**
 * Các mức "số câu" chọn được cho một sổ có `itemCount` từ (số câu không được vượt số từ), như web.
 * undefined = không biết số từ (ôn tất cả sổ tay) -> để máy chủ kiểm. [] = sổ chưa đủ từ.
 */
export function quizCountOptions(itemCount: number | undefined): number[] {
  if (itemCount == null) return QUIZ_COUNTS;
  if (itemCount < QUIZ_MIN_ITEMS) return [];
  const fitting = QUIZ_COUNTS.filter(count => count <= itemCount);
  return fitting.length > 0 ? fitting : [itemCount];
}

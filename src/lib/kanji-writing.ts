/**
 * Chấm từng nét khi luyện viết chữ Hán theo mẫu KanjiVG (port web `lib/kanji-writing`).
 * Web hỏi trình duyệt điểm đầu/cuối của path; RN không có DOM nên tự đọc từ chuỗi `d`.
 */

export interface WritingPoint {
  x: number;
  y: number;
}

export interface ExpectedStroke {
  start: WritingPoint;
  end: WritingPoint;
}

/** Đầu nét lệch tối đa 20% ô, cuối nét 30% — đủ rộng cho ngón tay, vẫn bắt được sai thứ tự (三, 二) */
const START_TOLERANCE = 0.2;
const END_TOLERANCE = 0.3;

const distance = (a: WritingPoint, b: WritingPoint) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Nét người dùng có khớp nét mẫu không: bắt đầu gần điểm đầu mẫu và kết thúc gần điểm cuối mẫu.
 * Viết ngược hướng hoặc viết nhầm sang nét khác -> đầu nét lệch -> sai.
 */
export function strokeMatches(stroke: WritingPoint[], expected: ExpectedStroke, size = 300): boolean {
  if (stroke.length === 0) return false;
  const first = stroke[0];
  const last = stroke[stroke.length - 1];
  return distance(first, expected.start) <= size * START_TOLERANCE && distance(last, expected.end) <= size * END_TOLERANCE;
}

/** Số tham số của mỗi lệnh path; hai số cuối luôn là điểm đến. */
const PARAM_COUNTS: Record<string, number> = { M: 2, L: 2, C: 6, S: 4, Q: 4, T: 2 };

/**
 * Điểm đầu và điểm cuối của một nét, trong hệ toạ độ của SVG.
 * ponytail: chỉ hiểu M/L/C/S/Q/T (đủ cho KanjiVG); gặp H/V/A thì dừng tại điểm đang đứng.
 */
export function strokeEndpoints(d: string): ExpectedStroke {
  const tokens = d.match(/[A-Za-z]|-?(?:\d+\.?\d*|\.\d+)/g) ?? [];
  let current: WritingPoint = { x: 0, y: 0 };
  let start: WritingPoint | null = null;
  let command = "";
  let index = 0;

  while (index < tokens.length) {
    if (/[A-Za-z]/.test(tokens[index])) {
      command = tokens[index];
      index += 1;
    }
    const count = PARAM_COUNTS[command.toUpperCase()];
    if (!count || index + count > tokens.length) break;
    const x = Number(tokens[index + count - 2]);
    const y = Number(tokens[index + count - 1]);
    const relative = command !== command.toUpperCase();
    current = relative ? { x: current.x + x, y: current.y + y } : { x, y };
    start ??= current;
    index += count;
  }
  return { start: start ?? current, end: current };
}

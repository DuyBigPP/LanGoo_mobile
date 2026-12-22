import type { Locale } from "@/i18n/messages/types";
import { senseMeaning } from "@/lib/meaning";
import type { LexemeSensesResultDto, SearchHitDto } from "@/types/dictionary";

/**
 * Cách hiển thị 1 kết quả tra (port web): tiêu đề = dạng chính (lemma), dạng khớp (surface) thành
 * dòng phụ khi khác. `gloss` = nghĩa xem trước theo ngôn ngữ giao diện (thiếu thì lấy ngôn ngữ còn lại).
 */
export function searchHitPresentation(hit: SearchHitDto, locale: Locale) {
  const title = hit.lemma?.trim() || hit.surface;
  const matchedSurface = hit.surface.trim() !== title.trim() ? hit.surface : null;
  const reading = hit.reading && hit.reading !== title ? hit.reading : null;
  // Nghĩa dạng câu ("Chạy.") -> bỏ dấu chấm cuối cho gọn trong một dòng
  const gloss = senseMeaning(hit.preview, locale)?.trim().replace(/\.$/, "").trim() || null;
  return { title, matchedSurface, reading, gloss };
}

/**
 * Nghĩa mặc định cho người học (DOCS5 M10.5, port `learnerSense` web): ID đầu tiên trong `recommended_sense_ids`
 * có trong `data`, không có thì `data[0]`. `is_primary` chỉ là nghĩa chính theo nguồn — không dùng để chọn.
 */
export function learnerSenseId(result: LexemeSensesResultDto | null | undefined): string | null {
  const data = result?.data ?? [];
  const ids = new Set(data.map(card => card.sense_id));
  return result?.recommended_sense_ids?.find(id => ids.has(id)) ?? data[0]?.sense_id ?? null;
}

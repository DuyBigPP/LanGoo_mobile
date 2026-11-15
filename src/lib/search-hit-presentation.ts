import type { SearchHitDto } from "@/types/dictionary";

/**
 * Cách hiển thị 1 kết quả tra (port web): tiêu đề = dạng chính (lemma), dạng khớp (surface) thành
 * dòng phụ khi khác. `gloss` = nghĩa xem trước theo ngôn ngữ giao diện (thiếu thì lấy ngôn ngữ còn lại).
 */
export function searchHitPresentation(hit: SearchHitDto, locale: "vi" | "en") {
  const title = hit.lemma?.trim() || hit.surface;
  const matchedSurface = hit.surface.trim() !== title.trim() ? hit.surface : null;
  const reading = hit.reading && hit.reading !== title ? hit.reading : null;
  const { gloss_vi: vi, gloss_en: en } = hit.preview ?? {};
  // Nghĩa dạng câu ("Chạy.") -> bỏ dấu chấm cuối cho gọn trong một dòng
  const gloss = (locale === "en" ? en || vi : vi || en)?.trim().replace(/\.$/, "").trim() || null;
  return { title, matchedSurface, reading, gloss };
}

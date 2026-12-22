import type { Locale } from "@/i18n/messages/types";
import type { ItemResponseDto } from "@/types/api";
import type { SenseCardDto, SenseExampleDto, SenseGlossDto } from "@/types/dictionary";

/**
 * Chọn nghĩa để HIỂN THỊ theo ngôn ngữ giao diện. API luôn trả sẵn cả hai bản (gloss_vi, gloss_en) nên chọn
 * ngay tại máy: đổi VI/EN là nghĩa đổi liền, không phải tải lại. Nghĩa LƯU vào sổ thì vẫn luôn là tiếng Việt
 * (`meaning_vi`) vì đó là đáp án của flashcard và quiz.
 */
const EN_LANGUAGE_ID = 1;
const VI_LANGUAGE_ID = 3;

/** Thiếu nghĩa ở ngôn ngữ giao diện -> ngôn ngữ còn lại -> định nghĩa gốc; null = không có gì để hiện. */
export function senseMeaning(card: Partial<Pick<SenseCardDto, "gloss_vi" | "gloss_en" | "definition">> | null | undefined, locale: Locale): string | null {
  const glosses = [card?.gloss_vi, card?.gloss_en];
  if (locale === "en") glosses.reverse();
  return [...glosses, card?.definition].find(text => text?.trim()) ?? null;
}

/** Mục "Nghĩa" ở chi tiết từ: EN chỉ hiện nghĩa Anh (không có thì hiện hết); VI để tiếng Việt lên trước. */
export function visibleGlosses(glosses: SenseGlossDto[], locale: Locale): SenseGlossDto[] {
  const english = glosses.filter(gloss => gloss.language_id === EN_LANGUAGE_ID);
  const shown = locale === "en" && english.length > 0 ? english : [...glosses];
  return shown.sort((a, b) => Number(b.language_id === VI_LANGUAGE_ID) - Number(a.language_id === VI_LANGUAGE_ID) || a.rank - b.rank);
}

/** Bản dịch câu ví dụ theo ngôn ngữ giao diện, thiếu thì lấy bản còn lại. */
export function exampleTranslation(translation: SenseExampleDto["translation"], locale: Locale): string | null {
  return translation[locale] ?? translation.vi ?? translation.en ?? null;
}

/** Nghĩa của một từ trong sổ: VI là nghĩa đã lưu (người dùng có thể tự sửa), EN là nghĩa Anh của từ điển. */
export function itemMeaning(item: Pick<ItemResponseDto, "meaning_vi"> & { display?: { gloss_en?: string | null } | null }, locale: Locale): string {
  return (locale === "en" && item.display?.gloss_en?.trim()) || item.meaning_vi;
}

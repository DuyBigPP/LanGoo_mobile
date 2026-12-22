import { getLocale } from "@/i18n"
import type { Locale } from "@/i18n/messages/types"
import type { KanjiCardDto, KanjiMeaningItemDto, KanjiReadingItemDto } from "@/types/dictionary"

/** Đọc phẳng các item trong readings.groups của API kanji */
export function kanjiReadingItems(data: KanjiCardDto | undefined): KanjiReadingItemDto[] {
  if (!data) return []
  return (data.readings?.groups ?? []).flat()
}

/** Đọc phẳng các item trong meanings.groups của API kanji */
export function kanjiMeaningItems(data: KanjiCardDto | undefined): KanjiMeaningItemDto[] {
  if (!data) return []
  return (data.meanings?.groups ?? []).flat()
}

export interface KanjiReadings {
  /** Onyomi (âm Hán) — vd ["セン"] */
  on: string[]
  /** Kunyomi (âm Nhật) — vd ["さき", "ま.ず"] (dấu chấm ngăn okurigana) */
  kun: string[]
  /** Âm Hán–Việt — vd ["Tiên", "Tiến"] */
  vietnam: string[]
}

/** Tách âm đọc theo loại — dùng cho màn chi tiết chữ Hán (kiểu Mazii). Giao diện EN không có âm Hán–Việt (như web) */
export function kanjiReadings(data: KanjiCardDto | undefined, locale: Locale = getLocale()): KanjiReadings {
  const items = kanjiReadingItems(data)
  const byType = (type: string) =>
    items.filter((item) => item.type === type).map((item) => item.value)
  return { on: byType("ja_on"), kun: byType("ja_kun"), vietnam: locale === "en" ? [] : byType("vietnam") }
}

/** Nghĩa chữ Hán theo ngôn ngữ giao diện; chữ chưa có bản tiếng Việt thì lùi về tiếng Anh */
export function kanjiMeanings(data: KanjiCardDto | undefined, locale: Locale = getLocale()): string[] {
  const pick = (lang: Locale) => kanjiMeaningItems(data).filter((item) => item.lang === lang).map((item) => item.value)
  const own = pick(locale)
  return own.length > 0 ? own : pick("en")
}

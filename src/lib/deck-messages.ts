type Translate = (key: string, params?: Record<string, string | number>) => string;

/**
 * Thông báo sau khi gộp bộ mẫu vào sổ có sẵn (như web): sổ đã có đủ mọi từ thì nói rõ là không thêm gì;
 * còn lại báo số từ đã thêm, kèm dòng phụ nếu có từ bị bỏ qua vì đã có trong sổ.
 */
export function appendDeckMessage(
  result: { added: number; skipped: number },
  name: string,
  t: Translate,
): { title: string; detail: string | null } {
  if (result.added === 0) return { title: t("library.allSkipped", { name, count: result.skipped }), detail: null };
  return {
    title: t("library.appendedNamed", { count: result.added, name }),
    detail: result.skipped > 0 ? t("library.skipped", { count: result.skipped }) : null,
  };
}

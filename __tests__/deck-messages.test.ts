import { appendDeckMessage } from "@/lib/deck-messages";

/** Dịch giả: in khoá kèm tham số để kiểm câu nào được chọn. */
const t = (key: string, params?: Record<string, string | number>) => `${key}${params ? JSON.stringify(params) : ""}`;

describe("appendDeckMessage", () => {
  it("thêm được từ mới và có từ bị bỏ qua -> câu đã thêm + câu bỏ qua", () => {
    expect(appendDeckMessage({ added: 10, skipped: 3 }, "Sổ A", t)).toEqual({
      title: 'library.appendedNamed{"count":10,"name":"Sổ A"}',
      detail: 'library.skipped{"count":3}',
    });
  });

  it("không bỏ qua từ nào -> không có dòng phụ", () => {
    expect(appendDeckMessage({ added: 5, skipped: 0 }, "Sổ A", t).detail).toBeNull();
  });

  it("sổ đã có đủ mọi từ -> câu 'đã có đủ', không kèm dòng phụ", () => {
    expect(appendDeckMessage({ added: 0, skipped: 8 }, "Sổ A", t)).toEqual({
      title: 'library.allSkipped{"name":"Sổ A","count":8}',
      detail: null,
    });
  });
});

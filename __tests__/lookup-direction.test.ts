import { isReverseQuery } from "@/lib/lang";

describe("isReverseQuery", () => {
  it("tiếng Việt có dấu -> tra ngược ngay", () => {
    expect(isReverseQuery("học sinh", false)).toBe(true);
  });

  it("chữ Nhật -> tra xuôi", () => {
    expect(isReverseQuery("学生", true)).toBe(false);
  });

  it("chữ Latin còn đang tra / có kết quả tiếng Nhật -> coi là romaji, tra xuôi", () => {
    expect(isReverseQuery("gakusei", false)).toBe(false);
  });

  it("chữ Latin không ra kết quả tiếng Nhật nào -> coi là tiếng Việt không dấu, tra ngược", () => {
    expect(isReverseQuery("hoc sinh", true)).toBe(true);
  });
});

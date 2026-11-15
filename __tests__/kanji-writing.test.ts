import { strokeEndpoints, strokeMatches } from "@/lib/kanji-writing";
import { imageAspectRatio } from "@/lib/word-image";

describe("strokeEndpoints", () => {
  it("lấy điểm đầu và điểm cuối của nét (lệnh tương đối và tuyệt đối)", () => {
    // M tuyệt đối, c tương đối (+20,+10), S tuyệt đối tới (80,90)
    expect(strokeEndpoints("M10,20c1,2,3,4,20,10S60,70,80,90")).toEqual({
      start: { x: 10, y: 20 },
      end: { x: 80, y: 90 },
    });
  });

  it("nhận số viết liền dấu âm của KanjiVG", () => {
    expect(strokeEndpoints("M52.25,14c-1.5,2-3,4-10.5-4").end).toEqual({ x: 41.75, y: 10 });
  });
});

describe("strokeMatches", () => {
  const expected = { start: { x: 50, y: 50 }, end: { x: 250, y: 50 } };

  it("đúng khi bắt đầu và kết thúc gần nét mẫu", () => {
    expect(strokeMatches([{ x: 60, y: 55 }, { x: 240, y: 60 }], expected)).toBe(true);
  });

  it("sai khi viết ngược hướng", () => {
    expect(strokeMatches([{ x: 250, y: 50 }, { x: 50, y: 50 }], expected)).toBe(false);
  });

  it("sai khi chưa vẽ gì", () => {
    expect(strokeMatches([], expected)).toBe(false);
  });
});

describe("imageAspectRatio", () => {
  it("thiếu kích thước thì coi là vuông", () => {
    expect(imageAspectRatio({ width: null, height: 100 })).toBe(1);
  });

  it("kẹp ảnh quá dẹt trong khoảng 0.5–2", () => {
    expect(imageAspectRatio({ width: 1000, height: 100 })).toBe(2);
  });
});

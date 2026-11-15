import { searchHitPresentation } from "@/lib/search-hit-presentation";

const hit = { lexeme_id: "1", language_id: 2, lang_code: "ja", surface: "学生", reading: "がくせい", pos: "noun", frequency_rank: null, homograph_no: 1, surface_kind: "kanji", is_exact: true };

describe("searchHitPresentation", () => {
  it("lấy nghĩa xem trước theo ngôn ngữ giao diện, bỏ dấu chấm cuối", () => {
    const view = searchHitPresentation({ ...hit, preview: { gloss_vi: "Học sinh.", gloss_en: "student" } }, "vi");
    expect(view.gloss).toBe("Học sinh");
  });

  it("thiếu nghĩa ở ngôn ngữ giao diện thì lấy ngôn ngữ còn lại", () => {
    expect(searchHitPresentation({ ...hit, preview: { gloss_vi: null, gloss_en: "student" } }, "vi").gloss).toBe("student");
  });

  it("tiêu đề là dạng chính; dạng khớp khác thì thành dòng phụ", () => {
    const view = searchHitPresentation({ ...hit, lemma: "学生", surface: "がくせい", reading: "がくせい" }, "vi");
    expect(view).toMatchObject({ title: "学生", matchedSurface: "がくせい", reading: "がくせい", gloss: null });
  });

  it("cách đọc trùng tiêu đề thì không lặp lại", () => {
    expect(searchHitPresentation({ ...hit, surface: "はは", reading: "はは" }, "vi").reading).toBeNull();
  });
});

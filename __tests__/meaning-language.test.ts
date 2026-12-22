import { exampleTranslation, itemMeaning, senseMeaning, visibleGlosses } from "@/lib/meaning";
import { kanjiMeanings, kanjiReadings } from "@/lib/kanji";

jest.mock("@react-native-async-storage/async-storage", () => require("@react-native-async-storage/async-storage/jest/async-storage-mock"));

const card = { gloss_vi: "sự học", gloss_en: "study", definition: "勉強すること" };

describe("nghĩa theo ngôn ngữ giao diện", () => {
  it("giao diện EN hiện nghĩa Anh, VI hiện nghĩa Việt", () => {
    expect(senseMeaning(card, "en")).toBe("study");
    expect(senseMeaning(card, "vi")).toBe("sự học");
  });

  it("thiếu (hoặc rỗng) thì lấy ngôn ngữ còn lại, rồi tới định nghĩa gốc", () => {
    expect(senseMeaning({ ...card, gloss_en: " " }, "en")).toBe("sự học");
    expect(senseMeaning({ ...card, gloss_vi: null, gloss_en: null }, "en")).toBe("勉強すること");
    expect(senseMeaning(undefined, "en")).toBeNull();
  });

  it("chi tiết từ: EN chỉ còn nghĩa Anh, không có thì vẫn hiện nghĩa đang có", () => {
    const vi = { language_id: 3, rank: 1 };
    const en = { language_id: 1, rank: 1 };
    expect(visibleGlosses([en, vi] as never, "en")).toEqual([en]);
    expect(visibleGlosses([en, vi] as never, "vi")).toEqual([vi, en]);
    expect(visibleGlosses([vi] as never, "en")).toEqual([vi]);
  });

  it("bản dịch câu ví dụ theo giao diện", () => {
    expect(exampleTranslation({ vi: "Tôi học.", en: "I study." }, "en")).toBe("I study.");
    expect(exampleTranslation({ vi: "Tôi học." }, "en")).toBe("Tôi học.");
  });

  it("từ trong sổ: EN lấy nghĩa Anh của từ điển, VI giữ nghĩa người dùng đã lưu", () => {
    const item = { meaning_vi: "học bài", display: { gloss_en: "study" } };
    expect(itemMeaning(item, "en")).toBe("study");
    expect(itemMeaning(item, "vi")).toBe("học bài");
    expect(itemMeaning({ meaning_vi: "học bài", display: null }, "en")).toBe("học bài");
  });
});

describe("chữ Hán theo ngôn ngữ giao diện", () => {
  const kanji = {
    meanings: { groups: [[{ lang: "en", value: "study" }, { lang: "fr", value: "étudier" }, { lang: "vi", value: "học tập" }]] },
    readings: { groups: [[{ type: "ja_on", value: "ガク" }, { type: "vietnam", value: "Học" }]] },
  } as never;

  it("nghĩa: VI -> tiếng Việt, EN -> tiếng Anh; chưa có bản Việt thì lùi về Anh", () => {
    expect(kanjiMeanings(kanji, "vi")).toEqual(["học tập"]);
    expect(kanjiMeanings(kanji, "en")).toEqual(["study"]);
    expect(kanjiMeanings({ meanings: { groups: [[{ lang: "en", value: "study" }]] } } as never, "vi")).toEqual(["study"]);
  });

  it("âm Hán–Việt chỉ hiện ở giao diện tiếng Việt", () => {
    expect(kanjiReadings(kanji, "vi").vietnam).toEqual(["Học"]);
    expect(kanjiReadings(kanji, "en")).toEqual({ on: ["ガク"], kun: [], vietnam: [] });
  });
});

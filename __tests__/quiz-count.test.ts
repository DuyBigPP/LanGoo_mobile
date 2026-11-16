import { quizCountOptions } from "@/components/review/quiz-model";

describe("quizCountOptions", () => {
  it("không biết số từ (ôn tất cả sổ) -> đủ 4 mức, để máy chủ kiểm", () => {
    expect(quizCountOptions(undefined)).toEqual([5, 10, 15, 20]);
  });

  it("số câu không vượt số từ của sổ", () => {
    expect(quizCountOptions(12)).toEqual([5, 10]);
  });

  it("sổ ít hơn 5 từ nhưng đủ sàn -> đúng bằng số từ", () => {
    expect(quizCountOptions(3)).toEqual([3]);
  });

  it("dưới sàn 2 từ -> không tạo được quiz", () => {
    expect(quizCountOptions(1)).toEqual([]);
  });
});

import Tts from "react-native-tts";
import { speak } from "@/lib/tts";

jest.mock("react-native-tts", () => ({
  __esModule: true,
  default: { stop: jest.fn(), setDefaultLanguage: jest.fn(), setDefaultRate: jest.fn(), speak: jest.fn() },
}));

it("đọc ở tốc độ thường: react-native-tts quy ước 0.5 là bình thường, 1 là nhanh gấp 3", () => {
  speak("水", "ja");
  expect(Tts.setDefaultRate).toHaveBeenCalledWith(0.5);
});

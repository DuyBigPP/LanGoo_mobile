/**
 * Bảng chữ cái soạn cứng cho trang Thư viện: tiếng Anh A–Z, Hiragana, Katakana.
 * Katakana sinh từ Hiragana (lệch 0x60 trong Unicode) để không chép trùng dữ liệu.
 */

export interface AlphabetCell {
  /** Chữ hiển thị lớn */
  char: string
  /** Dòng nhỏ bên dưới (romaji / từ ví dụ) */
  label: string
  /** Văn bản đưa vào TTS */
  speak: string
}

export interface AlphabetGroup {
  key: "letters" | "basic" | "dakuten" | "yoon"
  columns: number
  /** null = ô trống (vd hàng や chỉ có や・ゆ・よ) */
  cells: (AlphabetCell | null)[]
}

export type AlphabetScript = "latin" | "hiragana" | "katakana"

export const ALPHABET_SCRIPTS: AlphabetScript[] = ["latin", "hiragana", "katakana"]

/** Hàng = "kana cách nhau bởi dấu cách | romaji tương ứng"; "-" = ô trống */
const BASIC = [
  "あ い う え お|a i u e o",
  "か き く け こ|ka ki ku ke ko",
  "さ し す せ そ|sa shi su se so",
  "た ち つ て と|ta chi tsu te to",
  "な に ぬ ね の|na ni nu ne no",
  "は ひ ふ へ ほ|ha hi fu he ho",
  "ま み む め も|ma mi mu me mo",
  "や - ゆ - よ|ya - yu - yo",
  "ら り る れ ろ|ra ri ru re ro",
  "わ - - - を|wa - - - wo",
  "ん - - - -|n - - - -",
]

const DAKUTEN = [
  "が ぎ ぐ げ ご|ga gi gu ge go",
  "ざ じ ず ぜ ぞ|za ji zu ze zo",
  "だ ぢ づ で ど|da ji zu de do",
  "ば び ぶ べ ぼ|ba bi bu be bo",
  "ぱ ぴ ぷ ぺ ぽ|pa pi pu pe po",
]

const YOON = [
  "きゃ きゅ きょ|kya kyu kyo",
  "しゃ しゅ しょ|sha shu sho",
  "ちゃ ちゅ ちょ|cha chu cho",
  "にゃ にゅ にょ|nya nyu nyo",
  "ひゃ ひゅ ひょ|hya hyu hyo",
  "みゃ みゅ みょ|mya myu myo",
  "りゃ りゅ りょ|rya ryu ryo",
  "ぎゃ ぎゅ ぎょ|gya gyu gyo",
  "じゃ じゅ じょ|ja ju jo",
  "びゃ びゅ びょ|bya byu byo",
  "ぴゃ ぴゅ ぴょ|pya pyu pyo",
]

const LETTER_WORDS = [
  "apple", "ball", "cat", "dog", "egg", "fish", "goat", "hat", "ice", "juice", "kite", "lion", "moon",
  "nose", "orange", "pen", "queen", "rabbit", "sun", "tree", "umbrella", "van", "water", "box", "yellow", "zoo",
]

export function toKatakana(text: string): string {
  return text.replace(/[ぁ-ゖ]/g, (char) => String.fromCharCode(char.charCodeAt(0) + 0x60))
}

function kanaGroup(key: AlphabetGroup["key"], columns: number, rows: string[], katakana: boolean): AlphabetGroup {
  const cells = rows.flatMap((row) => {
    const [kanaPart, romajiPart] = row.split("|")
    const romaji = romajiPart.split(" ")
    return kanaPart.split(" ").map((kana, index) => {
      if (kana === "-") return null
      const char = katakana ? toKatakana(kana) : kana
      return { char, label: romaji[index], speak: char }
    })
  })
  return { key, columns, cells }
}

export function alphabetGroups(script: AlphabetScript): AlphabetGroup[] {
  if (script === "latin") {
    const cells = LETTER_WORDS.map((word, index) => {
      const upper = String.fromCharCode(65 + index)
      // "A. apple" -> giọng đọc tên chữ cái rồi tới từ ví dụ
      return { char: `${upper}${upper.toLowerCase()}`, label: word, speak: `${upper}. ${word}` }
    })
    return [{ key: "letters", columns: 6, cells }]
  }
  const katakana = script === "katakana"
  return [
    kanaGroup("basic", 5, BASIC, katakana),
    kanaGroup("dakuten", 5, DAKUTEN, katakana),
    kanaGroup("yoon", 3, YOON, katakana),
  ]
}

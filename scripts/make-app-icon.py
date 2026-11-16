"""
Sinh icon Android cho app từ icon PWA của web (cùng logo với langoo.org).

    python scripts/make-app-icon.py

- Android 8+ dùng icon thích ứng (adaptive): nền màu + lớp logo 108dp, launcher tự cắt theo hình
  (tròn, bo góc...). Chỉ 66dp giữa chắc chắn hiện, nên logo được thu vào vùng đó.
- Android cũ hơn dùng ic_launcher.png (vuông) + ic_launcher_round.png (tròn) 48dp.
Đổi logo: thay SOURCE rồi chạy lại, sau đó build lại APK (tài nguyên native, reload JS không đủ).
"""
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT.parent / "User/SHADCN_BASE/public/maskable-icon-512x512.png"
RES = ROOT / "android/app/src/main/res"
BACKGROUND = "#F7F8FA"  # màu nền sẵn có của icon PWA

# mật độ -> hệ số so với mdpi (1dp = 1px)
DENSITIES = {"mdpi": 1, "hdpi": 1.5, "xhdpi": 2, "xxhdpi": 3, "xxxhdpi": 4}
# Logo chiếm ~64% ảnh nguồn -> phóng ảnh lên 100dp thì logo ~64dp, nằm gọn trong vùng an toàn 66dp
FOREGROUND_IMAGE_DP = 100

source = Image.open(SOURCE).convert("RGBA")

for density, scale in DENSITIES.items():
    folder = RES / f"mipmap-{density}"
    folder.mkdir(parents=True, exist_ok=True)

    # Lớp logo cho icon thích ứng: canvas 108dp trong suốt, ảnh nguồn đặt giữa
    canvas = round(108 * scale)
    inner = round(FOREGROUND_IMAGE_DP * scale)
    foreground = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
    offset = (canvas - inner) // 2
    foreground.paste(source.resize((inner, inner), Image.LANCZOS), (offset, offset))
    foreground.save(folder / "ic_launcher_foreground.png")

    # Icon cũ (trước Android 8): vuông + bản cắt tròn
    legacy = round(48 * scale)
    square = source.resize((legacy, legacy), Image.LANCZOS)
    square.save(folder / "ic_launcher.png")
    mask = Image.new("L", (legacy, legacy), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, legacy - 1, legacy - 1), fill=255)
    round_icon = Image.new("RGBA", (legacy, legacy), (0, 0, 0, 0))
    round_icon.paste(square, (0, 0), mask)
    round_icon.save(folder / "ic_launcher_round.png")

adaptive = """<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
"""
anydpi = RES / "mipmap-anydpi-v26"
anydpi.mkdir(exist_ok=True)
for name in ("ic_launcher.xml", "ic_launcher_round.xml"):
    (anydpi / name).write_text(adaptive, encoding="utf-8")

(RES / "values/ic_launcher_background.xml").write_text(
    f"""<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">{BACKGROUND}</color>
</resources>
""",
    encoding="utf-8",
)
print("ok: icon written to", RES)

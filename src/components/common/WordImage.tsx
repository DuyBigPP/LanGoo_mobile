import React from "react";
import { Image, View } from "react-native";
import { imageAspectRatio } from "@/lib/word-image";
import type { ImageContractDto } from "@/types/dictionary";

/**
 * Ảnh minh hoạ nghĩa (như web): giữ khung theo tỷ lệ, URL lỗi thì ẩn hẳn — không chặn học.
 * Gọi kèm `key={image.url}` để đổi nghĩa thì trạng thái lỗi về lại từ đầu.
 */
export function WordImage({ image, alt, size = "md" }: { image: ImageContractDto; alt: string; size?: "sm" | "md" }) {
  const [failed, setFailed] = React.useState(false);
  if (failed) return null;

  return (
    <View
      className={`${size === "sm" ? "w-24" : "w-44"} self-center overflow-hidden rounded-xl border border-border bg-card`}
      style={{ aspectRatio: imageAspectRatio(image) }}
      testID="word-image"
    >
      <Image
        source={{ uri: image.url }}
        accessibilityLabel={alt}
        resizeMode="contain"
        onError={() => setFailed(true)}
        className="h-full w-full"
      />
    </View>
  );
}

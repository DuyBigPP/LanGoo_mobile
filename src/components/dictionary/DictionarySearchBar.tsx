import React from "react";
import { View } from "react-native";
import { Search, X } from "lucide-react-native";
import { Chip, IconButton, Input } from "@/components/ui";
import { useT } from "@/i18n";
import type { detectLang } from "@/lib/lang";
import { useTheme } from "@/theme";

export interface DictionarySearchBarProps {
  input: string;
  onInputChange: (text: string) => void;
  onClear: () => void;
  onSubmit: () => void;
  /** Ngôn ngữ nhận diện từ ô nhập — app tự chọn tra xuôi/ngược, không có ô chọn tay. */
  detectedInput: ReturnType<typeof detectLang> | null;
  /** Chiều cao ô tra — màn cha dùng để đặt danh sách gợi ý ngay bên dưới. */
  onInputHeight: (height: number) => void;
}

/** Ô tra (nút xoá + nút tra nằm trong ô, như web) + chip ngôn ngữ nhận diện. */
export function DictionarySearchBar({ input, onInputChange, onClear, onSubmit, detectedInput, onInputHeight }: DictionarySearchBarProps) {
  const t = useT();
  const theme = useTheme();
  const hasText = input.trim().length > 0;

  return (
    <View className="gap-3">
      <View onLayout={event => onInputHeight(event.nativeEvent.layout.height)}>
        <Input
          value={input}
          onChangeText={onInputChange}
          placeholder={t("dict.searchPlaceholder")}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={onSubmit}
          rightSlot={
            <View className="flex-row items-center gap-1">
              {input ? (
                <IconButton
                  icon={<X size={18} color={theme.colors.textMuted} />}
                  onPress={onClear}
                  accessibilityLabel={t("dict.searchClear")}
                  size="sm"
                  testID="dict-clear"
                />
              ) : null}
              <IconButton
                icon={<Search size={18} color={hasText ? theme.colors.primary : theme.colors.textFaint} />}
                onPress={onSubmit}
                disabled={!hasText}
                accessibilityLabel={t("dict.searchSubmit")}
                size="sm"
                testID="dict-submit"
              />
            </View>
          }
          maxLength={100}
          testID="dict-input"
        />
      </View>
      {/* Chip báo ngôn ngữ đã nhận diện (như chế độ tự động của web) */}
      {detectedInput ? (
        <View className="flex-row">
          <Chip testID="dict-detected">
            {t("dict.detected", {
              lang: detectedInput === "ja" ? t("dict.detectedJa") : detectedInput === "vi" ? t("dict.detectedVi") : t("dict.detectedEnOrRomaji"),
            })}
          </Chip>
        </View>
      ) : null}
    </View>
  );
}

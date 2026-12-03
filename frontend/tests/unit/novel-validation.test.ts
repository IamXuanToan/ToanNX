import { describe, expect, it } from "vitest";

import en from "@/modules/novel/messages/en.json";
import vi from "@/modules/novel/messages/vi.json";
import { AUTHOR_DEFAULTS, authorSchema } from "@/modules/novel/schemas/author.schema";
import { CHAPTER_DEFAULTS, chapterSchema } from "@/modules/novel/schemas/chapter.schema";
import { GENRE_DEFAULTS, genreSchema } from "@/modules/novel/schemas/genre.schema";
import { NOVEL_DEFAULTS, novelSchema } from "@/modules/novel/schemas/novel.schema";
import { TAG_DEFAULTS, tagSchema } from "@/modules/novel/schemas/tag.schema";

describe.each([
  ["vi", vi],
  ["en", en],
] as const)("validation form truyện bằng %s", (_locale, messages) => {
  it.each([
    ["author", authorSchema, AUTHOR_DEFAULTS],
    ["genre", genreSchema, GENRE_DEFAULTS],
    ["tag", tagSchema, TAG_DEFAULTS],
    ["novel", novelSchema, NOVEL_DEFAULTS],
    ["chapter", chapterSchema, CHAPTER_DEFAULTS],
  ] as const)("form %s báo lỗi trường trống bằng bản dịch", (_name, schema, defaults) => {
    const result = schema((key) => messages.validation[key]).safeParse(defaults);
    expect(result.success).toBe(false);
    if (!result.success)
      expect(
        result.error.issues.some((issue) => issue.message === messages.validation.required),
      ).toBe(true);
  });
  it("số thứ tự chương không hợp lệ có thông báo đã dịch", () => {
    const result = chapterSchema((key) => messages.validation[key]).safeParse({
      ...CHAPTER_DEFAULTS,
      novelId: "11111111-1111-4111-8111-111111111111",
      title: "Chương 1",
      content: "Nội dung",
      chapterNumber: 0,
    });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(result.error.issues.find((issue) => issue.path[0] === "chapterNumber")?.message).toBe(
        messages.validation.minNumber,
      );
  });
  it.each([
    ["author", authorSchema, AUTHOR_DEFAULTS, 255],
    ["genre", genreSchema, GENRE_DEFAULTS, 100],
    ["tag", tagSchema, TAG_DEFAULTS, 100],
    ["novel", novelSchema, NOVEL_DEFAULTS, 255],
    ["chapter", chapterSchema, CHAPTER_DEFAULTS, 255],
  ] as const)("form %s dịch giới hạn độ dài", (_name, schema, defaults, count) => {
    const result = schema((key, values) =>
      messages.validation[key].replace("{count}", String(values?.count ?? "")),
    ).safeParse({
      ...defaults,
      name: "a".repeat(300),
      title: "a".repeat(300),
    });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(
        result.error.issues.some(
          (issue) =>
            issue.message === messages.validation.maxLength.replace("{count}", String(count)),
        ),
      ).toBe(true);
  });
});

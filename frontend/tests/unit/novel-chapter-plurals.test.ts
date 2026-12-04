import { createTranslator } from "next-intl";
import { describe, expect, it } from "vitest";

import messages from "@/modules/novel/messages/en.json";

const t = createTranslator({ locale: "en", messages });

describe("Số ít/số nhiều chương truyện tiếng Anh", () => {
  for (const key of [
    "card.chapterCount",
    "card.chaptersCount",
    "detail.chaptersCount",
    "chapterList.totalCount",
    "toast.importSuccess",
  ] as const) {
    it.each([0, 1, 2])(`${key}: %s chương`, (count) => {
      const result = t(key, { count, title: "Test" });
      expect(result).toContain(count === 1 ? "1 chapter" : `${count} chapters`);
      if (count === 1) expect(result).not.toContain("1 chapters");
      if (key === "toast.importSuccess") expect(result).toContain('"Test"');
    });
  }
});

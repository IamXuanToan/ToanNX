import { describe, expect, it } from "vitest";
import {
  classificationRuleSchema,
  platformRuleSchema,
} from "@/modules/finance/schemas/classification-rule.schema";

describe.each([classificationRuleSchema, platformRuleSchema])("biên ưu tiên quy tắc", (schema) => {
  it.each(["-2147483648", "0", "2147483647"])("nhận giá trị hợp lệ %s", (priority) => {
    expect(
      schema((key) => key).safeParse({
        name: "QA",
        platformId: "saved",
        pattern: "QA",
        priority,
        isActive: true,
      }).success,
    ).toBe(true);
  });
  it.each(["-2147483649", "2147483648", "999999999999999999999999999"])(
    "lỗi đúng ô priority khi vượt biên %s",
    (priority) => {
      const parsed = schema((key) => key).safeParse({
        name: "QA",
        platformId: "saved",
        pattern: "QA",
        priority,
        isActive: true,
      });
      expect(parsed.success).toBe(false);
      if (!parsed.success)
        expect(parsed.error.issues).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ path: ["priority"], message: "priorityRange" }),
          ]),
        );
    },
  );
});

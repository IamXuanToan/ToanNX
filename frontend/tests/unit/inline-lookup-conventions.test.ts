import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/** Giữ shortcut danh mục đi qua common để mọi module nhận cùng hành vi khi chuẩn thay đổi. */
describe("Quy ước shortcut danh mục", () => {
  it("module không tự render bộ nút CRUD hoặc icon cộng/sửa cạnh selector", () => {
    const root = path.resolve("src/modules");
    const violations: string[] = [];
    for (const file of fs.readdirSync(root, { recursive: true }).map(String)) {
      if (!file.endsWith("-select.tsx")) continue;
      const source = fs.readFileSync(path.join(root, file), "utf8");
      if (
        /\bInlineLookupActions\b/.test(source) ||
        /import\s*\{[^}]*\b(?:Plus|FolderCog)\b[^}]*\}\s*from\s*["']lucide-react["']/.test(source)
      ) {
        violations.push(file);
      }
    }
    expect(violations).toEqual([]);
  });
});

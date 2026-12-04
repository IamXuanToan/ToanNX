import { afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkTypeScriptDocs } from "../../scripts/check-code-docs.mjs";

const directory = mkdtempSync(join(tmpdir(), "code-docs-"));
afterAll(() => rmSync(directory, { recursive: true, force: true }));

// Mỗi ca tạo TypeScript Program thật; khởi tạo type checker có thể vượt 5 giây trên Windows.
describe("Kiểm JSDoc bằng signature TypeScript", { timeout: 30000 }, () => {
  it("kiểm mô tả class và kiểu, không áp tag hàm lên khai báo kiểu", () => {
    const file = join(directory, "types.ts");
    writeFileSync(file, "export class Example {}\nexport type Identifier = string;\n");
    const findings = checkTypeScriptDocs([file]);
    expect(findings.map((item: { symbol: string }) => item.symbol)).toEqual([
      "Example",
      "Identifier",
    ]);
    expect(
      findings.every(
        (item: { missing: string[] }) =>
          item.missing.length === 1 && item.missing[0] === "mô tả trách nhiệm",
      ),
    ).toBe(true);
  });
  it("bắt helper private và từng tham số thiếu mô tả", () => {
    const file = join(directory, "missing.ts");
    writeFileSync(
      file,
      "/** Kiểm giá trị. */\nfunction _value(raw: string): string { return raw; }",
    );
    const findings = checkTypeScriptDocs([file]);
    expect(findings[0].symbol).toBe("_value");
    expect(findings[0].missing).toEqual(expect.arrayContaining(["@param raw", "@returns"]));
  });
  it("chấp nhận mô tả đầy đủ, không ép returns lên hàm void", () => {
    const file = join(directory, "complete.ts");
    writeFileSync(
      file,
      `/**
 * Chuẩn hóa giá trị nhập.
 * @param raw - Chuỗi chưa được chuẩn hóa.
 * @returns Chuỗi đã bỏ khoảng trắng hai đầu.
 */
function _value(raw: string): string { return raw.trim(); }
/**
 * Gửi thay đổi cho nơi gọi.
 * @param onChange - Callback nhận giá trị đã chuẩn hóa.
 */
function notify(onChange: (value: string) => void): void { onChange(_value("ok")); }
/**
 * Gọi callback nếu nơi dùng có truyền vào.
 * @param onChange - Callback tùy chọn, bỏ trống thì không phát sự kiện.
 */
function optionalNotify(onChange?: () => void) { return onChange?.(); }
`,
    );
    expect(checkTypeScriptDocs([file])).toEqual([]);
  });
  it("không coi throw của callback là lỗi chủ động của hàm ngoài", () => {
    const file = join(directory, "nested.ts");
    writeFileSync(
      file,
      `/** Chạy callback nội bộ. */
function run(): void { setTimeout(() => { throw new Error("callback"); }, 0); }
`,
    );
    expect(checkTypeScriptDocs([file])).toEqual([]);
  });
});

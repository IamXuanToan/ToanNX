/** @file Bộ phân tích JSDoc bằng TypeScript AST; được gọi từ scripts/check-code-docs.py. */
import ts from "typescript";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";

/**
 * Kiểm named function, helper, method, exported constant/type/interface theo signature thật.
 * @param files - Các file nguồn tuyệt đối cần kiểm; không thực thi code ứng dụng.
 * @returns Danh sách khai báo thiếu mô tả, tham số, kết quả hoặc lỗi chủ động.
 * @throws {Error} Khi không đọc được file hoặc source TypeScript sai cú pháp.
 */
export function checkTypeScriptDocs(files) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const configFile = ts.readConfigFile(path.join(root, "tsconfig.json"), ts.sys.readFile);
  const config = ts.parseJsonConfigFileContent(configFile.config, ts.sys, root);
  const program = ts.createProgram(files, { ...config.options, noEmit: true });
  const checker = program.getTypeChecker();
  const findings = [];
  for (const filename of files) {
    const source = program.getSourceFile(filename);
    if (!source) throw new Error(`Không đọc được ${filename}`);
    const syntax = program.getSyntacticDiagnostics(source);
    if (syntax.length)
      throw new Error(ts.flattenDiagnosticMessageText(syntax[0].messageText, "\n"));
    /**
     * Đi qua khai báo có tên; bỏ callback ẩn danh để không ép comment hình thức.
     * @param node - Nút AST đang xét trong file nguồn.
     */
    function visit(node) {
      let fn;
      let owner = node;
      let name;
      if (
        ts.isFunctionDeclaration(node) ||
        ts.isMethodDeclaration(node) ||
        ts.isConstructorDeclaration(node)
      ) {
        fn = node;
        name = node.name?.getText(source) ?? "constructor";
        if (ts.isFunctionDeclaration(node) && !node.name) name = "default";
      } else if (
        (ts.isVariableDeclaration(node) || ts.isPropertyAssignment(node)) &&
        node.initializer &&
        (ts.isArrowFunction(node.initializer) || ts.isFunctionExpression(node.initializer))
      ) {
        fn = node.initializer;
        name = node.name?.getText(source) ?? "default";
        if (ts.isVariableDeclaration(node)) owner = node.parent.parent;
      } else if (
        ts.isClassDeclaration(node) ||
        ts.isInterfaceDeclaration(node) ||
        ts.isTypeAliasDeclaration(node) ||
        ts.isEnumDeclaration(node)
      ) {
        name = node.name?.getText(source) ?? "default";
      } else if (
        ts.isVariableStatement(node) &&
        node.modifiers?.some((mod) => mod.kind === ts.SyntaxKind.ExportKeyword)
      ) {
        if (
          !node.declarationList.declarations.some(
            (decl) =>
              decl.initializer &&
              (ts.isArrowFunction(decl.initializer) || ts.isFunctionExpression(decl.initializer)),
          )
        ) {
          name = node.declarationList.declarations
            .map((decl) => decl.name.getText(source))
            .join(", ");
        }
      }
      if (name) {
        const docs = ts.getJSDocCommentsAndTags(owner).filter(ts.isJSDoc);
        const tags = ts.getJSDocTags(owner);
        const missing = [];
        if (!docs.some((doc) => doc.comment && ts.getTextOfJSDocComment(doc.comment)?.trim()))
          missing.push("mô tả trách nhiệm");
        if (fn) {
          for (const parameter of fn.parameters) {
            const exactName = ts.isIdentifier(parameter.name) ? parameter.name.text : null;
            const matching = tags.find(
              (tag) =>
                tag.tagName.text === "param" &&
                (exactName
                  ? tag.name?.getText(source) === exactName
                  : tag.name && !tag.name.getText(source).includes(".")),
            );
            if (!matching || !ts.getTextOfJSDocComment(matching.comment)?.trim())
              missing.push(`@param ${exactName ?? "props/options"}`);
          }
          const signature = checker.getSignatureFromDeclaration(fn);
          const returnType = signature
            ? checker.getAwaitedType(checker.getReturnTypeOfSignature(signature))
            : undefined;
          const parts = returnType?.isUnion() ? returnType.types : [returnType];
          const hasResult = parts.some(
            (type) =>
              !type ||
              !(type.flags & (ts.TypeFlags.Void | ts.TypeFlags.Undefined | ts.TypeFlags.Never)),
          );
          if (!ts.isConstructorDeclaration(fn) && hasResult) {
            if (
              !tags.some(
                (tag) =>
                  ["returns", "return"].includes(tag.tagName.text) &&
                  ts.getTextOfJSDocComment(tag.comment)?.trim(),
              )
            )
              missing.push("@returns");
          }
          let throws = false;
          /**
           * Không lấy throw của callback lồng làm hợp đồng của hàm bên ngoài.
           * @param child - Nút trong thân hàm hiện tại.
           */
          function inspectThrow(child) {
            if (child !== fn && ts.isFunctionLike(child)) return;
            if (ts.isThrowStatement(child)) throws = true;
            ts.forEachChild(child, inspectThrow);
          }
          inspectThrow(fn);
          if (
            throws &&
            !tags.some((tag) => tag.tagName.text === "throws" || tag.tagName.text === "exception")
          )
            missing.push("@throws");
        }
        if (missing.length)
          findings.push({
            file: filename,
            line: source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1,
            symbol: name,
            missing,
          });
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
  }
  return findings;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    // Inventory lớn có thể vượt giới hạn dòng lệnh Windows; wrapper truyền danh sách qua stdin.
    const files =
      process.argv[2] === "--stdin" ? JSON.parse(readFileSync(0, "utf8")) : process.argv.slice(2);
    process.stdout.write(JSON.stringify(checkTypeScriptDocs(files)));
  } catch (error) {
    process.stderr.write(String(error));
    process.exitCode = 2;
  }
}

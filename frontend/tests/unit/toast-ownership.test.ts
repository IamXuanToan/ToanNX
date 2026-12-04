import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const root = path.resolve("src");
const files = fs
  .readdirSync(root, { recursive: true })
  .map(String)
  .filter((file) => /\.tsx?$/.test(file))
  .map((file) => path.join(root, file));
const sources = new Map(
  files.map((file) => [
    file,
    ts.createSourceFile(file, fs.readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true),
  ]),
);

/** Chỉ xét handler hiện tại, không gộp toast của các handler độc lập trong cùng hook. */
function callsIn(node: ts.Node): ts.CallExpression[] {
  const result: ts.CallExpression[] = [];
  const visit = (child: ts.Node) => {
    if (child !== node && ts.isFunctionLike(child)) return;
    if (ts.isCallExpression(child)) result.push(child);
    child.forEachChild(visit);
  };
  visit(node);
  return result;
}

/** Tách nhánh return sớm để thông báo của thao tác nháp không bị gộp với nhánh lưu API. */
function callPaths(node: ts.Node): ts.CallExpression[][] {
  if (ts.isBlock(node)) {
    let active: ts.CallExpression[][] = [[]];
    const completed: ts.CallExpression[][] = [];
    for (const statement of node.statements) {
      if (ts.isReturnStatement(statement)) {
        completed.push(...active.map((prefix) => [...prefix, ...callsIn(statement)]));
        active = [];
      } else if (ts.isIfStatement(statement)) {
        const branches = [statement.thenStatement, statement.elseStatement];
        const next: ts.CallExpression[][] = [];
        for (const branch of branches) {
          const returns =
            branch &&
            (ts.isReturnStatement(branch) ||
              (ts.isBlock(branch) && branch.statements.some(ts.isReturnStatement)));
          const paths = branch ? callPaths(branch) : [[]];
          (returns ? completed : next).push(
            ...active.flatMap((prefix) => paths.map((suffix) => [...prefix, ...suffix])),
          );
        }
        active = next;
      } else {
        const paths = callPaths(statement);
        active = active.flatMap((prefix) => paths.map((suffix) => [...prefix, ...suffix]));
      }
    }
    return [...completed, ...active];
  }
  if (ts.isIfStatement(node))
    return [
      ...callPaths(node.thenStatement),
      ...(node.elseStatement ? callPaths(node.elseStatement) : [[]]),
    ];
  if (ts.isTryStatement(node))
    return [
      ...callPaths(node.tryBlock),
      ...(node.catchClause ? callPaths(node.catchClause.block) : []),
    ];
  return [callsIn(node)];
}

function resolveImport(file: string, specifier: string) {
  const base = specifier.startsWith("@/")
    ? path.join(root, specifier.slice(2))
    : specifier.startsWith(".")
      ? path.resolve(path.dirname(file), specifier)
      : undefined;
  return base && [base + ".ts", base + ".tsx"].find((candidate) => sources.has(candidate));
}

function importsOf(file: string) {
  const imports = new Map<string, string>();
  for (const statement of sources.get(file)!.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier))
      continue;
    const target = resolveImport(file, statement.moduleSpecifier.text);
    const bindings = statement.importClause?.namedBindings;
    if (target && bindings && ts.isNamedImports(bindings)) {
      for (const item of bindings.elements) imports.set(item.name.text, target);
    }
  }
  return imports;
}

/** Mutation tự báo thành công trừ khi đã chuyển quyền báo cho form qua success:false. */
function ownsSuccess(file: string, kind: "success" | "error" = "success") {
  let owns = false;
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node) && node.expression.getText() === "useResourceMutation") {
      const options = node.arguments[0];
      const success =
        options && ts.isObjectLiteralExpression(options)
          ? options.properties.find(
              (property) =>
                ts.isPropertyAssignment(property) &&
                property.name.getText() === (kind === "success" ? "success" : "toastError"),
            )
          : undefined;
      if (
        !success ||
        !ts.isPropertyAssignment(success) ||
        success.initializer.kind !== ts.SyntaxKind.FalseKeyword
      )
        owns = true;
    }
    node.forEachChild(visit);
  };
  visit(sources.get(file)!);
  return owns;
}

describe("Một thao tác chỉ có một nơi phát toast", () => {
  it("form/handler không báo thành công lần nữa sau mutation đã tự báo", () => {
    const violations: string[] = [];
    for (const [file, source] of sources) {
      const imports = importsOf(file);
      const mutations = new Set<string>();
      const collect = (node: ts.Node) => {
        if (
          ts.isVariableDeclaration(node) &&
          ts.isIdentifier(node.name) &&
          node.initializer &&
          ts.isCallExpression(node.initializer)
        ) {
          const target = imports.get(node.initializer.expression.getText());
          if (target && ownsSuccess(target)) mutations.add(node.name.text);
        }
        node.forEachChild(collect);
      };
      collect(source);
      const inspect = (node: ts.Node) => {
        if (ts.isFunctionLike(node) && "body" in node && node.body) {
          const allCalls = callsIn(node.body);
          if (
            allCalls.some((call) => call.expression.getText() === "toast.success") &&
            allCalls.some(
              (call) =>
                ts.isPropertyAccessExpression(call.expression) &&
                call.expression.name.text === "mutateAsync" &&
                mutations.has(call.expression.expression.getText()),
            )
          ) {
            for (const calls of callPaths(node.body)) {
              if (calls.some((call) => call.expression.getText() === "toast.success")) {
                for (const call of calls) {
                  if (
                    ts.isPropertyAccessExpression(call.expression) &&
                    call.expression.name.text === "mutateAsync" &&
                    mutations.has(call.expression.expression.getText())
                  ) {
                    const line = source.getLineAndCharacterOfPosition(call.getStart()).line + 1;
                    violations.push(
                      `${path.relative(root, file)}:${line} ${call.expression.expression.getText()}`,
                    );
                  }
                }
              }
            }
          }
        }
        node.forEachChild(inspect);
      };
      inspect(source);
    }
    expect(violations, violations.join("\n")).toEqual([]);
  });

  it("catch không báo lỗi thêm lần nữa khi mutation chung đã tự báo", () => {
    const violations: string[] = [];
    for (const [file, source] of sources) {
      const imports = importsOf(file);
      const mutations = new Set<string>();
      const collect = (node: ts.Node) => {
        if (
          ts.isVariableDeclaration(node) &&
          ts.isIdentifier(node.name) &&
          node.initializer &&
          ts.isCallExpression(node.initializer)
        ) {
          const target = imports.get(node.initializer.expression.getText());
          if (target && ownsSuccess(target, "error")) mutations.add(node.name.text);
        }
        node.forEachChild(collect);
      };
      collect(source);
      const inspect = (node: ts.Node) => {
        if (
          ts.isTryStatement(node) &&
          node.catchClause &&
          callsIn(node.catchClause.block).some(
            (call) => call.expression.getText() === "toast.error",
          )
        ) {
          for (const call of callsIn(node.tryBlock)) {
            if (
              ts.isPropertyAccessExpression(call.expression) &&
              call.expression.name.text === "mutateAsync" &&
              mutations.has(call.expression.expression.getText())
            ) {
              violations.push(
                `${path.relative(root, file)}:${source.getLineAndCharacterOfPosition(call.getStart()).line + 1}`,
              );
            }
          }
        }
        node.forEachChild(inspect);
      };
      inspect(source);
    }
    expect(violations, violations.join("\n")).toEqual([]);
  });

  it("chỉ có một Toaster tại provider gốc", () => {
    const rendered = [...sources]
      .filter(([, source]) => /<Toaster\b/.test(source.text))
      .map(([file]) => path.relative(root, file));
    expect(rendered).toEqual([path.join("shares", "components", "providers", "app-providers.tsx")]);
  });
});

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * 构建期自引用解环插件（仅供 vite.runtime.config.ts 按需入口构建使用，不进发布包）：
 * 将 src 内部 `import { ... } from "@site0/tijs"` 或 `from "../../.."` 的包根自引用，
 * 在编译前直接重写到各符号的源定义模块，绕过 *-index.ts / all-* 等桶文件，
 * 避免中间桶在 Rollup 分 chunk 后产生跨 chunk re-export 循环依赖。
 */
export function selfImportRewritePlugin() {
  if (process.env.TIJS_NO_SELF_REWRITE === "1") return { name: "tijs-self-import-rewrite-disabled" };
  const repoRoot = path.resolve(__dirname, "..");
  const srcRoot = path.join(repoRoot, "src");
  let symbolMap = null;

  function buildSymbolMap() {
    const tsConfigPath = path.join(repoRoot, "tsconfig.json");
    const cfg = ts.readConfigFile(tsConfigPath, ts.sys.readFile).config;
    const parsed = ts.parseJsonConfigFileContent(cfg, ts.sys, repoRoot);
    const program = ts.createProgram(parsed.fileNames, parsed.options);
    const checker = program.getTypeChecker();

    const nameMap = {};
    const entryFiles = [
      path.join(srcRoot, "index.ts"),
      path.join(srcRoot, "core/index.ts"),
      path.join(srcRoot, "lib/index.ts"),
    ];
    const exportList = [];
    for (const ef of entryFiles) {
      const esf = program.getSourceFile(ef);
      const esym = esf && checker.getSymbolAtLocation(esf);
      if (esym) for (const ex of checker.getExportsOfModule(esym)) exportList.push(ex);
    }

    function resolveAlias(sym) {
      let cur = sym;
      let guard = 0;
      while (cur && (cur.flags & ts.SymbolFlags.Alias) && guard++ < 20) {
        try {
          const next = checker.getAliasedSymbol(cur);
          if (!next || next === cur) break;
          cur = next;
        } catch {
          break;
        }
      }
      return cur;
    }

    // Preload exact SFC path map from generated group entry modules (avoids vite-env.d.ts wildcard module shims)
    const sfcByName = {};
    const groupsDir = path.join(srcRoot, "runtime/groups");
    if (fs.existsSync(groupsDir)) {
      for (const gf of fs.readdirSync(groupsDir).filter((f) => f.endsWith(".ts"))) {
        const gpath = path.join(groupsDir, gf);
        const gtxt = fs.readFileSync(gpath, "utf8");
        const gsf = ts.createSourceFile(gpath, gtxt, ts.ScriptTarget.Latest, true);
        const impVarToFile = {};
        for (const st of gsf.statements) {
          if (ts.isImportDeclaration(st) && st.importClause?.name) {
            const spec = st.moduleSpecifier.text;
            impVarToFile[st.importClause.name.text] = path.resolve(path.dirname(gpath), spec).split("\\").join("/");
          }
        }
        for (const st of gsf.statements) {
          if (ts.isVariableStatement(st)) {
            for (const d of st.declarationList.declarations) {
              if (d.name.getText(gsf) === "components" && ts.isObjectLiteralExpression(d.initializer)) {
                for (const prop of d.initializer.properties) {
                  if (ts.isPropertyAssignment(prop)) {
                    const k = prop.name.getText(gsf).replace(/['"]/g, "");
                    const varName = prop.initializer.getText(gsf);
                    const vf = impVarToFile[varName];
                    if (vf) sfcByName[k] = vf;
                  }
                }
              }
            }
          }
        }
      }
    }

    for (const exp of exportList) {
      if (nameMap[exp.name]) continue;
      const name = exp.name;
      if (name === "default") continue;
      if (sfcByName[name]) {
        nameMap[name] = { kind: "default", file: sfcByName[name], isValue: true };
        continue;
      }
      if (name === "TiEditRichProse" && sfcByName["TiEditRich"]) {
        nameMap[name] = { kind: "default", file: sfcByName["TiEditRich"], isValue: true };
        continue;
      }
      const target = resolveAlias(exp);
      const isValue = !!(exp.flags & ts.SymbolFlags.Value) || !!(target && (target.flags & ts.SymbolFlags.Value));

      const rawDecls = exp.getDeclarations() || [];
      const nsDecl = rawDecls.find((d) => d.kind === ts.SyntaxKind.NamespaceExport || (d.parent && d.parent.parent && ts.isExportDeclaration(d.parent.parent) && d.kind === ts.SyntaxKind.NamespaceExport));
      if (nsDecl) {
        let exportDecl = nsDecl.parent;
        while (exportDecl && !ts.isExportDeclaration(exportDecl)) exportDecl = exportDecl.parent;
        const modSpec = exportDecl.moduleSpecifier;
        if (modSpec && ts.isStringLiteral(modSpec)) {
          const resolvedMod = path.resolve(path.dirname(exportDecl.getSourceFile().fileName), modSpec.text);
          for (const ext of [".ts", ".tsx", ".vue", "/index.ts"]) {
            const cand = (resolvedMod + ext).split("\\").join("/");
            if (ts.sys.fileExists(resolvedMod + ext)) {
              nameMap[name] = { kind: "namespace", file: (resolvedMod + ext).split("\\").join("/"), isValue: true };
              break;
            }
          }
          continue;
        }
      }
      const decls = target?.getDeclarations() || [];
      const vueDecl = decls.find((d) => d.getSourceFile().fileName.endsWith(".vue"));
      if (vueDecl) {
        nameMap[name] = { kind: "default", file: vueDecl.getSourceFile().fileName.split("\\").join("/"), isValue: true };
        continue;
      }
      const candFiles = [];
      for (const d of decls) {
        const f = d.getSourceFile().fileName.split("\\").join("/");
        const bn = path.basename(f);
        if (bn === "index.ts" || /^all-.*\.ts$/.test(bn) || bn === "ti-coms.ts" || bn === "self-shim.ts") continue;
        candFiles.push(f);
      }
      if (!candFiles.length && decls.length) {
        candFiles.push(decls[0].getSourceFile().fileName.split("\\").join("/"));
      }
      if (!candFiles.length) continue;
      const chosen = isValue ? (candFiles.find((f) => !f.endsWith("-types.ts")) || candFiles[0]) : candFiles[0];
      const csf = program.getSourceFile(chosen);
      const csym = csf && checker.getSymbolAtLocation(csf);
      let exportName = name;
      if (csym) {
        for (const e2 of checker.getExportsOfModule(csym)) {
          if (resolveAlias(e2) === target || e2 === exp) {
            exportName = e2.name;
            break;
          }
        }
      }
      nameMap[name] = {
        kind: exportName === "default" ? "default" : "named",
        exportName,
        file: chosen,
        isValue,
      };
    }
    return nameMap;
  }

  return {
    name: "tijs-self-import-rewrite",
    enforce: "pre",
    buildStart() {
      symbolMap = buildSymbolMap();
    },
    transform(code, id) {
      const cleanId = id.split("?")[0].split("\\").join("/");
      if (!cleanId.startsWith(srcRoot.split("\\").join("/") + "/")) return null;
      // 测试文件自身的 '@site0/tijs' 导入必须继续走 Vitest test.alias 指向 dist/tijs.es.js，不在这里改写
      if (cleanId.includes("/src/test/")) return null;
      if (!cleanId.endsWith(".ts") && !cleanId.endsWith(".vue")) return null;
      if (!symbolMap) symbolMap = buildSymbolMap();

      const barrelPaths = new Set([
        path.join(srcRoot, "index.ts").split("\\").join("/"),
        path.join(srcRoot, "core/index.ts").split("\\").join("/"),
        path.join(srcRoot, "lib/index.ts").split("\\").join("/"),
      ]);
      const baseDir = path.dirname(cleanId);

      function resolveSpec(spec) {
        // 与 vite.config.ts 的 resolve.alias 保持一致：精确 '../../..' 与 '@site0/tijs' 均指向 src/index.ts
        if (spec === "@site0/tijs" || spec === "../../..") return path.join(srcRoot, "index.ts").split("\\").join("/");
        if (!spec.startsWith(".")) return null;
        const p = path.resolve(baseDir, spec).split("\\").join("/");
        for (const cand of [p, p + ".ts", p + ".vue", p + "/index.ts"]) {
          if (ts.sys.fileExists(cand)) return cand;
        }
        return null;
      }

      const re = /import\s+(type\s+)?\{([^}]*)\}\s*from\s*["']([^"']+)["']\s*;?/g;
      let changed = false;
      const out = code.replace(re, (full, typeKeyword, inner, spec, offset) => {
        const lineStart = code.lastIndexOf("\n", offset) + 1;
        if (code.slice(lineStart, offset).trim().startsWith("//")) return full;
        const resolved = resolveSpec(spec);
        if (!resolved || !barrelPaths.has(resolved)) return full;

        const items = [];
        for (const rawPart of inner.split(",")) {
          const part = rawPart.split("\n").map((l) => l.replace(/\/\/.*$/, "").trim()).filter(Boolean).join(" ");
          if (!part) continue;
          let p2 = part;
          let explicitType = !!typeKeyword;
          if (p2.startsWith("type ")) {
            explicitType = true;
            p2 = p2.slice(5).trim();
          }
          const m = /^(\w+)(?:\s+as\s+(\w+))?$/.exec(p2);
          if (!m) continue;
          items.push({ imported: m[1], local: m[2] || m[1], isType: explicitType });
        }
        if (!items.length) return full;

        const groups = new Map();
        for (const it of items) {
          const info = symbolMap[it.imported];
          if (!info) continue;
          const g = groups.get(info.file) || { typeItems: [], valItems: [] };
          if (info.kind === "namespace") {
            g.valItems.push({ text: it.local, ns: true });
          } else if (it.isType || !info.isValue) {
            if (info.kind === "default") g.valItems.push({ text: it.local, def: true });
            else g.typeItems.push(info.exportName === it.local ? info.exportName : `${info.exportName} as ${it.local}`);
          } else if (info.kind === "default") {
            g.valItems.push({ text: it.local, def: true });
          } else {
            g.valItems.push({ text: info.exportName === it.local ? info.exportName : `${info.exportName} as ${it.local}` });
          }
          groups.set(info.file, g);
        }
        if (!groups.size) return full;

        const lines = [];
        for (const [file, g] of groups) {
          const nsItem = g.valItems.find((v) => v.ns);
          if (nsItem) lines.push(`import * as ${nsItem.text} from "${file}";`);
          const defaultItem = g.valItems.find((v) => v.def);
          const namedItems = g.valItems.filter((v) => !v.def && !v.ns).map((v) => v.text);
          if (defaultItem || namedItems.length) {
            const parts = [];
            if (defaultItem) parts.push(defaultItem.text);
            if (namedItems.length) parts.push(`{ ${namedItems.join(", ")} }`);
            lines.push(`import ${parts.join(", ")} from "${file}";`);
          }
          if (g.typeItems.length) lines.push(`import type { ${g.typeItems.join(", ")} } from "${file}";`);
        }
        if (!lines.length) return full;
        changed = true;
        return lines.join("\n");
      });
      return changed ? { code: out, map: null } : null;
    },
  };
}

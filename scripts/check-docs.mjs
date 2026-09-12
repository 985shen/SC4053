import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { execFileSync } from "node:child_process";

const root = resolve(import.meta.dirname, "..");
const read = (path) => readFileSync(resolve(root, path), "utf8");
const failures = [];

const factoryVariables = [
  ...read(".env.example").matchAll(/^([A-Z0-9_]*FACTORY_ADDRESS)=/gm),
].map(([, name]) => name);

for (const document of ["PREREQUISITES.md", "docs/frontend.md"]) {
  const contents = read(document);
  for (const variable of factoryVariables) {
    if (!contents.includes(`\`${variable}\``)) {
      failures.push(`${document} does not document ${variable}`);
    }
  }
}

const markdownFiles = execFileSync("git", ["ls-files", "*.md"], {
  cwd: root,
  encoding: "utf8",
})
  .trim()
  .split("\n")
  .filter(Boolean);

const testFiles = execFileSync(
  "git",
  [
    "ls-files",
    "app/*.test.ts",
    "app/*.test.tsx",
    "components/*.test.ts",
    "components/*.test.tsx",
    "lib/*.test.ts",
    "lib/*.test.tsx",
  ],
  {
    cwd: root,
    encoding: "utf8",
  },
)
  .trim()
  .split("\n")
  .filter(Boolean);
const testDeclarations = testFiles.reduce(
  (total, path) =>
    total + [...read(path).matchAll(/^\s*(?:it|test)\(/gm)].length,
  0,
);
const currentTestSummary = `${testDeclarations} tests across ${testFiles.length} files`;

const testSummaryPattern = new RegExp(
  `${testDeclarations}\\s+tests\\s+across\\s+${testFiles.length}\\s+files`,
);
if (!testSummaryPattern.test(read("docs/testing/v7-local.md"))) {
  failures.push(
    `docs/testing/v7-local.md does not report the current ${currentTestSummary}`,
  );
}

for (const document of markdownFiles) {
  const contents = read(document);
  for (const match of contents.matchAll(/!?\[[^\]]*\]\(([^)]+)\)/g)) {
    const target = match[1].trim().replace(/^<|>$/g, "").split("#", 1)[0];
    if (!target || /^(?:https?:|mailto:)/.test(target)) continue;
    if (
      !existsSync(resolve(root, dirname(document), decodeURIComponent(target)))
    ) {
      failures.push(`${document} references missing local target ${target}`);
    }
  }
}

if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else {
  console.log(
    `Documentation check passed for ${factoryVariables.length} factory variables, ${markdownFiles.length} Markdown files, and ${currentTestSummary}.`,
  );
}

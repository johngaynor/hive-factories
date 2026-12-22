// What the tests of the factories share to check the parameters that a factory's
// prompts declare. It calls no test(), so it is no area of its own.
import assert from "node:assert/strict";
import { cpSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { TestContext } from "node:test";
import { expanded } from "../.hive-under-test/src/factory/expand.ts";
import { readFactory } from "../.hive-under-test/src/factory/factory.ts";
import type { Factory } from "../.hive-under-test/src/factory/factory.ts";
import { readParameters, tagIn } from "../.hive-under-test/src/factory/parameters.ts";
import { extending, importing, sharedRepo, tempFolder, withImports, writeWorker } from "../.hive-under-test/test/factory/imports-shared.ts";

/** A parameter of a factory: the step or worker that has it, its name, what it is given, and the words before it, by default, once it is given that, and after it, which is null at the end of the prompt. */
export type Shipped = [at: string, name: string, given: string | { text: string }, before: string, byDefault: string, filled: string, after: string | null];

/** The step or worker whose prompt is in `file`. */
const ownerOf = (file: string) => (path.basename(file) === "worker.md" ? path.basename(path.dirname(file)) : path.basename(file, ".md"));
const promptOf = ({ steps, agents }: Factory, at: string) => (steps[at] ?? agents[at])!.prompt;
const inOneLine = (...texts: string[]) => texts.filter((text) => text !== "").join(" ").replace(/\s+/g, " ");

/**
 * Checks that the factory in `from`, whose folder is called `name`, declares the
 * parameters in `rows` and no others, but for additional_instructions at the end
 * of each other prompt, that each reads as its default with nothing given, and
 * that a factory that extends this one can fill it.
 */
export function checkParameters(t: TestContext, from: string, name: string, rows: Shipped[]): void {
  const shipped = readFactory(from);
  const workers = Object.keys(shipped.agents);
  const all = [...rows];
  for (const at of [...Object.keys(shipped.steps), ...workers]) {
    if (rows.some(([row, parameter]) => row === at && parameter === "additional_instructions")) continue;
    all.push([at, "additional_instructions", `More for ${at}.`, "", "", `More for ${at}.`, null]);
  }
  const prompts = readdirSync(from, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".md"));
  const declared = prompts.flatMap((file) =>
    readParameters(readFileSync(path.join(from, file), "utf8")).pieces.flatMap((piece) => (typeof piece === "string" ? [] : [`${ownerOf(file)} ${piece.name}`])),
  );
  assert.deepEqual(declared.sort(), all.map(([at, parameter]) => `${at} ${parameter}`).sort());

  // A factory that extends this one, from a repo on disk that git takes for one on github.com.
  const sha = sharedRepo(t).commit((work) => cpSync(from, path.join(work, "factories", name), { recursive: true }));
  const folder = withImports(path.join(tempFolder(t), "ours"), { "base.yaml": importing(sha, name, workers.join(", "), `factories/${name}`) });
  const params: Record<string, Record<string, unknown>> = {};
  for (const [at, parameter, given] of all) {
    if (workers.includes(at)) writeWorker(folder, at, `extends: base/${at}`, String(given)); // Its own text fills additional_instructions.
    else (params[at] ??= {})[parameter] = given;
  }
  writeFileSync(path.join(folder, "factory.yaml"), extending(`base/${name}, params: ${JSON.stringify(params)}`));
  const ours = readFactory(expanded(folder));

  for (const [at, parameter, , before, byDefault, filled, after] of all) {
    const [plain, given] = [promptOf(shipped, at), promptOf(ours, at)];
    for (const prompt of [plain, given]) assert.equal(tagIn(prompt), undefined, `${at} has no tag`);
    if (after === null) {
      assert.ok(given.endsWith(`\n\n${filled}`), `${parameter} of ${at} is at its end`);
      assert.equal(plain.includes(filled), false, `${parameter} of ${at} gives nothing by default`);
      continue;
    }
    assert.ok(inOneLine(plain).includes(inOneLine(before, byDefault, after)), `${parameter} of ${at} reads as its default with nothing given`);
    assert.ok(inOneLine(given).includes(inOneLine(before, filled, after)), `${parameter} of ${at} can be filled`);
  }
}

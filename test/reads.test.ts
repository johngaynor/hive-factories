// Checks that hive, at the commit in hive-commit, reads every factory and every routine here.
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { FactoryError, readFactory, readRoutine } from "../.hive-under-test/src/factory/factory.ts";

const FACTORIES = path.join(import.meta.dirname, "../factories");
const ROUTINES = path.join(import.meta.dirname, "../routines");
const foldersIn = (folder: string) => readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name);
const names = foldersIn(FACTORIES);
const routines = foldersIn(ROUTINES);

test("there are factories to read", () => {
  assert.notDeepEqual(names, []);
});

for (const name of names) {
  test(`hive reads the ${name} factory with no problem`, () => {
    readFactory(path.join(FACTORIES, name)); // It throws a FactoryError that lists every problem.
  });
}

test("there are routines to read", () => {
  assert.notDeepEqual(routines, []);
});

for (const name of routines) {
  test(`hive reads the ${name} routine with no problem`, () => {
    readRoutine(path.join(ROUTINES, name)); // It throws a FactoryError that lists every problem.
  });
}

test("a copy of the default factory without the prompt file of its build step is refused with that step's problem", (t) => {
  const folder = mkdtempSync(path.join(tmpdir(), "hive-factories-"));
  t.after(() => rmSync(folder, { recursive: true }));
  cpSync(path.join(FACTORIES, "default"), folder, { recursive: true });
  rmSync(path.join(folder, "stages/build.md"));
  assert.throws(
    () => readFactory(folder),
    (error) => {
      assert.ok(error instanceof FactoryError, String(error));
      assert.deepEqual(error.problems, ["factory.yaml build: its prompt stages/build.md doesn't exist"]);
      return true;
    },
  );
});

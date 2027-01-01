// Checks that the export manifest of every factory and every routine here names
// one bundle with all of its parts but its automations, and that hive, at the
// commit in hive-commit, reads an import by that bundle as it reads one that
// selects the parts by name.
import assert from "node:assert/strict";
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { expanded } from "../.hive-under-test/src/factory/expand.ts";
import { readFactory } from "../.hive-under-test/src/factory/factory.ts";
import { readYaml } from "../.hive-under-test/src/factory/schema.ts";
import { readOwnRoutine } from "../.hive-under-test/src/routine/routine.ts";
import { extending, importing, sharedRepo, tempFolder, withImports } from "../.hive-under-test/test/factory/imports-shared.ts";

const ROOT = path.join(import.meta.dirname, "..");
const MANIFEST = "warp-factory-component-exports.yaml";
/** The commit that the tests say this checkout's files are of. It is made up, since hive only looks for a folder of that name. */
const SHA = "1".repeat(40);
const foldersIn = (folder: string) => readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name).sort();

for (const { all, ofRoutine } of [{ all: "factories", ofRoutine: false }, { all: "factories/default/routines", ofRoutine: true }]) {
  for (const name of foldersIn(path.join(ROOT, all))) {
    const at = `${all}/${name}`;
    const workers = foldersIn(path.join(ROOT, at, "workers"));

    test(`hive reads an import of ${at} by its bundle as it reads one by its blueprint and workers`, (t) => {
      const { fetched } = sharedRepo(t); // It gives this test a home folder of its own, so that nothing goes into the user's ~/.hive.
      cpSync(path.join(ROOT, at), path.join(fetched, SHA, at), { recursive: true });
      const folder = path.join(tempFolder(t), "ours");
      mkdirSync(folder);
      writeFileSync(path.join(folder, "factory.yaml"), extending(`base/${name}`));
      const readBy = (text: string) => {
        withImports(folder, { "base.yaml": text });
        // The folder that a factory is expanded into is named by the hash of its files, so the same folder has the same files.
        const plain = expanded(folder, { fetch: false, ofRoutine });
        return { plain, read: ofRoutine ?readOwnRoutine(folder, { fetch: false }) : readFactory(plain) };
      };
      const bySelectors = readBy(importing(SHA, name, workers.join(", "), at));
      const byBundle = readBy(`source: acme/parts@${SHA}\npath: ${at}\nbundles: [${name}]\n`);
      assert.deepEqual(byBundle, bySelectors);
    });

    test(`the manifest of ${at} has one bundle, with its blueprint and exactly the workers in its workers folder`, () => {
      const { data, problems } = readYaml(readFileSync(path.join(ROOT, at, MANIFEST), "utf8"), MANIFEST, "component-exports.schema.json");
      assert.deepEqual(problems, []);
      const { bundles } = data as { bundles: Record<string, { workers: string[] }> };
      assert.deepEqual(Object.keys(bundles), [name]);
      const bundle = bundles[name]!;
      assert.deepEqual({ ...bundle, workers: [...bundle.workers].sort() }, { blueprints: [name], workers });
    });
  }
}

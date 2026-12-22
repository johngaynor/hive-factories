// Checks that the workflows in .github/workflows/ run when they must, and use each action at a pinned commit.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const WORKFLOWS = path.join(import.meta.dirname, "../.github/workflows");
const read = (file: string) => readFileSync(path.join(WORKFLOWS, file), "utf8");

/** Each row is what tests.yml has, and the lines that say so, from the start of a line, so that a comment can't pass for them. */
const TESTS_RULES: [what: string, rule: RegExp][] = [
  ["runs on each pull request, and on a push to main alone", /^on:\n  pull_request:\n  push:\n    branches: \[main\]\n(?! )/m],
  ["has the job tests, since the ruleset on main requires a check of that name", /^jobs:\n  tests:\n    runs-on: /m],
  [
    "cancels the run before it on the same pull request, and never one on main",
    /^concurrency:\n  group: tests-\$\{\{ github\.event\.pull_request\.number \|\| github\.sha \}\}\n  cancel-in-progress: \$\{\{ github\.event_name == 'pull_request' \}\}$/m,
  ],
];
for (const [what, rule] of TESTS_RULES) {
  test(`tests.yml ${what}`, () => {
    assert.match(read("tests.yml"), rule);
  });
}

for (const file of ["tests.yml"]) {
  test(`${file} uses each action at a 40-character commit SHA`, () => {
    const uses = read(file).split("\n").filter((line) => /^\s*(- )?uses:/.test(line));
    assert.notDeepEqual(uses, [], "there are actions to check");
    for (const line of uses) assert.match(line, /^\s*(- )?uses: [\w.-]+\/[\w.-]+@[0-9a-f]{40}( #.*)?$/);
  });
}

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

/** Each row is what hive-latest.yml has, and the lines that say so, as in TESTS_RULES. */
const HIVE_LATEST_RULES: [what: string, rule: RegExp][] = [
  ["runs each day at 09:17 UTC, and by hand", /^on:\n  schedule:\n    - cron: "17 9 \* \* \*"\n  workflow_dispatch:\n(?! )/m],
  ["has the job hive-latest", /^jobs:\n  hive-latest:\n    runs-on: /m],
  [
    "puts the checked SHA of hive's main in hive-commit, and then runs just test",
    /^ +commit=\$\(git ls-remote https:\/\/github\.com\/johngaynor\/hive\.git refs\/heads\/main \| cut -f1\)\n +if ! \[\[ \$commit =~ \^\[0-9a-f\]\{40\}\$ \]\]; then\n +echo .* >&2\n +exit 1\n +fi\n +echo "Testing against hive at \$commit"\n +echo "\$commit" > hive-commit\n      - run: just test$/m,
  ],
];
for (const [what, rule] of HIVE_LATEST_RULES) {
  test(`hive-latest.yml ${what}`, () => {
    assert.match(read("hive-latest.yml"), rule);
  });
}

/** Each row is what hive-latest.yml must not have, and what would say that it does. */
const HIVE_LATEST_BANS: [what: string, ban: RegExp][] = [
  ["has no job tests, so that it is never taken for the required check", /^  tests:/m],
  ["can't write to the repo", /contents: write/],
];
for (const [what, ban] of HIVE_LATEST_BANS) {
  test(`hive-latest.yml ${what}`, () => {
    assert.doesNotMatch(read("hive-latest.yml"), ban);
  });
}

for (const file of ["tests.yml", "hive-latest.yml"]) {
  test(`${file} uses each action at a 40-character commit SHA`, () => {
    const uses = read(file).split("\n").filter((line) => /^\s*(- )?uses:/.test(line));
    assert.notDeepEqual(uses, [], "there are actions to check");
    for (const line of uses) assert.match(line, /^\s*(- )?uses: [\w.-]+\/[\w.-]+@[0-9a-f]{40}( #.*)?$/);
  });
}

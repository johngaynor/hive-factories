// Checks that just setup fetches hive only at a commit that is on hive's main. It uses no network: a local repo stands in for hive, and a curl and an npm of its own for the real ones.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test, type TestContext } from "node:test";

const JUSTFILE = path.join(import.meta.dirname, "../justfile");
const HIVE = "https://github.com/johngaynor/hive.git";
const NOWHERE = "0123456789".repeat(4);

/** None of the human's own git settings, and an author, since the machine of the checks has none. */
const GIT_ENV = {
  ...process.env,
  GIT_CONFIG_GLOBAL: "/dev/null",
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_AUTHOR_NAME: "Test",
  GIT_AUTHOR_EMAIL: "test@example.com",
  GIT_COMMITTER_NAME: "Test",
  GIT_COMMITTER_EMAIL: "test@example.com",
};

/** A checkout with only the justfile and another commit's hive, and beside it the repo that stands in for hive, with three commits on main and one of a fork, which it serves as GitHub does. */
function setUp(t: TestContext) {
  const root = mkdtempSync(path.join(tmpdir(), "hive-factories-"));
  t.after(() => rmSync(root, { recursive: true }));
  const at = (...parts: string[]) => path.join(root, ...parts);

  const hive = at("hive.git");
  const git = (...args: string[]) => execFileSync("git", ["--git-dir", hive, ...args], { env: GIT_ENV, input: "", encoding: "utf8" }).trim();
  execFileSync("git", ["init", "--quiet", "--bare", hive], { env: GIT_ENV });
  git("config", "uploadpack.allowFilter", "true");
  git("config", "uploadpack.allowAnySHA1InWant", "true");
  const tree = git("mktree"); // Of no files, since its input is empty.
  const first = git("commit-tree", tree, "-m", "first");
  const second = git("commit-tree", tree, "-p", first, "-m", "second");
  const newest = git("commit-tree", tree, "-p", second, "-m", "newest");
  const fork = git("commit-tree", tree, "-p", newest, "-m", "fork");
  git("update-ref", "refs/heads/main", newest);
  git("update-ref", "refs/pull/1/head", fork);

  // The archive of a commit has one folder, with hive's files in it.
  mkdirSync(at("archive/hive"), { recursive: true });
  writeFileSync(at("archive/hive/package.json"), "{}\n");
  execFileSync("tar", ["-czf", at("hive.tar.gz"), "-C", at("archive"), "hive"]);

  mkdirSync(at("bin"));
  const script = (name: string, body: string) => writeFileSync(at("bin", name), `#!/bin/sh\necho "$*" >> "${at(`${name}.log`)}"\n${body}`, { mode: 0o755 });
  script("curl", `while [ "$1" != --output ]; do shift; done\ncp "${at("hive.tar.gz")}" "$2"\n`);
  script("npm", "");

  const checkout = at("checkout");
  const fetched = path.join(checkout, ".hive-under-test");
  mkdirSync(fetched, { recursive: true });
  copyFileSync(JUSTFILE, path.join(checkout, "justfile"));
  writeFileSync(path.join(fetched, "old.ts"), "");
  writeFileSync(path.join(fetched, ".fetched-commit"), `${second}\n`);

  const linesOf = (file: string) => (existsSync(at(file)) ? readFileSync(at(file), "utf8").trimEnd().split("\n") : []);
  return {
    commits: { first, newest, fork, nowhere: NOWHERE },
    fetched,
    /** Runs just setup with that commit in hive-commit, and the repo at that path as hive's. */
    setup(commit: string, repo = hive) {
      writeFileSync(path.join(checkout, "hive-commit"), `${commit}\n`);
      const { status, stdout, stderr } = spawnSync("just", ["setup"], {
        cwd: checkout,
        encoding: "utf8",
        env: {
          ...GIT_ENV,
          PATH: `${at("bin")}${path.delimiter}${process.env.PATH}`,
          GIT_CONFIG_COUNT: "1",
          GIT_CONFIG_KEY_0: `url.file://${repo}.insteadOf`,
          GIT_CONFIG_VALUE_0: HIVE,
          GIT_TRACE_PACKET: at("packets.log"),
        },
      });
      return { status, stdout: stdout.split("\n"), stderr: stderr.split("\n"), curl: linesOf("curl.log"), npm: linesOf("npm.log"), packets: linesOf("packets.log") };
    },
  };
}

const REFUSED: [what: string, commit: "fork" | "nowhere"][] = [
  ["only in a fork, which GitHub serves too", "fork"],
  ["nowhere", "nowhere"],
];
for (const [what, name] of REFUSED) {
  test(`just setup refuses a commit that is ${what}, and downloads nothing of it`, (t) => {
    const { commits, fetched, setup } = setUp(t);
    const commit = commits[name];
    const { status, stdout, stderr, curl, packets } = setup(commit);
    assert.ok(stderr.includes(`hive-commit names ${commit}, which is not on the main of johngaynor/hive, so it is not fetched.`), stderr.join("\n"));
    assert.notEqual(status, 0);
    assert.deepEqual(curl, []);
    assert.deepEqual(stdout.filter((line) => line.startsWith("Fetching hive at")), []);
    const wants = (sha: string) => packets.filter((line) => line.includes(`want ${sha}`));
    assert.notDeepEqual(wants(commits.newest), [], "the trace has what git asks for");
    assert.deepEqual(wants(commit), [], "git itself doesn't ask for the commit either");
    assert.ok(!existsSync(fetched), "no hive is left, of this commit or another");
  });
}

const FETCHED: [what: string, commit: "newest" | "first"][] = [
  ["the newest", "newest"],
  ["an older one", "first"],
];
for (const [what, name] of FETCHED) {
  test(`just setup fetches a commit on hive's main that is ${what}`, (t) => {
    const { commits, fetched, setup } = setUp(t);
    const commit = commits[name];
    const { status, stdout, stderr, curl, npm } = setup(commit);
    assert.equal(status, 0, stderr.join("\n"));
    assert.ok(stdout.includes(`Fetching hive at ${commit} into .hive-under-test/`), stdout.join("\n"));
    assert.equal(curl.length, 1);
    assert.equal(curl[0].split(" ").at(-1), `https://codeload.github.com/johngaynor/hive/tar.gz/${commit}`);
    assert.deepEqual(npm, ["ci --ignore-scripts"]);
    assert.deepEqual(readdirSync(fetched).sort(), [".fetched-commit", "package.json"]);
    assert.equal(readFileSync(path.join(fetched, ".fetched-commit"), "utf8"), `${commit}\n`);
  });
}

test("just setup fetches nothing when hive's main can't be read", (t) => {
  const { commits, fetched, setup } = setUp(t);
  const { status, stderr, curl } = setup(commits.newest, "/nowhere/hive.git");
  assert.ok(stderr.includes("Could not read the main of johngaynor/hive, so nothing is fetched."), stderr.join("\n"));
  assert.notEqual(status, 0);
  assert.deepEqual(curl, []);
  assert.ok(!existsSync(fetched), "no hive is left");
});

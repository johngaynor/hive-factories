// Checks that the routines still say what they must.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { readFactory, readRoutine } from "../.hive-under-test/src/factory/factory.ts";

const FOLDER = path.join(import.meta.dirname, "../routines");

/** Each row is a routine that is here, with its one step, the agent of that, what the step's prompt says of running the tests, what no prompt of it may name, how many merged pull requests hive gives its agent, over how many days it gives the repo's runs of the tests, and whether its agent may start subagents. */
const ROUTINES: [routine: string, step: string, agent: string, runs: RegExp, never: RegExp | null, pulls: number, uses: number, subagents: boolean][] = [
  ["flaky-tests", "judge", "judge", /Run `hive test` 10 times, and start all 10 runs at once/, null, 0, 0, false],
  ["security", "audit", "auditor", /Run no tests/, /hive/i, 0, 0, false],
  ["guard", "check", "checker", /Run no tests/, null, 0, 0, false],
  ["lessons", "read", "reader", /Run no tests/, null, 100, 0, false],
  ["promises", "verify", "verifier", /Run no tests/, /hive/i, 0, 0, false],
  ["test-analysis", "analyse", "analyst", /Run `hive test` 3 times, and start all 3 runs at once/, null, 0, 30, false],
  ["doc-promises", "map", "mapper", /Run no tests/, /hive/i, 0, 0, true],
  ["dead-code", "find", "finder", /Run no tests/, /hive/i, 0, 0, true],
];

test("the folders in routines/ are those of the routines checked here", () => {
  const folders = readdirSync(FOLDER, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map(({ name }) => name);
  assert.deepEqual(folders.sort(), ROUTINES.map(([routine]) => routine).sort());
});

for (const [routine, step, agent, runs, never, pulls, uses, mayStart] of ROUTINES) {
  test(`the ${routine} routine has one step, with a prompt for it, which says how many runs to make, and for its agent, which is its one worker and its foreman`, () => {
    const folder = path.join(FOLDER, routine);
    assert.deepEqual([readRoutine(folder).name, readRoutine(folder).pulls, readRoutine(folder).uses], [routine, pulls, uses]);
    const { steps, agents, mainAgent } = readFactory(folder);
    assert.deepEqual(Object.values(agents).map(({ name, role }) => [name, role]), [[agent, "foreman"]], "the Open Factory Spec asks for exactly one foreman");
    assert.equal(mainAgent, agent, "the blueprint's worker is the foreman");
    assert.deepEqual(Object.values(steps).map(({ name, agent, model, card, web, subagents }) => [name, agent, model, card, web, subagents]), [[step, agent, "opus", "Flow/research", false, mayStart]]);
    assert.match(steps[step]!.prompt, runs);
    for (const { name, prompt } of [steps[step]!, agents[agent]!]) {
      assert.notEqual(prompt, "", `${name} has a prompt`);
      if (never !== null) assert.doesNotMatch(prompt, never, `the prompt of ${name} works in any repo`);
    }
  });
}

/** Each row is a state of README.md in which the promises routine reads none of it, and the rule that gives its whole report for that. */
const UNREAD: [what: string, rule: RegExp][] = [
  ["isn't there", /\n- \*\*It isn't there:\*\* `This repo has no README\.md at its root\.`\n/],
  ["is a link that leads out of the repo", /\n- \*\*It is a link that leads out of the repo:\*\* `This repo's README\.md is a link that leads out of the repo, so it wasn't read\.`\n/],
  ["is a link that leads nowhere", /\n- \*\*It is a link that leads nowhere:\*\* `This repo's README\.md is a link that leads nowhere, so there was nothing to read\.`\n/],
  ["can't be read", /\n- \*\*It can't be read,\*\* [^\n]*folder[^\n]*: `This repo's README\.md can't be read: <why>\.` Give why in a few words, with no path in it\.\n/],
];
for (const [what, rule] of UNREAD) {
  test(`the promises routine is told what its whole report is when README.md ${what}, with no card`, () => {
    const { prompt } = readFactory(path.join(FOLDER, "promises")).steps.verify!;
    assert.match(prompt, rule);
    assert.match(prompt, /before you open it[^]*In each of these cases, don't read it[^\n]*your whole report is the line given here, there is no card, and you are done:\n\n- /);
  });
}

/** Each row is what the promises routine is told of links and of files that it can't read, and the rule that says so. */
const LINKS: [what: string, rule: RegExp][] = [
  ["to follow a README.md that is a link to where it ends, also through a second link or a linked folder", /`ls -l README\.md`, which shows where a link leads\. Follow a link step by step in the same way, also where a folder on its path is a link, until you know where it ends\./],
  ["to read a README.md that is a link to a file in the repo", /\bOne that ends at a file in the repo is read like any other\./],
  ["to open no file of the code or the tests that is a link out of the repo", /don't open a file of the code or the tests that is a link that leads out of it\b/],
  ["to open or search nothing below a folder that is a link out of the repo", /\bnor open or search anything below a folder that is such a link\./],
  ["to see where a link in the code leads before it opens it", /\bSee where a link leads before you open it, as for `README\.md`\./],
  ["that a promise that rests on such a file, or on one that can't be read, is not settled, and to say which file", /When a promise rests on such a file, or on one that can't be read, it is not settled, and you say which file that is\./],
];
for (const [what, rule] of LINKS) {
  test(`the promises routine is told ${what}`, () => {
    assert.match(readFactory(path.join(FOLDER, "promises")).steps.verify!.prompt, rule);
  });
}

/** Each row is what the test-analysis routine is told under "Processors left idle", and the rule that says so. */
const IDLE: [what: string, rule: RegExp][] = [
  ["to take a run's use from the processor seconds that runs.txt gives it", /the average use over the whole run, which is the processor seconds that its line in `\.hive-runs\/runs\.txt` ends with over its seconds\b/],
  ["to take the cost from the same processor seconds", /\bits seconds less those same processor seconds over half its processors\./],
  ["never to take them from the samples", /\bNever take the processor seconds from the samples\b/],
  ["that a run without them, or without its number of processors, lacks the facts, and to say so", /\bA run whose line has no processor seconds, or that has no `run-N-load\.txt` to give its number of processors, lacks the facts for this heading: say so\b/],
];
for (const [what, rule] of IDLE) {
  test(`the test-analysis routine is told, of processors left idle, ${what}`, () => {
    const { prompt } = readFactory(path.join(FOLDER, "test-analysis")).steps.analyse!;
    const [, idle] = /\n### Processors left idle\n([^]*?)\n### /.exec(prompt) ?? assert.fail("the prompt has the heading");
    assert.match(idle!, rule);
  });
}

/** Each row is what the doc-promises routine is told of the promises on a factory that the repo only imports, or on a routine that it only reads through `routines/source.yaml`, who is told it, which is its agent or each of its subagents, and the rule that says so. */
const IMPORTED: [what: string, who: "agent" | "subagent", rule: RegExp][] = [
  ["to count a promise as imported when no test shows any of it and the repo holds only an import of what does it", "subagent", /\n   - \*\*Imported:\*\* no test asserts any of it, it says what the steps, prompts or workers of a factory do, and this repo holds only an import of what does it: a file under that factory's `imports\/` whose `source` names another repo\./],
  ["to open the file with the import, and not to look for the other repo", "subagent", /\bOpen that file to see that it does, and don't look for the other repo\./],
  ["to count a promise that a test shows in part as before", "subagent", /\n   - \*\*In part:\*\* a test asserts only part of it\. Say what is missing\.\n/],
  ["to count a promise as not shown only when it isn't imported", "subagent", /\n   - \*\*Not shown:\*\* no test asserts any of it, and it isn't imported\.\n/],
  ["that what this repo's own files do, or do otherwise, isn't imported", "subagent", /\bA promise that this repo's own files keep, or do otherwise, is not shown rather than imported, also when it is about a factory with an import: what the factory's own files here set is this repo's code\./],
  ["that a promise on a factory with no such import isn't imported", "subagent", /\bSo is one about a factory that has no such file\./],
  ["that a promise about a routine goes by rules of its own, not by those for a factory", "subagent", /\n   A promise about a routine goes by these rules, and not by those above for a factory\./],
  ["to count a promise about a routine as imported when no test shows any of it, `routines/source.yaml` names another repo and the routine has no folder here", "subagent", /\bIt is imported when no test asserts any of it, it says what the routine's steps, prompts or workers do, and both of these hold: this repo's `routines\/source\.yaml` has a `source` that names another repo, and `routines\/` in this repo has no folder of that routine's name\./],
  ["to open `routines/source.yaml`, and not to look for the other repo", "subagent", /\bOpen `routines\/source\.yaml` to see that it does, and don't look for the other repo\./],
  ["that a promise about a routine with its own folder isn't imported, also with an import or a routine of the same name in `routines/source.yaml`", "subagent", /\n   A routine that has its own folder in `routines\/` is this repo's own code: a promise about it is not shown rather than imported, also when that folder has an `imports\/` file, or when `routines\/source\.yaml` names a routine of the same name\./],
  ["that a promise about `routines/source.yaml` itself, or how the repo reads it, isn't imported", "subagent", / is not shown rather than imported, [^\n]* names a routine of the same name\. So is a promise about `routines\/source\.yaml` itself, or about how this repo reads it\./],
  ["that a promise about an imported routine that this repo's own files keep, or do otherwise, isn't imported", "subagent", / is not shown rather than imported, [^\n]* So is one that this repo's own files keep, or do otherwise, also when the routine is imported: what they do is this repo's code\.\n/],
  ["to give five numbers that add up", "subagent", /\bfive numbers: how many promises you found, and how many of them are shown, in part, imported and not shown\. The last four add up to the first\./],
  ["to list the imported promises apart, each with the file with the import", "subagent", /\bLast, in a third list, one line for each promise that is imported, with the doc's file and line, the promise as a short quote, and the file with the import, as `[^`\n]*\/imports\/[^`\n]*`\./],
  ["to give `routines/source.yaml` as the file of a routine that is imported through it", "subagent", /, as `[^`\n]*\/imports\/[^`\n]*`\. For a routine that is imported through `routines\/source\.yaml`, that file is `routines\/source\.yaml`\.\n/],
  ["to count a promise as imported when its check shows that it is", "agent", /\n- \*\*It doesn't:\*\* [^\n]*, or count it as imported when it is that by the rules above\./],
  ["that the four counts add up to all the promises, for each doc and for all", "agent", /\bIn each row and in the whole, the promises shown, in part, imported and shown by none add up to all the promises\./],
  ["to give the count of the imported ones also when it is 0, and not to count them by none", "agent", /\bThose on an imported factory are not among those by none, and their count is there also when it is 0\./],
  ["to give each doc's imported promises in the table", "agent", /\n2\. \*\*A table with a row for each doc:\*\* how many promises it has, how many are shown in part, how many are on an imported factory, and how many by none\.\n/],
  ["at the start to list them apart, since their code and tests are in another repo", "agent", /\bList apart those about a factory that this repo only imports, since their code and tests are in another repo\.\n/],
  ["that a routine read through `routines/source.yaml` counts as an imported factory, with that as its file and the repo that its `source` names", "agent", /\n\nA routine that this repo only reads through `routines\/source\.yaml` counts as an imported factory in all that follows: the file with its import is `routines\/source\.yaml`, and its repo is the one that the `source` there names\.\n\n/],
  ["to leave them out of the part with the promises that no test shows", "agent", /\n4\. \*\*Each promise that no test shows,\*\* but those of the sixth part, by doc, one line each: /],
  ["to leave none of them out of their part, nor sum any up", "agent", /\bKeep the lines of the last three short, since there can be hundreds, but leave none out and don't sum any up\./],
  ["to list them in a sixth part of their own, with the repo that each import names", "agent", /\nThe report has these six, in this order:\n[^#]*\n6\. \*\*Each promise on an imported factory that no test here shows,\*\* by doc, one line each: the doc's line, the promise in a short quote, and the file with the import\. Above them, say which repo the `source` of each such file names\.\n/],
  ["to make no card when they are all that there is", "agent", /\bMake one card when no test shows at least one promise that isn't imported, or when the doc says more than the code somewhere\. Otherwise there is no card, also when promises on an imported factory are all that there is\./],
  ["to leave them out of the number in the card's title", "agent", /\bwith how many promises that is, without those on an imported factory\./],
  ["to give the card a title on where the doc says more than the code when that number is 0", "agent", /, without those on an imported factory\. When that number is 0, it says in how many places the docs say more than the code\./],
  ["to give only their number and the repo that the import names in the card, and of the report's lists only the third and the fourth part", "agent", /\n3\. How many promises are on an imported factory, and which repo the import names, when there are any\. Don't list them: their code and tests are in that repo\.\n4\. The third part of the report in full: [^\n]*\n5\. The fourth part of the report in full: [^\n]*\n\n/],
];
/** The text that the doc-promises routine gives each subagent, and all of its prompt but that. */
function mapPrompt(): { agent: string; subagent: string } {
  const parts = readFactory(path.join(FOLDER, "doc-promises")).steps.map!.prompt.split("\n````\n");
  assert.equal(parts.length, 3, "the prompt has one text for the subagents");
  return { agent: `${parts[0]}\n${parts[2]}`, subagent: parts[1]! };
}
for (const [what, who, rule] of IMPORTED) {
  test(`the doc-promises routine tells its ${who} ${what}`, () => {
    assert.match(mapPrompt()[who], rule);
  });
}

test("the counts that the doc-promises routine is given as an example add up", () => {
  const example = /`((\d+) promises: (\d+) shown by a test, (\d+) in part, (\d+) on an imported factory, (\d+) by none\. \d+ where the doc says more than the code\.)`/.exec(mapPrompt().agent);
  assert.ok(example, "the prompt has the example");
  const [all, ...parts] = example.slice(2).map(Number);
  assert.equal(parts.reduce((sum, part) => sum + part, 0), all);
});

/** Each row is what the test-analysis routine is told of the shards in the history, and the rule that says so. */
const SHARDS: [what: string, rule: RegExp][] = [
  ["to leave every shard out of both headings on the history", /\bFor this heading and the next, leave out every line with `shard`/],
  ["to count only from the first marked shard on, since an earlier line can be a shard with no mark", /When the history has a line with `shard`, also leave out every line whose `time` is before that of the first of those, since an earlier one can be a shard with no mark\./],
  ["to report from which time it counted, and how many shards it left out", /Say under both headings from which time you counted, and how many lines with `shard` you left out\./],
  ["to count all the lines when none is marked", /When no line has `shard`, count all the lines\b/],
  ["to take the full runs from the lines that are left", /\n### The machines\n[^#]*\nTake the full runs that passed from the lines that are left: /],
  ["to take the waits from the lines that are left", /\n### Waiting in line\n\nTake every line that is left, as under The machines, and that has `waited`\./],
];
for (const [what, rule] of SHARDS) {
  test(`the test-analysis routine is told ${what}`, () => {
    assert.match(readFactory(path.join(FOLDER, "test-analysis")).steps.analyse!.prompt, rule);
  });
}

/** Each row is what the test-analysis routine is told of how a machine compares with the others, and the rule that says so. */
const MACHINES: [what: string, rule: RegExp][] = [
  ["not to hold the medians of all of a machine's runs against another machine's", /\bDon't hold these medians of two machines against each other\b/],
  ["to compare a run only with full runs that passed on other machines, on the same UTC day and with about as many tests", /\*\*peers\*\*: the full runs that passed on other machines, that ended on the same UTC day, which is the date in `time`, and whose `tests` is within 10% of its own, with exactly 10% still counted\./],
  ["to leave out a run with no tests or too few peers", /\bLeave a run with no `tests`, or with fewer than 3 peers, out of the comparison\./],
  ["to compare each machine with 10 or more compared runs, by the median of its seconds over its peers'", /\bFor each machine with 10 or more compared runs, give how many it has, and its \*\*median ratio\*\*: the median, over those runs, of the run's `seconds` over the median `seconds` of its peers\b/],
  ["to take the ratio of each run before their median", /\bTake that ratio for each run first, and then the median of the ratios\./],
  ["how to take the median seconds of a machine's peers", /\bGive also the median of the `seconds` of those runs, and beside it its peers': the median, over the same runs, of the median `seconds` of each run's peers\./],
  ["to call a machine a finding at a median ratio of 1.25 or more", /\bIt is a finding for each machine whose median ratio is 1\.25 or more\./],
  ["to take the median of what each run took over its peers as the cost", /\bIts cost is the median, over the same runs, of the run's `seconds` less the median `seconds` of its peers\. Take that difference for each run first, and then the median of the differences\./],
  ["to name each machine with too few compared runs, also with none, and that it is no finding", /\bName each machine with fewer than 10 compared runs, with how many it has, also when it has none\. It is no finding\./],
  ["to say that there is nothing to compare when no machine has enough", /\bWhen no machine has 10, say that there is nothing to compare, and it is no finding\./],
  ["to say so when the history has full runs that passed, but none with 3 peers", /\bnone that a heading can use, such as [^\n]*\bno such run with 3 peers\b[^\n]*, say so under that heading, and it is no finding\./],
  ["to give a slow machine's compared runs, its median ratio and its seconds beside its peers' in the card", /\bFor a slow machine, how many of its runs were compared, the median ratio of their seconds to their peers', and its median seconds over those runs beside its peers'\./],
];
for (const [what, rule] of MACHINES) {
  test(`the test-analysis routine is told ${what}`, () => {
    const { prompt } = readFactory(path.join(FOLDER, "test-analysis")).steps.analyse!;
    assert.match(prompt, rule);
    assert.doesNotMatch(prompt, /fastest machine/i);
  });
}

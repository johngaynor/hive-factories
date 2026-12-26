// Checks that the docs factory still says what it must.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { REVIEW_ROLE, readFactory } from "../.hive-under-test/src/factory/factory.ts";
import { checkParameters } from "./parameters.ts";

const DEFAULT = path.join(import.meta.dirname, "../factories/default");
const DOCS = path.join(import.meta.dirname, "../factories/docs");

test("the docs factory reads as draft, proofread, publish, with a foreman and a reviewer of its own, and shares no step or worker name with the default one", () => {
  const factory = readFactory(DOCS);
  assert.deepEqual([factory.name, factory.repos, factory.first, factory.labelled, factory.mainAgent], ["Docs", [], "draft", [], "writer"]);
  assert.deepEqual(Object.values(factory.agents).map(({ name, role }) => [name, role]), [["editor", REVIEW_ROLE], ["writer", "foreman"]], "the Open Factory Spec asks for exactly one foreman, which is the blueprint's worker");
  const steps = Object.values(factory.steps);
  assert.deepEqual(
    steps.map(({ name, agent, model, may, next }) => [name, agent, model, may, next]),
    [
      ["draft", "writer", "sonnet", "change", [{ step: "proofread" }]],
      ["proofread", "editor", "opus", "read", [{ step: "publish", when: "Nothing must be fixed." }, { step: "draft", when: "Something must be fixed." }]],
      [
        "publish",
        "writer",
        "sonnet",
        "change",
        [
          { step: "end", when: "The pull request is open and has all of the work." },
          { step: "proofread", when: "You settled a conflict or fixed a failed check, and have not pushed it." },
        ],
      ],
    ],
  );
  for (const { name, gates, web, subagents, findings, card, testsFirst } of steps) {
    assert.deepEqual({ gates, web, subagents, findings, card, testsFirst }, { gates: [], web: false, subagents: false, findings: false, card: "", testsFirst: false }, name);
  }
  for (const { name, prompt } of [...steps, ...Object.values(factory.agents)]) assert.notEqual(prompt, "", `${name} has a prompt`);
  const names = ({ steps, agents }: typeof factory) => [...Object.keys(steps), ...Object.keys(agents)];
  const others = names(readFactory(DEFAULT));
  assert.deepEqual(names(factory).filter((name) => others.includes(name)), []);
});

test("the docs factory's factory.yaml asks for no local services, and speaks of none", () => {
  assert.doesNotMatch(readFileSync(path.join(DOCS, "factory.yaml"), "utf8"), /services|stack|\bqa\b/i); // Read as text, since hive may pass over a key that it doesn't know.
});

/** Each row is a step of the docs factory, what it is told, and the rule that says so. */
const DOCS_RULES: [step: string, what: string, rule: RegExp][] = [
  ...["draft", "publish"].flatMap((step): [string, string, RegExp][] => [
    [step, "to change only docs", /\*\*Change only docs\.\*\*/],
    [step, "to hand a card that needs a change to code back to the human", /needs a change to code[^\n]*hand off as needs-human/],
    [step, "not to run hive test with no areas, whatever the repo's instructions say", /Don't run `hive test` with no areas, even where the repo's instructions ask for it/],
  ]),
  ["proofread", "to check the whole change again after a publish step, with the commits taken in from GitHub", /Check the whole change each time[^\n]*after a publish step[^\n]*commits that someone pushed to the branch on GitHub/],
  ["proofread", "to ask the human about a commit from GitHub that changes anything but docs", /pushed to the branch on GitHub[^\n]*changes anything but docs[^\n]*hand off as needs-human/],
  ["publish", "to name the commits that it took in from the branch on GitHub", /name each commit that you took in from the branch on GitHub/],
  ["proofread", "that a change to anything but docs must be fixed", /changes anything but docs[^\n]*must be fixed/],
  ["proofread", "to hand a card that needs a change to code back to the human", /needs a change to code[^\n]*hand off as needs-human/],
  ["proofread", "to run no tests", /Run no tests/],
  ["publish", "never to merge a pull request", /never merge a pull request/],
  ["publish", "never to turn on auto-merge", /never turn on auto-merge/],
  ["publish", "never to force a push", /never forced/],
  ["publish", "never to run a failed check again to get past it", /Never run a failed check again to get past it/],
  ["publish", "to have a fix proofread before it pushes it", /Push nothing yet[^\n]*proofread step/],
];
for (const [step, what, rule] of DOCS_RULES) {
  test(`the ${step} step of the docs factory is told ${what}`, () => {
    assert.match(readFactory(DOCS).steps[step]!.prompt, rule);
  });
}

test("each step and worker of the docs factory declares additional_instructions alone, which gives nothing by default, and can be filled by a factory that extends it", (t) => {
  checkParameters(t, DOCS, "docs", []);
});

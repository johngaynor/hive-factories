// Checks that the audit factory still says what it must, and that a routine can be made of it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { readFactory, readRoutine } from "../.hive-under-test/src/factory/factory.ts";
import { readParameters } from "../.hive-under-test/src/factory/parameters.ts";

const AUDIT = path.join(import.meta.dirname, "../factories/audit");

test("hive reads the audit factory as a factory and as a routine, with one step, whose agent is its one worker and its foreman", () => {
  const { name, repos, steps, agents, mainAgent } = readFactory(AUDIT);
  assert.deepEqual([name, repos], ["Audit", []]);
  assert.deepEqual(Object.values(agents).map(({ name, role }) => [name, role]), [["auditor", "foreman"]], "the Open Factory Spec asks for exactly one foreman");
  assert.equal(mainAgent, "auditor", "the blueprint's worker is the foreman");
  assert.deepEqual(Object.values(steps).map(({ name, agent, model, card, web, subagents }) => [name, agent, model, card, web, subagents]), [["audit", "auditor", "opus", "Flow/research", false, false]]);
  const routine = readRoutine(AUDIT); // It refuses what a routine can't have, such as a gate or a key for what the agent may do.
  assert.deepEqual([routine.name, routine.step.name, routine.agent.name, routine.pulls, routine.uses], ["audit", "audit", "auditor", 0, 0]);
});

/** Each row is a prompt file of the audit factory, and the one slot that it declares. */
const SLOTS: [file: string, slot: string][] = [
  ["stages/audit.md", "task"],
  ["workers/auditor/worker.md", "additional_instructions"],
];
for (const [file, slot] of SLOTS) {
  test(`${file} of the audit factory declares the slot ${slot} alone`, () => {
    const { pieces, problems } = readParameters(readFileSync(path.join(AUDIT, file), "utf8"));
    assert.deepEqual(problems, []);
    assert.deepEqual(pieces.flatMap((piece) => (typeof piece === "string" ? [] : [[piece.kind, piece.name]])), [["slot", slot]]);
  });
}

test("the audit factory's agent is told to run no tests, and with no task given to do the audit that it was started with, and no prompt names hive", () => {
  const { steps, agents } = readFactory(AUDIT);
  const { prompt } = steps.audit!;
  assert.match(prompt, /Run no tests/);
  assert.match(prompt, /\nDo the audit that the text you were started with asks for\./);
  for (const { name, prompt } of [steps.audit!, agents.auditor!]) {
    assert.notEqual(prompt, "", `${name} has a prompt`);
    assert.doesNotMatch(prompt, /hive/i, `the prompt of ${name} works in any repo`);
  }
});

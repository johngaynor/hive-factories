# hive-factories

The factories that [hive](https://github.com/johngaynor/hive)'s spaces extend, and the routines that `hive do` runs, in plain [Open Factory Spec](https://github.com/warpdotdev/open-factory-spec).

The factories:

- **`default`** takes a card through plan, build, review and pr, with a research step first or a fast track for a card with the label for it.
  - Its three scorers each say how a judge grades finished work: **Plan quality** grades the plan that the plan step hands off, **Build meets the card** the commits of the build step, and **Card done right** the whole card once it is through. A score is a measure, and stops no card.
  - Its automation **`update-readme`** starts a card, at plan, that brings the repo's `README.md` in line with what the code does now. `hive do update-readme` starts it, in a repo whose factory takes it from here with `automations: { include: [update-readme] }` in its import file, beside the bundle, since no bundle brings an automation.
  - Its worker `foreman` has the skill **`pr-sent-back`**, which says what to do when hive's watch sends a card back to the pr step, for a conflict with the default branch, a failed check or the human's review that asks for changes. The agent loads it only on such a run, and on the run after the review step has checked the fix. It comes with the worker, so an import file names it nowhere. A factory that has a worker of its own do the pr step in place of `foreman` needs that worker to extend `base/foreman`, or it has no skill to load and isn't told what to do on such a run.
- **`docs`** takes a card that changes only docs through draft, proofread and publish.
- **`audit`** is for a read-only audit of a repo to extend. It has the one step, the agent and the rules for the report and the card, and the audit adds what to look for, in the slots `task` and `additional_instructions`. Nothing extends it yet.

The routines, each with the `description` in its `factory.yaml`:

- **`dead-code`**: Finds the code, tests, files and dependencies that nothing in the repo uses, on the latest commit of the default branch, and gives one card that lists them to check and clean up
- **`doc-promises`**: Maps every promise in the repo's README and docs to the test that shows it, on the latest commit of the default branch, and gives one card that lists each promise that no test shows, those where the doc says more than the code first
- **`flaky-tests`**: Runs the repo's tests many times on the latest commit of the default branch, and gives one card that lists each test that passes in some runs and fails in others
- **`lessons`**: Reads the repo's last 100 merged pull requests for the faults that keep coming back, and gives one card that proposes a line for REVIEW.md or a CLAUDE.md for each one seen on 3 or more
- **`promises`**: Reads what the repo's README.md promises, on the latest commit of the default branch, and gives one card that lists each promise that the code breaks or that no test shows
- **`security`**: Looks through the repo for security vulnerabilities on the latest commit of the default branch, and gives one card that lists each with how it could be used and how bad it is
- **`test-analysis`**: Runs the repo's tests 3 times at once on the latest commit of the default branch, reads its last 30 days of runs, and gives one card that says where the runs lose time, such as a long tail, a slow start, idle processors, a slow test file, a slow machine or a long wait in line

They are in `default`. A factory that extends it gets each of them, at the commit of this repo that its import file names, and `hive do` runs them in the repos whose cards go through that factory.

## Layout

Each factory is a folder in `factories/`, whole by itself:

```
factories/
  default/
    factory.yaml
    warp-factory-component-exports.yaml
    workers/<name>/worker.md
    workers/<name>/skills/<skill>/SKILL.md
    stages/<step>.md
    scorers/<slug>/scorer.md
    automations/<name>/automation.md
    routines/<name>/
```

Only `default` has automations. Each is the text of a card, with the step that the card starts at.

Only `default` has routines, too. What is in the folder of each is below.

Only the `foreman` of `default` has a skill. Its agent sees it as `factory:<skill>`, and can load it only at a step with `subagents: true`.

`warp-factory-component-exports.yaml` is the spec's export manifest. It has one bundle, named as the folder, that lists the folder's blueprint and all of its workers:

```yaml
# factories/default/warp-factory-component-exports.yaml
schemaVersion: "0.2.0"
bundles:
  default:
    blueprints: [default]
    workers: [foreman, reviewer]
```

A space's factory imports one of them by its folder, at one commit, and extends its blueprint. `hive space factory <space> --extend <name>` gives the space such a factory, which extends `factories/<name>` at the newest commit of this repo, and has the space's `hive.yaml` name it. With `default` as the name, it writes two files in the space's folder, `~/.hive/spaces/<space>/`. The first is the import, which selects the blueprint and the workers by the bundle's name:

```yaml
# factories/default/imports/base.yaml
source: johngaynor/hive-factories@<the commit's 40-character SHA>
path: factories/default
bundles: [default]
automations: { include: [update-readme] }
scorers: { include: [Build meets the card, Card done right, Plan quality] }
```

No bundle brings an automation or a scorer, so the file selects each of them by its name. `docs` has neither, so the file for it has neither line.

An import written by hand can also select the blueprint and each worker by its own name, which comes to the same:

```yaml
# factories/default/imports/base.yaml
source: johngaynor/hive-factories@<the commit's 40-character SHA>
path: factories/default
blueprints: { include: [default] }
workers: { include: [foreman, reviewer] }
automations: { include: [update-readme] }
scorers: { include: [Build meets the card, Card done right, Plan quality] }
```

The second file is the factory, which extends the blueprint, and is the same with either import:

```yaml
# factories/default/factory.yaml
schemaVersion: "0.2.0"
name: Default
repositories: []
workerDefaults:
  harness: { type: claude-code, model: "" }
blueprint:
  extends: base/default
```

`hive space update <space>` moves such a factory to the newest commit of this repo. It puts that commit in the import files of the space's own factories that its `hive.yaml` names, adds the automations and scorers that are new there, and takes out those that are gone.

Each routine is a folder in `factories/default/routines/`, with the same kinds of file, but no scorers, no automations and no skills:

```
factories/default/routines/
  <name>/
    factory.yaml
    warp-factory-component-exports.yaml
    workers/<name>/worker.md
    stages/<step>.md
```

A factory whose blueprint extends that of `default` gets all of them, at the commit that its import file names, with nothing to select. A routine of its own with the same name takes the place of the one here.

A repo's own routine can import one of them as a factory does, with two files in its folder in that repo's `routines/`:

```yaml
# routines/my-routine/imports/base.yaml
source: johngaynor/hive-factories@<the commit's 40-character SHA>
path: factories/default/routines/dead-code
bundles: [dead-code]
```

```yaml
# routines/my-routine/factory.yaml
blueprint: { extends: base/dead-code }
```

With selectors in place of the bundle, the import file is:

```yaml
# routines/my-routine/imports/base.yaml
source: johngaynor/hive-factories@<the commit's 40-character SHA>
path: factories/default/routines/dead-code
blueprints: { include: [dead-code] }
workers: { include: [finder] }
```

An import by `bundles` needs a hive that reads them, as the one that `hive-commit` names does, and a commit of this repo that has the manifests.

Each factory and each routine has exactly one worker with `workerRole: foreman`, which is its blueprint's `worker`, as the Open Factory Spec requires.

hive's own keys in a `factory.yaml`, such as `model` and `may` on a step, are under `x-hive`, as the spec recommends for a runtime's own settings. So what is here needs a hive that reads `x-hive`, as the one that `hive-commit` names does.

What is here tells agents what to do, so a space or a routine that imports one of these names a commit, and gets a change only when it names a newer one. For a space, `hive space update <space>` names the newest. For a repo's own routine, put the new commit's SHA in its import file by hand.

## Tests

`just test` checks that hive reads each factory and each routine, that each has a bundle of its blueprint and all of its workers, that each still says what it must, that `just setup` fetches hive only at a commit on its `main`, and that the workflows in `.github/workflows/` run when they must. `just test reads` runs only `test/reads.test.ts`, and `just test routines` only `test/routines.test.ts`, which checks what the routines' prompts say. `just test bundles` runs only `test/bundles.test.ts`, which checks that hive reads an import by each bundle as it reads one by the selectors, and that each manifest lists exactly the workers in its folder. `just test` needs `just`, `git`, `curl` and Node 24.3 or newer.

The tests run on GitHub on each pull request, on `main` after each merge, and each day against hive's latest commit. A red `Hive latest` run, which is the daily one, means that `hive-commit` can't move to hive's `main` yet without a change here.

The tests run hive's own code, at the commit that the file `hive-commit` names. `just test` first runs `just setup`, which fetches that commit from GitHub into `.hive-under-test/` and installs its packages there. It fetches nothing when the folder holds that commit already. Otherwise it first reads the history of hive's `main`, and fails, with nothing fetched, when the commit isn't on it or when it can't read it. GitHub also serves the commits of a fork at hive's address, so without this check a changed SHA could have a stranger's code run.

To move to a newer hive, such as for a factory that uses a key that hive has only just learned to read, put the 40-character SHA of a newer commit on hive's `main` in `hive-commit` and run `just test`. It fetches that commit in place of the old one.

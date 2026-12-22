# hive-factories

The factories that [hive](https://github.com/johngaynor/hive)'s spaces extend, in plain [Open Factory Spec](https://github.com/warpdotdev/open-factory-spec).

- **`default`** takes a card through plan, build, review, qa and pr, with a research step first or a fast track for a card with the label for it. Both of its workers, the foreman and the reviewer, work at `xhigh` effort.
- **`docs`** takes a card that changes only docs through draft, proofread and publish.

## Layout

Each factory is a folder in `factories/`, whole by itself, as a factory is in hive today:

```
factories/
  default/
    factory.yaml
    workers/<name>/worker.md
    stages/<step>.md
```

A space's factory imports one of them by its folder, at one commit, and extends its blueprint:

```yaml
# imports/base.yaml
source: johngaynor/hive-factories@<the commit's 40-character SHA>
path: factories/default
blueprints: { include: [default] }
workers: { include: [foreman, reviewer] }
```

```yaml
# factory.yaml
blueprint: { extends: base/default }
```

What is here tells agents what to do, so a space names a commit, and gets a change only when it names a newer one.

## Tests

`just test` checks that hive reads each factory, that each still says what it must, and that the workflows in `.github/workflows/` run when they must. `just test reads` runs only `test/reads.test.ts`. It needs `just`, `curl` and Node 24.3 or newer.

The tests run on GitHub on each pull request, on `main` after each merge, and each day against hive's latest commit. A red `Hive latest` run, which is the daily one, means that `hive-commit` can't move to hive's `main` yet without a change here.

The tests run hive's own code, at the commit that the file `hive-commit` names. `just test` first runs `just setup`, which fetches that commit from GitHub into `.hive-under-test/` and installs its packages there. It fetches nothing when the folder holds that commit already.

To move to a newer hive, such as for a factory that uses a key that hive has only just learned to read, put the 40-character SHA of the new commit in `hive-commit` and run `just test`. It fetches that commit in place of the old one.

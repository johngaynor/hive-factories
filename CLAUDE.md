# Working on hive-factories

This repo holds the factories that [hive](https://github.com/johngaynor/hive)'s spaces extend, each a folder in `factories/`, and the shared routines, each a folder in `factories/default/routines/`, which a factory that extends `default` gets. All of it tells agents what to do.

- **The tests run against hive at the commit in `hive-commit`,** which `just setup` fetches into `.hive-under-test/`. It refuses a commit that isn't on hive's `main`. They import hive's code from there by its path. The repo has no packages of its own.
- **An area is a test file's name without `.test.ts`,** so `hive test reads` runs `test/reads.test.ts`. `reads` checks that hive reads every factory and every routine, `bundles` checks that the export manifest of each has one bundle of its blueprint and all of its workers, which hive reads as it reads the selectors, `default`, `docs` and `audit` check what those three factories must say, `routines` checks what the routines' prompts must say, `setup` checks that `just setup` fetches only a commit that is on hive's `main`, and `workflows` checks the workflow files in `.github/workflows/`.
- **A factory that uses a new key of hive's passes only once `hive-commit` names a commit of hive that reads the key.** So move `hive-commit` in the same change, to a commit that is on hive's `main`.

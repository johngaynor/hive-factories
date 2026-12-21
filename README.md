# hive-factories

The factories that [hive](https://github.com/johngaynor/hive)'s spaces extend, in plain [Open Factory Spec](https://github.com/warpdotdev/open-factory-spec).

Nothing is here yet. hive's own `default` factory moves here once hive can read a factory that extends one it imports.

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

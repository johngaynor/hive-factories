# So that a recipe gets its arguments as "$@", and the shell reads nothing in them.
set positional-arguments

# Fetch hive at the commit that hive-commit names into .hive-under-test/, with the packages it needs, unless it is there already. It runs none of the packages' own scripts, so that a bad update of one runs no code here.
setup:
    #!/usr/bin/env bash
    set -euo pipefail
    commit=$(cat hive-commit)
    if ! [[ $commit =~ ^[0-9a-f]{40}$ ]]; then
      echo "hive-commit has to hold one line, the 40-character SHA of a commit of johngaynor/hive." >&2
      exit 1
    fi
    folder=.hive-under-test
    fetched=$folder/.fetched-commit # Written last, so that a fetch that was cut off is done again.
    if [ -f "$fetched" ] && [ "$(cat "$fetched")" = "$commit" ]; then exit 0; fi
    echo "Fetching hive at $commit into $folder/"
    rm -rf "$folder"
    mkdir "$folder"
    curl --fail --silent --show-error --location --output "$folder/hive.tar.gz" "https://codeload.github.com/johngaynor/hive/tar.gz/$commit"
    tar -xzf "$folder/hive.tar.gz" -C "$folder" --strip-components 1
    rm "$folder/hive.tar.gz"
    (cd "$folder" && npm ci --ignore-scripts)
    echo "$commit" > "$fetched"

# Run every test, or those of the areas you name, such as reads for test/reads.test.ts. It works in a fresh checkout, since it sets up first.
test *areas: setup
    #!/usr/bin/env bash
    set -euo pipefail
    missing=
    for area; do
      shift
      if [ -f "test/$area.test.ts" ]; then
        set -- "$@" "test/$area.test.ts"
      else
        echo "There is no area $area, since there is no file test/$area.test.ts." >&2
        missing=yes
      fi
    done
    [ -z "$missing" ] || exit 1
    [ $# -gt 0 ] || set -- test/*.test.ts # Named, since node would find hive's own tests in .hive-under-test/ too.
    exec node --test "$@"

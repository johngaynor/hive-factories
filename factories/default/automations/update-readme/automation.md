---
displayName: Update README
stage: plan
triggers:
  - provider: hive
    event: do
---
Bring README.md in line with what the code on the default branch does now.

Read README.md and check each thing that it says against the code: each command, flag, file path, setting and default. Change only what is wrong or missing. Keep its structure, its tone and its length. Change no other file.

## Done when

- Each command and flag that README.md names exists and does what it says.
- Each file path and setting that it names exists.
- Nothing that the code no longer does is still described.
- When nothing was wrong, there is no change, and the hand-off says so.

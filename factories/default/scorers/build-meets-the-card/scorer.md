---
name: Build meets the card
description: Whether the commits of the build step do what the card asks, shown by tests that passed.
stages: [build]
labels:
  - value: good
    score: 1
    description: Every point of the rubric holds.
  - value: gaps
    score: 0.5
    description: Exactly one point of the rubric fails.
  - value: poor
    score: 0
    description: Two or more points of the rubric fail.
passingScore: 0.8
samplingRate: 100
---
Grade what the build step did, against the card's text. Read the commits that the step made with git, and don't take the hand-off's word for what they do.

The points:

1. The commits meet each Done when item of the card.
2. Each of those items has a test in the commits that would fail without the change, unless it changes no behaviour, as with a doc or a refactor, or the card or the hand-off says that nobody can show it.
3. The last run of the tests for this step, in the lines of the log that you were given, passed. With no such line, this point fails.
4. The commits change nothing that the card doesn't ask for, and nothing that the card puts out of scope.
5. The hand-off says nothing that the commits don't do.

In your why, name each point that fails by its number, with the file and line or the words that show it.

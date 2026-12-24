---
name: Card done right
description: Whether the card, once it is through, did what it asked and nothing more.
scopeMode: task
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
Grade the whole card once it is through, by its text and every hand-off of its steps.

The points:

1. The last hand-off of the step that checked the work says that each Done when item of the card is met, and no later hand-off takes one back.
2. No hand-off says that something the card asks for was left out, put off or left for another card.
3. No hand-off tells of work that the card doesn't ask for, or that the card puts out of scope.
4. The last hand-off names a pull request that has all of the work.

In your why, name each point that fails by its number, with the step and the words of its hand-off that show it.

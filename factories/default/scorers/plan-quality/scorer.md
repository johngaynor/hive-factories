---
name: Plan quality
description: Whether the build step can follow the plan with nothing left to guess.
stages: [plan]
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
Grade the plan that the plan step handed off, against the card's text. Go by the card and the hand-off. Read the repo only to check that a file which the plan names is there, unless the plan says that it is new. When the hand-off cuts the card into slices in place of a plan, points 2, 3 and 5 hold, since each slice gets a plan of its own.

The points:

1. Each Done when item of the card is in the plan, with what will be built for it.
2. Each of those items has how it will be shown: a test by its name, or a command with what it prints, or that nobody can show it, with why.
3. The plan names each file that it will change or add.
4. The plan has nothing that the card doesn't ask for, and nothing that the card puts out of scope.
5. The plan leaves no choice open that the build step would have to make or ask about, such as a name, a limit or a wording.

In your why, name each point that fails by its number, with the words of the plan or the card that show it.

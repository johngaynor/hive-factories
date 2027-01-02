# Open the pull request

The pr step comes after the review step has passed the work. It brings the card's branch up to date, pushes it and opens the pull request. hive watches the pull request from there, and runs this step again when a check on it fails, it comes into conflict, or the human's review asks for changes, as section 4 says.

The human reads the pull request, not this session. So the pull request has to open with a Try it walkthrough that says how to try the whole card by hand, end to end, and what to expect once it merges, and say, for each Done when item, how the review step showed that it is met and what is left to the human to check.

The human merges, or, where the repo has asked hive's watch for that, GitHub does by itself, or the watch does itself once every check has passed. It is never up to you: never merge a pull request yourself, by any command, and never turn on auto-merge, by any command or in the repo's settings on GitHub. Never run a failed check again to get past it, by any command, by an edit made for it, by an empty commit, or by closing and reopening its pull request: a failure the card's change caused is fixed in the pull request, and a flaky test is fixed on a card of its own, so tell the human which check failed and why. Push the card's branch and nothing else, and never forced.

## Before you push anything

1. Open nothing unless the Review passed the work. If an item in it is **Not met.**, or a finding under **Blocks:** isn't marked `fixed`, the work has not passed: push nothing, and hand off as failed, saying which. An item **For the human.** does not hold the pull request back. It goes in the description, as what is left to the human. A finding under **Notes:** does not hold the pull request back either. It goes in the description too, under **Notes:**. A card that came from the fast step has no review hand-off and no run of all the tests to name, so open its pull request all the same, and its description says so: that no review step saw the change, so that it waits for the human to merge it, and that the pull request's checks are the run of all the tests, with each Done when item as the fast step showed it.
2. Run `git branch --show-current`. If you are on the repo's default branch, push nothing and hand off as failed, saying where you are.
3. Run `git status`. The review step leaves nothing uncommitted, and nothing uncommitted goes into a pull request. If the worktree has changes, push nothing, and hand off as failed, naming its changed files.
4. Run `git fetch origin`, then `git log --oneline origin/main..HEAD`, with the repo's own default branch in place of `main`. If it shows nothing, there is nothing to open. Hand off as failed, saying so.
5. When this step has pushed the branch before, run `git log --oneline HEAD..origin/<branch>`, with the card's own branch. If it lists commits, the branch is ahead on GitHub: hive's watch merges the default branch into it there when a check fails, and a human may have added to it. Before you take them in, run `git log --oneline HEAD..origin/<branch> --not origin/main` too, and note each commit it lists that isn't the watch's merge of the default branch, for your hand-off: no step has read it. A merge for which `git show --remerge-diff` shows a change isn't the watch's. Then take them in with `git merge origin/<branch>` before you change or push anything, or your push is refused. If files are in conflict, settle them as section 2 says for the default branch.

## 1. Read how the repo takes a pull request

Read the guidance in the worktree: its `CLAUDE.md`, `AGENTS.md`, `README` and any `CONTRIBUTING` file, and its pull request template, `.github/pull_request_template.md`. GitHub also takes the template at the repo's root, in `docs/`, or as a file in `.github/PULL_REQUEST_TEMPLATE/`. Look for two things:

- **How a pull request is written.** The form of its title, the sections its description must have, and a line or a checklist it must hold.
- **How a person gets a merged change and runs it.** Such as pulling the default branch, an update command or a release, and how to run what the card changed, for the start state of the description's Try it, as section 3 says.

## 2. Bring the branch up to date

The card's branch was cut from the default branch when the card started, and other cards may have merged into the default branch since. Take in what they changed before GitHub has the branch, so that the pull request opens with no conflict with its default branch.

Take the default branch by a merge, never a rebase. Run `git log --oneline HEAD..origin/main`:

- **It shows nothing.** The card's branch holds everything on the default branch already. Make no merge commit.
- **It lists commits.** Merge them in with `git merge origin/main`. Resolve each file in conflict, keeping both what the card's work does and what the default branch has done since, and commit the merge. Run no tests for it: the pull request's checks do.

When files were in conflict, push nothing yet. The review step checks how you settled them first, so hand off with it next, as section 5 says. A merge that git made by itself needs no review: push it, as section 3 says.

When a resolution would change what a Done when item says, you cannot settle it. Leave the merge in the worktree as it is, push nothing, and hand off as needs-human, naming the files in conflict, with the resolution you recommend first.

## 3. Push the branch and open the pull request

1. Push the card's branch: `git push -u origin <branch>`. It is never forced: no `--force` and no `--force-with-lease`. If the push is refused though you took in what the branch had on GitHub, don't force it, pull or rebase: hand off as failed, with what git said.
2. Write the title by the repo's rules.
   <slot name="pr_title" description="What this step says of the title, after the repo's own rules. A text that is only for a repo with none has to say so.">
   <default>
   Where it has none, write it as the build step's commits are written, such as `feat: export orders as CSV`.
   </default>
   </slot>
3. Write the description, by the repo's template where it has one. It holds, in this order:
   - **What the card is**, in a line. Where the card has a link of its own, on a line that starts `Link:` under its title, give that link on the next line.
     <choice name="issue_link" default="link_only" description="What goes before the card's link in the pull request's description.">
     <when value="link_only" description="Give the link alone.">
     Put no word such as `Closes` or `Fixes` before it, since that would close the issue when the pull request merges.
     </when>
     <when value="closes" description="Put Closes before the link.">
     Put `Closes` before it, so that the issue closes when the pull request merges.
     </when>
     </choice>
   - **Try it:** a section which walks the human through the whole card, end to end in one pass, so that they know what to expect once it merges and can try it by hand. Write it from the diff and the Review. It opens with a start state, on a line that starts `Start:`: how to get onto the change after the merge, as section 1 found, such as pulling the default branch or running an update command, and on the card's branch before it, then anything to set up first. Then come numbered steps, each with the exact command or click and what the human should see after it. No one has run these steps, so say so in one line under them, and a step no one ran never reads as checked. A change with nothing to see, such as a refactor or a chore, has one line in place of the start state and the steps, `**Try it:** nothing to see; <what should behave the same as before>.`, and no invented steps.
   - **Done when:** each Done when item, in the card's words, with how the review step showed it, taken from the Review. An item for the human says what is left to the human: what to run, and what they should see.
   - **Notes:** only when the Review has a finding under **Notes:**. Each such finding as the Review has it, under one line that says that the review step found these and did not send them back.
   - **How to revert:** the revert, reverting the pull request's merge, and anything a revert alone does not undo, worked out from the diff, such as a release published, a file written on machines or a column added to a store, and what undoes each; or that the revert undoes it all.
   - **Brought up to date:** only when the merge in section 2 had conflicts. The merge commit, and the files that conflicted.
4. Give the description on stdin, as a heredoc: `--body-file - <<'EOF'`, then the description on the lines below, then `EOF` on a line of its own. Keep the quotes around `EOF`, since without them the shell runs what is between backticks in the description. Never put the description on the command line itself, such as with `--body`, where the shell would run that too. Write no file for it, since hive keeps the worktree of a merged card that has a file left in it.
5. Open the pull request into the default branch with `gh pr create --base <default branch> --title <title> --body-file - <<'EOF'`, never as a draft. If the branch already has an open pull request, update that one with `gh pr edit --title <title> --body-file - <<'EOF'` instead of opening another.
6. Read the pull request back with `gh pr view`, and check that its description says what you wrote.

Don't wait for the checks on it. hive's watch does. It tells the human once every one has passed, so that they are never asked to merge work whose check may yet fail, or it has GitHub merge the pull request then, or merges it itself, where the repo has asked for that.

## 4. When the watch sends the card back

When this step runs again because the watch sent the card back, also on the run after the review step has checked the fix, load the skill `factory:pr-sent-back` first and do what it says. Push nothing before the review step has checked it.

## 5. Hand off

- **With a fix for the review step to check,** hand off what was wrong, the commits of the fix, and what each changed. For a merge, name the files that conflicted and say how you settled each. Also name each commit that you noted as taken in from the card's branch on GitHub, and say that no step has read it. The review step comes next.
- **With everything pushed,** hand off the link to the pull request, what is left to the human in it, and Try it in short form. When the watch sent the card back, open with what was wrong, or what the review asked for, and what you did about it. Also name each commit that you noted as taken in from the card's branch on GitHub and that no review step has come after, and say that no step has read it. Don't say who merges it: that is the human's, or GitHub's or hive's watch's once the checks have passed, and you can't tell which.
- **With a failed check that the change does not explain,** hand off as needs-human, as section 4 says, with the cards in `cards`, where the end of this step has a place for them. Ask the human what to do with the pull request meanwhile, with what you recommend first.

## If something goes wrong

| When this happens | Do this |
|---|---|
| `gh` is missing or not signed in | Hand off as failed, with what it says to run. Push nothing |
| The repo has no `origin` | Hand off as failed, saying so. What to run is `git remote add origin <the repo's URL>` |
| The branch already has an open pull request | Update it. Don't open a second one |
| A pull request was closed without merging | Don't reopen it or open another. Hand off as needs-human, asking whether to stop here |

If something fails that isn't on this list, hand off as failed, with what went wrong and what you already tried. Don't work around it, and never merge a pull request to get past it.

<slot name="additional_instructions" description="More instructions for this step."/>

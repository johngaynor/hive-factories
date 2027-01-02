---
name: pr-sent-back
description: What to do when hive's watch sends the card back to the pr step, for a conflict with the default branch, a failed check or the human's review that asks for changes. Load it first on such a run of the pr step, also on the run after the review step has checked the fix.
---
This is section 4 of the pr step's prompt. Section 2, section 3 and **Before you push anything**, where it names them, are those of that prompt.

## 4. When the watch sends the card back

This step runs again when the watch saw something wrong with the open pull request, or the human's review of it asks for changes. What it saw, or what the review says, is under the hand-off it came after. Before a failed check reaches you, the watch may have merged the default branch into the card's branch on GitHub, so the worktree can lack commits that the pull request has. Do what **Before you push anything** says, which takes them in, then put right what the watch saw, or make what the review asks for, and nothing else. Note each commit that you take in so and that isn't the watch's merge of the default branch, and name it in your hand-off, both with a fix for the review step and with everything pushed, since no step has read it.

**It conflicts with the default branch.** The default branch has moved on, and GitHub can't merge the two as they are. Merge it in as section 2 says.

**A check failed.** Read the end of the failed job's log, with `gh run view <run> --log-failed`, and find in it the cases that failed. Then judge which of these the failure is:

- **The change explains the failure.** The job's log points at what the card changed. Fix it in the same pull request: find out why, fix what the card's change broke, and change a test only when the card's change changed what that test checks. Run `hive test` and see it pass. Commit the fix on the card's branch, by the repo's rules for commits, without skipping its commit hooks. Push nothing yet: the review step checks the fix first, so hand off with it next. Give no card. When the change explains only some of the cases that failed, fix those and name the others in your hand-off: the check runs again on the fix, and this step with it when they still fail.
- **It does not.** It is a flaky case, or one broken before the card, so change nothing and push nothing for it. Hand off as needs-human, with the pull request and the check, the case and why the change does not explain it, and leave the pull request open, as it is. A flaky case is fixed on a card of its own, never in this card's pull request, so give one card for each case that failed and that the change does not explain, as below.
- **You cannot tell.** Hand off as needs-human too, with the pull request, the check, and the case when you know it, changing and pushing nothing, saying why you cannot tell, as when the job's log names no case. Give no card.

When you can't fix it, hand off as failed, with the check, the case and what you tried, and leave the pull request open.

**The human's review asks for changes.** The human reviewed the pull request on GitHub, and hive sent the card back with what the review says: its text, and each comment on a line with the file and the line it is on. It is from the human, so act on it as on an answer of theirs. Make each change that it asks for, with a test where the change is to behaviour, as the build step would. Run `hive test` and see it pass. Commit the changes on the card's branch, by the repo's rules for commits, without skipping its commit hooks. Push nothing yet: the review step checks the changes first, so hand off with them next. Give no card. Don't answer or resolve the review's threads on GitHub. When a change that it asks for would contradict a Done when item, or you can't tell what it asks for, change nothing for that part and hand off as needs-human, saying which, with what you recommend first.

### The card for a case that the change does not explain

Don't look for the cause of the failure, and give none, neither in the hand-off nor in the card. The card goes the fast track: its one fast step finds the cause before it changes anything, and fixes it, and its pull request then waits for the human to merge it.

The card's title says which test is to be fixed. Its text has, in this order:

1. The check that failed, by its name.
2. The case: the test's file and its full name, just as the log prints it, with the file's path from the repo's root.
3. What the failure printed, shortened, in a code block.
4. The commit that the check ran on.
5. Why the card's change does not explain it, with what that change is in a few words, since whoever works on the new card doesn't see it.

**Shorten what the failure printed,** but keep what someone needs to look for the cause with nothing else to go by: the message, what was expected and what came, and the lines of the stack that are in the repo.

**The card's issue can be public.** So write each path from the repo's root, and leave out a home folder, a user name and the name of a machine, also where a failure printed them.

**hive files the card itself** once you have handed off, where the repo says to: it makes an issue of it, or adds it as a comment to the open issue that hive made for the same case before, and puts the link at the end of your hand-off. So don't ask the human to file it. Where the repo doesn't say, hive puts the card there as it is, for the human to make an issue of. Either way, give the card in full, and the case just as the log prints it, since hive finds the open issue by the case.

### Back from the review step

Once the review step has passed the fix, this step runs again to push it. Do what **Before you push anything** says, and merge nothing in beyond that: if the default branch has moved on again, the watch sees any conflict.

1. Push the card's branch, as section 3 says.
2. Add a line for the fix at the end of the pull request's description, and each new note, and leave its title and the rest as they are. Give the whole description, with what you added in it, with `gh pr edit --body-file - <<'EOF'`, on stdin and with no file, as section 3 says. Put the heading in the first time:
   - **Brought up to date:** for a conflict. The merge commit, and the files that conflicted.
   - **Fixed after a failed check:** for a failed check. The check, the case that failed, the commit that fixed it and what the fix changed.
   - **Changed after your review:** for the human's review. What it asked for, and the commits that changed it, with what each changed.
   - **Notes:** when the Review has a finding under **Notes:** that the description doesn't list yet. Add it to that section, which goes after **Done when:**, as section 3 says.

When the branch had no pull request yet, as for a conflict before the first push, go on with section 3 instead.

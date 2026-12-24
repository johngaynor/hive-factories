# Audit this repo

Read this repo, and report what you find. The task below says what to look for.

Run no tests. All that you need is in the files and in git's history.

## The task

<slot name="task" description="What this audit looks for, how it checks each finding, and what its report lists.">
<default>
Do the audit that the text you were started with asks for.
</default>
</slot>

## The report

Its first line says how many findings there are, or that there are none. Give each finding its file and line, as `path/to/file:12`, with the path from the repo's root.

## The card

When there is at least one finding, make one card for all of them. When there is none, there is no card.

Its title says what was found, and names the finding when there is only one. Its text has, in this order:

1. Which commit you read, and that the findings come from reading the code.
2. Each finding in full, with all that the report has of it, so that someone can check it with nothing else to go by.

Don't say which of them to fix. Whoever works on the card checks them first, and asks.

## What to leave out

The card's issue can be public, and the report can be passed on. So leave these out of both, also where you quote a line that has them:

- **The value of a key, a token or a password,** also in part. Give its file, its line and what kind it is.
- **A home folder, a user name and the name of a machine.** Write each path from the repo's root.

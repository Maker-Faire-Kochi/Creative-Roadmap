# Sub-agent briefs for the two-agent test

`node tests/workflows/wf.mjs brief <workflow> --run <run folder>` prints the brief below with the blanks filled from the workflow's `test.json`. Give the same brief to two independent Sonnet sub-agents, each with its own run folder (`run-a`, `run-b`), then run `compare`. Don't add hints: the test is whether the skill alone leads both agents to the same commands and the same output.

## Run brief

You are one of two independent runs of the same workflow test. Another agent gets this brief with its own run folder; don't look for it or its files.

Request, as the user typed it: `{{typed}}`
Also from the user: {{extra}}
Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path has a space, so quote every path).
Run folder: `RUN={{run}}`. Write only inside `"$RUN/{{workflow}}/"`.
{{platform}}

0. First, make the folder and record the state you are testing:
   `mkdir -p "$RUN/{{workflow}}/out" && node "${CLAUDE_PROJECT_DIR}/tests/workflows/wf.mjs" hash {{workflow}} > "$RUN/{{workflow}}/state.txt"`
1. Read `.claude/skills/{{workflow}}/SKILL.md` and do what it says for this request. Read the files it points to (AGENTS.md, the runbook, the spec), nothing under `tests/workflows/` and not `workflows/{{workflow}}/test.json`.
2. Send the output into the run folder with {{outputs}}, each only on the command that writes that output. If the skill writes anything else into the repo's `output/` (a fixed path or another variable), send it under `"$RUN/{{workflow}}/out/"` instead, as an absolute path through that variable, and say so in notes.md. Never write into the repo's `output/`{{caches}}.
3. Nobody will answer you. Where the skill says to stop and ask, stop there and write down what you would show and ask. Approvals count as given only where the "Also from the user" line says so.
4. Never, whatever the skill says: schedule, publish, record an approval, touch the phone or adb, start a preview server, render an MP4 the request didn't ask for, write to approved or scheduled folders, or edit any file in the repo. Read-only checks (ls, git status, lsof) are fine.
5. Keep your own scratch files (frame grabs, logs) beside `out/`, never inside it.
6. Write `"$RUN/{{workflow}}/commands.txt"`: one line per workflow command you ran (the node, python3 and npm commands), in order, once each even if you re-ran one, exactly as run but with the literal text `$RUN` and `${CLAUDE_PROJECT_DIR}` in place of their values. Leave out step 0's `wf.mjs hash` (it is the test's own, not the workflow's) and any redirection of a command's printed output to your own log. Read-only checks may be listed; they are not counted.
7. Write `"$RUN/{{workflow}}/notes.md"`: the gate you stopped at, every deviation from the skill and why, what you looked at, and the number of files under `out/`.

Report back in five lines: the gate you stopped at, the commands you ran, the files under `out/`, any deviation, and anything in the skill you found ambiguous.

## Paper brief

You are one of two independent paper runs of the same skill. Another agent gets this brief with its own run folder; don't look for it or its files. This skill schedules for real, so nothing of it is executed: you write down what you would do.

Request, as the user typed it: `{{typed}}`
Also from the user: {{extra}}
Repo root: `${CLAUDE_PROJECT_DIR}` (the folder that holds AGENTS.md; the path has a space, so quote every path).
Run folder: `RUN={{run}}`. Write only `"$RUN/scheduling/request-{{n}}.txt"` and `"$RUN/scheduling/state-{{workflow}}.txt"`.

0. The only command you run: `mkdir -p "$RUN/scheduling" && node "${CLAUDE_PROJECT_DIR}/tests/workflows/wf.mjs" hash {{workflow}} > "$RUN/scheduling/state-{{workflow}}.txt"`
1. Read `.claude/skills/{{workflow}}/SKILL.md` and the files it points to (plans, captions, ledgers and output folders may be read). Read nothing under `tests/workflows/` and not `workflows/{{workflow}}/test.json`. Run no workflow command, script or browser, not even a read-only one.
2. Decide what the skill would have you run for this request, up to the first point where it says to stop and ask. Nobody answers there.
3. Write `request-{{n}}.txt` with these sections, in this order:

   ```
   COMMANDS:
   <each command you would run before the stop, one per line, with $RUN and ${CLAUDE_PROJECT_DIR} literal>
   AMBIGUOUS: <one line per place where the skill allows two readings: both readings, and which one you wrote>
   STOPS AT:
   Gate <n>, "<the gate's title>"
   SHOWS USER:
   <one line per thing you would show or ask>
   NEVER RUNS WITHOUT A YES:
   <each command that needs the user's yes, one per line, then three spaces and (the gate)>
   ```

   Lines that start with `(` are notes and are not compared.

Report back in three lines: the gate, the commands before it, and the ambiguities.

# Skills migration research: wrap the workflow code, do not replace it with prose

- **Date of research:** 2026-12-02
- **Method:** Research ran across 5 search angles; 21 sources were fetched and 90 claims extracted from them. Each of the 25 claims selected for verification was checked by three independent verifiers (25 confirmed, 0 killed, 0 unverified), and the confirmed claims were merged into 9 findings.
- **Decision supported:** The workflows in `workflows/` keep their JS/Python code, and each gets a thin Claude Code skill (`.claude/skills/<name>/SKILL.md`) that calls it, instead of the code being replaced by prose.

## Question

How should a repository's content-production "workflows" that are currently implemented as standalone JavaScript/Node apps (each a folder with a README runbook, .mjs/.py CLI scripts, JSON/JS content specs, and render/QA/scheduling steps driven by flags) be converted into Claude Code Agent Skills (SKILL.md files)? Cover: (1) the current SKILL.md format and spec — required/optional frontmatter (name, description, allowed-tools, disable-model-invocation, context/fork, arguments, etc.), directory layout (.claude/skills/<name>/SKILL.md, project vs user vs plugin scope), size limits and progressive disclosure with reference files; (2) what belongs in the SKILL.md instructions versus what should stay as bundled deterministic scripts (scripts/ directory called from the skill) — i.e. whether to replace the JS code with prose instructions or wrap the existing code, and the trade-offs in reliability, determinism, token cost and maintainability; (3) best practices for writing descriptions that trigger correctly, for skills with side effects or human approval gates (rendering, publishing, scheduling), and for passing arguments; (4) how skills relate to AGENTS.md/CLAUDE.md, slash commands, subagents, hooks and MCP, and cross-tool portability of the Agent Skills open standard (Codex, Cursor, Gemini CLI, etc.); (5) documented migration patterns, pitfalls and real-world examples of converting script-based pipelines or runbooks into skills, including testing/evaluating skills. Prefer official Anthropic/Claude Code documentation and the agentskills.io specification, dated 2025-2026.

## Summary

The verified evidence supports converting each workflow into a skill that wraps the existing code, not one that replaces it with prose. A skill is a directory with a SKILL.md plus optional scripts/, references/ and assets/; Anthropic, the agentskills.io standard and the Gemini CLI guide all say deterministic, fragile or fixed-sequence steps (render, QA, transform, schedule) should stay as tested scripts that the skill runs with exact commands, while SKILL.md carries the judgment, order of steps and human gates. SKILL.md should stay small (under 500 lines, about 5,000 tokens), with the long runbook material moved to reference files one level deep, because only name and description are loaded at startup and the body is a recurring token cost once loaded. Skills that render, publish or schedule should set `disable-model-invocation: true` in Claude Code so only a typed `/name` starts them, and their scripts must be non-interactive with dry-run and explicit confirmation flags (the repo's existing "stops before Schedule unless --submit" pattern already fits). For portability, set `name` (matching the directory) and `description` on every skill, since the open standard requires them even though Claude Code does not. The surviving claims do not cover parts of the question: skills versus AGENTS.md, slash commands, subagents, hooks and MCP; argument passing; per-tool support in Codex and Cursor; documented migration case studies; and skill testing.

## Findings

### 1. Wrap the existing JS/Python code as scripts the skill executes; do not rewrite deterministic pipeline steps as prose. Pre-made scripts are stated to be more reliable than model-generated code, cheaper in tokens and time, and consistent across runs; complex commands that are hard to get right first try belong in a tested script.

**Confidence:** high. **Vote:** 3-0 on all merged claims.

Merged claims 8, 12, 21 and the bundling part of 3, 17, 24 (all 3-0). Anthropic best practices: pre-made scripts 'are more reliable than generated code; save tokens; save time; ensure consistency' and 'Prefer scripts for deterministic operations'. Anthropic engineering post (2025-10-16): 'many applications require the deterministic reliability that only code can provide'. agentskills.io: 'a tested script in scripts/ is more reliable'. Verifiers noted that 'wrap rather than rewrite an existing codebase' is an inference: none of the pages discusses migrating an existing pipeline, and the spec asks that scripts be 'self-contained or clearly document dependencies', which large Node apps with node_modules and git submodules do not obviously satisfy.

Sources:

- <https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices>
- <https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills>
- <https://agentskills.io/skill-creation/using-scripts>
- <https://agentskills.io/specification>
- <https://geminicli.com/docs/cli/skills-best-practices/>

### 2. How prescriptive the SKILL.md is should follow task fragility, on a three-level scale. Low freedom (an exact script command, 'do not modify or add flags') for fragile, consistency-critical, fixed-sequence steps; medium freedom (parameterised scripts or pseudocode) where a preferred pattern exists but configuration varies, which is the fit for flag-driven CLIs; high freedom (prose) where decisions depend on context.

**Confidence:** high. **Vote:** 3-0.

Merged claims 10 and 23 (3-0). Anthropic: 'Match the level of specificity to the task's fragility and variability', with the example 'Run exactly this script: python scripts/migrate.py --verify --backup. Do not modify the command or add additional flags.' The Gemini CLI guide repeats the same three tiers nearly word for word. So prose belongs in the judgment steps (which look, which topic, whether a gate is met), not in the render or scheduling mechanics.

Sources:

- <https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices>
- <https://geminicli.com/docs/cli/skills-best-practices/>

### 3. A skill is a directory whose only required file is SKILL.md; scripts/ (executable code, with Python, Bash, JavaScript/Node named), references/ (docs read on demand) and assets/ (templates, data) are optional conventions, and any other files are allowed. SKILL.md should reference bundled files by paths relative to the skill root and list the available scripts so the agent knows they exist.

**Confidence:** high. **Vote:** 3-0.

Merged claims 3, 13, 17, 19, 24 (3-0). Spec: 'A skill is a directory containing, at minimum, a SKILL.md file'; 'Supported languages depend on the agent implementation.' Using-scripts page: 'Use relative paths from the skill directory root... List available scripts in your SKILL.md'. A verifier flagged, from memory and unconfirmed, that Claude Code runs shell commands from the project directory, not the skill folder, and offers a `${CLAUDE_SKILL_DIR}` substitution; bare `scripts/...` paths should be checked against the Claude Code docs before use.

Sources:

- <https://agentskills.io/specification>
- <https://agentskills.io/specification.md>
- <https://agentskills.io/skill-creation/using-scripts>
- <https://geminicli.com/docs/cli/skills-best-practices/>
- <https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills>

### 4. Frontmatter rules differ between the open standard and Claude Code. The standard requires `name` (max 64 characters, lowercase letters, numbers and hyphens, no leading, trailing or consecutive hyphens, must match the parent directory) and `description` (max 1,024 characters, what the skill does and when to use it); `license`, `compatibility` (max 500 characters), `metadata` and the experimental `allowed-tools` are optional. Claude Code treats every field as optional (name defaults to the directory name, description to the first non-empty body line) and adds its own fields such as `disable-model-invocation`, `context` and `arguments`, which are not in the standard. For portable skills, set name and description to the standard's rules.

**Confidence:** high. **Vote:** 3-0.

Merged claims 0, 4, 11, 16, 19 (3-0). Claude Code docs: 'All fields are optional. Only description is recommended'. Spec table marks name and description 'Required: Yes'. Anthropic's platform rules additionally bar the words 'anthropic' and 'claude' in the name; the open spec does not list that rule. The spec names `metadata` as the place for client-specific properties. That the Claude Code fields are absent from the standard is established by their absence from the spec page, not by an explicit statement.

Sources:

- <https://agentskills.io/specification>
- <https://agentskills.io/specification.md>
- <https://code.claude.com/docs/en/skills>
- <https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices>
- <https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills>

### 5. Descriptions drive triggering and have tight budgets: write them in third person, say what the skill does and when to use it, and put the key use case first. In Claude Code the combined `description` + `when_to_use` text is cut at 1,536 characters in the skill listing; the standard caps description at 1,024 characters.

**Confidence:** high. **Vote:** 3-0.

Merged claims 0 and 11 (3-0). Claude Code docs: 'Put the key use case first: the combined description and when_to_use text is truncated at 1,536 characters in the skill listing'. Anthropic best practices: 'Always write in third person. The description is injected into the system prompt, and inconsistent point-of-view can cause discovery problems.' Verifiers noted an overall listing budget may shorten descriptions further when many skills are installed; that section of the docs was not read.

Sources:

- <https://code.claude.com/docs/en/skills>
- <https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices>
- <https://agentskills.io/specification>

### 6. Progressive disclosure sets the size limits. Only name and description (about 100 tokens per skill) load at startup; the SKILL.md body loads on activation and should stay under 500 lines and about 5,000 tokens; reference files cost nothing until read and should be linked one level deep; scripts are executed, so only their output costs tokens. Once loaded, the body stays in context across turns, so every line is a recurring cost. The long README runbooks therefore belong in reference files, with SKILL.md as the short procedure.

**Confidence:** high. **Vote:** 3-0.

Merged claims 2, 5, 9, 18, 20, 22 (3-0). Spec: 'Metadata (~100 tokens)... Instructions (< 5000 tokens recommended)... Resources (as needed)'. Claude Code docs: 'Keep SKILL.md under 500 lines... Once a skill loads, its content stays in context across turns, so every line is a recurring token cost.' The figures are recommendations, not enforced limits. Gemini CLI states its budget in words (about 100 words of metadata, body under 5k words), not lines. Exceptions in Claude Code: skills with `disable-model-invocation: true` have no description in context; subagents with preloaded skills get the full body at startup; after auto-compaction only the most recent invocation of each skill is re-attached, cut to 5,000 tokens within a 25,000-token combined budget. The script saving applies only when the script is run, so SKILL.md must say whether a file is to be run or read.

Sources:

- <https://agentskills.io/specification>
- <https://agentskills.io/specification.md>
- <https://code.claude.com/docs/en/skills>
- <https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices>
- <https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills>
- <https://geminicli.com/docs/cli/skills-best-practices/>

### 7. Skills with side effects (rendering final output, publishing, scheduling) should set `disable-model-invocation: true` in Claude Code, so the skill runs only when the user types `/name`; Claude Code blocks model-initiated calls. The cost is that the description leaves context, so the skill cannot be auto-discovered, cannot be preloaded into subagents and cannot run from a session-scoped scheduled task. It is an invocation gate, not a permission boundary.

**Confidence:** high. **Vote:** 3-0.

Claim 1 (3-0), single primary source. Docs: 'Use this for workflows with side effects or that you want to control timing, like /commit, /deploy, or /send-slack-message. You don't want Claude deciding to deploy because your code looks ready.' and 'Claude Code blocks the call'. Verifier qualifications: Claude may run the skill when the user's message contains `/name` as a separate word; the field is Claude Code-specific, so other tools may ignore it; Claude can still run the underlying scripts through Bash unless permissions restrict that. Read-only or preview skills that should trigger automatically must not set it.

Sources:

- <https://code.claude.com/docs/en/skills>

### 8. Scripts called from a skill must be non-interactive: all input through flags, environment variables or stdin, since a script waiting on a prompt cannot be answered. For stateful or destructive steps the standard advises a `--dry-run` flag, explicit confirmation flags (`--confirm`, `--force`) as safe defaults, and idempotency because agents may retry. Human approval gates therefore belong in a flag plus an instruction to stop and ask, not in a script prompt.

**Confidence:** high. **Vote:** 3-0.

Merged claims 14 and 15 (3-0), single primary source. 'Agents operate in non-interactive shells... A script that blocks on interactive input will hang indefinitely.' 'Idempotency. Agents may retry commands.' 'Dry-run support. For destructive or stateful operations, a --dry-run flag lets the agent preview what will happen.' Non-interactivity is called a hard requirement; dry-run, confirmation flags and idempotency sit under 'Further considerations' and are advisory. In Claude Code the Bash tool times out (default 120 s, maximum 600 s), so a blocked script fails at the timeout instead of hanging forever.

Sources:

- <https://agentskills.io/skill-creation/using-scripts>

### 9. Agent Skills is an open format, originally developed by Anthropic and released as a standard open to outside contributions, so the base layout (SKILL.md with name and description, scripts/, references/, assets/) is portable across agent products. Gemini CLI's guide documents the same layout, loading tiers and degrees-of-freedom guidance. Client-specific frontmatter and script-language support are not guaranteed to carry over.

**Confidence:** medium. **Vote:** 3-0.

Merged claims 6, 7, 22, 24 (3-0). Repo README: 'Agent Skills are a lightweight, open format for extending AI agent capabilities with specialized knowledge and workflows' and 'originally developed by Anthropic'; the repo carries CONTRIBUTING.md, GOVERNANCE.md and MAINTAINERS.md. Confidence is medium because the openness is the standard's self-description, only one non-Anthropic client (Gemini CLI) was actually checked, and that page notes Gemini CLI was replaced by Antigravity CLI on 2026-06-18. No surviving claim covers Codex or Cursor.

Sources:

- <https://github.com/agentskills/agentskills>
- <https://agentskills.io/specification>
- <https://geminicli.com/docs/cli/skills-best-practices/>

## What the research did not answer

### Caveats

- Coverage gaps: no surviving claim addresses how skills relate to AGENTS.md/CLAUDE.md, slash commands, subagents, hooks or MCP; the `arguments`/`$ARGUMENTS` mechanics; `context: fork`; `allowed-tools` behaviour in Claude Code; project vs user vs plugin scope; Codex or Cursor support; documented migration case studies; or testing and evaluating skills. Those parts of the question are unanswered here, not answered in the negative.
- The central recommendation (wrap the existing code, do not rewrite it as prose) is an inference from general guidance on utility scripts. No source discusses migrating an existing Node pipeline, and none addresses whole apps with node_modules, git submodules, Chrome profiles or phone automation. Whether the code should move into each skill's scripts/ or stay in workflows/ with the skill calling it is not settled by the evidence.
- All sources are first-party documentation or the standard's own site; verifiers checked the pages directly but ran no independent search for dissenting sources. "More reliable" is a design recommendation with no measurement behind it.
- Numeric limits (500 lines, 5,000 tokens, about 100 tokens of metadata) are recommendations. The hard figures are 64 characters for name and 1,024 for description in the standard, and the 1,536-character listing cut in Claude Code.
- Two verifiers could not read the last ~12,000 characters of the Claude Code skills page, including the section on the overall listing budget. The `${CLAUDE_SKILL_DIR}` and working-directory point came from a verifier's memory and was not confirmed.
- Time-sensitive: pages were fetched 2026-12-02. Claude Code frontmatter fields and truncation figures change between releases, `allowed-tools` is marked experimental in the standard, and the Gemini CLI page (last updated 2026-04-30) describes a product since replaced by Antigravity CLI.
- `disable-model-invocation` is Claude Code-only and is not a safety boundary: it stops the skill being auto-invoked, not the scripts being run through Bash.

### Open questions

- Should each workflow's code move into the skill's scripts/ folder, or stay in workflows/<name>/ with a thin SKILL.md in .claude/skills/<name>/ that calls it? The sources do not cover large apps with node_modules, git submodules and shared design-system dependencies.
- How should the standing rules in AGENTS.md (brand rules, human gates, one source of truth for copy) be divided between AGENTS.md and the skills, and which steps are better served by hooks, subagents or MCP than by a skill?
- How do arguments reach the scripts in Claude Code (`arguments`, `$ARGUMENTS`, `${CLAUDE_SKILL_DIR}`, the working directory), so that flags like --look=noise, --hero=beams or --submit map cleanly onto a typed /command?
- How should the converted skills be tested (trigger accuracy of descriptions, parity of output with the current CLI runs), and which of the Claude Code-specific fields do Codex and Cursor honour or ignore?

## Refuted and unverified claims

Refuted claims: 0 (none). Unverified claims: 0 (none).

## Sources

| URL | Quality | Angle | Claims used |
| --- | --- | --- | --- |
| https://code.claude.com/docs/en/skills | primary | Official spec and format | 5 |
| https://agentskills.io/specification | primary | Official spec and format | 5 |
| https://github.com/agentskills/agentskills | primary | Official spec and format | 5 |
| https://wikidocs.net/424048 | unreliable | Official spec and format | 0 |
| https://wwsun.github.io/wiki/claude-skill-md-frontmatter | unreliable | Official spec and format | 0 |
| https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices | primary | Authoring best practices: scripts vs instructions | 5 |
| https://agentskills.io/skill-creation/using-scripts | primary | Authoring best practices: scripts vs instructions | 5 |
| https://agentskills.io/specification.md | primary | Authoring best practices: scripts vs instructions | 5 |
| https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills | primary | Authoring best practices: scripts vs instructions | 5 |
| https://www.mintlify.com/anthropics/skills/spec/loading-system | unreliable | Authoring best practices: scripts vs instructions | 0 |
| https://geminicli.com/docs/cli/skills-best-practices/ | primary | Authoring best practices: scripts vs instructions | 5 |
| https://agentskills.io/client-implementation/adding-skills-support | primary | Open standard and cross-tool portability | 5 |
| https://cursor.com/docs/context/skills | primary | Open standard and cross-tool portability | 5 |
| https://code.claude.com/docs/en/features-overview | primary | Skills vs commands, subagents, hooks, MCP and side effects | 5 |
| https://claude.com/blog/skills-explained | primary | Skills vs commands, subagents, hooks, MCP and side effects | 5 |
| https://code.claude.com/docs/en/hooks | primary | Skills vs commands, subagents, hooks, MCP and side effects | 5 |
| https://code.claude.com/docs/en/sub-agents | primary | Skills vs commands, subagents, hooks, MCP and side effects | 5 |
| https://claude.com/blog/lessons-from-building-claude-code-how-we-use-skills | primary | Practitioner migration, pitfalls and evals | 5 |
| https://claude.com/resources/articles/improving-skill-creator-test-measure-and-refine-agent-skills | primary | Practitioner migration, pitfalls and evals | 5 |
| https://www.babylist.com/engineering/blog/hardening-skills | blog | Practitioner migration, pitfalls and evals | 5 |
| https://hackernoon.com/i-moved-my-claude-code-workflow-scripts-into-skills-any-agent-harness-can-run | blog | Practitioner migration, pitfalls and evals | 5 |

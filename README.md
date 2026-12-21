# SEA - Secure Anything

A Codex skill for implementing defensive controls, fixing reported issues, and checking that the change preserves expected behavior.

## Install

From the repository root, copy the skill into your personal Codex skills directory.

```sh
skills_dir="${CODEX_HOME:-$HOME/.codex}/skills"
mkdir -p "$skills_dir" && mkdir "$skills_dir/sea" && cp -R skills/sea/. "$skills_dir/sea/"
```

This stops if a skill named sea already exists. Start a new Codex session and invoke `$sea`.

## Try it

> $sea Make draft exports owner-only. Add tests with synthetic users showing that the owner can export and a different user cannot.

> $sea Verify that the supplied dependency fix is in the lockfile and run the relevant compatibility tests. Leave files unchanged.

SEA reports the rule, changes, checks, and remaining uncertainty. It does not perform penetration testing or certify an application as secure.

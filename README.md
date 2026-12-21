# Secure Anything

**Secure Anything (SEA) works across models.** Give your AI assistant a security rule and ask it to plan, implement, or verify the change. SEA uses your existing assistant and requires no additional model API key.

| Where you work | How to use SEA |
| --- | --- |
| Claude Code, Cursor, OpenCode, Codex, or another [supported agent](https://github.com/vercel-labs/skills) | [Install the agent skill](#coding-agents-with-skills) |
| ChatGPT, Claude, Gemini, or a local chat model | [Paste the instructions](#chat-or-a-local-model) and add your rule |
| An app that supports local MCP servers | [Connect the MCP server](#apps-supporting-local-mcp-servers) for prompts and evidence checks |

Your app determines whether the assistant can edit files and run tests. Try this rule in any of the three interfaces.

> Only the owner can export a draft. Keep exports working for the owner. Verify that a denied request creates no file.

For this rule, a useful result includes both the owner's successful export and evidence that a different user created no file. A passing owner test alone leaves the rule open.

## Choose one way to use it

### Coding agents with skills

Run this in your project and select your agent when prompted.

```sh
npx skills add mattsegura/SEA-Anything --skill secure-anything
```

Ask your agent to “Use Secure Anything to verify that only owners can export drafts.” If you installed the original `sea` manually, this version uses a new directory named `secure-anything`. Retire the old copy after checking for local edits.

### Chat or a local model

Copy the [instructions](skills/secure-anything/SKILL.md) starting at the heading into your chat, then add your rule. Share only redacted examples. A chat without project access can propose a patch and tests. It cannot verify your checkout.

With Node.js 20+ and a local clone, generate a complete prompt without installing dependencies.

```sh
node cli.mjs prompt plan "Keep email addresses out of error logs"
node cli.mjs prompt implement "Make draft exports owner-only"
node cli.mjs prompt verify "Check that denied exports create no file"
```

### Apps supporting local MCP servers

MCP lets an app request prompts and tools from a local process. Install the locked dependencies.

```sh
git clone https://github.com/mattsegura/SEA-Anything.git
cd SEA-Anything
npm ci --ignore-scripts
npm test
node -p "require('node:path').resolve('cli.mjs')"
```

Use the path printed above. In clients that accept an `mcpServers` object, merge this entry into the existing configuration. For other clients, enter the same command and arguments in their local stdio settings.

```json
{
  "mcpServers": {
    "secure-anything": {
      "command": "node",
      "args": ["/absolute/path/to/SEA-Anything/cli.mjs", "mcp"]
    }
  }
}
```

Restart the client. Select the `secure-anything` prompt or ask the assistant to call the `secure_anything` tool with a `mode` and a `rule`. Both return the same instructions. The host agent supplies file access, edits, and test execution according to its permissions.

The optional `check_evidence` tool checks the completeness of two reported test results. Try this input.

```json
{
  "normal": {"status": "passed", "evidence": "Owner export created one file"},
  "boundary": {"status": "unrun"}
}
```

Expected response is `Open: boundary unrun`. Each case accepts `passed`, `failed`, or `unrun`. A passing case needs a nonempty evidence summary. This checks the report format only. It cannot authenticate test results or certify security.

## Scope

Use SEA for defensive controls, supplied findings, and regression tests. The server reads its packaged instructions and metadata. It has no shell, project editing, or scanning tools. Your host may send prompts and results to its model provider. Keep secrets and customer data out of inputs.

The [skill file](skills/secure-anything/SKILL.md) is the single source for all three interfaces. Run `npm test` to check prompt consistency and the MCP connection after editing.

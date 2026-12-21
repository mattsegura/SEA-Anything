#!/usr/bin/env node
import { readFileSync } from 'node:fs';

const skill = readFileSync(new URL('./skills/secure-anything/SKILL.md', import.meta.url), 'utf8')
  .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, '').trim();
const modes = {
  plan: 'Propose a change and acceptance tests. Leave files unchanged.',
  implement: 'Apply the requested control within the authorized scope and test it.',
  verify: 'Check the stated rule with existing tests. Leave source files unchanged.'
};
function prompt(mode, rule) {
  if (!Object.hasOwn(modes, mode) || !rule?.trim()) throw Error('Expected plan, implement or verify and a nonempty rule.');
  return [skill, '## Current task', modes[mode], rule.trim()].join('\n\n');
}

async function serve() {
  const { McpServer } = await import('@modelcontextprotocol/sdk/server/mcp.js');
  const { StdioServerTransport } = await import('@modelcontextprotocol/sdk/server/stdio.js');
  const { z } = await import('zod');
  const { name, version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url)));
  const server = new McpServer({ name, version });
  const argsSchema = { mode: z.enum(Object.keys(modes)), rule: z.string().trim().min(1) };
  const description = 'Get defensive hardening instructions for a stated rule. Choose plan, implement or verify. The host performs the work.';
  const content = ({ mode, rule }) => ({ type: 'text', text: prompt(mode, rule) });
  server.registerPrompt(name, { description, argsSchema }, args => ({
    messages: [{ role: 'user', content: content(args) }]
  }));
  const annotations = { readOnlyHint: true, openWorldHint: false };
  server.registerTool('secure_anything', { description, inputSchema: argsSchema, annotations },
    args => ({ content: [content(args)] }));

  const check = z.object({
    status: z.enum(['passed', 'failed', 'unrun']),
    evidence: z.string().trim().optional()
  });
  server.registerTool('check_evidence', {
    description: 'Check whether both reported test cases passed with evidence. Supply redacted summaries only. Does not run tests or validate their truth.',
    annotations, inputSchema: { normal: check, boundary: check }
  }, cases => {
    const gaps = Object.entries(cases).flatMap(([label, item]) => {
      if (item.status !== 'passed') return [label + ' ' + item.status];
      return item.evidence ? [] : [label + ' missing evidence'];
    });
    return { content: [{ type: 'text', text: gaps.length ? 'Open: ' + gaps.join(', ') : 'Both cases reported passing with evidence.' }] };
  });
  await server.connect(new StdioServerTransport());
}

const [command, ...args] = process.argv.slice(2);
if (command === 'mcp') await serve();
else if (command === 'prompt' && !args.length) console.log(skill);
else if (command === 'prompt') {
  try { console.log(prompt(args[0], args.slice(1).join(' '))); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
} else {
  console.log('Usage: secure-anything prompt [plan|implement|verify "rule"] | mcp');
  if (command && !['--help', '-h'].includes(command)) process.exitCode = 1;
}

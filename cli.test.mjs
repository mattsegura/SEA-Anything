import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const cli = (...args) => execFileSync(process.execPath, ['cli.mjs', 'prompt', ...args], {encoding:'utf8',stdio:'pipe'}).trim();
test('plain chat and invalid arguments', () => {
  assert.match(cli(), /^# Secure Anything/);
  assert.throws(() => cli('verify'));
  assert.throws(() => cli('other', 'rule'));
});

test('stdio client receives identical tasks via prompts, tools and CLI', async t => {
  const client = new Client({name: 'test', version: '1'});
  t.after(() => client.close());
  await client.connect(new StdioClientTransport({ command: process.execPath, args: ['cli.mjs', 'mcp'] }));
  assert.deepEqual((await client.listTools()).tools.map(tool => tool.name).sort(), ['check_evidence','secure_anything']);
  assert.equal((await client.listPrompts()).prompts[0].name, 'secure-anything');
  for (const mode of ['plan','implement','verify']) {
    const rule = 'Only owners may export drafts.';
    const expected = cli(mode, rule);
    assert.ok(expected.endsWith(rule));
    const result = await client.getPrompt({name: 'secure-anything', arguments:{mode,rule}});
    assert.equal(result.messages[0].content.text, expected);
    const tool = await client.callTool({name:'secure_anything', arguments:{mode,rule}});
    assert.equal(tool.content[0].text, expected);
  }
  const normal = {status:'passed', evidence:'owner exported one file'};
  const check = async boundary => (await client.callTool({name:'check_evidence', arguments:{normal,boundary}})).content[0].text;
  assert.match(await check({status:'passed',evidence:'  '}), /missing evidence/);
  assert.match(await check({status:'failed',evidence:'unexpected file'}), /boundary failed/);
  assert.match(await check({status:'unrun'}), /boundary unrun/);
  assert.match(await check({status:'passed', evidence:'no file created'}), /Both cases reported passing/);
});

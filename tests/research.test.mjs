import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,readFile,readdir,rm,cp} from 'node:fs/promises';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StdioClientTransport} from '@modelcontextprotocol/sdk/client/stdio.js';
import {setTimeout as delay} from 'node:timers/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';

const exec=promisify(execFile);
const cli=resolve('bin/rnd.mjs');
const connection=input=>JSON.stringify({command:process.execPath,args:[resolve('tests/worker.mjs')],env:{INPUT:input}});
const question=(body,path)=>`# Inquiry\n\n${body}\n\n## Sources\n\n| Document |\n| --- |\n| ${path} |\n`;
async function workspace(t){
  const root=await mkdtemp(join(tmpdir(),'rnd-'));
  t.after(()=>rm(root,{recursive:true,force:true,maxRetries:5}));
  return root;
}
function run(root,env={},bin=cli){
  return async (...args)=>JSON.parse((await exec(process.execPath,[bin,'--cwd',root,...args],{
    env:{...process.env,CONTRACTOR_ACP_CONNECTION:'',RND_LIBRARIES:'{}',...env},timeout:45000
  })).stdout);
}

test('only affected requests run again; a copy carries its own history',async t=>{
  const dir=await workspace(t), root=join(dir,'project');
  await run(dir)('init',root);
  await assert.rejects(run(root)('init',root),/new or empty/);
  const source=join(dir,'data.txt');
  const libraries={RND_LIBRARIES:JSON.stringify({shared:dir})};
  const rnd=run(root,{...libraries,CONTRACTOR_ACP_CONNECTION:connection(source)});
  await writeFile(source,'sample A');
  await writeFile(join(root,'Requests/A.md'),question('Compare.','shared:data.txt'));
  await writeFile(join(root,'Requests/B.md'),'# Open question\n\nWhat would help?\n');
  const states=async()=> (await rnd('inspect')).requests.map(r=>r.status);
  assert.deepEqual(await states(),['new','new']);
  assert.deepEqual((await rnd('research')).results.map(r=>r.status),['published','published']);
  const copy=join(dir,'copy');
  await cp(root,copy,{recursive:true});
  assert.deepEqual((await run(copy,libraries)('research')).results.map(r=>r.status),['reused','reused']);
  await writeFile(source,'sample B');
  assert.deepEqual(await states(),['changed','current']);
  const {results}=await rnd('research');
  assert.deepEqual(results.map(r=>r.status),['published','reused']);
  assert.match(await readFile(join(root,results[0].finding),'utf8'),/Found sample B\.[\s\S]*shared:data.txt/);
  await rnd('research','A.md','--fresh');
  assert.equal((await readdir(join(root,'Findings/A'))).length,3);
  await writeFile(join(root,'Requests/C.md'),'# Next\n\nFollow up.');
  assert.deepEqual(await states(),['current','current','new']);
});

test('invalid evidence, drift and missing submissions leave no finding',async t=>{
  const root=await workspace(t), source=join(root,'Sources/data.md');
  const rnd=run(root,{CONTRACTOR_ACP_CONNECTION:connection(source)});
  await rnd('init',root);
  await writeFile(source,'original');
  const request=(body,path='Sources/data.md')=>writeFile(join(root,'Requests/A.md'),question(body,path));
  for(const path of ['../data.md','private:data.md','.hidden.md','data.bin']){
    await request('Check.',path);
    await assert.rejects(rnd('inspect'),/Invalid source|research library|Expected Markdown/);
  }
  await request('Simulate drift');
  await assert.rejects(rnd('research'),/inputs changed/);
  await request('No answer');
  await assert.rejects(rnd('research'),/No accepted finding|no-result|without/i);
  assert.deepEqual(await readdir(join(root,'Findings')),[]);
});

test('a product without the starter can propose, review, apply, verify and undo',async t=>{
  const root=await workspace(t);
  const evidence=join(root,'example.txt');
  const rnd=run(root,{CONTRACTOR_ACP_CONNECTION:connection(evidence)});
  const file='Changes/Example.md';
  const brief=join(root,'Goal.md');
  const marker=join(root,'Changes/sample.txt');
  for(const action of ['Up','Down'])await cp(resolve('tests/change.md'),join(root,`Contracts/${action}.md`));
  await writeFile(evidence,'sample B');
  await writeFile(brief,question('Simulate drift','example.txt'));
  await assert.rejects(rnd('propose','Goal.md',file),/inputs changed/);
  await assert.rejects(readFile(join(root,file)),{code:'ENOENT'});
  await writeFile(brief,question('Use the selected example','example.txt'));
  const draft=await rnd('propose','Goal.md',file);
  assert.equal(draft.name,file);
  const text=await readFile(join(root,file),'utf8');
  assert.match(text,/Outcome: Deliver sample B\./);
  assert.match(text,/Input: example.txt \(SHA-256: [a-f0-9]{64}\)/);
  assert.equal(text.match(/^## Down$/gm).length,1);
  await assert.rejects(rnd('propose','Goal.md',file),/already exists/);
  await assert.rejects(readFile(marker),{code:'ENOENT'});
  await writeFile(join(root,file),text.replace('Check output.','Check for B.'));
  assert.equal((await rnd('up',file,'receipt.json')).status,'applied');
  await writeFile(join(root,'Check.md'),"# Outcome\n\n## Test: Output\n\n```js\nimport {readFile} from 'node:fs/promises';\nassert.equal(await readFile('Changes/sample.txt','utf8'),'B');\n```\n");
  assert.equal((await rnd('--json','test','Check.md')).passed,1);
  assert.equal((await rnd('down',file,'receipt.json')).status,'reverted');
  await assert.rejects(readFile(marker),{code:'ENOENT'});
});

test('installed catalog shares active work with Developer over MCP',async t=>{
  const dir=await workspace(t), root=join(dir,'study');
  const npm=(...args)=>exec(process.execPath,[process.env.npm_execpath,...args],{cwd:dir});
  await writeFile(join(dir,'package.json'),'{}');
  const pack=await npm('pack',process.cwd(),'--json');
  await npm('install',JSON.parse(pack.stdout)[0].filename,'--ignore-scripts','--no-audit','--no-fund','--prefer-offline');
  const bin=join(dir,'node_modules/@p10i/rnd/bin/rnd.mjs');
  await run(dir,{},bin)('init',root);
  const client=new Client({name:'test',version:'1'});
  await client.connect(new StdioClientTransport({command:process.execPath,args:[bin,'--cwd',root,'--mcp'],
    env:{CONTRACTOR_ACP_CONNECTION:connection(root)}}));
  const call=async(name,args={})=>{
    const reply=await client.callTool({name,arguments:args});
    assert.ok(!reply.isError,JSON.stringify(reply.content));
    return reply.structuredContent.result;
  };
  try {
    const tools=(await client.listTools()).tools.map(t=>t.name);
    for(const name of ['research','inspect','interpret','status','pause','propose','up','down','test']) assert.ok(tools.includes(name),name);
    assert.ok((await client.readResource({uri:'rnd://skill'})).contents[0].text.length);
    const prompt=await client.getPrompt({name:'plan_research',arguments:{objective:'Check repeatability'}});
    assert.match(prompt.messages[0].content.text,/Check repeatability/);
    await call('interpret',{prompt:'Create a question'});
    assert.equal((await call('inspect')).requests[0].status,'new');
    const investigation=call('research');
    let active;
    for(let i=0;i<100&&!active;i++){
      await delay(50);
      active=(await call('status')).active[0];
    }
    assert.ok(active);
    await call('pause',{runId:active.id});
    const [result]=(await investigation).results;
    assert.equal(result.status,'paused');
    assert.equal(result.runId,active.id);
    assert.equal((await call('inspect')).requests[0].status,'new');
  } finally {await client.close();}
});

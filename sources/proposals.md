# Product proposals

## Dependencies

| Source | Kind | Binding | Description |
| --- | --- | --- | --- |
| ./projects.md | markdown | projects | Open the current Developer workspace. |
| ./inputs.md | markdown | inputs | Share research evidence resolution. |
| @p10i/contractor | javascript | contractor | Validate the chosen contracts and request a proposal. |
| @p10i/do-md | javascript | docs | Render a Migrate document. |
| node:path | javascript | paths | Link the contracts from the proposal. |
| node:fs/promises | javascript | fs | Load the packaged writer. |
| node:url | javascript | urls | Locate the proposal worker. |
| node:os | javascript | os | Give the worker an empty directory. |

## Method: prepare

Capture the inputs before delegation and check them again before exclusive creation. Only the caller chooses the migration path and executable contracts.

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| context | object | yes | | Invocation. |
| options | object | yes | | Brief, destination, actions and model. |

### Returns

| Type | Description |
| --- | --- |
| object | New document identity. |

### Implementation

```js
const project=await projects.open(context);
const {migration,up,down}=options;
if(!migration.endsWith('.md') || migration.split('/').some(p=>!p || p.startsWith('.') || /[\\:\0]/.test(p))) throw Error('Expected a project-relative migration.md');
if((await project.status()).documents.includes(migration)) throw Error(`Migration already exists: ${migration}`);
const before=await snapshot(project,options);
for(const name of new Set([up,down])) {
  const result=await contractor.validate({definition:paths.join(project.root,name)},{context});
  if(!result.valid) throw Error(`${name}: ${JSON.stringify(result.diagnostics)}`);
}
const draft=await delegate(context,options,before);
const text=await render(migration,before,draft);
const after=await snapshot(project,options);
if(JSON.stringify(before.inputs)!==JSON.stringify(after.inputs)) throw Error('Proposal inputs changed; review the brief and retry');
context.signal.throwIfAborted();
return project.write(migration,text,null);
```

## Method: snapshot

Product briefs can live anywhere in a product workspace. Only declared evidence is included.

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| project | object | yes | | Developer workspace. |
| options | object | yes | | Author-selected inputs. |

### Returns

| Type | Description |
| --- | --- |
| object | Named documents and their revisions. |

### Implementation

```js
const brief=await project.read(options.brief);
if(!brief.text.trim()) throw Error('Expected a nonempty product brief');
const evidence=[];
for(const name of await inputs.references(brief)) evidence.push(await inputs.source(project.root,name));
const actions=[await project.read(options.up),await project.read(options.down)];
const revisions=[brief,...evidence,...actions].map(({name,revision})=>({name,revision}));
return {brief,evidence,actions,inputs:revisions};
```

## Method: delegate

Request prose in a temporary working directory. The worker has no publication callback.

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| context | object | yes | | Invocation. |
| options | object | yes | | Worker settings. |
| captured | object | yes | | Product inputs. |

### Returns

| Type | Description |
| --- | --- |
| object | Three paragraphs for the writer. |

### Implementation

```js
const definition=urls.fileURLToPath(new URL('./Contracts/Propose.md',import.meta.url));
let draft;
const submit=fields=>{
  if(draft || Object.values(fields).some(value=>!value.trim())) throw Error('Submit one complete proposal');
  draft=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.trim().replace(/\s+/g,' ')]));
};
const parameters={brief:captured.brief.text,evidence:JSON.stringify(captured.evidence),actions:JSON.stringify(captured.actions),submit};
const cwd=await fs.mkdtemp(paths.join(os.tmpdir(),'rnd-proposal-'));
try {
  const settings={cwd,timeoutMs:options.timeoutMs,...(options.model?{model:options.model}:{})};
  const result=await contractor.execute({definition,parameters,settings},{context});
  if(result.status!=='completed'||!draft) throw Error('No accepted proposal');
  return draft;
} finally {await fs.rm(cwd,{recursive:true,force:true,maxRetries:5});}
```

## Method: render

Emit one ordinary Migrate document with portable relative links.

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| migration | string | yes | | Destination. |
| captured | object | yes | | Input revisions and action paths. |
| draft | object | yes | | Reviewed fields from the callback. |

### Returns

| Type | Description |
| --- | --- |
| string | Editable migration. |

### Implementation

```js
const url=new URL('../templates/proposal.md.template',import.meta.url);
const link=({name})=>paths.posix.relative(paths.posix.dirname(migration),name).split('/').map(s=>encodeURIComponent(s).replaceAll('(','%28').replaceAll(')','%29')).join('/');
const [up,down]=captured.actions.map(link);
const title=paths.posix.basename(migration,'.md').replace(/\s+/g,' ');
const inputs=captured.inputs.map(({name,revision})=>({name:name.replace(/[\r\n]/g,' '),revision}));
const data={title,inputs,up,down,...draft};
const writer=new docs.Writer(data);
docs.Template.compile(await fs.readFile(url,'utf8'),{file:url.href}).execute(writer,writer.context,data);
return writer.toMarkdown();
```

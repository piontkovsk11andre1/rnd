# Research projects

## Dependencies

| Source | Kind | Binding | Description |
| --- | --- | --- | --- |
| @p10i/developer | javascript | developer | Own worker lifetimes in this workspace. |
| ./inputs.md | markdown | inputs | Read a request and resolve its direct inputs. |
| ./findings.md | markdown | findings | Compare with saved findings. |
| node:fs/promises | javascript | fs | Create project assets. |
| node:path | javascript | paths | Resolve project folders. |
| node:url | javascript | urls | Locate the packaged starter. |

## Method: create

Create a standalone project. All methodology, including the contract and output format, is editable in the new workspace.

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| directory | string | yes | | New or empty directory. |

### Returns

| Type | Description |
| --- | --- |
| object | Canonical project path. |

### Implementation

```js
await fs.mkdir(directory,{recursive:true});
const root=await fs.realpath(directory);
if ((await fs.readdir(root)).length) throw Error('Expected a new or empty research directory');
const starter=urls.fileURLToPath(new URL('../starter/',import.meta.url));
for (const name of await fs.readdir(starter)) {
  await fs.cp(paths.join(starter,name),paths.join(root,name),{recursive:true,force:false,errorOnExist:true});
}
for (const name of ['Requests','Sources','Findings']) await fs.mkdir(paths.join(root,name));
return {root};
```

## Method: open

Share Developer's project with the connected commands so a running investigation is visible to status and pause.

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| context | object | yes | | Rundown invocation. |

### Returns

| Type | Description |
| --- | --- |
| object | Runtime-owned project handle. |

### Implementation

```js
return context.service('@p10i/developer',()=>developer.openProject(context.workdir,{
  observability:context.observability,
  maxRuns:Number(process.env.DEVELOPER_MAX_RUNS??1),
  maxDepth:Number(process.env.DEVELOPER_MAX_DEPTH??8),
  maxCalls:Number(process.env.DEVELOPER_MAX_CALLS??64),
  delegates:JSON.parse(process.env.DEVELOPER_DELEGATES??'[]'),
  author:process.env.DEVELOPER_ALLOW_AUTHOR==='1'
}));
```

## Method: requests

Select one request by filename or all Markdown files in Requests, in stable order.

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| project | object | yes | | Developer project. |
| name | string | no | | Requested filename. |

### Returns

| Type | Description |
| --- | --- |
| array | Project-relative paths. |

### Implementation

```js
if (name!==undefined) {
  if (!/^[^./\\:][^/\\:]*\.md$/.test(name)) throw Error('Expected a filename in Requests');
  return [`Requests/${name}`];
}
const {documents}=await project.status();
if (!documents.includes('Processors/Research.md')) throw Error('Missing Processors/Research.md; run rnd init in an empty directory');
return documents.filter(path=>/^Requests\/[^/]+\.md$/.test(path));
```

## Method: inspect

Report readiness without sending the question or its evidence to an agent.

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| context | object | yes | | Invocation scope. |
| name | string | no | | Optional request filename. |

### Returns

| Type | Description |
| --- | --- |
| object | Status for each request. |

### Implementation

```js
const project=await open(context);
const items=[];
for (const request of await requests(project,name)) {
  context.signal.throwIfAborted();
  const snapshot=await inputs.read(project,request);
  items.push(await findings.status(project,snapshot));
}
return {requests:items};
```

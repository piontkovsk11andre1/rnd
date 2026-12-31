# Findings

## Dependencies

| Source | Kind | Binding | Description |
| --- | --- | --- | --- |
| @p10i/do-md | javascript | docs | Read input revisions and render research documents. |
| node:crypto | javascript | crypto | Unique snapshot names. |
| node:path | javascript | paths | Derive the finding folder from the request. |

## Method: folder

Each request owns a folder of independent, dated findings. The agent cannot choose the destination.

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| request | string | yes | | Request path. |

### Returns

| Type | Description |
| --- | --- |
| string | Project-relative folder. |

### Implementation

```js
return `Findings/${paths.basename(request,'.md')}`;
```

## Method: status

Compare the latest generated finding with the current request, declared evidence and methodology. The answer itself remains free-form.

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| project | object | yes | | Developer project. |
| snapshot | object | yes | | Current inputs. |

### Returns

| Type | Description |
| --- | --- |
| object | New, changed or current, with the latest finding when available. |

### Implementation

```js
const {request,title,revision}=snapshot;
const prefix=await folder(request)+'/';
const {documents}=await project.status();
const latest=documents.filter(name=>name.startsWith(prefix) && /^\d{4}-\d\d-\d\dT[\d.-]+Z-[a-f0-9-]+\.md$/.test(name.slice(prefix.length))).sort().at(-1);
if (!latest) return {request,title,status:'new'};
const finding=await project.read(latest);
const saved=new docs.Reader(finding.text).frontmatter().value?.data?.rndRevision;
return {request,title,status:saved===revision?'current':'changed',finding:latest};
```

## Method: publish

Render the project's own template. Never edit an earlier finding. Check that the writer preserved the revision used for later comparisons.

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| project | object | yes | | Developer project. |
| snapshot | object | yes | | Inputs that produced this answer. |
| markdown | string | yes | | Accepted worker submission. |

### Returns

| Type | Description |
| --- | --- |
| string | New finding path. |

### Implementation

```js
const {request,title,inputs,revision,writer}=snapshot;
const date=new Date().toISOString();
const data={request,title,inputs,revision,date,markdown};
const output=new docs.Writer(data);
docs.Template.compile(writer.text,{file:writer.name}).execute(output,output.context,data);
const text=output.toMarkdown();
if (new docs.Reader(text).frontmatter().value?.data?.rndRevision!==revision) throw Error('Finding template must preserve rndRevision');
const name=`${await folder(request)}/${date.replaceAll(':','-')}-${crypto.randomUUID()}.md`;
await project.write(name,text,null);
return name;
```

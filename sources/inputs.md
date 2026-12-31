# Research inputs

## Dependencies

| Source | Kind | Binding | Description |
| --- | --- | --- | --- |
| @p10i/do-md | javascript | docs | Bind the optional sources section. |
| node:fs/promises | javascript | fs | Read explicitly supplied source material. |
| node:path | javascript | paths | Resolve trusted library roots. |
| node:crypto | javascript | crypto | Identify source revisions. |

## Method: read

The actual question belongs to the project processor. The starter tracks the request, the files used to interpret it, the finding writer, and explicitly named evidence.

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| project | object | yes | | Developer handle. |
| request | string | yes | | Project-relative request. |

### Returns

| Type | Description |
| --- | --- |
| object | Evidence, title, writer and input revisions. |

### Implementation

```js
const processor='Processors/Research.md';
const document=await project.read(request);
const method=await project.read(processor);
const contract=await project.read('Contracts/Investigate.md');
const writer=await source(project.root,'Templates/Finding.md.template');
const {matches}=await project.match({processor,sources:[request]});
if (matches.length!==1 || !matches[0].captures.title) throw Error(`Expected one titled assignment in ${request}`);
const evidence=[];
for (const path of await references(document)) evidence.push(await source(project.root,path));
const inputs=[document,method,contract,writer,...evidence].map(({name,revision})=>({name,revision}));
const revision=crypto.createHash('sha256').update(JSON.stringify(inputs)).digest('hex');
return {request,processor,title:matches[0].captures.title,writer,evidence,inputs,revision};
```

## Method: references

Free-form requests need no source list. When supplied, the final Sources table identifies local documents or documents from a named library.

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| document | object | yes | | Original request. |

### Returns

| Type | Description |
| --- | --- |
| array | Distinct logical source paths. |

### Implementation

```js
const reader=new docs.Reader(document.text,{file:document.name});
if (!reader.fork().skipUntilHeading(h=>h.level===2&&h.text==='Sources')) return [];
const url=new URL('../templates/sources.md.template',import.meta.url);
const template=docs.Template.compile((await fs.readFile(url,'utf8')).trimEnd(),{file:url.href});
template.execute(reader,reader.context,null);
if (reader.errors.length) throw reader.errors[0];
const names=reader.context.sources.rows.map(([name])=>name);
if (names.includes('') || new Set(names).size!==names.length) throw Error(`Invalid sources in ${document.name}`);
return names;
```

## Method: source

Only host-configured aliases may address another project. Refuse hidden files, traversals, symbolic links and non-text assets.

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| root | string | yes | | Project directory. |
| name | string | yes | | Source name or alias:path. |

### Returns

| Type | Description |
| --- | --- |
| object | Named text snapshot. |

### Implementation

```js
const libraries=JSON.parse(process.env.RND_LIBRARIES??'{}');
const [alias,path]=name.includes(':')?name.split(/:(.*)/s):[null,name];
const base=alias===null?root:Object.hasOwn(libraries,alias)&&libraries[alias];
if (!base || !paths.isAbsolute(base)) throw Error(`Unknown or invalid research library: ${alias}`);
if (!/\.(md|txt|md\.template)$/i.test(path)) throw Error(`Expected Markdown or text: ${name}`);
let file=base;
for (const part of path.split('/')) {
  if (!part || part.startsWith('.') || /[\\:\0]/.test(part)) throw Error(`Invalid source: ${name}`);
  file=paths.join(file,part);
  if ((await fs.lstat(file)).isSymbolicLink()) throw Error(`Refusing linked source: ${name}`);
}
if (!(await fs.stat(file)).isFile()) throw Error(`Expected a source file: ${name}`);
const text=await fs.readFile(file,'utf8');
return {name,text,revision:crypto.createHash('sha256').update(text).digest('hex')};
```

# Research pass

## Dependencies

| Source | Kind | Binding | Description |
| --- | --- | --- | --- |
| ./projects.md | markdown | projects | Share Developer's active project. |
| ./inputs.md | markdown | inputs | Snapshot requests and evidence. |
| ./findings.md | markdown | findings | Inspect and publish results. |

## Method: run

Process requests in filename order. Stop on an error or interruption. Previously published work remains available for the next pass.

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| context | object | yes | | Command invocation. |
| options | object | yes | | Request selection and ACP options. |

### Returns

| Type | Description |
| --- | --- |
| object | Outcomes for this pass. |

### Implementation

```js
const project=await projects.open(context);
const names=await projects.requests(project,options.request);
const results=[];
for (const request of names) {
  context.signal.throwIfAborted();
  const result=await context.operation('rnd.investigation',{request},()=>investigate(project,request,options,context.signal));
  results.push(result);
  if (result.status==='paused') break;
}
return {results};
```

## Method: investigate

Accept one nonempty finding. Only publish it after the processor succeeds and its inputs have been checked again.

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| project | object | yes | | Developer project. |
| request | string | yes | | Request name. |
| options | object | yes | | Model, timeout and refresh policy. |
| signal | object | yes | | Cancellation. |

### Returns

| Type | Description |
| --- | --- |
| object | Finding path or pause status. |

### Implementation

```js
const snapshot=await inputs.read(project,request);
const current=await findings.status(project,snapshot);
if (current.status==='current' && !options.fresh) return {...current,status:'reused'};
const {run,markdown}=await delegate(project,snapshot,options,signal);
if (run.status==='paused') return {request,status:'paused',runId:run.id};
if (run.status!=='completed'||!markdown) throw Error(`${request}: ${run.error??'No accepted finding'}`);
const checked=await inputs.read(project,request);
if (checked.revision!==snapshot.revision) throw Error(`${request}: inputs changed during research`);
signal.throwIfAborted();
const finding=await findings.publish(project,snapshot,markdown);
return {request,status:'published',finding,runId:run.id};
```

## Method: delegate

Run the project's research processor using Developer. Propagate request cancellation to its worker, including cancellation during admission.

### Parameters

| Name | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| project | object | yes | | Developer project. |
| snapshot | object | yes | | Bound request and source text. |
| options | object | yes | | Session settings. |
| signal | object | yes | | Caller lifetime. |

### Returns

| Type | Description |
| --- | --- |
| object | Settled run and staged result. |

### Implementation

```js
let markdown;
const submit=text=>{
  if (markdown || typeof text!=='string' || !text.trim()) throw Error('Submit one nonempty Markdown finding');
  markdown=text.trim();
};
const parameters={submit,evidence:JSON.stringify(snapshot.evidence,null,2)};
const settings={timeoutMs:options.timeoutMs,...(options.model?{model:options.model}:{})};
signal.throwIfAborted();
const {id}=await project.run({processor:snapshot.processor,sources:[snapshot.request],parameters,settings});
const cancel=()=>project.pause(id).catch(()=>{});
signal.addEventListener('abort',cancel,{once:true});
if(signal.aborted)cancel();
try {return {run:await project.wait(id),markdown};}
finally {signal.removeEventListener('abort',cancel);}
```

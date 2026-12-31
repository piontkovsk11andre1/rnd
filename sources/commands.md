# Research and development

## Connections

| File | Description |
| --- | --- |
| npm:@p10i/agent/commands | Interpret free text using the project's authorized intake routes. |
| npm:@p10i/developer/commands | Author project documents and operate project-specific workers. |

## Resources

| Name | URI | Source | Description |
| --- | --- | --- | --- |
| Research skill | rnd://skill | [Research skill](../skills/rnd/SKILL.md) | Design and maintain a research project. |

## Prompt: plan_research

Turn an objective into a research approach with independently verifiable outputs.

### Parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| objective | string | Yes | What the user wants to understand. |

### Template

```do-md
{% doc.writeRaw(options.resource('rnd://skill')); %}

Objective: {% doc.writeRaw(data.objective); %}

Read the existing project first. Propose the smallest investigation that would change a decision. Explain how another session can check the result.
```

## Command: init

Create an editable research project in an empty directory.

### Parameters

| Name | Type | Required | Default | CLI | Description |
| --- | --- | --- | --- | --- | --- |
| directory | path | no | "." | 1 | Project directory. |

### Returns

| Type | Description |
| --- | --- |
| object | Project root. |

### Handler

```js
const projects = await rundown.loadModule('./projects.md');
return projects.create(args.directory);
```

## Command: inspect

Check the starter requests against their current sources and saved findings, without launching workers.

### Parameters

| Name | Type | Required | Default | CLI | Description |
| --- | --- | --- | --- | --- | --- |
| request | string | no | | 1 | One request filename within Requests. Omit for all. |

### Returns

| Type | Description |
| --- | --- |
| object | Readiness and most recent findings. |

### Handler

```js
const projects = await rundown.loadModule('./projects.md');
return projects.inspect(context,args.request);
```

## Command: research

Investigate new or changed requests through Developer. Recheck with fresh to produce a separate finding even for unchanged inputs.

### Parameters

| Name | Type | Required | Default | CLI | Description |
| --- | --- | --- | --- | --- | --- |
| request | string | no | | 1 | One request filename within Requests. Omit for all. |
| fresh | boolean | no | false | --fresh | Revisit current findings. |
| model | string | no | | --model | ACP model for this execution. |
| timeoutMs | integer | no | 180000 | --timeout-ms | Time allowed per worker. |

### Returns

| Type | Description |
| --- | --- |
| object | Produced and reused finding paths. |

### Handler

```js
const research = await rundown.loadModule('./research.md');
return research.run(context,args);
```

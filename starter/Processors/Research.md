# Research requests

## Parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| evidence | string | yes | Named snapshots of the declared sources. |
| submit | function | yes | Accept the worker's proposed finding. |

## Pattern

```do-md
{%
doc.query(request => {
  request.heading(1).notEmpty().as('title');
  request.rawRest().trim().notEmpty().as('body');
});
%}
```

## Actions

| Name | Type | Description |
| --- | --- | --- |
| [investigate](#investigate) | contract | Investigate this request and report the findings. |

### investigate

**Contract:** [Investigate](../Contracts/Investigate.md)

| Argument | Source |
| --- | --- |
| title | match.title |
| question | match.body |
| evidence | evidence |
| submit | submit |

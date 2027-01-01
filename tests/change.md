# Exercise a migration in an isolated test workspace

## Parameters

| Name | Type | Required | Description |
| --- | --- | --- | --- |
| desired | string | yes | Expected behavior. |
| receipt | object | yes | Migration state. |

## Prompt

```do-md
Exercise migration: {% doc.writeRaw(data.args.desired); %}
```

## Callbacks

| Name | Type | Description | Completes the run |
| --- | --- | --- | --- |
| [finish](#finish) | js | Exercise the marker change. | Yes |

### finish

```js
const fs=process.getBuiltinModule('fs/promises');
const marker=process.getBuiltinModule('path').join(process.getBuiltinModule('path').dirname(receipt.migration),'sample.txt');
if(receipt.status==='applying')await fs.writeFile(marker,'B',{flag:'wx'});
else await fs.unlink(marker);
```

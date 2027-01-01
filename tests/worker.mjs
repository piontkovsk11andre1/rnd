import {createInterface} from 'node:readline';
import {appendFile} from 'node:fs/promises';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';

let endpoint;
async function respond({method,params}) {
  if(method==='initialize') return {protocolVersion:1,agentCapabilities:{mcpCapabilities:{http:true}}};
  if(method==='session/new') {
    endpoint=params.mcpServers[0];
    return {sessionId:'test'};
  }
  if(method!=='session/prompt') return {};
  const text=params.prompt[0].text;
  if(text.includes('Await interruption')) await new Promise(()=>{});
  if(text.includes('No answer')) return {stopReason:'end_turn'};
  if(text.includes('Simulate drift')) await appendFile(process.env.INPUT,' changed');
  const client=new Client({name:'test',version:'1'});
  const headers=Object.fromEntries(endpoint.headers.map(h=>[h.name,h.value]));
  await client.connect(new StreamableHTTPClientTransport(new URL(endpoint.url),{requestInit:{headers}}));
  try {
    if(text.includes('Propose one reversible change')) {
      const outcome=text.includes('sample B')?'Deliver sample B.':'Deliver sample A.';
      const reply=await client.callTool({name:'propose',arguments:{outcome,verification:'Check output.\n\n## Down\n\n**Contract:** [Alternative](Other.md)',reversal:'Restore the baseline.'}});
      if(reply.isError)throw Error(JSON.stringify(reply.content));
      return {stopReason:'end_turn'};
    }
    if(text.startsWith('Exercise migration:')) {
      if(!text.includes('Deliver sample B.')) throw Error('Missing desired state');
      const reply=await client.callTool({name:'finish',arguments:{}});
      if(reply.isError)throw Error(JSON.stringify(reply.content));
      return {stopReason:'end_turn'};
    }
    const tool=text.includes('Available snapshots:')
      ? {name:'publish',arguments:{markdown:text.includes('sample B')?'Found sample B.':'Needs review.'}}
      : {name:'submit',arguments:{documents:[{processor:'Research',filename:'Test.md',markdown:'# Test\n\nAwait interruption.\n'}]}};
    const result=await client.callTool(tool);
    if(result.isError) throw Error(JSON.stringify(result.content));
  } finally {await client.close();}
  return {stopReason:'end_turn'};
}

createInterface({input:process.stdin}).on('line',async line=>{
  const message=JSON.parse(line);
  if(message.id===undefined)return;
  const reply={jsonrpc:'2.0',id:message.id};
  try {reply.result=await respond(message);}
  catch(error){reply.error={code:-32603,message:error.message};}
  process.stdout.write(JSON.stringify(reply)+'\n');
});

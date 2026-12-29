const test=require('node:test');
const assert=require('node:assert/strict');
const {presets,validateBase,validateModel,isConfigured,validateDecision,parseDecision,createSession}=require('./providers');
const image='data:image/png;base64,aGVsbG8=';
const initial=[{role:'user',content:[{type:'input_text',text:'Open Notepad'},{type:'input_image',image_url:image}]}];
const size={width:1366,height:768};
const action=JSON.stringify({mode:'action',actions:[{type:'click',x:100,y:50}]});
function mockResponse(data) { return {ok:true,status:200,json:async()=>data}; }
function reply(kind,text) {
  if (kind==='gemini') return {candidates:[{content:{parts:[{text}]}}]};
  if (kind==='anthropic') return {content:[{type:'text',text}]};
  if (kind==='responses') return {output:[{type:'message',content:[{type:'output_text',text}]}]};
  return {choices:[{message:{content:text}}]};
}
for (const [provider,preset] of Object.entries(presets)) {
  test(provider+' sends the appropriate request format',async()=>{
    let request;
    const fetcher=async(url,options)=>{
      request={url,options,body:JSON.parse(options.body)};
      return mockResponse(preset.kind==='native'?{id:'resp_1',status:'completed',output:[]}:reply(preset.kind,action));
    };
    const session=createSession({provider,model:preset.model||'vision-model',base:preset.base||'https://example.com/v1',key:'secret'},'instructions',fetcher);
    const result=await session.next(initial,null,size);
    assert.equal(request.options.method,'POST'); assert.equal(request.options.redirect,'error');
    if (preset.kind==='native') {
      assert.equal(request.url,'https://api.openai.com/v1/responses');
      assert.deepEqual(request.body.tools,[{type:'computer'}]);
      assert.equal(result.id,'resp_1'); return;
    }
    assert.equal(result.output[0].actions[0].x,100);
    if (preset.kind==='gemini') {
      assert.match(request.url,/generativelanguage.googleapis.com/);
      assert.equal(request.options.headers['x-goog-api-key'],'secret');
      assert.equal(request.body.contents[0].parts[1].inlineData.data,'aGVsbG8=');
    } else if (preset.kind==='anthropic') {
      assert.equal(request.options.headers['x-api-key'],'secret');
      assert.equal(request.body.messages[0].content[1].source.media_type,'image/png');
    } else if (preset.kind==='responses') {
      assert.equal(request.body.input[0].content[1].image_url,image);
    } else {
      assert.match(request.url,/\/chat\/completions$/);
      const url=request.body.messages[1].content[1].image_url;
      assert.equal(provider==='mistral'?url:url.url,image);
    }
  });
}
test('rejects invalid actions and unsafe base URLs',()=>{
  assert.throws(()=>validateDecision({mode:'action',actions:[{type:'click',x:1366,y:0}]},1366,768));
  assert.throws(()=>validateDecision({mode:'action',actions:[{type:'run_command',text:'x'}]},1366,768));
  assert.throws(()=>validateDecision({mode:'action',actions:[{type:'keypress',keys:['INVALID']}]},1366,768));
  assert.throws(()=>validateBase('http://example.com/v1'));
  assert.throws(()=>validateBase('https://user:pass@example.com/v1'));
  assert.throws(()=>validateBase('https://example.com/v1?key=x'));
  assert.equal(validateBase('http://localhost:11434/v1/'),'http://localhost:11434/v1');
  assert.throws(()=>validateModel('../bad model'));
  assert.equal(isConfigured({provider:'custom',model:'vision',base:'https://example.com/v1',key:''}),false);
  assert.equal(isConfigured({provider:'ollama',model:'vision',key:''}),true);
});
test('retries invalid JSON once and preserves task and guidance',async()=>{
  let count=0, last;
  const fetcher=async(_,opts)=>{
    last=JSON.parse(opts.body); count++;
    return mockResponse(reply('chat',count===1?'invalid':count===2?action:'{"mode":"ask","message":"Which file?"}'));
  };
  const session=createSession({provider:'openrouter',model:'vision',key:'secret'},'instructions',fetcher);
  const first=await session.next(initial,null,size);
  assert.equal(count,2);
  const second=await session.next([{type:'computer_call_output',call_id:first.id,output:{image_url:image}},
    {role:'user',content:'Use the new window'}],first.id,size);
  assert.equal(second.awaitingUser,true);
  assert.match(last.messages[1].content[0].text,/Open Notepad/);
  assert.match(last.messages[1].content[0].text,/Use the new window/);
  assert.match(last.messages[1].content[0].text,/Requested:/);
  assert.deepEqual(parseDecision('```json\n'+action+'\n```',1366,768).actions[0].button,'left');
});
test('provider errors stop the session',async()=>{
  const session=createSession({provider:'gemini',model:'vision',key:'secret'},'',async()=>({
    ok:false,status:401,json:async()=>({error:{message:'Unauthorized'}})
  }));
  await assert.rejects(session.next(initial,null,size),/Unauthorized/);
});

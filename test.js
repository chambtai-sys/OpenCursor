const test = require('node:test');
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const path = require('node:path');
const port = 43917;
const base = 'http://127.0.0.1:'+port;
test('local workspace protects its API and validates configuration', async t=>{
  const child=spawn(process.execPath,[path.join(__dirname,'server.js')],{
    env:{...process.env,PORT:String(port),OPENCURSOR_PROVIDER:'openai',OPENAI_API_KEY:''},stdio:['ignore','pipe','pipe'],windowsHide:true
  });
  t.after(()=>child.kill());
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error('Server startup timed out')),10000);
    child.stdout.on('data',()=>{clearTimeout(timer);resolve();});
    child.on('error',e=>{clearTimeout(timer);reject(e);});
    child.on('exit',code=>{clearTimeout(timer);reject(new Error('Server exited '+code));});
  });
  const html=await (await fetch(base)).text();
  const token=html.match(/name="session-token" content="([a-f0-9]+)"/)?.[1];
  assert.ok(token);
  assert.equal((await fetch(base+'/api/state')).status,403);
  const headers={'x-session-token':token,'Content-Type':'application/json'};
  let r=await fetch(base+'/api/state',{headers});
  assert.equal((await r.json()).configured,false);
  r=await fetch(base+'/api/config',{method:'POST',headers:{...headers,Origin:'https://example.com'},body:'{}'});
  assert.equal(r.status,403);
  r=await fetch(base+'/api/config',{method:'POST',headers,body:JSON.stringify({key:'test-key',model:'test-model'})});
  assert.equal(r.status,200);
  r=await fetch(base+'/api/state',{headers});
  const state=await r.json();
  assert.equal(state.configured,true); assert.equal(state.model,'test-model');
  assert.ok(!JSON.stringify(state).includes('test-key'));
  assert.equal((await fetch(base+'/style.css')).status,200);
  assert.equal((await fetch(base+'/app.js')).status,200);
});

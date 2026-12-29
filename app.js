const $ = id => document.getElementById(id);
const token = document.querySelector('meta[name="session-token"]').content;
let current = {}, version = -1, lastEvents = '', toastTimer, recognition, listening = false;
let auto = false, loaded = false, polling = false;
function providerFields(id) {
  const p=current.providers?.[id];
  if (!p) return;
  $('model').value=p.model; $('base').value=p.base || '';
  $('base-field').hidden=id!=='custom';
  $('key').value=''; $('clear-key').checked=false;
  $('key-status').textContent=p.configured
    ? 'This provider is configured for this session. Enter a key to replace it.'
    : 'Keys stay in the local server process until it closes. Local endpoints may not need a key.';
}
$('provider').addEventListener('change',()=>providerFields($('provider').value));
async function api(route, body) {
  const r = await fetch('/api/'+route, {method:body === undefined ? 'GET':'POST',
    headers:{'x-session-token':token,'Content-Type':'application/json'},
    ...(body === undefined ? {} : {body:JSON.stringify(body)})});
  const data = await r.json();
  if (!r.ok) throw new Error(data.error || 'Request failed.');
  return data;
}
function toast(message) {
  $('toast').textContent=message; $('toast').hidden=false;
  clearTimeout(toastTimer); toastTimer=setTimeout(()=>$('toast').hidden=true,4000);
}
function page(name) {
  for (const id of ['workspace','settings','guide']) $(id).hidden=id!==name;
  document.querySelectorAll('.nav').forEach(b=>b.classList.toggle('active',b.dataset.page===name));
  document.querySelector('.topbar > div').lastChild.textContent = name==='workspace' ? ' Desktop workspace' : name==='settings' ? ' Settings' : ' Quick guide';
}
document.querySelectorAll('.nav').forEach(b=>b.addEventListener('click',()=>page(b.dataset.page)));
document.querySelectorAll('[data-task]').forEach(b=>b.addEventListener('click',()=>{
  $('task').value=b.dataset.task; $('task').focus();
}));
function render(s) {
  current=s;
  const labels={idle:'Ready',starting:'Starting',running:'Working',review:'Needs review',stopping:'Stopping',
    complete:'Complete',stopped:'Stopped',paused:'Paused',error:'Error'};
  $('status').replaceChildren(Object.assign(document.createElement('i'),{}),
    document.createTextNode(' '+(labels[s.status] || s.status)));
  $('status').className='status'+(s.running?' busy':'')+(s.status==='error'?' error':'');
  $('start').hidden=false; $('start').textContent=s.running?'Send guidance ↗':'Run task ↗';
  $('stop').hidden=!s.running; $('preview').disabled=s.running;
  $('step').textContent=s.step+' '+(s.step===1?'step':'steps');
  $('review').hidden=!s.review;
  if (s.review) {
    const lines=[...s.review.actions.map(a=>'• '+a),...s.review.checks.map(a=>'Safety check: '+a)];
    $('review-content').textContent=lines.join('\n');
  }
  $('active-provider').textContent=s.providers?.[s.provider]?.label || 'the selected provider';
  if (!loaded && s.providers) {
    $('provider').replaceChildren(...Object.entries(s.providers).map(([id,p])=>{
      const o=document.createElement('option'); o.value=id; o.textContent=p.label; return o;
    }));
    $('provider').value=s.provider; providerFields(s.provider); loaded=true;
  }
  const key=JSON.stringify(s.events);
  if (key!==lastEvents) {
    lastEvents=key;
    const area=$('events'); area.replaceChildren();
    if (!s.events.length) {
      const empty=document.createElement('div'); empty.className='empty';
      const icon=document.createElement('div'); icon.className='empty-icon'; icon.textContent='⌁';
      const title=document.createElement('strong'); title.textContent='Nothing running yet';
      const p=document.createElement('p'); p.textContent='Task updates and actions will appear here.';
      empty.append(icon,title,p); area.append(empty);
    } else {
      for (const e of s.events) {
        const entry=document.createElement('div'); entry.className='entry '+e.kind;
        const title=document.createElement('b'); title.textContent=e.kind;
        const p=document.createElement('p'); p.textContent=e.message;
        entry.append(title,p); area.append(entry);
      }
      area.scrollTop=area.scrollHeight;
    }
  }
  if (s.imageVersion!==version && s.imageVersion>0) {
    version=s.imageVersion;
    api('image').then(({image})=>{
      if (!image) return;
      $('screen-image').src=image; $('screen-image').hidden=false; $('art').hidden=true;
      $('screen-label').textContent=s.running?'Latest captured screen':'Last captured screen';
      $('dimensions').textContent=s.width+' × '+s.height;
    }).catch(e=>toast(e.message));
  }
}
async function poll() {
  if (polling) return;
  polling=true;
  try { render(await api('state')); } catch { /* Server may be closing. */ }
  finally { polling=false; }
}
async function action(fn) {
  try { await fn(); await poll(); } catch(e) { toast(e.message); }
}
$('start').addEventListener('click',()=>action(async()=>{
  const task=$('task').value.trim();
  if (!task) { $('task').focus(); throw new Error('Describe a task first.'); }
  if (!current.running && !current.configured) { page('settings'); throw new Error('Configure an AI provider to run a task.'); }
  if (current.running) await api('guide',{text:task});
  else await api('start',{task,auto});
  $('task').value='';
}));
$('stop').addEventListener('click',()=>action(async()=>{ stopVoice(); await api('stop',{}); }));
$('preview').addEventListener('click',()=>action(async()=>{ await api('preview',{}); }));
$('approve').addEventListener('click',()=>action(()=>api('review',{approve:true})));
$('deny').addEventListener('click',()=>action(()=>api('review',{approve:false})));
$('save').addEventListener('click',()=>action(async()=>{
  const provider=$('provider').value;
  await api('config',{provider,key:$('key').value,model:$('model').value,
    ...(provider==='custom'?{base:$('base').value}:{}),clearKey:$('clear-key').checked});
  $('key').value=''; $('clear-key').checked=false;
  auto=$('auto').checked; toast('Settings saved for this session.');
}));
$('task').addEventListener('keydown',e=>{
  if ((e.ctrlKey||e.metaKey) && e.key==='Enter') { e.preventDefault(); $('start').click(); }
});
function stopVoice() { if (recognition && listening) recognition.stop(); }
$('mic').addEventListener('click',()=>{
  if (listening) { stopVoice(); return; }
  const Speech=window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech) { toast('Voice input is unavailable in this browser. Try Microsoft Edge.'); return; }
  recognition=new Speech(); recognition.lang=navigator.language || 'en-US';
  recognition.interimResults=false; recognition.continuous=false;
  recognition.onstart=()=>{listening=true;$('mic').textContent='■ Stop listening';};
  recognition.onresult=e=>{
    const words=Array.from(e.results).map(r=>r[0].transcript).join(' ');
    $('task').value=($('task').value+' '+words).trim(); $('task').focus();
  };
  recognition.onerror=e=>toast('Voice input: '+e.error);
  recognition.onend=()=>{listening=false;$('mic').textContent='♩ Voice input';};
  try { recognition.start(); } catch(e) { toast(e.message); }
});
const welcomeSteps=[
  ['Welcome to OpenCursor','OpenCursor helps you work across Windows apps using text or voice tasks. You can review actions and stop a task at any time.'],
  ['Choose an AI provider','In Settings, select a vision-capable model and enter its API key. Local Ollama can run without a key. Cloud usage may incur provider charges.'],
  ['Stay in control','Screenshots go to your selected provider during tasks. Keep secrets off screen and leave action review enabled while getting started.']
];
let welcomeIndex=0;
function showWelcomeStep() {
  const [title,description]=welcomeSteps[welcomeIndex];
  $('onboard-step').textContent='GETTING STARTED · '+(welcomeIndex+1)+' OF 3';
  $('onboard-title').textContent=title; $('onboard-text').textContent=description;
  $('onboard-next').textContent=welcomeIndex===2?'Open Settings':'Continue';
  document.querySelectorAll('.onboard-progress i').forEach((el,i)=>el.classList.toggle('active',i<=welcomeIndex));
}
function finishWelcome(openSettings) {
  $('onboarding').close();
  try { localStorage.setItem('opencursor-welcome-v1','done'); } catch {}
  if (openSettings) page('settings');
}
function openWelcome() {
  welcomeIndex=0; showWelcomeStep();
  if (!$('onboarding').open) $('onboarding').showModal();
}
$('onboard-next').addEventListener('click',()=>{
  if (welcomeIndex===2) finishWelcome(true);
  else { welcomeIndex++; showWelcomeStep(); }
});
$('onboard-skip').addEventListener('click',()=>finishWelcome(false));
$('onboarding').addEventListener('cancel',e=>{e.preventDefault();finishWelcome(false);});
$('restart-guide').addEventListener('click',openWelcome);
try { if (!localStorage.getItem('opencursor-welcome-v1')) openWelcome(); } catch { openWelcome(); }
poll(); setInterval(poll,1200);

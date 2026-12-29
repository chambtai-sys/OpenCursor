const {spawn} = require('node:child_process');
const readline = require('node:readline');
const path = require('node:path');
const child = spawn('powershell.exe',['-NoLogo','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass',
  '-File',path.join(__dirname,'bridge.ps1')],{windowsHide:true,stdio:['pipe','pipe','pipe']});
let stderr='';
child.stderr.on('data',d=>stderr+=d);
const lines=readline.createInterface({input:child.stdout});
const timeout=setTimeout(()=>{console.error('Bridge timed out.');child.kill();process.exitCode=1;},30000);
lines.on('line',line=>{
  try {
    const shot=JSON.parse(line.replace(/^\uFEFF/,''));
    if (shot.error || !shot.image || !shot.width || !shot.height) throw new Error(shot.error || 'Invalid screenshot');
    console.log('Desktop capture OK: '+shot.width+' × '+shot.height);
  } catch(e) { console.error(e.message);process.exitCode=1; }
  clearTimeout(timeout); child.stdin.end();
});
child.on('error',e=>{clearTimeout(timeout);console.error(e.message);process.exitCode=1;});
child.on('exit',code=>{
  clearTimeout(timeout);
  if (code || stderr) {console.error(stderr || 'Bridge exited '+code);process.exitCode=1;}
});
child.stdin.write('{"command":"screenshot"}\n');

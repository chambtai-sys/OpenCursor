const {server} = require('./server');
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const url = 'http://127.0.0.1:'+(process.env.PORT || 4317);
server.on('listening',()=>{
  const candidates = [process.env['ProgramFiles(x86)'],process.env.ProgramFiles,process.env.LOCALAPPDATA]
    .filter(Boolean).map(p=>path.join(p,'Microsoft','Edge','Application','msedge.exe'));
  const edge = candidates.find(p=>fs.existsSync(p));
  const child = edge
    ? spawn(edge,['--app='+url,'--window-size=1200,850'],{detached:true,stdio:'ignore'})
    : spawn('cmd.exe',['/c','start','',url],{detached:true,stdio:'ignore',windowsHide:true});
  child.on('error',err=>console.error('Open '+url+' in your browser. '+err.message));
  child.unref();
});
server.on('error',err=>{
  console.error('Could not start OpenCursor. '+err.message);
  process.exitCode=1;
});

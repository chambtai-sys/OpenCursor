// Build the standalone Windows x64 setup. Requires Windows, Node 20+, tar, curl and .NET Framework.
const fs=require('node:fs'), path=require('node:path'), os=require('node:os'), crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const version='24.24.0';
const checksum='97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc';
const option=name=>process.argv.find(a=>a.startsWith('--'+name+'='))?.slice(name.length+3);
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'opencursor-build-'));
const run=(exe,args)=>execFileSync(exe,args,{stdio:'inherit',windowsHide:true});
try {
  const archive=option('archive')?path.resolve(option('archive')):path.join(temp,'node.zip');
  if (!option('archive')) run('curl.exe',['--fail','--location','--silent','--show-error',
    'https://nodejs.org/dist/v'+version+'/node-v'+version+'-win-x64.zip','--output',archive]);
  const hash=crypto.createHash('sha256').update(fs.readFileSync(archive)).digest('hex');
  if (hash!==checksum) throw new Error('Node archive checksum mismatch.');
  const prefix='node-v'+version+'-win-x64';
  run('tar.exe',['-xf',archive,'-C',temp,prefix+'/node.exe',prefix+'/LICENSE']);
  const payload=path.join(temp,'payload');
  fs.mkdirSync(path.join(payload,'runtime'),{recursive:true});
  for (const file of ['app.js','bridge.ps1','Desktop.cs','index.html','launcher.js','package.json',
    'providers.js','server.js','style.css','Start OpenCursor.cmd','LICENSE','README.md'])
    fs.copyFileSync(path.join(root,file),path.join(payload,file));
  fs.copyFileSync(path.join(__dirname,'uninstall.ps1'),path.join(payload,'uninstall.ps1'));
  fs.copyFileSync(path.join(temp,prefix,'node.exe'),path.join(payload,'runtime','node.exe'));
  fs.copyFileSync(path.join(temp,prefix,'LICENSE'),path.join(payload,'runtime','LICENSE'));
  const zip=path.join(temp,'payload.zip');
  run('tar.exe',['-a','-c','-f',zip,'-C',payload,'.']);
  const out=path.resolve(option('output')||path.join(root,'dist','OpenCursor-Setup.exe'));
  fs.mkdirSync(path.dirname(out),{recursive:true});
  const csc=path.join(process.env.WINDIR||'C:\\Windows','Microsoft.NET','Framework64','v4.0.30319','csc.exe');
  run(csc,['/nologo','/target:winexe','/platform:anycpu','/optimize+','/out:'+out,
    '/reference:System.Windows.Forms.dll','/reference:System.Drawing.dll',
    '/reference:System.IO.Compression.dll','/reference:System.IO.Compression.FileSystem.dll',
    '/reference:Microsoft.CSharp.dll','/resource:'+zip+',OpenCursor.Payload.zip',
    '/resource:'+path.join(root,'LICENSE')+',OpenCursor.License',path.join(__dirname,'Setup.cs')]);
  console.log('Built '+out);
} finally {
  if (path.basename(temp).startsWith('opencursor-build-')) fs.rmSync(temp,{recursive:true,force:true});
}

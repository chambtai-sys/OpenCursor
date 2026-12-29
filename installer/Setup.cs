using System;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Diagnostics;
using System.Drawing;
using System.Windows.Forms;
using System.ComponentModel;
using System.Collections.Generic;

public class Setup : Form {
    const string Marker = "OpenCursor.Installation.1";
    readonly Color bg=Color.FromArgb(20,20,29), panel=Color.FromArgb(29,28,41),
        accent=Color.FromArgb(177,154,255), text=Color.FromArgb(241,238,252), muted=Color.FromArgb(170,168,190);
    Panel body, side;
    Label step, title, description, error;
    Button back, next, cancel;
    TextBox location;
    CheckBox accept, desktop, launch;
    int page=0;
    string destination;
    bool makeDesktop;

    [STAThread] public static void Main(string[] args) {
        if(args.Length==1 && args[0]=="--verify") {
            try {
                using(Stream stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("OpenCursor.Payload.zip"))
                using(ZipArchive zip=new ZipArchive(stream,ZipArchiveMode.Read)) {
                    HashSet<string> names=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
                    foreach(ZipArchiveEntry entry in zip.Entries) {
                        string name=entry.FullName.Replace('\\','/').TrimStart('.');
                        names.Add(name.TrimStart('/'));
                    }
                    foreach(string name in new string[]{"server.js","providers.js","runtime/node.exe",
                        "runtime/LICENSE","uninstall.ps1","Start OpenCursor.cmd"})
                        if(!names.Contains(name)) throw new Exception("Missing payload file.");
                }
                Environment.ExitCode=0;
            } catch { Environment.ExitCode=1; }
            return;
        }
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Setup());
    }
    Label LabelAt(Control parent,string value,int x,int y,int w,int h,float size,Color color,bool bold) {
        Label l=new Label(); l.Text=value; l.Location=new Point(x,y); l.Size=new Size(w,h);
        l.Font=new Font("Segoe UI",size,bold?FontStyle.Bold:FontStyle.Regular); l.ForeColor=color;
        parent.Controls.Add(l); return l;
    }
    Button ButtonAt(string value,int x,int y,int w,bool primary) {
        Button b=new Button(); b.Text=value; b.Location=new Point(x,y); b.Size=new Size(w,36);
        b.FlatStyle=FlatStyle.Flat; b.FlatAppearance.BorderColor=primary?accent:Color.FromArgb(68,63,83);
        b.BackColor=primary?accent:panel; b.ForeColor=primary?bg:text;
        b.Font=new Font("Segoe UI",10,FontStyle.Bold); Controls.Add(b); return b;
    }
    public Setup() {
        Text="OpenCursor Setup"; ClientSize=new Size(780,490); StartPosition=FormStartPosition.CenterScreen;
        FormBorderStyle=FormBorderStyle.FixedDialog; MaximizeBox=false; BackColor=bg; ForeColor=text;
        side=new Panel(); side.Location=new Point(0,0); side.Size=new Size(208,490); side.BackColor=panel; Controls.Add(side);
        Label mark=LabelAt(side,"◈",24,26,52,52,28,accent,true);
        LabelAt(side,"OpenCursor",24,86,180,34,19,text,true);
        LabelAt(side,"DESKTOP AGENT",24,121,180,22,9,muted,true);
        LabelAt(side,"Windows setup",24,438,175,25,10,muted,false);
        step=LabelAt(this,"",234,27,520,23,9,accent,true);
        title=LabelAt(this,"",232,53,520,43,22,text,true);
        description=LabelAt(this,"",234,102,515,52,11,muted,false);
        body=new Panel(); body.Location=new Point(234,160); body.Size=new Size(515,238); body.BackColor=bg; Controls.Add(body);
        error=LabelAt(this,"",234,401,510,28,9,Color.FromArgb(255,150,163),false);
        back=ButtonAt("Back",234,440,84,false); cancel=ButtonAt("Cancel",550,440,88,false);
        next=ButtonAt("Next",647,440,102,true);
        back.Click+=delegate { if(page>0 && page<3) {page--; Render();} };
        cancel.Click+=delegate { Close(); };
        next.Click+=delegate { Advance(); };
        Render();
    }
    CheckBox Check(string caption,int y,bool initial) {
        CheckBox c=new CheckBox(); c.Text=caption; c.Location=new Point(0,y); c.Size=new Size(500,28);
        c.ForeColor=text; c.Font=new Font("Segoe UI",10); c.Checked=initial; body.Controls.Add(c); return c;
    }
    void Render() {
        body.Controls.Clear(); error.Text=""; back.Visible=page>0 && page<3;
        cancel.Visible=page<3; next.Enabled=true; next.Text="Next";
        step.Text="OPEN CURSOR SETUP  /  "+(page+1)+" OF 4";
        if(page==0) {
            title.Text="Welcome to OpenCursor";
            description.Text="Set up your Windows desktop agent in a few simple steps.";
            LabelAt(body,"Your workspace",0,8,500,30,14,text,true);
            LabelAt(body,"Connect an AI provider, give tasks by text or voice, and review desktop actions.",0,45,495,57,11,muted,false);
            LabelAt(body,"Free and open source  •  Per-user installation  •  No administrator required",0,120,500,46,10,accent,false);
        } else if(page==1) {
            title.Text="License agreement";
            description.Text="OpenCursor is distributed under the MIT License.";
            TextBox license=new TextBox(); license.Multiline=true; license.ReadOnly=true; license.ScrollBars=ScrollBars.Vertical;
            license.BackColor=panel; license.ForeColor=text; license.Location=new Point(0,0); license.Size=new Size(510,175);
            using(Stream s=Assembly.GetExecutingAssembly().GetManifestResourceStream("OpenCursor.License"))
            using(StreamReader reader=new StreamReader(s)) license.Text=reader.ReadToEnd();
            body.Controls.Add(license);
            accept=Check("I accept the MIT License",186,false);
            next.Enabled=false; accept.CheckedChanged+=delegate {next.Enabled=accept.Checked;};
        } else if(page==2) {
            title.Text="Installation options";
            description.Text="Choose where to install OpenCursor for this Windows account.";
            LabelAt(body,"Destination folder",0,0,500,25,10,text,true);
            location=new TextBox(); location.Location=new Point(0,30); location.Size=new Size(402,28);
            location.BackColor=panel; location.ForeColor=text; location.Font=new Font("Segoe UI",10);
            location.Text=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","OpenCursor");
            body.Controls.Add(location);
            Button browse=new Button(); browse.Text="Browse"; browse.Location=new Point(410,28); browse.Size=new Size(100,30);
            body.Controls.Add(browse);
            browse.Click+=delegate { using(FolderBrowserDialog d=new FolderBrowserDialog()) {
                d.Description="Select an empty OpenCursor installation folder";
                if(d.ShowDialog(this)==DialogResult.OK) location.Text=d.SelectedPath;
            }};
            desktop=Check("Create a desktop shortcut",79,true);
            LabelAt(body,"A Start menu shortcut will also be created.",0,121,500,32,10,muted,false);
            next.Text="Install";
        } else {
            title.Text="Installation complete";
            description.Text="OpenCursor is ready to use.";
            LabelAt(body,"Next, choose your AI provider in Settings.",0,10,500,45,14,text,true);
            launch=Check("Launch OpenCursor now",70,true);
            next.Text="Finish";
        }
    }
    void Advance() {
        if(page<2) {page++; Render(); return;}
        if(page==2) {
            try {
                string raw=location.Text.Trim();
                if(!Path.IsPathRooted(raw)) throw new Exception("Choose an absolute folder path.");
                destination=Path.GetFullPath(raw).TrimEnd(Path.DirectorySeparatorChar);
                if(destination.Length<4 || destination==Path.GetPathRoot(destination).TrimEnd(Path.DirectorySeparatorChar))
                    throw new Exception("Choose a folder below the drive root.");
                if(File.Exists(destination) || (Directory.Exists(destination) && Directory.GetFileSystemEntries(destination).Length>0))
                    throw new Exception("Choose an empty folder. Existing files will not be overwritten.");
                makeDesktop=desktop.Checked;
            } catch(Exception e) {error.Text=e.Message; return;}
            InstallAsync(); return;
        }
        if(page==3) {
            if(launch.Checked) {
                try { Process.Start(new ProcessStartInfo(Path.Combine(destination,"Start OpenCursor.cmd")) {UseShellExecute=true}); }
                catch(Exception e) {MessageBox.Show(this,e.Message,"Launch OpenCursor");}
            }
            Close();
        }
    }
    void InstallAsync() {
        next.Enabled=false; back.Enabled=false; cancel.Enabled=false;
        title.Text="Installing OpenCursor"; description.Text="Extracting application files and creating shortcuts.";
        body.Controls.Clear(); ProgressBar progress=new ProgressBar(); progress.Style=ProgressBarStyle.Marquee;
        progress.Location=new Point(0,30); progress.Size=new Size(510,18); body.Controls.Add(progress);
        FormClosingEventHandler block=delegate(object sender,FormClosingEventArgs e) {e.Cancel=true;};
        FormClosing+=block;
        BackgroundWorker worker=new BackgroundWorker();
        worker.DoWork+=delegate(object sender,DoWorkEventArgs e) { InstallFiles(); };
        worker.RunWorkerCompleted+=delegate(object sender,RunWorkerCompletedEventArgs e) {
            FormClosing-=block;
            if(e.Error!=null) {
                page=2; Render(); error.Text=e.Error.Message; cancel.Enabled=true; back.Enabled=true;
            } else {page=3; Render(); cancel.Enabled=true; back.Enabled=true;}
        };
        worker.RunWorkerAsync();
    }
    void InstallFiles() {
        string parent=Path.GetDirectoryName(destination);
        Directory.CreateDirectory(parent);
        string stage=Path.Combine(parent,".opencursor-setup-"+Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(stage);
        List<string> files=new List<string>();
        try {
            using(Stream stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("OpenCursor.Payload.zip"))
            using(ZipArchive zip=new ZipArchive(stream,ZipArchiveMode.Read)) {
                foreach(ZipArchiveEntry entry in zip.Entries) {
                    if(entry.FullName.EndsWith("/")) continue;
                    string target=Path.GetFullPath(Path.Combine(stage,entry.FullName.Replace('/',Path.DirectorySeparatorChar)));
                    if(!target.StartsWith(stage+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))
                        throw new Exception("Invalid installer payload.");
                    Directory.CreateDirectory(Path.GetDirectoryName(target));
                    using(Stream input=entry.Open()) using(FileStream output=File.Create(target)) input.CopyTo(output);
                    files.Add(target.Substring(stage.Length+1));
                }
            }
            File.WriteAllText(Path.Combine(stage,".opencursor-install"),Marker);
            File.WriteAllLines(Path.Combine(stage,"install-manifest.txt"),files.ToArray());
            if(Directory.Exists(destination)) Directory.Delete(destination,false);
            Directory.Move(stage,destination);
        } catch {
            if(Directory.Exists(stage)) Directory.Delete(stage,true);
            throw;
        }
        try {
            string start=Path.Combine(destination,"Start OpenCursor.cmd");
            string menu=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs),"OpenCursor");
            Directory.CreateDirectory(menu);
            Shortcut(Path.Combine(menu,"OpenCursor.lnk"),start,"",destination);
            string powershell=Path.Combine(Environment.SystemDirectory,@"WindowsPowerShell\v1.0\powershell.exe");
            Shortcut(Path.Combine(menu,"Uninstall OpenCursor.lnk"),powershell,
                "-NoProfile -ExecutionPolicy Bypass -File \""+Path.Combine(destination,"uninstall.ps1")+"\"",destination);
            if(makeDesktop) Shortcut(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory),
                "OpenCursor.lnk"),start,"",destination);
        } catch(Exception e) {
            MessageBox.Show("Files were installed, but a shortcut could not be created. Open Start OpenCursor.cmd from the installation folder.\n"+e.Message,
                "Shortcut warning",MessageBoxButtons.OK,MessageBoxIcon.Warning);
        }
    }
    static void Shortcut(string file,string target,string args,string working) {
        Type type=Type.GetTypeFromProgID("WScript.Shell");
        dynamic shell=Activator.CreateInstance(type);
        dynamic link=shell.CreateShortcut(file);
        link.TargetPath=target; link.Arguments=args; link.WorkingDirectory=working; link.Save();
        System.Runtime.InteropServices.Marshal.FinalReleaseComObject(link);
        System.Runtime.InteropServices.Marshal.FinalReleaseComObject(shell);
    }
}

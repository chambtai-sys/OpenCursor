using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;
using System.IO;

public static class Desktop {
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
    [DllImport("user32.dll")] static extern void mouse_event(uint flags, uint dx, uint dy, int data, UIntPtr extra);
    [DllImport("user32.dll")] static extern void keybd_event(byte key, byte scan, uint flags, UIntPtr extra);
    [DllImport("user32.dll")] static extern short GetAsyncKeyState(int key);
    [StructLayout(LayoutKind.Sequential)] struct INPUT { public uint type; public UNION data; }
    [StructLayout(LayoutKind.Explicit)] struct UNION {
        [FieldOffset(0)] public MOUSEINPUT mouse;
        [FieldOffset(0)] public KEYBDINPUT key;
    }
    [StructLayout(LayoutKind.Sequential)] struct MOUSEINPUT {
        public int dx, dy; public uint mouseData, flags, time; public UIntPtr extra;
    }
    [StructLayout(LayoutKind.Sequential)] struct KEYBDINPUT {
        public ushort vk, scan; public uint flags, time; public UIntPtr extra;
    }
    [DllImport("user32.dll", SetLastError=true)] static extern uint SendInput(uint count, INPUT[] inputs, int size);
    public static void Init() { SetProcessDPIAware(); }
    public static int Width { get { return Screen.PrimaryScreen.Bounds.Width; } }
    public static int Height { get { return Screen.PrimaryScreen.Bounds.Height; } }
    public static void Check() {
        if ((GetAsyncKeyState(27) & 0x8000) != 0) throw new Exception("Stopped with Escape.");
    }
    public static string Screenshot() {
        int w=Width, h=Height;
        double scale=Math.Min(1.0, Math.Min(1600.0/w, 1000.0/h));
        using (var full=new Bitmap(w,h)) {
            using (var g=Graphics.FromImage(full)) g.CopyFromScreen(0,0,0,0,new Size(w,h));
            using (var small=new Bitmap(full,new Size((int)(w*scale),(int)(h*scale))))
            using (var stream=new MemoryStream()) {
                small.Save(stream,ImageFormat.Png);
                return Convert.ToBase64String(stream.ToArray());
            }
        }
    }
    public static void Move(int x,int y) {
        Check();
        SetCursorPos(Math.Max(0,Math.Min(Width-1,x)),Math.Max(0,Math.Min(Height-1,y)));
    }
    public static void Button(string button,bool down) {
        uint f=button=="right" ? (down?8u:16u) : button=="middle" ? (down?32u:64u) : (down?2u:4u);
        mouse_event(f,0,0,0,UIntPtr.Zero);
    }
    public static void Wheel(int delta,bool horizontal) {
        mouse_event(horizontal?0x1000u:0x800u,0,0,delta,UIntPtr.Zero);
    }
    public static void Key(int key,bool down) { keybd_event((byte)key,0,down?0u:2u,UIntPtr.Zero); }
    public static void TypeText(string text) {
        for (int i=0;i<text.Length;i++) {
            char c=text[i];
            Check();
            if (c=='\r' || c=='\n' || c=='\t') {
                if (c=='\r' && i+1<text.Length && text[i+1]=='\n') i++;
                int key=c=='\t'?9:13;
                Key(key,true); Key(key,false);
                continue;
            }
            var inputs=new INPUT[2];
            inputs[0].type=1; inputs[0].data.key.scan=c; inputs[0].data.key.flags=4;
            inputs[1].type=1; inputs[1].data.key.scan=c; inputs[1].data.key.flags=6;
            if (SendInput(2,inputs,Marshal.SizeOf(typeof(INPUT)))!=2) throw new Exception("Keyboard input failed.");
        }
    }
    public static void Delay(int ms) {
        for(int i=0;i<ms;i+=25) { Check(); Thread.Sleep(Math.Min(25,ms-i)); }
    }
}

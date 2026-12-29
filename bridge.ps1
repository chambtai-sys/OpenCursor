$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = New-Object System.Text.UTF8Encoding($false)
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -Path (Join-Path $PSScriptRoot 'Desktop.cs') -ReferencedAssemblies System.Windows.Forms,System.Drawing
[Desktop]::Init()
$keys = @{
    CTRL=17; CONTROL=17; ALT=18; SHIFT=16; META=91; SUPER=91; WIN=91
    ENTER=13; RETURN=13; TAB=9; ESC=27; ESCAPE=27; BACKSPACE=8; DELETE=46
    INSERT=45; HOME=36; END=35; PAGEUP=33; PAGEDOWN=34
    UP=38; DOWN=40; LEFT=37; RIGHT=39; SPACE=32
}
for ($i=1; $i -le 12; $i++) { $keys["F$i"] = 111+$i }
function Get-DesktopKey([string]$name) {
    $n = $name.ToUpperInvariant().Replace('ARROW','')
    if ($keys.ContainsKey($n)) { return [int]$keys[$n] }
    if ($n.Length -eq 1 -and $n -match '^[A-Z0-9]$') { return [int][char]$n }
    throw "Unsupported key: $name"
}
function Move-DesktopCursor($x, $y) {
    [Desktop]::Move([int]([double]$x / $script:scale),[int]([double]$y / $script:scale))
}
while ($null -ne ($line = [Console]::ReadLine())) {
    try {
        $req = ConvertFrom-Json $line
        $w = [Desktop]::Width
        $h = [Desktop]::Height
        $script:scale = [Math]::Min(1.0,[Math]::Min(1600.0/$w,1000.0/$h))
        if ($req.command -eq 'screenshot') {
            $result = @{ image = [Desktop]::Screenshot(); width = [int][Math]::Floor($w*$scale); height = [int][Math]::Floor($h*$scale) }
        } elseif ($req.command -eq 'actions') {
            foreach ($a in $req.actions) {
                [Desktop]::Check()
                switch ($a.type) {
                    'screenshot' { }
                    'move' { Move-DesktopCursor $a.x $a.y }
                    'click' {
                        Move-DesktopCursor $a.x $a.y
                        $b = if ($a.button) { $a.button } else { 'left' }
                        if ($b -notin @('left','right','middle')) { throw 'Unsupported mouse button' }
                        [Desktop]::Button($b,$true)
                        try { [Desktop]::Delay(60) } finally { [Desktop]::Button($b,$false) }
                    }
                    'double_click' {
                        Move-DesktopCursor $a.x $a.y
                        for ($j=0;$j -lt 2;$j++) {
                            [Desktop]::Button('left',$true)
                            try { [Desktop]::Delay(45) } finally { [Desktop]::Button('left',$false) }
                            [Desktop]::Delay(70)
                        }
                    }
                    'drag' {
                        if (!$a.path -or $a.path.Count -lt 2) { throw 'Drag needs a path' }
                        Move-DesktopCursor $a.path[0].x $a.path[0].y
                        [Desktop]::Button('left',$true)
                        try {
                            foreach ($p in $a.path) { Move-DesktopCursor $p.x $p.y; [Desktop]::Delay(25) }
                        } finally { [Desktop]::Button('left',$false) }
                    }
                    'scroll' {
                        Move-DesktopCursor $a.x $a.y
                        if ($a.scroll_y) {
                            $delta = [int][Math]::Max(1,[Math]::Round([Math]::Abs([double]$a.scroll_y)/100)) * 120
                            if ($a.scroll_y -gt 0) { $delta = -$delta }
                            [Desktop]::Wheel($delta,$false)
                        }
                        if ($a.scroll_x) {
                            $delta = [int][Math]::Max(1,[Math]::Round([Math]::Abs([double]$a.scroll_x)/100)) * 120
                            if ($a.scroll_x -lt 0) { $delta = -$delta }
                            [Desktop]::Wheel($delta,$true)
                        }
                    }
                    'keypress' {
                        $codes = @($a.keys | ForEach-Object { Get-DesktopKey $_ })
                        $pressed = @()
                        try {
                            foreach ($k in $codes) { [Desktop]::Key($k,$true); $pressed += $k }
                            [Desktop]::Delay(60)
                        } finally {
                            [array]::Reverse($pressed)
                            foreach ($k in $pressed) { [Desktop]::Key($k,$false) }
                        }
                    }
                    'type' { [Desktop]::TypeText([string]$a.text) }
                    'wait' { [Desktop]::Delay(1000) }
                    default { throw "Unsupported action: $($a.type)" }
                }
                [Desktop]::Delay(100)
            }
            $result = @{ ok = $true }
        } else { throw 'Unknown command' }
        [Console]::WriteLine((ConvertTo-Json -InputObject $result -Depth 12 -Compress))
    } catch {
        [Console]::WriteLine((ConvertTo-Json -InputObject @{ error = $_.Exception.Message } -Compress))
    }
}

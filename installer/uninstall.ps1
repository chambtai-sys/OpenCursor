$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
$root = [IO.Path]::GetFullPath($PSScriptRoot).TrimEnd('\')
$marker = Join-Path $root '.opencursor-install'
$manifest = Join-Path $root 'install-manifest.txt'
try {
    if (!(Test-Path -LiteralPath $marker) -or !(Test-Path -LiteralPath $manifest) -or
        (Get-Content -LiteralPath $marker -Raw) -ne 'OpenCursor.Installation.1') {
        throw 'This folder is not a registered OpenCursor installation.'
    }
    $answer = [Windows.Forms.MessageBox]::Show(
        'Close OpenCursor before uninstalling. Remove the installed application files? Other files in the folder will be kept.',
        'Uninstall OpenCursor', 'YesNo', 'Question')
    if ($answer -ne [Windows.Forms.DialogResult]::Yes) { exit }
    $files = @(Get-Content -LiteralPath $manifest)
    $targets = @()
    foreach ($file in $files) {
        $target = [IO.Path]::GetFullPath((Join-Path $root $file))
        if (!$target.StartsWith($root + '\', [StringComparison]::OrdinalIgnoreCase)) {
            throw 'Invalid installation manifest.'
        }
        $targets += $target
    }
    foreach ($target in $targets) {
        if ((Test-Path -LiteralPath $target -PathType Leaf) -and $target -ne $PSCommandPath) {
            $stream = [IO.File]::Open($target, 'Open', 'ReadWrite', 'None')
            $stream.Dispose()
        }
    }
    # Keep the uninstaller and manifest until the application files are removed.
    foreach ($target in ($targets | Where-Object { $_ -ne $PSCommandPath })) {
        if (Test-Path -LiteralPath $target -PathType Leaf) { Remove-Item -LiteralPath $target -Force }
    }
    $shell = New-Object -ComObject WScript.Shell
    $menu = Join-Path ([Environment]::GetFolderPath('Programs')) 'OpenCursor'
    $links = @((Join-Path $menu 'OpenCursor.lnk'), (Join-Path $menu 'Uninstall OpenCursor.lnk'),
        (Join-Path ([Environment]::GetFolderPath('DesktopDirectory')) 'OpenCursor.lnk'))
    foreach ($link in $links) {
        if (Test-Path -LiteralPath $link) {
            $shortcut = $shell.CreateShortcut($link)
            if ($shortcut.TargetPath -eq (Join-Path $root 'Start OpenCursor.cmd') -or
                $shortcut.Arguments.Contains($PSCommandPath)) {
                Remove-Item -LiteralPath $link -Force
            }
        }
    }
    if ((Test-Path -LiteralPath $menu) -and @(Get-ChildItem -LiteralPath $menu -Force).Count -eq 0) {
        Remove-Item -LiteralPath $menu
    }
    Remove-Item -LiteralPath $manifest -Force
    Remove-Item -LiteralPath $marker -Force
    Remove-Item -LiteralPath $PSCommandPath -Force
    $runtime = Join-Path $root 'runtime'
    if ((Test-Path -LiteralPath $runtime) -and @(Get-ChildItem -LiteralPath $runtime -Force).Count -eq 0) {
        Remove-Item -LiteralPath $runtime
    }
    if (@(Get-ChildItem -LiteralPath $root -Force).Count -eq 0) { Remove-Item -LiteralPath $root }
    [Windows.Forms.MessageBox]::Show('OpenCursor was uninstalled.', 'OpenCursor') | Out-Null
} catch {
    [Windows.Forms.MessageBox]::Show($_.Exception.Message + '`nClose OpenCursor and try again.',
        'Uninstall could not finish', 'OK', 'Warning') | Out-Null
}

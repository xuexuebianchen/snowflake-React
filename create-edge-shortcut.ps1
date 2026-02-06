$DesktopPath = [System.Environment]::GetFolderPath('Desktop')
$ShortcutPath = Join-Path $DesktopPath "Snowflake-Order-System.lnk"

# 查找 Edge 浏览器路径
$EdgePaths = @(
    "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    "C:\Program Files\Microsoft\Edge\Application\msedge.exe"
)

$EdgePath = $null
foreach ($path in $EdgePaths) {
    if (Test-Path $path) {
        $EdgePath = $path
        break
    }
}

if ($EdgePath -eq $null) {
    Write-Host "Error: Microsoft Edge not found!" -ForegroundColor Red
    exit 1
}

# 创建快捷方式
$WshShell = New-Object -ComObject WScript.Shell
$Shortcut = $WshShell.CreateShortcut($ShortcutPath)
$Shortcut.TargetPath = $EdgePath
$Shortcut.Arguments = "--app=https://snowflake-react.vercel.app/"
$Shortcut.WorkingDirectory = ""
$Shortcut.IconLocation = $EdgePath + ",0"
$Shortcut.Description = "Snowflake Order System - Edge App"
$Shortcut.Save()

Write-Host "Edge desktop shortcut created successfully!"
Write-Host "Location: $ShortcutPath"
Write-Host "Browser: Microsoft Edge"



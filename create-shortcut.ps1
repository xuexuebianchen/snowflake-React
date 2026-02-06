$DesktopPath = [System.Environment]::GetFolderPath('Desktop')
$ShortcutPath = Join-Path $DesktopPath "Snowflake-Order-System.url"

$UrlContent = @"
[InternetShortcut]
URL=https://snowflake-react.vercel.app/
IconIndex=0
"@

Set-Content -Path $ShortcutPath -Value $UrlContent -Encoding ASCII

Write-Host "Desktop shortcut created successfully!"
Write-Host "Location: $ShortcutPath"


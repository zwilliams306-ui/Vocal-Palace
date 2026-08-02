function Enter-CryptShell {
<#
.SYNOPSIS
    Start the interactive Vocal-Palace encryption shell.
.DESCRIPTION
    A small REPL over the module's cmdlets. Type 'help' inside the shell for the
    command list. The passphrase is requested per operation and is never written
    to disk, history, or the screen.
.EXAMPLE
    Enter-CryptShell
#>
    [CmdletBinding()]
    param()

    $banner = @'
  __      __              _   ___     _
  \ \    / /             | | | _ \___| |__ _ __ ___
   \ \  / /__  ___ __ _  | | |  _/ _ \ / _` / _/ -_)
    \ \/ / _ \/ __/ _` | | | |_| \___/_\__,_\__\___|
     \  / (_) \__ \ (_| | | |
      \/ \___/|___/\__,_| |_|   Encryption Shell
'@
    Write-Host $banner -ForegroundColor Cyan
    Write-Host "  AES-256-GCM * PBKDF2-SHA256 * authenticated STREAM" -ForegroundColor DarkGray
    Write-Host "  Type 'help' for commands, 'exit' to quit.`n" -ForegroundColor DarkGray

    $commands = @'
Commands:
  encrypt <path> [dest]     Encrypt a file (prompts for passphrase)
  decrypt <path> [dest]     Decrypt a .vpcrypt file
  enctext                   Encrypt a typed string -> Base64 blob
  dectext                   Decrypt a Base64 blob -> string
  genpass [n]               Generate a random passphrase (default 24 chars)
  genwords [n]              Generate a word-list passphrase (default 6 words)
  help                      Show this help
  exit | quit               Leave the shell
'@

    while ($true) {
        $line = Read-Host 'vpcrypt>'
        if ([string]::IsNullOrWhiteSpace($line)) { continue }
        $parts = $line.Trim() -split '\s+'
        $cmd   = $parts[0].ToLowerInvariant()
        [string[]]$rest = @($parts | Select-Object -Skip 1)

        try {
            switch ($cmd) {
                { $_ -in 'exit', 'quit' } { Write-Host 'Goodbye.' -ForegroundColor Cyan; return }
                'help' { Write-Host $commands -ForegroundColor Gray }

                'encrypt' {
                    if ($rest.Count -lt 1) { Write-Host 'usage: encrypt <path> [dest]' -ForegroundColor Yellow; break }
                    $dest = if ($rest.Count -gt 1) { $rest[1] } else { $null }
                    $r = Protect-VpFile -Path $rest[0] -Destination $dest
                    if ($r) { Write-Host "OK  -> $($r.FullName)" -ForegroundColor Green }
                }
                'decrypt' {
                    if ($rest.Count -lt 1) { Write-Host 'usage: decrypt <path> [dest]' -ForegroundColor Yellow; break }
                    $dest = if ($rest.Count -gt 1) { $rest[1] } else { $null }
                    $r = Unprotect-VpFile -Path $rest[0] -Destination $dest
                    if ($r) { Write-Host "OK  -> $($r.FullName)" -ForegroundColor Green }
                }
                'enctext' {
                    $text = Read-Host 'text to encrypt'
                    $blob = Protect-VpText -Text $text
                    Write-Host "`n$blob`n" -ForegroundColor Green
                }
                'dectext' {
                    $blob = Read-Host 'base64 blob'
                    $text = Unprotect-VpText -CipherText $blob
                    Write-Host "`n$text`n" -ForegroundColor Green
                }
                'genpass' {
                    $n = if ($rest) { [int]$rest[0] } else { 24 }
                    Write-Host (New-VpPassphrase -Length $n) -ForegroundColor Green
                }
                'genwords' {
                    $n = if ($rest) { [int]$rest[0] } else { 6 }
                    Write-Host (New-VpPassphrase -Words $n) -ForegroundColor Green
                }
                default { Write-Host "Unknown command '$cmd'. Type 'help'." -ForegroundColor Yellow }
            }
        }
        catch {
            Write-Host "Error: $($_.Exception.Message)" -ForegroundColor Red
        }
    }
}


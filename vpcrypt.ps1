<#
.SYNOPSIS
    Launch the Vocal-Palace Encryption Shell.
.DESCRIPTION
    Convenience entry point: imports the module and starts the interactive shell.
    Double-click friendly on Windows, or run:  pwsh -File .\vpcrypt.ps1
.EXAMPLE
    pwsh -File .\vpcrypt.ps1
#>
[CmdletBinding()]
param()

if ($PSVersionTable.PSVersion.Major -lt 7) {
    Write-Error "Vocal-Palace requires PowerShell 7.2+ (AES-GCM / PBKDF2 APIs). Install from https://aka.ms/powershell"
    return
}

Import-Module (Join-Path $PSScriptRoot 'src' 'VocalPalace.Crypto.psd1') -Force
Enter-CryptShell

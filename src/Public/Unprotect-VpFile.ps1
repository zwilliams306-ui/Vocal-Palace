function Unprotect-VpFile {
<#
.SYNOPSIS
    Decrypt a .vpcrypt file produced by Protect-VpFile.
.DESCRIPTION
    Verifies the authentication tag on every chunk; a wrong passphrase or any
    tampering causes the operation to fail loudly instead of returning garbage.
.PARAMETER Path
    Encrypted file to decrypt.
.PARAMETER Destination
    Output path. Defaults to Path with a trailing ".vpcrypt" removed.
.PARAMETER Passphrase
    Passphrase as a SecureString. If omitted you are prompted (no echo).
.PARAMETER RemoveEncrypted
    Delete the ciphertext after a successful decryption.
.EXAMPLE
    Unprotect-VpFile -Path .\secrets.txt.vpcrypt
#>
    [CmdletBinding(SupportsShouldProcess, ConfirmImpact = 'Medium')]
    param(
        [Parameter(Mandatory, Position = 0)][string]$Path,
        [Parameter(Position = 1)][string]$Destination,
        [securestring]$Passphrase,
        [switch]$RemoveEncrypted
    )

    $src = Resolve-Path -LiteralPath $Path -ErrorAction Stop
    if (-not $Destination) {
        $Destination = if ($src.Path -like '*.vpcrypt') { $src.Path.Substring(0, $src.Path.Length - 8) }
                       else { "$($src.Path).decrypted" }
    }
    if (Test-Path -LiteralPath $Destination) {
        if (-not $PSCmdlet.ShouldProcess($Destination, 'Overwrite existing file')) { return }
    }
    if (-not $Passphrase) {
        $Passphrase = Read-Host -AsSecureString -Prompt 'Enter passphrase'
    }
    if (-not $PSCmdlet.ShouldProcess($src.Path, 'Decrypt file')) { return }

    $pwBytes = ConvertFrom-VpSecureString -Secure $Passphrase
    $in = $null; $out = $null
    $ok = $false
    try {
        $in  = [System.IO.File]::Open($src.Path, 'Open', 'Read', 'Read')
        $out = [System.IO.File]::Open($Destination, 'Create', 'Write')
        Unprotect-VpStream -InStream $in -OutStream $out -PasswordBytes $pwBytes
        $ok = $true
    }
    finally {
        if ($in)  { $in.Dispose() }
        if ($out) { $out.Dispose() }
        [System.Array]::Clear($pwBytes, 0, $pwBytes.Length)
        # Never leave a partial/garbage plaintext behind on failure.
        if (-not $ok -and (Test-Path -LiteralPath $Destination)) {
            Remove-Item -LiteralPath $Destination -Force -ErrorAction SilentlyContinue
        }
    }

    if ($RemoveEncrypted) { Remove-Item -LiteralPath $src.Path -Force }
    Write-Verbose "Decrypted -> $Destination"
    Get-Item -LiteralPath $Destination
}

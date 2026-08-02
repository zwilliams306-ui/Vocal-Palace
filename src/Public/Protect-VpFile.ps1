function Protect-VpFile {
<#
.SYNOPSIS
    Encrypt a file with AES-256-GCM using a passphrase.
.DESCRIPTION
    Reads Path, streams it through the STREAM authenticated-encryption engine,
    and writes the ciphertext to Destination (default: <Path>.vpcrypt). The
    passphrase is never stored; a random salt and nonce prefix are embedded in
    the file header so every encryption is unique.
.PARAMETER Path
    File to encrypt.
.PARAMETER Destination
    Output path. Defaults to "<Path>.vpcrypt".
.PARAMETER Passphrase
    Passphrase as a SecureString. If omitted you are prompted (no echo).
.PARAMETER Iterations
    PBKDF2 iteration count. Default 600000.
.PARAMETER RemoveOriginal
    Delete the plaintext source after a successful encryption.
.EXAMPLE
    Protect-VpFile -Path .\secrets.txt
#>
    [CmdletBinding(SupportsShouldProcess, ConfirmImpact = 'Medium')]
    param(
        [Parameter(Mandatory, Position = 0)][string]$Path,
        [Parameter(Position = 1)][string]$Destination,
        [securestring]$Passphrase,
        [int]$Iterations = 600000,
        [switch]$RemoveOriginal
    )

    $src = Resolve-Path -LiteralPath $Path -ErrorAction Stop
    if (-not $Destination) { $Destination = "$($src.Path).vpcrypt" }
    if (Test-Path -LiteralPath $Destination) {
        if (-not $PSCmdlet.ShouldProcess($Destination, 'Overwrite existing file')) { return }
    }
    if (-not $Passphrase) {
        $Passphrase = Read-Host -AsSecureString -Prompt 'Enter passphrase'
        $confirm    = Read-Host -AsSecureString -Prompt 'Confirm passphrase'
        if ((ConvertFrom-SecureString $Passphrase) -ne (ConvertFrom-SecureString $confirm)) {
            throw 'Passphrases do not match.'
        }
    }
    if (-not $PSCmdlet.ShouldProcess($src.Path, 'Encrypt file')) { return }

    $pwBytes = ConvertFrom-VpSecureString -Secure $Passphrase
    $in = $null; $out = $null
    try {
        $in  = [System.IO.File]::Open($src.Path, 'Open', 'Read', 'Read')
        $out = [System.IO.File]::Open($Destination, 'Create', 'Write')
        Protect-VpStream -InStream $in -OutStream $out -PasswordBytes $pwBytes -Iterations $Iterations
    }
    finally {
        if ($in)  { $in.Dispose() }
        if ($out) { $out.Dispose() }
        [System.Array]::Clear($pwBytes, 0, $pwBytes.Length)
    }

    if ($RemoveOriginal) { Remove-Item -LiteralPath $src.Path -Force }
    Write-Verbose "Encrypted -> $Destination"
    Get-Item -LiteralPath $Destination
}

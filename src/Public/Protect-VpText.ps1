function Protect-VpText {
<#
.SYNOPSIS
    Encrypt a string and return a portable Base64 blob.
.DESCRIPTION
    Uses the same AES-256-GCM STREAM engine as Protect-VpFile but keeps
    everything in memory, emitting a single Base64 string suitable for pasting
    into a note, chat, or config value.
.PARAMETER Text
    Plaintext to encrypt. Also accepts pipeline input.
.PARAMETER Passphrase
    Passphrase as a SecureString. If omitted you are prompted.
.PARAMETER Iterations
    PBKDF2 iteration count. Default 600000.
.EXAMPLE
    'hunter2' | Protect-VpText
#>
    [CmdletBinding()]
    [OutputType([string])]
    param(
        [Parameter(Mandatory, Position = 0, ValueFromPipeline)][AllowEmptyString()][string]$Text,
        [securestring]$Passphrase,
        [int]$Iterations = 600000
    )
    process {
        if (-not $Passphrase) {
            $Passphrase = Read-Host -AsSecureString -Prompt 'Enter passphrase'
            $confirm    = Read-Host -AsSecureString -Prompt 'Confirm passphrase'
            if ((ConvertFrom-SecureString $Passphrase) -ne (ConvertFrom-SecureString $confirm)) {
                throw 'Passphrases do not match.'
            }
        }
        $pwBytes = ConvertFrom-VpSecureString -Secure $Passphrase
        $in = $null; $out = $null
        try {
            $in  = [System.IO.MemoryStream]::new([System.Text.Encoding]::UTF8.GetBytes($Text))
            $out = [System.IO.MemoryStream]::new()
            Protect-VpStream -InStream $in -OutStream $out -PasswordBytes $pwBytes -Iterations $Iterations
            return [Convert]::ToBase64String($out.ToArray())
        }
        finally {
            if ($in)  { $in.Dispose() }
            if ($out) { $out.Dispose() }
            [System.Array]::Clear($pwBytes, 0, $pwBytes.Length)
        }
    }
}

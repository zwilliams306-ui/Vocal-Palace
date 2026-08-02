function Unprotect-VpText {
<#
.SYNOPSIS
    Decrypt a Base64 blob produced by Protect-VpText back into a string.
.PARAMETER CipherText
    Base64 blob to decrypt. Also accepts pipeline input.
.PARAMETER Passphrase
    Passphrase as a SecureString. If omitted you are prompted.
.EXAMPLE
    $blob | Unprotect-VpText
#>
    [CmdletBinding()]
    [OutputType([string])]
    param(
        [Parameter(Mandatory, Position = 0, ValueFromPipeline)][string]$CipherText,
        [securestring]$Passphrase
    )
    process {
        if (-not $Passphrase) {
            $Passphrase = Read-Host -AsSecureString -Prompt 'Enter passphrase'
        }
        $pwBytes = ConvertFrom-VpSecureString -Secure $Passphrase
        $in = $null; $out = $null
        try {
            $bytes = [Convert]::FromBase64String($CipherText.Trim())
            $in  = [System.IO.MemoryStream]::new($bytes)
            $out = [System.IO.MemoryStream]::new()
            Unprotect-VpStream -InStream $in -OutStream $out -PasswordBytes $pwBytes
            return [System.Text.Encoding]::UTF8.GetString($out.ToArray())
        }
        finally {
            if ($in)  { $in.Dispose() }
            if ($out) { $out.Dispose() }
            [System.Array]::Clear($pwBytes, 0, $pwBytes.Length)
        }
    }
}

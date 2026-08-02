# =============================================================================
#  VocalPalace.Crypto  --  module loader
# =============================================================================
Set-StrictMode -Version Latest

# Small, allocation-light big-endian helper compiled once per session.
if (-not ('VpEndian' -as [type])) {
    Add-Type -TypeDefinition @'
using System;
public static class VpEndian {
    public static byte[] UInt32BE(int value) {
        uint v = (uint)value;
        return new byte[] {
            (byte)(v >> 24), (byte)(v >> 16), (byte)(v >> 8), (byte)v
        };
    }
    public static uint ReadUInt32BE(byte[] b) {
        return ((uint)b[0] << 24) | ((uint)b[1] << 16) | ((uint)b[2] << 8) | (uint)b[3];
    }
}
'@
}

# Load private engine then public surface.
. "$PSScriptRoot/Private/CryptoCore.ps1"
Get-ChildItem -Path "$PSScriptRoot/Public" -Filter '*.ps1' | ForEach-Object { . $_.FullName }

Export-ModuleMember -Function @(
    'Protect-VpFile',
    'Unprotect-VpFile',
    'Protect-VpText',
    'Unprotect-VpText',
    'New-VpPassphrase',
    'Enter-CryptShell'
)

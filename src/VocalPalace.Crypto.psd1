@{
    RootModule        = 'VocalPalace.Crypto.psm1'
    ModuleVersion     = '1.0.0'
    GUID              = 'b7e4c2a1-9f3d-4e6a-8c2b-1d5f7a0e9c34'
    Author            = 'Vocal-Palace'
    CompanyName       = 'Vocal-Palace'
    Copyright         = '(c) 2026 zwilliams306-ui. MIT License.'
    Description       = 'Vocal-Palace Encryption Shell: AES-256-GCM authenticated file and text encryption for Windows 11 / PowerShell 7+.'
    PowerShellVersion = '7.2'
    FunctionsToExport = @(
        'Protect-VpFile',
        'Unprotect-VpFile',
        'Protect-VpText',
        'Unprotect-VpText',
        'New-VpPassphrase',
        'Enter-CryptShell'
    )
    CmdletsToExport   = @()
    VariablesToExport = @()
    AliasesToExport   = @()
    PrivateData = @{
        PSData = @{
            Tags         = @('encryption', 'AES', 'GCM', 'security', 'Windows', 'crypto')
            LicenseUri   = 'https://opensource.org/licenses/MIT'
            ProjectUri   = 'https://github.com/zwilliams306-ui/Vocal-Palace'
            ReleaseNotes = 'Initial release: AES-256-GCM STREAM engine, file/text cmdlets, interactive shell, passphrase generator.'
        }
    }
}

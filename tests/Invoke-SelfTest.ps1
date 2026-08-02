<#
.SYNOPSIS
    Dependency-free self-test for VocalPalace.Crypto (no Pester required).
.DESCRIPTION
    Exercises the public surface and the security-relevant failure paths, then
    prints a pass/fail summary. Exits non-zero if any check fails, so it can be
    used in CI. For the full behavioural suite use tests/VocalPalace.Crypto.Tests.ps1.
.EXAMPLE
    pwsh ./tests/Invoke-SelfTest.ps1
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot '..' 'src' 'VocalPalace.Crypto.psd1') -Force

$script:pass = 0; $script:fail = 0
function Check([string]$name, [scriptblock]$test) {
    try {
        if (& $test) { Write-Host "  [PASS] $name" -ForegroundColor Green; $script:pass++ }
        else         { Write-Host "  [FAIL] $name" -ForegroundColor Red;   $script:fail++ }
    }
    catch { Write-Host "  [FAIL] $name  ($($_.Exception.Message))" -ForegroundColor Red; $script:fail++ }
}
function ShouldThrow([string]$name, [scriptblock]$test) {
    try { & $test; Write-Host "  [FAIL] $name (expected an error)" -ForegroundColor Red; $script:fail++ }
    catch { Write-Host "  [PASS] $name" -ForegroundColor Green; $script:pass++ }
}

$pw    = ConvertTo-SecureString 'correct horse battery staple' -AsPlainText -Force
$wrong = ConvertTo-SecureString 'wrong passphrase'             -AsPlainText -Force
$it    = 20000

Write-Host "`nVocalPalace.Crypto self-test`n" -ForegroundColor Cyan

Write-Host "Text:" -ForegroundColor Cyan
Check 'text round-trip' {
    $b = Protect-VpText -Text 'hello world' -Passphrase $pw -Iterations $it
    (Unprotect-VpText -CipherText $b -Passphrase $pw) -eq 'hello world'
}
Check 'unicode round-trip' {
    $s = 'naïve café — 日本語 — lock'
    $b = Protect-VpText -Text $s -Passphrase $pw -Iterations $it
    (Unprotect-VpText -CipherText $b -Passphrase $pw) -eq $s
}
Check 'empty-string round-trip' {
    $b = Protect-VpText -Text '' -Passphrase $pw -Iterations $it
    (Unprotect-VpText -CipherText $b -Passphrase $pw) -eq ''
}
Check 'ciphertext is non-deterministic' {
    (Protect-VpText -Text 'same' -Passphrase $pw -Iterations $it) -ne
    (Protect-VpText -Text 'same' -Passphrase $pw -Iterations $it)
}
ShouldThrow 'wrong passphrase rejected' {
    $b = Protect-VpText -Text 'secret' -Passphrase $pw -Iterations $it
    Unprotect-VpText -CipherText $b -Passphrase $wrong
}
ShouldThrow 'tampered ciphertext rejected' {
    $b = Protect-VpText -Text 'secret' -Passphrase $pw -Iterations $it
    $r = [Convert]::FromBase64String($b); $r[$r.Length-1] = $r[$r.Length-1] -bxor 0xFF
    Unprotect-VpText -CipherText ([Convert]::ToBase64String($r)) -Passphrase $pw
}
ShouldThrow 'non-VP blob rejected' {
    Unprotect-VpText -CipherText ([Convert]::ToBase64String([byte[]](1..64))) -Passphrase $pw
}

Write-Host "`nFiles:" -ForegroundColor Cyan
$work = Join-Path ([System.IO.Path]::GetTempPath()) ("vp-self-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $work | Out-Null
try {
    Check 'small file round-trip' {
        $src = Join-Path $work 'a.txt'; Set-Content $src 'the quick brown fox' -NoNewline
        $enc = Protect-VpFile -Path $src -Passphrase $pw -Iterations $it -Confirm:$false
        $out = Join-Path $work 'a.out'
        Unprotect-VpFile -Path $enc.FullName -Destination $out -Passphrase $pw -Confirm:$false | Out-Null
        (Get-Content $out -Raw) -eq 'the quick brown fox'
    }
    Check 'multi-chunk binary round-trip (3.5 MB)' {
        $src = Join-Path $work 'big.bin'
        $data = [byte[]]::new(3500000)
        [System.Security.Cryptography.RandomNumberGenerator]::Fill($data)
        [System.IO.File]::WriteAllBytes($src, $data)
        $enc = Protect-VpFile -Path $src -Passphrase $pw -Iterations $it -Confirm:$false
        $out = Join-Path $work 'big.out'
        Unprotect-VpFile -Path $enc.FullName -Destination $out -Passphrase $pw -Confirm:$false | Out-Null
        [System.Linq.Enumerable]::SequenceEqual([byte[]]$data, [byte[]][System.IO.File]::ReadAllBytes($out))
    }
    Check 'default name is <name>.vpcrypt' {
        $src = Join-Path $work 'b.txt'; Set-Content $src 'x' -NoNewline
        (Protect-VpFile -Path $src -Passphrase $pw -Iterations $it -Confirm:$false).Name -eq 'b.txt.vpcrypt'
    }
    Check 'failed decrypt leaves no plaintext' {
        $src = Join-Path $work 'c.txt'; Set-Content $src 'top secret' -NoNewline
        $enc = Protect-VpFile -Path $src -Passphrase $pw -Iterations $it -Confirm:$false
        $out = Join-Path $work 'c.out'
        try { Unprotect-VpFile -Path $enc.FullName -Destination $out -Passphrase $wrong -Confirm:$false } catch {}
        -not (Test-Path $out)
    }
}
finally { Remove-Item -Recurse -Force $work }

Write-Host "`nPassphrase generator:" -ForegroundColor Cyan
Check 'char length honoured'  { (New-VpPassphrase -Length 32).Length -eq 32 }
Check 'word count honoured'   { ((New-VpPassphrase -Words 6) -split '-').Count -eq 6 }
Check 'values are distinct'   { (New-VpPassphrase -Length 24) -ne (New-VpPassphrase -Length 24) }
Check 'securestring option'   { (New-VpPassphrase -Length 16 -AsSecureString) -is [securestring] }

Write-Host "`n----------------------------------------" -ForegroundColor DarkGray
Write-Host ("  {0} passed, {1} failed" -f $script:pass, $script:fail) -ForegroundColor $(if ($script:fail) { 'Red' } else { 'Green' })
if ($script:fail -gt 0) { exit 1 } else { exit 0 }

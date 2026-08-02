# Pester v5 test suite for VocalPalace.Crypto
# Run with:  Invoke-Pester -Path ./tests
#Requires -Modules @{ ModuleName = 'Pester'; ModuleVersion = '5.0.0' }

BeforeAll {
    $modulePath = Join-Path $PSScriptRoot '..' 'src' 'VocalPalace.Crypto.psd1'
    Import-Module $modulePath -Force
    $script:pw    = ConvertTo-SecureString 'correct horse battery staple' -AsPlainText -Force
    $script:wrong = ConvertTo-SecureString 'wrong passphrase'             -AsPlainText -Force
    $script:iters = 20000   # low iteration count keeps the test suite fast
}

Describe 'Protect-VpText / Unprotect-VpText' {
    It 'round-trips a simple string' {
        $blob = Protect-VpText -Text 'hello world' -Passphrase $pw -Iterations $iters
        Unprotect-VpText -CipherText $blob -Passphrase $pw | Should -Be 'hello world'
    }

    It 'round-trips unicode' {
        $s = 'naïve café — 日本語 — 🔐'
        $blob = Protect-VpText -Text $s -Passphrase $pw -Iterations $iters
        Unprotect-VpText -CipherText $blob -Passphrase $pw | Should -Be $s
    }

    It 'round-trips an empty string' {
        $blob = Protect-VpText -Text '' -Passphrase $pw -Iterations $iters
        Unprotect-VpText -CipherText $blob -Passphrase $pw | Should -Be ''
    }

    It 'produces different ciphertext each time (random salt/nonce)' {
        $a = Protect-VpText -Text 'same' -Passphrase $pw -Iterations $iters
        $b = Protect-VpText -Text 'same' -Passphrase $pw -Iterations $iters
        $a | Should -Not -Be $b
    }

    It 'rejects a wrong passphrase' {
        $blob = Protect-VpText -Text 'secret' -Passphrase $pw -Iterations $iters
        { Unprotect-VpText -CipherText $blob -Passphrase $wrong } | Should -Throw
    }

    It 'rejects tampered ciphertext' {
        $blob = Protect-VpText -Text 'secret' -Passphrase $pw -Iterations $iters
        $raw  = [Convert]::FromBase64String($blob)
        $raw[$raw.Length - 1] = $raw[$raw.Length - 1] -bxor 0xFF   # flip a tag byte
        { Unprotect-VpText -CipherText ([Convert]::ToBase64String($raw)) -Passphrase $pw } | Should -Throw
    }

    It 'rejects a non-Vocal-Palace blob' {
        $garbage = [Convert]::ToBase64String([byte[]](1..64))
        { Unprotect-VpText -CipherText $garbage -Passphrase $pw } | Should -Throw
    }
}

Describe 'Protect-VpFile / Unprotect-VpFile' {
    BeforeAll {
        $script:work = Join-Path ([System.IO.Path]::GetTempPath()) ("vp-test-" + [guid]::NewGuid())
        New-Item -ItemType Directory -Path $script:work | Out-Null
    }
    AfterAll {
        if (Test-Path $script:work) { Remove-Item -Recurse -Force $script:work }
    }

    It 'round-trips a small text file' {
        $src = Join-Path $work 'a.txt'
        Set-Content -Path $src -Value 'the quick brown fox' -NoNewline
        $enc = Protect-VpFile   -Path $src -Passphrase $pw -Iterations $iters -Confirm:$false
        $out = Join-Path $work 'a.out'
        Unprotect-VpFile -Path $enc.FullName -Destination $out -Passphrase $pw -Confirm:$false | Out-Null
        (Get-Content $out -Raw) | Should -Be 'the quick brown fox'
    }

    It 'round-trips a multi-chunk binary file byte-for-byte' {
        $src = Join-Path $work 'big.bin'
        $data = [byte[]]::new(3500000)
        [System.Security.Cryptography.RandomNumberGenerator]::Fill($data)
        [System.IO.File]::WriteAllBytes($src, $data)

        $enc = Protect-VpFile   -Path $src -Passphrase $pw -Iterations $iters -Confirm:$false
        $out = Join-Path $work 'big.out'
        Unprotect-VpFile -Path $enc.FullName -Destination $out -Passphrase $pw -Confirm:$false | Out-Null

        $back = [System.IO.File]::ReadAllBytes($out)
        [System.Linq.Enumerable]::SequenceEqual([byte[]]$data, [byte[]]$back) | Should -BeTrue
    }

    It 'defaults the encrypted name to <name>.vpcrypt' {
        $src = Join-Path $work 'b.txt'
        Set-Content -Path $src -Value 'x' -NoNewline
        $enc = Protect-VpFile -Path $src -Passphrase $pw -Iterations $iters -Confirm:$false
        $enc.Name | Should -Be 'b.txt.vpcrypt'
    }

    It 'does not leave plaintext behind when decryption fails' {
        $src = Join-Path $work 'c.txt'
        Set-Content -Path $src -Value 'top secret' -NoNewline
        $enc = Protect-VpFile -Path $src -Passphrase $pw -Iterations $iters -Confirm:$false
        $out = Join-Path $work 'c.out'
        { Unprotect-VpFile -Path $enc.FullName -Destination $out -Passphrase $wrong -Confirm:$false } | Should -Throw
        Test-Path $out | Should -BeFalse
    }
}

Describe 'New-VpPassphrase' {
    It 'produces a string of the requested length' {
        (New-VpPassphrase -Length 32).Length | Should -Be 32
    }
    It 'produces the requested number of words' {
        (New-VpPassphrase -Words 6 -split '-').Count | Should -Be 6
    }
    It 'produces distinct values across calls' {
        (New-VpPassphrase -Length 24) | Should -Not -Be (New-VpPassphrase -Length 24)
    }
    It 'can return a SecureString' {
        New-VpPassphrase -Length 16 -AsSecureString | Should -BeOfType [securestring]
    }
}

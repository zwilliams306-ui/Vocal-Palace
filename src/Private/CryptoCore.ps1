# =============================================================================
#  CryptoCore.ps1  --  Low-level authenticated-encryption engine
# -----------------------------------------------------------------------------
#  Primitives (all from the platform .NET crypto provider, no home-grown crypto):
#    * AES-256-GCM               -- confidentiality + integrity (AEAD)
#    * PBKDF2-HMAC-SHA256        -- password-based key derivation
#    * RandomNumberGenerator     -- CSPRNG for salts / nonces / passphrases
#
#  Large files are protected with the STREAM construction
#  (Hoang, Reyhanitabar, Rogaway, Vizar -- CRYPTO 2015): the file is split into
#  fixed-size chunks, each sealed independently under a per-chunk nonce built
#  from a random prefix + a monotonically increasing counter + a "final" flag.
#  This authenticates chunk order and detects truncation of the ciphertext.
#
#  Every chunk is sealed with the file header supplied as Associated Data, so
#  the KDF parameters, salt and nonce prefix cannot be tampered with.
# =============================================================================

Set-StrictMode -Version Latest

# ---- On-disk format constants -----------------------------------------------
$script:VP_MAGIC          = [byte[]]@(0x56, 0x50, 0x53, 0x31)   # "VPS1"
$script:VP_FORMAT_VERSION = [byte]1
$script:VP_KDF_PBKDF2     = [byte]1                             # PBKDF2-HMAC-SHA256
$script:VP_SALT_LEN       = 16
$script:VP_NONCE_PREFIX   = 7                                   # 7 + 4 (ctr) + 1 (flag) = 12
$script:VP_TAG_LEN        = 16
$script:VP_DEFAULT_ITERS  = 600000                             # OWASP 2023 baseline
$script:VP_DEFAULT_CHUNK  = 1048576                            # 1 MiB

function New-VpRandomBytes {
    [OutputType([byte[]])]
    param([Parameter(Mandatory)][int]$Count)
    $buf = [byte[]]::new($Count)
    [System.Security.Cryptography.RandomNumberGenerator]::Fill($buf)
    return ,$buf
}

# Convert a SecureString to a UTF-8 byte[] and scrub the intermediate BSTR.
function ConvertFrom-VpSecureString {
    [OutputType([byte[]])]
    param([Parameter(Mandatory)][securestring]$Secure)
    $bstr = [IntPtr]::Zero
    try {
        $bstr  = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($Secure)
        $plain = [System.Runtime.InteropServices.Marshal]::PtrToStringBSTR($bstr)
        return [System.Text.Encoding]::UTF8.GetBytes($plain)
    }
    finally {
        if ($bstr -ne [IntPtr]::Zero) {
            [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
        }
    }
}

# Derive a 256-bit key from a passphrase. Caller MUST clear the returned key.
function Get-VpDerivedKey {
    [OutputType([byte[]])]
    param(
        [Parameter(Mandatory)][byte[]]$PasswordBytes,
        [Parameter(Mandatory)][byte[]]$Salt,
        [Parameter(Mandatory)][int]$Iterations
    )
    return [System.Security.Cryptography.Rfc2898DeriveBytes]::Pbkdf2(
        $PasswordBytes,
        $Salt,
        $Iterations,
        [System.Security.Cryptography.HashAlgorithmName]::SHA256,
        32)   # 32 bytes = AES-256 key
}

# Build the authenticated header.
function New-VpHeader {
    [OutputType([byte[]])]
    param(
        [Parameter(Mandatory)][int]$Iterations,
        [Parameter(Mandatory)][byte[]]$Salt,
        [Parameter(Mandatory)][byte[]]$NoncePrefix,
        [Parameter(Mandatory)][int]$ChunkSize
    )
    $ms = [System.IO.MemoryStream]::new()
    try {
        $ms.Write($script:VP_MAGIC, 0, $script:VP_MAGIC.Length)
        $ms.WriteByte($script:VP_FORMAT_VERSION)
        $ms.WriteByte($script:VP_KDF_PBKDF2)
        $ms.Write([VpEndian]::UInt32BE($Iterations), 0, 4)
        $ms.WriteByte([byte]$Salt.Length)
        $ms.Write($Salt, 0, $Salt.Length)
        $ms.WriteByte([byte]$NoncePrefix.Length)
        $ms.Write($NoncePrefix, 0, $NoncePrefix.Length)
        $ms.Write([VpEndian]::UInt32BE($ChunkSize), 0, 4)
        return $ms.ToArray()
    }
    finally { $ms.Dispose() }
}

# Parse a header off the front of a seekable stream. Returns a hashtable and
# leaves the stream positioned at the first ciphertext chunk.
function Read-VpHeader {
    param([Parameter(Mandatory)][System.IO.Stream]$Stream)

    $magic = [byte[]]::new(4)
    if ($Stream.Read($magic, 0, 4) -ne 4 -or
        [System.Linq.Enumerable]::SequenceEqual([byte[]]$magic, [byte[]]$script:VP_MAGIC) -eq $false) {
        throw "Not a Vocal-Palace encrypted stream (bad magic)."
    }
    $version = $Stream.ReadByte()
    if ($version -ne $script:VP_FORMAT_VERSION) { throw "Unsupported format version: $version" }
    $kdf = $Stream.ReadByte()
    if ($kdf -ne $script:VP_KDF_PBKDF2) { throw "Unsupported KDF id: $kdf" }

    $u32 = [byte[]]::new(4)
    [void]$Stream.Read($u32, 0, 4); $iterations = [VpEndian]::ReadUInt32BE($u32)

    $saltLen = $Stream.ReadByte()
    $salt = [byte[]]::new($saltLen)
    [void]$Stream.Read($salt, 0, $saltLen)

    $prefixLen = $Stream.ReadByte()
    $prefix = [byte[]]::new($prefixLen)
    [void]$Stream.Read($prefix, 0, $prefixLen)

    [void]$Stream.Read($u32, 0, 4); $chunkSize = [VpEndian]::ReadUInt32BE($u32)

    $headerLen = 4 + 1 + 1 + 4 + 1 + $saltLen + 1 + $prefixLen + 4
    $header = [byte[]]::new($headerLen)
    $Stream.Position = 0
    [void]$Stream.Read($header, 0, $headerLen)   # leaves position at first chunk

    return @{
        Iterations  = $iterations
        Salt        = $salt
        NoncePrefix = $prefix
        ChunkSize   = $chunkSize
        HeaderBytes = $header
    }
}

# STREAM nonce: 7-byte random prefix || 4-byte BE counter || 1-byte final flag.
function New-VpChunkNonce {
    [OutputType([byte[]])]
    param(
        [Parameter(Mandatory)][byte[]]$Prefix,
        [Parameter(Mandatory)][uint32]$Counter,
        [Parameter(Mandatory)][bool]$IsFinal
    )
    $nonce = [byte[]]::new(12)
    [System.Array]::Copy($Prefix, 0, $nonce, 0, 7)
    $ctr = [VpEndian]::UInt32BE([int]$Counter)
    [System.Array]::Copy($ctr, 0, $nonce, 7, 4)
    $nonce[11] = [byte]($(if ($IsFinal) { 1 } else { 0 }))
    return ,$nonce
}

# ---- Core: encrypt one seekable input stream to one output stream -----------
function Protect-VpStream {
    param(
        [Parameter(Mandatory)][System.IO.Stream]$InStream,
        [Parameter(Mandatory)][System.IO.Stream]$OutStream,
        [Parameter(Mandatory)][byte[]]$PasswordBytes,
        [int]$Iterations = $script:VP_DEFAULT_ITERS,
        [int]$ChunkSize  = $script:VP_DEFAULT_CHUNK
    )
    $salt   = New-VpRandomBytes -Count $script:VP_SALT_LEN
    $prefix = New-VpRandomBytes -Count $script:VP_NONCE_PREFIX
    $header = New-VpHeader -Iterations $Iterations -Salt $salt -NoncePrefix $prefix -ChunkSize $ChunkSize

    $key = $null; $gcm = $null
    try {
        $key = Get-VpDerivedKey -PasswordBytes $PasswordBytes -Salt $salt -Iterations $Iterations
        $gcm = [System.Security.Cryptography.AesGcm]::new($key, $script:VP_TAG_LEN)

        $OutStream.Write($header, 0, $header.Length)

        $buffer  = [byte[]]::new($ChunkSize)
        $counter = [uint32]0
        $length  = $InStream.Length

        do {
            $n = $InStream.Read($buffer, 0, $ChunkSize)
            $isFinal = ($InStream.Position -ge $length)

            $ptSpan = [byte[]]::new($n)
            if ($n -gt 0) { [System.Array]::Copy($buffer, 0, $ptSpan, 0, $n) }

            $cipher = [byte[]]::new($n)
            $tag    = [byte[]]::new($script:VP_TAG_LEN)
            $nonce  = New-VpChunkNonce -Prefix $prefix -Counter $counter -IsFinal $isFinal
            $gcm.Encrypt($nonce, $ptSpan, $cipher, $tag, $header)

            $OutStream.Write([VpEndian]::UInt32BE($n), 0, 4)
            if ($n -gt 0) { $OutStream.Write($cipher, 0, $cipher.Length) }
            $OutStream.Write($tag, 0, $tag.Length)

            if ($counter -eq [uint32]::MaxValue) { throw "Input exceeds maximum chunk count." }
            $counter++
        } while (-not $isFinal)
    }
    finally {
        if ($gcm) { $gcm.Dispose() }
        if ($key) { [System.Array]::Clear($key, 0, $key.Length) }
    }
}

# ---- Core: decrypt one seekable input stream to one output stream -----------
function Unprotect-VpStream {
    param(
        [Parameter(Mandatory)][System.IO.Stream]$InStream,
        [Parameter(Mandatory)][System.IO.Stream]$OutStream,
        [Parameter(Mandatory)][byte[]]$PasswordBytes
    )
    $meta   = Read-VpHeader -Stream $InStream
    $header = $meta.HeaderBytes

    $key = $null; $gcm = $null
    try {
        $key = Get-VpDerivedKey -PasswordBytes $PasswordBytes -Salt $meta.Salt -Iterations $meta.Iterations
        $gcm = [System.Security.Cryptography.AesGcm]::new($key, $script:VP_TAG_LEN)

        $counter = [uint32]0
        $lenBuf  = [byte[]]::new(4)
        $length  = $InStream.Length

        while ($InStream.Position -lt $length) {
            if ($InStream.Read($lenBuf, 0, 4) -ne 4) { throw "Truncated ciphertext (chunk length)." }
            $n = [VpEndian]::ReadUInt32BE($lenBuf)

            $cipher = [byte[]]::new($n)
            if ($n -gt 0 -and $InStream.Read($cipher, 0, $n) -ne $n) { throw "Truncated ciphertext (chunk body)." }
            $tag = [byte[]]::new($script:VP_TAG_LEN)
            if ($InStream.Read($tag, 0, $script:VP_TAG_LEN) -ne $script:VP_TAG_LEN) { throw "Truncated ciphertext (tag)." }

            $isFinal = ($InStream.Position -ge $length)
            $nonce   = New-VpChunkNonce -Prefix $meta.NoncePrefix -Counter $counter -IsFinal $isFinal
            $plain   = [byte[]]::new($n)
            try {
                $gcm.Decrypt($nonce, $cipher, $tag, $plain, $header)
            }
            catch [System.Security.Cryptography.AuthenticationTagMismatchException] {
                throw "Authentication failed: wrong passphrase or the data has been tampered with."
            }
            if ($n -gt 0) { $OutStream.Write($plain, 0, $n) }

            $counter++
        }
    }
    finally {
        if ($gcm) { $gcm.Dispose() }
        if ($key) { [System.Array]::Clear($key, 0, $key.Length) }
    }
}

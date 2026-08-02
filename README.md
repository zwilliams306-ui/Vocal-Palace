# Vocal-Palace Encryption Shell

A strong, no-nonsense file & text encryption shell for **Windows 11 / PowerShell 7+**.

Built on **AES-256-GCM** authenticated encryption with **PBKDF2-HMAC-SHA256**
key derivation and a per-file random salt & nonce. Large files use the
**STREAM** construction so tampering, reordering, or truncation of the
ciphertext is detected — decryption fails loudly instead of returning garbage.

---

## First, an honest word about "unhackable"

There is no such thing as unhackable software, and any tool that claims to be
should be treated with suspicion. Encryption doesn't make a system
impenetrable — it makes *the data unreadable to someone who has the ciphertext
but not the key*. That is a precise, valuable guarantee, and it is the one this
tool delivers using primitives that have withstood decades of public scrutiny.

What strong encryption **cannot** protect you from:

- **A compromised machine** — a keylogger, malware, or an attacker with admin
  rights sees your passphrase and plaintext as you type them. Encryption at rest
  assumes the endpoint is trustworthy when you use it.
- **A weak passphrase** — AES-256 is irrelevant if the passphrase is
  `password123`. Use `New-VpPassphrase` and a password manager.
- **Coercion or shoulder-surfing** — cryptography has no answer for a wrench or a
  camera.
- **Forgetting your passphrase** — there is no backdoor and no recovery. If you
  lose it, the data is gone. That's the point.

So this project aims for the real, defensible standard: **modern, correctly
implemented, authenticated cryptography with safe defaults, and no shortcuts.**
It uses the operating system's vetted .NET crypto provider — it does **not**
roll its own ciphers.

---

## Requirements

- Windows 11 (or 10) with **PowerShell 7.2 or newer** — <https://aka.ms/powershell>
  (PowerShell 7 ships the `AesGcm` and `Rfc2898DeriveBytes.Pbkdf2` APIs this
  tool relies on). It also runs on PowerShell 7 on macOS/Linux.

## Quick start

```powershell
# Launch the interactive shell
pwsh -File .\vpcrypt.ps1
```

```
vpcrypt> encrypt C:\Users\me\taxes.pdf
vpcrypt> decrypt C:\Users\me\taxes.pdf.vpcrypt
vpcrypt> genpass 32
vpcrypt> help
vpcrypt> exit
```

Or import the module and script it directly:

```powershell
Import-Module .\src\VocalPalace.Crypto.psd1

# Encrypt a file (prompts for a passphrase, writes taxes.pdf.vpcrypt)
Protect-VpFile   -Path .\taxes.pdf

# Decrypt it back
Unprotect-VpFile -Path .\taxes.pdf.vpcrypt

# Encrypt a string into a portable Base64 blob
'launch codes' | Protect-VpText | Set-Clipboard

# Generate a 156-bit passphrase, or a diceware-style one
New-VpPassphrase -Length 24
New-VpPassphrase -Words 6
```

## Commands / cmdlets

| Cmdlet              | Shell command | Purpose                                        |
| ------------------- | ------------- | ---------------------------------------------- |
| `Protect-VpFile`    | `encrypt`     | Encrypt a file to `<name>.vpcrypt`             |
| `Unprotect-VpFile`  | `decrypt`     | Decrypt a `.vpcrypt` file                      |
| `Protect-VpText`    | `enctext`     | Encrypt a string to a Base64 blob              |
| `Unprotect-VpText`  | `dectext`     | Decrypt a Base64 blob back to a string         |
| `New-VpPassphrase`  | `genpass` / `genwords` | Generate a CSPRNG passphrase          |
| `Enter-CryptShell`  | —             | Start the interactive REPL                     |

Useful switches: `-RemoveOriginal` (delete source after encrypt),
`-RemoveEncrypted` (remove ciphertext after decrypt), `-Iterations` (raise the
PBKDF2 work factor above the 600,000 default).

## How it works (cryptographic design)

```
File layout (.vpcrypt):

  +---------- authenticated header (AAD for every chunk) ----------+
  | magic "VPS1" | ver | kdf | iterations | salt(16) | nprefix(7) | chunkSize |
  +----------------------------------------------------------------+
  [ chunk 0 ------------- ] [ chunk 1 ------------- ]      [ chunk N (final) ]
  | len | ciphertext | tag| | len | ciphertext | tag| ...  | len | ct | tag  |
```

- **Key derivation:** `PBKDF2-HMAC-SHA256`, 600,000 iterations (OWASP 2023
  baseline), 16-byte random salt per file. The salt and iteration count live in
  the header and are authenticated.
- **Encryption:** `AES-256-GCM`, a 96-bit nonce and a 128-bit authentication tag
  per chunk.
- **STREAM nonces:** each chunk's nonce is `7-byte random prefix || 4-byte
  big-endian counter || 1-byte final flag`. The counter binds chunk order; the
  final flag detects truncation. (Hoang-Reyhanitabar-Rogaway-Vizar, CRYPTO 2015.)
- **Associated data:** the full header is fed as AAD to every chunk, so the KDF
  parameters and salt cannot be altered without invalidating the tag.
- **Handling of secrets:** passphrases are taken as `SecureString`, converted
  through a scrubbed BSTR, and derived keys are zeroed (`Array.Clear`) after use.
  Files stream in 1 MiB chunks, so encrypting a large file never loads it whole
  into memory.

## Testing

```powershell
# No dependencies -- runs anywhere PowerShell 7 does, exits non-zero on failure
pwsh -File .\tests\Invoke-SelfTest.ps1

# Full Pester v5 suite
Invoke-Pester -Path .\tests
```

The suites cover round-trips (text, unicode, empty, multi-megabyte binary),
non-deterministic ciphertext, and the security failure paths: wrong passphrase,
bit-flipped ciphertext, truncated stream, and foreign blobs — all of which must
be rejected.

## Operational advice

- Pick your passphrase with `New-VpPassphrase` and store it in a password
  manager. The strength of everything here rests on that one secret.
- Keep the `.vpcrypt` file **and** remember there is no recovery path.
- For whole-disk protection at the OS level, pair this with **BitLocker** —
  it defends different things (data at rest on a lost/stolen device) and the two
  compose well.

## License

MIT — see [LICENSE](LICENSE).

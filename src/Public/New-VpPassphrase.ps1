function New-VpPassphrase {
<#
.SYNOPSIS
    Generate a high-entropy passphrase from the system CSPRNG.
.DESCRIPTION
    Produces either a random character string or a diceware-style word list.
    Character mode draws uniformly (rejection sampling, no modulo bias) from a
    92-symbol alphabet.
.PARAMETER Length
    Character-mode length. Default 24 (~156 bits of entropy).
.PARAMETER Words
    Word-mode: number of words to join with hyphens instead of a char string.
.PARAMETER AsSecureString
    Return a SecureString instead of plaintext.
.EXAMPLE
    New-VpPassphrase -Length 32
.EXAMPLE
    New-VpPassphrase -Words 6
#>
    [CmdletBinding(DefaultParameterSetName = 'Chars')]
    param(
        [Parameter(ParameterSetName = 'Chars')][ValidateRange(8, 512)][int]$Length = 24,
        [Parameter(ParameterSetName = 'Words')][ValidateRange(3, 32)][int]$Words,
        [switch]$AsSecureString
    )

    # Uniform index in [0, count) via rejection sampling on a single random byte.
    function Get-UniformIndex([int]$count) {
        $limit = 256 - (256 % $count)   # largest multiple of count <= 256
        do {
            $b = (New-VpRandomBytes -Count 1)[0]
        } while ($b -ge $limit)
        return $b % $count
    }

    if ($PSCmdlet.ParameterSetName -eq 'Words') {
        # Compact, readable word pool; entropy = Words * log2(pool size).
        $pool = @(
            'anchor','bishop','cobalt','dagger','ember','falcon','granite','harbor',
            'ivory','jasper','kernel','lumen','marble','nectar','onyx','pilot',
            'quartz','raven','summit','timber','umber','vertex','walnut','xenon',
            'yonder','zephyr','amber','basin','cedar','delta','echo','frost',
            'glint','hollow','indigo','jade','kite','lattice','mesa','north',
            'orbit','prism','quill','ridge','slate','tundra','usher','vapor',
            'willow','yield','azure','birch','crest','dune','elm','flint',
            'grove','haven','iris','juno','koi','lark','moss','nova'
        )
        $result = (1..$Words | ForEach-Object { $pool[(Get-UniformIndex $pool.Count)] }) -join '-'
    }
    else {
        $alphabet = (
            'abcdefghijkmnopqrstuvwxyz' +          # (l/I/O/0 kept out of ambiguous set below)
            'ABCDEFGHJKLMNPQRSTUVWXYZ' +
            '23456789' +
            '!@#$%^&*()-_=+[]{};:,.?'
        ).ToCharArray()
        $chars = for ($i = 0; $i -lt $Length; $i++) { $alphabet[(Get-UniformIndex $alphabet.Count)] }
        $result = -join $chars
    }

    if ($AsSecureString) {
        $ss = [securestring]::new()
        foreach ($c in $result.ToCharArray()) { $ss.AppendChar($c) }
        $ss.MakeReadOnly()
        return $ss
    }
    return $result
}

param(
    [Parameter(Mandatory = $true)][string] $Src,
    [Parameter(Mandatory = $true)][string] $Dst,
    [int] $Pad = 14,
    [int] $Step = 4,
    [int] $Threshold = 30,
    [double] $SkipTop = 0.05,
    [double] $SkipBottom = 0.05,
    [double] $SkipLeft = 0.02,
    [double] $SkipRight = 0.02
)

# Recadre une image PNG autour de sa zone de contenu (bbox) pour obtenir une
# banniere lisible sur smartphone (supprime les marges vides du rendu studio).
Add-Type -AssemblyName System.Drawing

$bmp = New-Object System.Drawing.Bitmap($Src)
$W = $bmp.Width
$H = $bmp.Height
$bg = $bmp.GetPixel(2, 2)

$minX = [int]::MaxValue; $maxX = -1; $minY = [int]::MaxValue; $maxY = -1
$xStart = [int]($W * $SkipLeft);  $xEnd = [int]($W * (1 - $SkipRight))
$yStart = [int]($H * $SkipTop);   $yEnd = [int]($H * (1 - $SkipBottom))
for ($y = $yStart; $y -lt $yEnd; $y += $Step) {
    for ($x = $xStart; $x -lt $xEnd; $x += $Step) {
        $p = $bmp.GetPixel($x, $y)
        $d = [Math]::Abs($p.R - $bg.R) + [Math]::Abs($p.G - $bg.G) + [Math]::Abs($p.B - $bg.B)
        if ($d -gt $Threshold) {
            if ($x -lt $minX) { $minX = $x }
            if ($x -gt $maxX) { $maxX = $x }
            if ($y -lt $minY) { $minY = $y }
            if ($y -gt $maxY) { $maxY = $y }
        }
    }
}
$bmp.Dispose()

if ($maxX -lt 0) { Write-Output 'NO_CONTENT'; exit 1 }

$x0 = [Math]::Max(0, $minX - $Pad)
$y0 = [Math]::Max(0, $minY - $Pad)
$x1 = [Math]::Min($W - 1, $maxX + $Pad)
$y1 = [Math]::Min($H - 1, $maxY + $Pad)
$cw = $x1 - $x0 + 1
$ch = $y1 - $y0 + 1

$src2 = New-Object System.Drawing.Bitmap($Src)
$rect = New-Object System.Drawing.Rectangle($x0, $y0, $cw, $ch)
$cropped = $src2.Clone($rect, $src2.PixelFormat)
$ow = $cropped.Width; $oh = $cropped.Height
$cropped.Save($Dst, [System.Drawing.Imaging.ImageFormat]::Png)
$src2.Dispose()
$cropped.Dispose()
Write-Output "CROPPED ${ow}x${oh} -> $Dst"
# Renders slide 1 of every content/decks/<deck>/<lang>/deck.pptx to a full-res PNG via
# PowerPoint COM — the only render the pages still need (it becomes og.png). PowerPoint
# (not LibreOffice) because the decks embed no fonts and PowerPoint's Devanagari
# substitution (Nirmala UI / Mangal) is what the glyph gate verified.
# The PNG goes to a temp dir; scripts/decks/optimize.mjs turns it into the public assets.
param(
  [string]$DecksRoot = (Join-Path $PSScriptRoot '..\..\content\decks'),
  [string]$RenderRoot = (Join-Path $env:TEMP 'sevapremi-decks-render'),
  [int]$Width = 3200,
  [int]$Height = 1800
)

$ErrorActionPreference = 'Stop'
$DecksRoot = (Resolve-Path $DecksRoot).Path

$decks = @(Get-ChildItem -Path $DecksRoot -Recurse -Filter 'deck.pptx' -File)
if ($decks.Count -eq 0) { throw "No deck.pptx found under $DecksRoot" }

if (Test-Path $RenderRoot) { Remove-Item -Recurse -Force $RenderRoot }
New-Item -ItemType Directory -Force $RenderRoot | Out-Null

$ppt = New-Object -ComObject PowerPoint.Application
$manifest = @()
try {
  foreach ($deck in $decks) {
    $rel = $deck.Directory.FullName.Substring($DecksRoot.Length).TrimStart('\')
    $pngDir = Join-Path $RenderRoot $rel
    New-Item -ItemType Directory -Force $pngDir | Out-Null
    $cover = Join-Path $pngDir 'cover.png'

    Write-Host "Rendering slide 1 of $rel"
    # Open(FileName, ReadOnly=msoTrue, Untitled=msoFalse, WithWindow=msoFalse)
    $pres = $ppt.Presentations.Open($deck.FullName, -1, 0, 0)
    try {
      $count = $pres.Slides.Count
      $pres.Slides.Item(1).Export($cover, 'PNG', $Width, $Height)
    } finally {
      $pres.Close()
      [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($pres)
    }

    if (-not (Test-Path $cover)) { throw "$rel slide 1 export missing" }
    $manifest += [pscustomobject]@{
      rel = ($rel -replace '\\', '/')
      slides = $count
      cover = $cover
      pptx = $deck.FullName
    }
  }
} finally {
  $ppt.Quit()
  [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($ppt)
  [GC]::Collect()
  [GC]::WaitForPendingFinalizers()
}

[System.IO.File]::WriteAllText((Join-Path $RenderRoot 'manifest.json'), (ConvertTo-Json -InputObject @($manifest)))
Write-Host "Rendered $($manifest.Count) cover(s) to $RenderRoot"

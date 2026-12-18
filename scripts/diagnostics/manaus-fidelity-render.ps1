param(
 [string]$Folder='.local-inputs/relatorios-lucas/manaus/fidelity-2026-12-18-monthly',
 [string]$Original='.local-inputs/manaus-fidelity/original-rendered'
)
$ErrorActionPreference='Stop'
$resolvedFolder=(Resolve-Path -LiteralPath $Folder).Path
$acceptancePath=Join-Path $resolvedFolder 'acceptance-87.json'
$acceptance=Get-Content -LiteralPath $acceptancePath -Raw -Encoding utf8 | ConvertFrom-Json
$inputDeck=Get-ChildItem -LiteralPath $resolvedFolder -Filter '*editavel.pptx' | Select-Object -First 1
if (!$inputDeck) { throw 'Exported PPTX missing' }
$rendered=Join-Path $resolvedFolder 'powerpoint-rendered'
$app=$null; $deck=$null
try {
 $app=New-Object -ComObject PowerPoint.Application
 $deck=$app.Presentations.Open($inputDeck.FullName,-1,0,0)
 $deck.Export($rendered,'PNG',1280,720)
 # Edit the label and a mark independently in memory, then restore both. No Save.
 $edits=@()
 foreach ($reference in @(10,17,19,50,60)) {
  $entry=$acceptance.references | Where-Object reference -eq $reference
  $slide=$deck.Slides.Item([int]$entry.physicalPages[0]);$labelShape=$null;$markShape=$null
  foreach ($shape in $slide.Shapes) {
   if ($shape.HasTextFrame -eq -1 -and $shape.TextFrame.HasText -eq -1 -and $shape.Top -gt 95 -and $shape.Top -lt 450 -and $shape.TextFrame.TextRange.Text -match '^-?[\d., ]+%?(\s*\([^)]*\))?$' -and !$labelShape) { $labelShape=$shape }
   if ($shape.Type -eq 1 -and $shape.Top -gt 95 -and $shape.Top -lt 450 -and $shape.Height -gt 2 -and $shape.Width -gt 2 -and !$markShape) { $markShape=$shape }
  }
  # Exporter's vectors may also be freeforms (type 5).
  if (!$markShape) { foreach ($shape in $slide.Shapes) { if ($shape.Type -eq 5 -and $shape.Top -gt 95 -and $shape.Top -lt 450 -and $shape.Height -gt 2 -and $shape.Width -gt 2) {$markShape=$shape;break} } }
  if (!$labelShape -or !$markShape) { throw "Separate editable objects missing on reference $reference" }
  $beforeText=$labelShape.TextFrame.TextRange.Text;$labelShape.TextFrame.TextRange.Text=$beforeText+' QA'
  if ($labelShape.TextFrame.TextRange.Text -ne $beforeText+' QA') { throw 'Label editing failed' }
  $labelShape.TextFrame.TextRange.Text=$beforeText
  [double]$beforeLeft=$markShape.Left;$markShape.Left=$beforeLeft+1
  if ([math]::Abs($markShape.Left-$beforeLeft-1) -gt .01) {throw 'Mark editing failed'}
  $markShape.Left=$beforeLeft
  $edits+=@{reference=$reference;separateObjects=$true;labelEdit=$true;markEdit=$true;saved=$false}
 }
} finally {
 if ($deck) {$deck.Close()}
 if ($app -and $app.Presentations.Count -eq 0) {$app.Quit()}
}
Add-Type -AssemblyName System.Drawing
$comparison=Join-Path $resolvedFolder 'comparisons'
New-Item -ItemType Directory -Force -Path $comparison | Out-Null
$brush=[System.Drawing.Brushes]::Black;$font=New-Object System.Drawing.Font 'Arial',16
try {
 foreach ($entry in $acceptance.references) {
  foreach ($observed in $entry.observed) {
   $ref=[int]$entry.reference;$physical=[int]$observed.physicalPage
   $paths=@((Join-Path (Resolve-Path -LiteralPath $Original).Path "Slide$ref.PNG"),(Join-Path $resolvedFolder $observed.preview),(Join-Path $rendered "Slide$physical.PNG"))
   $canvas=New-Object System.Drawing.Bitmap 3840,760;$graphics=[System.Drawing.Graphics]::FromImage($canvas)
   try {
    $graphics.Clear([System.Drawing.Color]::White)
    for ($i=0;$i -lt 3;$i++) {
     $pic=[System.Drawing.Image]::FromFile($paths[$i])
     try {$graphics.DrawImage($pic,$i*1280,40,1280,720)} finally {$pic.Dispose()}
     $graphics.DrawString(@('Original May/2026','Preview - synthetic selected month','Export - PowerPoint desktop')[$i],$font,$brush,$i*1280+10,5)
    }
    $canvas.Save((Join-Path $comparison "reference-$ref-physical-$physical.png"))
   } finally {$graphics.Dispose();$canvas.Dispose()}
  }
 }
 # Six references per sheet, each with original/preview/export in one row.
 for ($batch=0;$batch -lt 15;$batch++) {
  $canvas=New-Object System.Drawing.Bitmap 1280,1560;$graphics=[System.Drawing.Graphics]::FromImage($canvas)
  try {
   $graphics.Clear([System.Drawing.Color]::White)
   for ($row=0;$row -lt 6;$row++) {
    $ref=$batch*6+$row+1;if($ref -gt 87){break}
    $entry=$acceptance.references | Where-Object reference -eq $ref
    $physical=[int]$entry.physicalPages[0]
    $pic=[System.Drawing.Image]::FromFile((Join-Path $comparison "reference-$ref-physical-$physical.png"))
    try {$graphics.DrawImage($pic,0,$row*260+16,1280,244)} finally {$pic.Dispose()}
    $graphics.DrawString("Reference $ref",$font,$brush,0,$row*260)
   }
   $canvas.Save((Join-Path $comparison "sheet-$batch.png"))
  } finally {$graphics.Dispose();$canvas.Dispose()}
 }
} finally {$font.Dispose()}
$acceptance.rendererExport='Microsoft PowerPoint desktop via COM, 1280 x 720'
$acceptance | Add-Member -NotePropertyName editability -NotePropertyValue $edits -Force
$acceptance | ConvertTo-Json -Depth 60 | Set-Content -LiteralPath $acceptancePath -Encoding utf8
Write-Output 'PowerPoint rendering and independent label/mark edits verified; side-by-side images prepared. Visual review and numerical homologation remain separate.'

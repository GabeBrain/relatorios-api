param([string]$Root='.local-inputs/modelo01-audit-2026-12-08/review')
$ErrorActionPreference='Stop'
$reviewRoot=(Resolve-Path -LiteralPath $Root).Path
$reviewOffice=New-Object -ComObject PowerPoint.Application
$existingDecks=$reviewOffice.Presentations.Count
try {
 foreach($name in @('luxo-sp','mcmv-sul')) {
  $source=Join-Path $reviewRoot "$name-review.pptx"
  $target=Join-Path $reviewRoot "office-$name"
  New-Item -ItemType Directory -Path $target -Force | Out-Null
  $deck=$reviewOffice.Presentations.Open($source,-1,0,0)
  try {
   $charts=0
   foreach($slide in $deck.Slides) { foreach($shape in $slide.Shapes) { if($shape.HasChart -eq -1) { $charts++ } } }
   if($charts -lt 6) { throw "Expected editable charts in $name" }
   $deck.Export($target,'PNG',1280,720)
   Write-Output "$name : $($deck.Slides.Count) pages, $charts editable charts, PowerPoint $($reviewOffice.Version)"
  } finally { $deck.Close() }
 }
} finally {
 if($existingDecks -eq 0) { $reviewOffice.Quit() }
 [void][Runtime.InteropServices.Marshal]::ReleaseComObject($reviewOffice)
}

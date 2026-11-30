param([Parameter(Mandatory=$true)][string]$Sources,[Parameter(Mandatory=$true)][string]$Output,[string]$Filter='*.pptx')
$ErrorActionPreference='Stop'
$sourceRoot=(Resolve-Path -LiteralPath $Sources).Path
$renderRoot=[System.IO.Path]::GetFullPath($Output)
New-Item -ItemType Directory -Force -Path $renderRoot | Out-Null
$office=New-Object -ComObject PowerPoint.Application
try{
 foreach($file in Get-ChildItem -LiteralPath $sourceRoot -Filter $Filter){
  $dest=Join-Path $renderRoot $file.BaseName
  New-Item -ItemType Directory -Force -Path $dest | Out-Null
  $deck=$office.Presentations.Open($file.FullName,-1,0,0)
  try{$deck.Export($dest,'PNG',1280,720); Write-Output ($file.Name+': '+$deck.Slides.Count+' slides renderizados')}finally{$deck.Close()}
 }
}finally{$office.Quit();[void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($office)}

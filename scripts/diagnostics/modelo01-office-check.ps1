param([Parameter(Mandatory=$true)][string]$EvidenceRoot)
$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath $EvidenceRoot).Path
$checkRoot=Join-Path $root 'office-check'
New-Item -ItemType Directory -Force -Path $checkRoot | Out-Null
$office=New-Object -ComObject PowerPoint.Application
$office.DisplayAlerts=1
$result=@{name=$false;statistics=$false;contact=$false;chart=$false;table=$false;chartTestValue=12345}
try{
 $copy=Join-Path $checkRoot 'luxo-sp-editado.pptx'
 Copy-Item -LiteralPath (Join-Path $root 'luxo-sp-success.pptx') -Destination $copy -Force
 $deck=$office.Presentations.Open($copy,0,0,0)
 try{
  foreach($slide in $deck.Slides){foreach($shape in $slide.Shapes){
   if($shape.HasTextFrame -eq -1 -and $shape.TextFrame.HasText -eq -1){
    $text=$shape.TextFrame.TextRange.Text
    if(!$result.name -and $text -eq 'Marcos Kahtalian'){$shape.TextFrame.TextRange.Text='TESTE NOME EDITAVEL';$result.name=$true}
    if(!$result.statistics -and $text -eq '50.000'){$shape.TextFrame.TextRange.Text='50.001';$result.statistics=$true}
    if(!$result.contact -and $text -match '3243-2880'){$shape.TextFrame.TextRange.Text='TESTE CONTATO EDITAVEL';$result.contact=$true}
   }
   if(!$result.chart -and $shape.HasChart -eq -1){$series=$shape.Chart.SeriesCollection(1);$values=@($series.Values);$values[0]=12345;$series.Values=$values;$result.chart=([double](@($series.Values)[0]) -eq 12345)}
  }}
  Write-Output 'Salvando a copia com textos e grafico editados'
  $deck.Save()
 }finally{$deck.Close()}
 $copy=Join-Path $checkRoot 'luxo-nacional-editado.pptx'
 Copy-Item -LiteralPath (Join-Path $root 'luxo-nacional-success.pptx') -Destination $copy -Force
 $deck=$office.Presentations.Open($copy,0,0,0)
 try{
  foreach($slide in $deck.Slides){foreach($shape in $slide.Shapes){if(!$result.table -and $shape.HasTable -eq -1){$shape.Table.Cell(1,2).Shape.TextFrame.TextRange.Text='TESTE CELULA EDITAVEL';$result.table=$true}}}
  Write-Output 'Salvando a copia com tabela editada'
  $deck.Save()
 }finally{$deck.Close()}
 if(!$result.name -or !$result.statistics -or !$result.contact -or !$result.chart -or !$result.table){throw ('Faltou objeto editavel: '+($result|ConvertTo-Json -Compress))}
 $result|ConvertTo-Json|Set-Content -LiteralPath (Join-Path $checkRoot 'resultado.json') -Encoding UTF8
 $result|ConvertTo-Json
}finally{$office.Quit();[void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($office)}

param([string]$Root='.local-inputs/relatorios-lucas/modelo-01')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$audit=Get-Content -LiteralPath (Join-Path $Root 'reference-audit.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$dest=Join-Path (Get-Location) 'src/features/relatorios-institucionais/modelo-01/assets'
New-Item -ItemType Directory -Force -Path $dest | Out-Null
function Crop-Photo([string]$Report,[int]$Slide,[string]$Name,[int]$X,[int]$Y,[int]$Width,[int]$Height){
 $folder=[System.IO.Path]::GetFileNameWithoutExtension($audit.$Report.file)
 $source=Join-Path $Root ('renders/'+$folder+'/Slide'+$Slide+'.PNG')
 $image=[System.Drawing.Bitmap]::new((Resolve-Path -LiteralPath $source).Path)
 try{$crop=$image.Clone([System.Drawing.Rectangle]::new($X,$Y,$Width,$Height),$image.PixelFormat);try{$crop.Save((Join-Path $dest ($Name+'.jpg')),[System.Drawing.Imaging.ImageFormat]::Jpeg)}finally{$crop.Dispose()}}finally{$image.Dispose()}
}
Crop-Photo 'luxo-sp' 1 'brand' 0 0 1280 720
foreach($key in $audit.PSObject.Properties.Name){$cover=if($key -in @('mcmv-sp','luxo-nacional')){3}else{2};Crop-Photo $key $cover ($key+'-cover-photo') 660 0 620 720}
Crop-Photo 'luxo-sp' 27 'team-marcos' 165 140 177 174
Crop-Photo 'luxo-sp' 27 'team-fabio' 492 149 175 175
Crop-Photo 'luxo-sp' 27 'team-teresa' 827 149 175 176
Crop-Photo 'luxo-sp' 27 'team-luiza' 326 449 170 169
Crop-Photo 'luxo-sp' 27 'team-lucas' 649 440 174 174
Crop-Photo 'luxo-rio' 20 'team-gedson' 326 449 170 169
$people=@(
 @('marcos',430,33),@('fabio',666,33),@('leticia',898,33),
 @('anderson',109,247),@('andressa',310,247),@('angela',513,247),@('gisele',714,247),@('guilherme',899,247),
 @('hamilton',110,470),@('lucas',310,470),@('marcelo',513,470),@('shirlei',714,470),@('teresa',899,470)
)
foreach($person in $people){Crop-Photo 'luxo-sp' 29 ('consultant-'+$person[0]) $person[1] $person[2] 152 152}
Crop-Photo 'luxo-sp' 9 'yearbook' 25 130 560 355
Crop-Photo 'mcmv-sp' 11 'documentary' 676 108 540 440
Crop-Photo 'luxo-sp' 7 'platform' 0 90 650 620
Crop-Photo 'luxo-sp' 28 'app' 680 0 600 720
$logo=[System.Drawing.Bitmap]::new((Join-Path (Get-Location) 'src/features/relatorios-institucionais/modelo-02/assets/brain-logo.png'))
try{
 $minX=$logo.Width;$minY=$logo.Height;$maxX=0;$maxY=0
 for($x=0;$x -lt $logo.Width;$x++){for($y=0;$y -lt $logo.Height;$y++){if($logo.GetPixel($x,$y).A -gt 30){$minX=[Math]::Min($minX,$x);$minY=[Math]::Min($minY,$y);$maxX=[Math]::Max($maxX,$x);$maxY=[Math]::Max($maxY,$y)}}}
 $crop=$logo.Clone([System.Drawing.Rectangle]::new($minX,$minY,$maxX-$minX+1,$maxY-$minY+1),$logo.PixelFormat)
 try{$crop.Save((Join-Path $dest 'brand-mark.png'),[System.Drawing.Imaging.ImageFormat]::Png)}finally{$crop.Dispose()}
}finally{$logo.Dispose()}
Write-Output ('Assets: '+(Get-ChildItem -LiteralPath $dest).Count)

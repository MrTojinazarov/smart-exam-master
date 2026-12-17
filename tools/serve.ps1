# Python/Node bo'lmagan Windows uchun PowerShell statik server
param([int]$Port = 8080)
$root = Split-Path -Parent $PSScriptRoot
$l = New-Object System.Net.HttpListener; $l.Prefixes.Add("http://localhost:$Port/"); $l.Start()
Write-Host "SMART EXAM MASTER: http://localhost:$Port  (to'xtatish: Ctrl+C)"
$types = @{'.html'='text/html; charset=utf-8';'.js'='text/javascript; charset=utf-8';'.css'='text/css';'.json'='application/json';'.png'='image/png';'.csv'='text/csv';'.xlsx'='application/octet-stream'}
while ($l.IsListening) {
  $c = $l.GetContext(); $p = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath); if ($p.EndsWith('/')) { $p += 'index.html' }
  $f = [IO.Path]::GetFullPath((Join-Path $root $p.TrimStart('/')))
  if ($f.StartsWith($root) -and (Test-Path $f -PathType Leaf)) {
    $b = [IO.File]::ReadAllBytes($f); $e = [IO.Path]::GetExtension($f)
    $c.Response.ContentType = $(if ($types[$e]) { $types[$e] } else { 'application/octet-stream' })
    $c.Response.OutputStream.Write($b, 0, $b.Length)
  } else { $c.Response.StatusCode = 404 }
  $c.Response.Close()
}

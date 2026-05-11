# GM Pro - TCP Server (No Admin Required!)
# Binds to all interfaces without needing Administrator

$port = 8888
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

$mimeTypes = @{
    ".html"  = "text/html; charset=utf-8"
    ".css"   = "text/css"
    ".js"    = "application/javascript"
    ".json"  = "application/json"
    ".png"   = "image/png"
    ".jpg"   = "image/jpeg"
    ".ico"   = "image/x-icon"
    ".svg"   = "image/svg+xml"
    ".woff2" = "font/woff2"
    ".woff"  = "font/woff"
}

# Use TcpListener - works on all interfaces WITHOUT admin!
$endpoint = New-Object System.Net.IPEndPoint([System.Net.IPAddress]::Any, $port)
$server = New-Object System.Net.Sockets.TcpListener($endpoint)
$server.Start()

$ip = (Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.*" } |
    Select-Object -First 1).IPAddress
if (-not $ip) { $ip = "???" }

Write-Host ""
Write-Host "======================================" -ForegroundColor Green
Write-Host "   GM Pro - Server Running!" -ForegroundColor Green
Write-Host "======================================" -ForegroundColor Green
Write-Host ""
Write-Host "   On this PC:" -ForegroundColor White
Write-Host "   http://localhost:$port" -ForegroundColor Cyan
Write-Host ""
Write-Host "   On your Android (same WiFi):" -ForegroundColor Yellow
Write-Host "   http://${ip}:$port" -ForegroundColor Green
Write-Host ""
Write-Host "   Press Ctrl+C to stop" -ForegroundColor Red
Write-Host "======================================" -ForegroundColor Green
Write-Host ""

function Send-Response($client, $statusCode, $contentType, $body) {
    $stream = $client.GetStream()
    $writer = New-Object System.IO.StreamWriter($stream)
    $writer.NewLine = "`r`n"
    $writer.WriteLine("HTTP/1.1 $statusCode")
    $writer.WriteLine("Content-Type: $contentType")
    $writer.WriteLine("Content-Length: $($body.Length)")
    $writer.WriteLine("Cache-Control: no-cache")
    $writer.WriteLine("Access-Control-Allow-Origin: *")
    $writer.WriteLine("Connection: close")
    $writer.WriteLine("")
    $writer.Flush()
    $stream.Write($body, 0, $body.Length)
    $stream.Flush()
    $client.Close()
}

while ($true) {
    try {
        $client = $server.AcceptTcpClient()
        $stream = $client.GetStream()
        $reader = New-Object System.IO.StreamReader($stream)
        
        # Read HTTP request line
        $requestLine = $reader.ReadLine()
        if (-not $requestLine) { $client.Close(); continue }

        # Parse path
        $parts = $requestLine -split " "
        $urlPath = if ($parts.Count -ge 2) { $parts[1] } else { "/" }
        if ($urlPath -eq "/" -or $urlPath -eq "") { $urlPath = "/index.html" }

        # Remove query string
        $urlPath = $urlPath -split "\?" | Select-Object -First 1

        # Build file path
        $relPath = $urlPath.TrimStart("/").Replace("/", "\")
        $filePath = Join-Path $root $relPath

        if (Test-Path $filePath -PathType Leaf) {
            $ext = [System.IO.Path]::GetExtension($filePath)
            $mime = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
            $bytes = [System.IO.File]::ReadAllBytes($filePath)
            Send-Response $client "200 OK" $mime $bytes
            Write-Host "[OK]  $urlPath" -ForegroundColor DarkGray
        }
        else {
            $body = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found: $urlPath")
            Send-Response $client "404 Not Found" "text/plain" $body
            Write-Host "[404] $urlPath" -ForegroundColor Red
        }
    }
    catch {
        # Silently continue on connection errors
    }
}

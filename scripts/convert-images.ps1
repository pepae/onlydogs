# Convert all dog images to JPG 500x500 with consistent compression
Add-Type -AssemblyName System.Drawing

$sourceDir = Join-Path $PSScriptRoot "..\images\dogs"
$outputDir = Join-Path $PSScriptRoot "..\images\dogs\converted"

# Create output directory if it doesn't exist
if (-not (Test-Path $outputDir)) {
    New-Item -ItemType Directory -Path $outputDir | Out-Null
}

# Get all PNG files
$pngFiles = Get-ChildItem -Path $sourceDir -Filter "*.png" | Where-Object { $_.Name -match "^dog-\d+" }

Write-Host "Found $($pngFiles.Count) PNG files to convert" -ForegroundColor Green

# JPEG quality encoder
$jpegEncoder = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$encoderParams = New-Object System.Drawing.Imaging.EncoderParameters(1)
$encoderParams.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter([System.Drawing.Imaging.Encoder]::Quality, 85L)

foreach ($file in $pngFiles) {
    try {
        Write-Host "Converting $($file.Name)..." -NoNewline
        
        # Load the image
        $image = [System.Drawing.Image]::FromFile($file.FullName)
        
        # Create new bitmap at 500x500
        $newBitmap = New-Object System.Drawing.Bitmap(500, 500)
        $graphics = [System.Drawing.Graphics]::FromImage($newBitmap)
        
        # Set high quality rendering
        $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $graphics.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $graphics.CompositingQuality = [System.Drawing.Drawing2D.CompositingQuality]::HighQuality
        
        # Draw the resized image
        $graphics.DrawImage($image, 0, 0, 500, 500)
        
        # Save as JPG
        $outputName = $file.Name -replace '\.png$', '.jpg'
        $outputPath = Join-Path $outputDir $outputName
        
        $newBitmap.Save($outputPath, $jpegEncoder, $encoderParams)
        
        # Cleanup
        $graphics.Dispose()
        $newBitmap.Dispose()
        $image.Dispose()
        
        $outputSize = (Get-Item $outputPath).Length
        Write-Host " Done! ($([math]::Round($outputSize/1KB, 2)) KB)" -ForegroundColor Green
        
    } catch {
        Write-Host " FAILED: $($_.Exception.Message)" -ForegroundColor Red
    }
}

Write-Host "`nConversion complete!" -ForegroundColor Cyan
Write-Host "Converted images saved to: $outputDir" -ForegroundColor Cyan

# Show summary
$convertedFiles = Get-ChildItem -Path $outputDir -Filter "*.jpg"
Write-Host "`nTotal files converted: $($convertedFiles.Count)" -ForegroundColor Green
$totalSize = ($convertedFiles | Measure-Object -Property Length -Sum).Sum
Write-Host "Total size: $([math]::Round($totalSize/1MB, 2)) MB" -ForegroundColor Green
Write-Host "Average size: $([math]::Round(($totalSize/$convertedFiles.Count)/1KB, 2)) KB" -ForegroundColor Green

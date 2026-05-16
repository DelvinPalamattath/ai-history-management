$html = [System.IO.File]::ReadAllText("index.html")
$css = [System.IO.File]::ReadAllText("styles.css")
$js = [System.IO.File]::ReadAllText("app.js")

$html = $html.Replace('<link rel="stylesheet" href="styles.css">', "<style>`n$css`n</style>")
$html = $html.Replace('<script src="app.js"></script>', "<script>`n$js`n</script>")

$utf8NoBom = New-Object System.Text.UTF8Encoding($False)
[System.IO.File]::WriteAllText("persistent_ai_demo.html", $html, $utf8NoBom)
Write-Host "Build complete."

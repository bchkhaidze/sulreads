# Test JSON upload script
Write-Host "Testing JSON upload..."

# Login and get token
try {
    $loginBody = "username=testadmin&password=admin123"
    $loginResponse = Invoke-RestMethod -Uri "http://localhost:8000/auth/token" -Method POST -ContentType "application/x-www-form-urlencoded" -Body $loginBody
    $token = $loginResponse.access_token
    Write-Host "Login successful. Token: $token"
} catch {
    Write-Host "Login failed: $($_.Exception.Message)"
    exit 1
}

# Test file upload
try {
    $headers = @{
        "Authorization" = "Bearer $token"
    }
    
    Write-Host "Uploading file: valid_books.json"
    Write-Host "File size: $((Get-Item 'valid_books.json').Length) bytes"
    
    # Create multipart form data
    $boundary = [System.Guid]::NewGuid().ToString()
    $LF = "`r`n"
    $bodyLines = @()
    
    # Add file content
    $fileContent = [System.IO.File]::ReadAllBytes("valid_books.json")
    $bodyLines += "--$boundary"
    $bodyLines += "Content-Disposition: form-data; name=`"file`"; filename=`"valid_books.json`""
    $bodyLines += "Content-Type: application/json"
    $bodyLines += ""
    $bodyLines += [System.Text.Encoding]::UTF8.GetString($fileContent)
    $bodyLines += "--$boundary--"
    
    $body = $bodyLines -join $LF
    
    $headers["Content-Type"] = "multipart/form-data; boundary=$boundary"
    
    $uploadResponse = Invoke-RestMethod -Uri "http://localhost:8000/admin/books/bulk-upload" -Method POST -Headers $headers -Body $body
    Write-Host "Upload successful!"
    Write-Host "Response type: $($uploadResponse.GetType().Name)"
    Write-Host "Response:"
    $uploadResponse | ConvertTo-Json -Depth 10
} catch {
    Write-Host "Upload failed: $($_.Exception.Message)"
    Write-Host "Exception type: $($_.Exception.GetType().Name)"
    if ($_.Exception.Response) {
        $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
        $responseBody = $reader.ReadToEnd()
        Write-Host "Response body: $responseBody"
    }
}

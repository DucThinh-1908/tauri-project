# Chạy app ở chế độ phát triển, dùng bộ Rust đặt trên ổ D:.
$env:RUSTUP_HOME = 'D:\rust\rustup'
$env:CARGO_HOME = 'D:\rust\cargo'
$env:Path = "D:\rust\cargo\bin;$env:Path"
Set-Location $PSScriptRoot
npm run app:dev


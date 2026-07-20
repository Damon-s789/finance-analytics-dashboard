param(
  [string]$Remote = "origin"
)

$ErrorActionPreference = "Stop"

Write-Host "Installing dependencies if needed..."
npm.cmd install

Write-Host "Building production bundle..."
npm.cmd run build

Write-Host "Publishing dist/ to gh-pages..."
npm.cmd run deploy -- --repo "$Remote"

Write-Host "Deployment command finished."

# Vita Healthcare TypeScript API Server Starter
Write-Host "==== Vita Healthcare API Server ====" -ForegroundColor Cyan

echo "Stopping any running server processes..."
# Get processes that use port 5000 and stop them
$processes = Get-NetTCPConnection -LocalPort 5000 -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess
if ($processes) {
    foreach ($process in $processes) {
        try {
            Stop-Process -Id $process -Force -ErrorAction SilentlyContinue
            echo "Stopped process $process"
        } catch {
            echo "Could not stop process $process"
        }
    }
}

echo "Compiling TypeScript..."
npx tsc

echo "Starting TypeScript server on port 5000..."
node dist/index.js

# Keep the PowerShell window open if an error occurs
Read-Host -Prompt "Press Enter to exit..." 
# PowerShell script to install requirements with pre-built wheels
# This avoids the need for C++ build tools or Rust

Write-Host "Upgrading pip..." -ForegroundColor Green
python -m pip install --upgrade pip wheel setuptools

Write-Host "Installing pydantic-core with pre-built wheel (forcing binary only)..." -ForegroundColor Green
python -m pip install --only-binary :all: --prefer-binary pydantic-core

Write-Host "Installing pydantic..." -ForegroundColor Green
python -m pip install --only-binary :all: --prefer-binary pydantic

Write-Host "Installing other requirements (preferring pre-built wheels)..." -ForegroundColor Green
python -m pip install --prefer-binary -r requirements.txt

Write-Host "Installation complete!" -ForegroundColor Green

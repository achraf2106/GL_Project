# Alternative installation method - install packages one by one with binary preference
# This is more reliable when some packages don't have wheels

Write-Host "Upgrading pip and tools..." -ForegroundColor Green
python -m pip install --upgrade pip wheel setuptools

Write-Host "Installing core packages first..." -ForegroundColor Green

# Install packages that usually have wheels
python -m pip install --prefer-binary fastapi==0.115.0
python -m pip install --prefer-binary uvicorn[standard]==0.31.0
python -m pip install --prefer-binary sqlalchemy==2.0.35
python -m pip install --prefer-binary psycopg2-binary==2.9.9
python -m pip install --prefer-binary python-dotenv==1.0.1
python -m pip install --prefer-binary httpx==0.27.2
python -m pip install --prefer-binary cloudinary==1.41.0
python -m pip install --prefer-binary email-validator==2.2.0
python -m pip install --prefer-binary itsdangerous==2.2.0

Write-Host "Installing pydantic (trying binary first)..." -ForegroundColor Green
# Try to install pydantic-core with binary, if it fails, skip and install pydantic without it
python -m pip install --only-binary :all: pydantic-core 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Warning: Could not install pydantic-core from binary. Trying pydantic without core..." -ForegroundColor Yellow
    python -m pip install --prefer-binary "pydantic<3.0"
} else {
    python -m pip install --prefer-binary pydantic==2.9.2
    python -m pip install --prefer-binary pydantic-settings==2.5.2
}

Write-Host "Installing authentication packages..." -ForegroundColor Green
python -m pip install --prefer-binary python-jose[cryptography]==3.3.0
python -m pip install --prefer-binary passlib[bcrypt]==1.7.4
python -m pip install --prefer-binary bcrypt==4.2.0

Write-Host "Installing email package..." -ForegroundColor Green
python -m pip install --prefer-binary fastapi-mail==1.4.1

Write-Host "Installation complete!" -ForegroundColor Green

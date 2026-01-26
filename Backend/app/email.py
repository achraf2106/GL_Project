from fastapi_mail import FastMail, MessageSchema, ConnectionConfig, MessageType
from pydantic import EmailStr

from app.config import settings

# Email configuration
conf = ConnectionConfig(
    MAIL_USERNAME=settings.SMTP_USER,
    MAIL_PASSWORD=settings.SMTP_PASSWORD,
    MAIL_FROM=settings.EMAIL_FROM,
    MAIL_PORT=settings.SMTP_PORT,
    MAIL_SERVER=settings.SMTP_HOST,
    MAIL_STARTTLS=True,
    MAIL_SSL_TLS=False,
    USE_CREDENTIALS=True,
    VALIDATE_CERTS=True
)

async def send_verification_email(email: EmailStr, code: str, username: str):
    """Send email verification code"""
    
    # Check if SMTP is configured (not using placeholder values)
    if (settings.SMTP_USER == "your_email@gmail.com" or 
        settings.SMTP_PASSWORD == "your_app_password_here" or
        settings.EMAIL_FROM == "your_email@gmail.com"):
        print("⚠️  SMTP not configured - skipping email send. Verification code:", code)
        raise Exception("SMTP not configured - email sending disabled in development mode")
    
    html_body = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body {{
                font-family: Arial, sans-serif;
                line-height: 1.6;
                color: #333;
            }}
            .container {{
                max-width: 600px;
                margin: 0 auto;
                padding: 20px;
            }}
            .header {{
                background-color: #4CAF50;
                color: white;
                padding: 20px;
                text-align: center;
                border-radius: 5px 5px 0 0;
            }}
            .content {{
                background-color: #f9f9f9;
                padding: 30px;
                border-radius: 0 0 5px 5px;
            }}
            .code-box {{
                background-color: #fff;
                border: 2px dashed #4CAF50;
                padding: 20px;
                text-align: center;
                margin: 20px 0;
                border-radius: 5px;
            }}
            .code {{
                font-size: 32px;
                font-weight: bold;
                color: #4CAF50;
                letter-spacing: 5px;
            }}
            .footer {{
                margin-top: 20px;
                text-align: center;
                color: #666;
                font-size: 12px;
            }}
        </style>
    </head>
    <body>
        <div class="container">
            <div class="header">
                <h1>🏋️ Welcome to DZ-Fit!</h1>
            </div>
            <div class="content">
                <h2>Hi {username}!</h2>
                <p>Thanks for signing up for DZ-Fit. We're excited to have you on board!</p>
                <p>Your verification code is:</p>
                <div class="code-box">
                    <div class="code">{code}</div>
                </div>
                <p><strong>This code will expire in 24 hours.</strong></p>
                <p>If you didn't create an account with DZ-Fit, you can safely ignore this email.</p>
            </div>
            <div class="footer">
                <p>© 2024 DZ-Fit - Your Fitness Partner in Algeria</p>
            </div>
        </div>
    </body>
    </html>
    """
    
    message = MessageSchema(
        subject="Your DZ-Fit Verification Code",
        recipients=[email],
        body=html_body,
        subtype=MessageType.html
    )
    
    fm = FastMail(conf)
    await fm.send_message(message)
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    database_url: str
    secret_key: str
    access_token_expire_minutes: int = 480
    app_name: str = "Elus Facilities"
    frontend_url: str = "http://localhost:3000"
    cors_origins: str = "http://localhost:3000"

    # E-mail (Gmail por enquanto — migrar para Microsoft 365)
    gmail_user: str = ""
    gmail_password: str = ""
    resend_api_key: str = ""

    # Supabase Storage
    supabase_url: str = ""
    supabase_key: str = ""

    # Groq / Whisper
    groq_api_key: str = ""

    class Config:
        env_file = ".env"

settings = Settings()

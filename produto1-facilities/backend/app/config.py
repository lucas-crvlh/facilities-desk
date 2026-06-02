from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        case_sensitive=False,
        extra="ignore"
    )

    database_url: str
    secret_key: str
    access_token_expire_minutes: int = 480
    app_name: str = "Elus Facilities"
    frontend_url: str = "http://localhost:3000"
    cors_origins: str = "http://localhost:3000"

    gmail_user: str = ""
    gmail_password: str = ""
    resend_api_key: str = ""

    supabase_url: str = ""
    supabase_key: str = ""

    groq_api_key: str = ""


settings = Settings()

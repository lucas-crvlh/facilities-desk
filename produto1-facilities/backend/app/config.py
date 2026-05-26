from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    database_url: str
    secret_key: str
    access_token_expire_minutes: int = 480
    app_name: str = "Elus Facilities"
    resend_api_key: str = ""
    frontend_url: str = "http://localhost:3000"
    gmail_user: str = ""
    gmail_password: str = ""

    class Config:
        env_file = ".env"

settings = Settings()
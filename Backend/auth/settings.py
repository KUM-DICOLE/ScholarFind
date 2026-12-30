from pathlib import Path
import dotenv
import os
from datetime import timedelta
from corsheaders.defaults import default_headers

dotenv.load_dotenv()
BASE_DIR = Path(__file__).resolve().parent.parent


# Quick-start development settings - unsuitable for production
# See https://docs.djangoproject.com/en/6.0/howto/deployment/checklist/

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = 'django-insecure-41e$u4z5(81oja930*l&l6v(6t=g_dk@+@rcqi#qn3r#)dsc##'


DEBUG = True

ALLOWED_HOSTS = []


# Application definition

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework_simplejwt',
    'django_celery_beat',
    'django_celery_results',
    'rest_framework',
    'corsheaders',
    'knox',
    
    'users',
    'opportunity',
    'application', 
    'chatAI',
    'dashboard',
    'notifications',
    'user_settings',


]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

CORS_ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:3000",
]

CORS_ALLOW_CREDENTIALS = True   

CORS_ALLOW_HEADERS = list(default_headers) + [
    "authorization",           
    "content-type",
]

AUTH_USER_MODEL = 'users.CustomUser'
AUTHENTICATION_BACKENDS = ['users.auth_backend.EmailAuthBackend']

ROOT_URLCONF = 'auth.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'auth.wsgi.application'


REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "knox.auth.TokenAuthentication",       
    ],
    "DEFAULT_PERMISSION_CLASSES": [
        "rest_framework.permissions.IsAuthenticated",  
    ],
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 12,
}

# Database
# https://docs.djangoproject.com/en/6.0/ref/settings/#databases

# DATABASES = {
#     'default': {
#         'ENGINE': 'django.db.backends.sqlite3',
#         'NAME': BASE_DIR / 'db.sqlite3',
#     }
# }

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql_psycopg2',
        'NAME': 'scholarship-aggregator',
        'USER': 'postgres',
        'PASSWORD': 'Admin',
        'HOST': 'localhost',
        'PORT': '5432',
        
    }
}


# Password validation
# https://docs.djangoproject.com/en/6.0/ref/settings/#auth-password-validators

AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]


# Internationalization
# https://docs.djangoproject.com/en/6.0/topics/i18n/

LANGUAGE_CODE = 'en-us'

TIME_ZONE = 'UTC'

USE_I18N = True

USE_TZ = True


AUTHENTICATION_BACKENDS = [
    'users.auth_backend.EmailAuthBackend',
    'django.contrib.auth.backends.ModelBackend',  # fallback for permissions
]

# Static files (CSS, JavaScript, Images)
# https://docs.djangoproject.com/en/6.0/howto/static-files/

STATIC_URL = 'static/'

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME":  timedelta(hours=2),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=7),
}

# ── Celery───
# CELERY_BROKER_URL        = "redis://localhost:6379/0"
# CELERY_RESULT_BACKEND    = "django-db"   # stores results in Django DB via django-celery-results
# CELERY_ACCEPT_CONTENT    = ["json"]
# CELERY_TASK_SERIALIZER   = "json"
# CELERY_RESULT_SERIALIZER = "json"
# CELERY_TIMEZONE          = "UTC"

# # ── Celery Beat schedule (daily at 02:00 UTC, staggered by 10 min) ───────────
# from celery.schedules import crontab

# CELERY_BEAT_SCHEDULE = {
#     "scrape-commonwealth-daily": {
#         "task":     "opportunity.tasks.scrape_commonwealth",
#         "schedule": crontab(hour=2, minute=0),
#     },
#     "scrape-daad-daily": {
#         "task":     "opportunity.tasks.scrape_daad",
#         "schedule": crontab(hour=2, minute=10),
#     },
#     "scrape-mastercard-daily": {
#         "task":     "opportunity.tasks.scrape_mastercard",
#         "schedule": crontab(hour=2, minute=20),
#     },
#     "scrape-hawaii-daily": {
#         "task":     "opportunity.tasks.scrape_hawaii",
#         "schedule": crontab(hour=2, minute=30),
#     },
# }


CELERY_BROKER_URL        = "redis://localhost:6379/0"
CELERY_RESULT_BACKEND    = "django-db"
CELERY_ACCEPT_CONTENT    = ["json"]
CELERY_TASK_SERIALIZER   = "json"
CELERY_RESULT_SERIALIZER = "json"
CELERY_TIMEZONE          = "UTC"
 
from celery.schedules import crontab
 
CELERY_BEAT_SCHEDULE = {
 
    # ── PRIMARY: run all scrapers + delete expired every day at 06:00 UTC ──
    "scrape-all-opportunities-daily": {
        "task":     "opportunity.tasks.scrape_all_opportunities",
        "schedule": crontab(hour=6, minute=0),
        # This single task replaces the four individual ones below.
        # It runs 18 portal scrapers and guarantees 20+ new opportunities.
    },
 
    # ── CLEANUP only: also run at midnight to keep DB tidy ─────────────────
    "cleanup-expired-midnight": {
        "task":     "opportunity.tasks.cleanup_expired",
        "schedule": crontab(hour=0, minute=0),
    },
 
    # ── Legacy tasks kept so existing Beat entries don't throw errors ───────
    # You can delete these four once you confirm the new task works.
    "scrape-commonwealth-daily": {
        "task":     "opportunity.tasks.scrape_commonwealth",
        "schedule": crontab(hour=2, minute=0),
    },
    "scrape-daad-daily": {
        "task":     "opportunity.tasks.scrape_daad",
        "schedule": crontab(hour=2, minute=10),
    },
    "scrape-mastercard-daily": {
        "task":     "opportunity.tasks.scrape_mastercard",
        "schedule": crontab(hour=2, minute=20),
    },
    "scrape-hawaii-daily": {
        "task":     "opportunity.tasks.scrape_hawaii",
        "schedule": crontab(hour=2, minute=30),
    },
}
 
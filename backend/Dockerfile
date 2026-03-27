FROM python:3.11-slim

ARG APT_MIRROR=deb.debian.org
ARG PIP_INDEX_URL=https://pypi.org/simple
ARG PIP_TRUSTED_HOST=

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

RUN set -eux; \
    if [ -f /etc/apt/sources.list ]; then \
        sed -i "s|http://deb.debian.org|http://${APT_MIRROR}|g; s|https://deb.debian.org|http://${APT_MIRROR}|g; s|http://security.debian.org|http://${APT_MIRROR}|g; s|https://security.debian.org|http://${APT_MIRROR}|g" /etc/apt/sources.list; \
    fi; \
    find /etc/apt -name '*.sources' -type f -exec sed -i "s|http://deb.debian.org|http://${APT_MIRROR}|g; s|https://deb.debian.org|http://${APT_MIRROR}|g; s|http://security.debian.org|http://${APT_MIRROR}|g; s|https://security.debian.org|http://${APT_MIRROR}|g" {} +; \
    apt-get -o Acquire::Retries=5 -o Acquire::http::Timeout=30 update; \
    apt-get install -y --no-install-recommends build-essential libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt ./requirements.txt
RUN set -eux; \
    if [ -n "$PIP_TRUSTED_HOST" ]; then \
        pip install --no-cache-dir --upgrade pip -i "$PIP_INDEX_URL" --trusted-host "$PIP_TRUSTED_HOST"; \
        pip install --no-cache-dir -r requirements.txt -i "$PIP_INDEX_URL" --trusted-host "$PIP_TRUSTED_HOST"; \
    else \
        pip install --no-cache-dir --upgrade pip -i "$PIP_INDEX_URL"; \
        pip install --no-cache-dir -r requirements.txt -i "$PIP_INDEX_URL"; \
    fi

COPY app ./app
COPY init_db.sql ./init_db.sql

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]

FROM node:24-bookworm-slim AS frontend
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci
COPY index.html tsconfig.json vite.config.ts ./
COPY src/ src/
COPY public/ public/
RUN npm run build

FROM node:24-bookworm-slim AS scanner-tools
WORKDIR /opt/scanner-tools
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates curl unzip \
    && rm -rf /var/lib/apt/lists/*
RUN curl --fail --silent --show-error --location --retry 3 \
        'https://github.com/pmd/pmd/releases/download/pmd_releases%2F7.30.0/pmd-dist-7.30.0-bin.zip' -o pmd.zip \
    && echo '14fbf34dbcb51e895e27c33898cd6d7e9d028b1cc22ae23a5e8b100f7538446e  pmd.zip' | sha256sum -c - \
    && unzip -q pmd.zip \
    && mv pmd-bin-7.30.0 pmd \
    && curl --fail --silent --show-error --location --retry 3 \
        'https://github.com/revive-lint/revive/releases/download/v1.17.1/revive_linux_amd64.tar.gz' -o revive.tar.gz \
    && echo 'c3e6f9d9e2cf7c4039ad5b241a01607c6cc6c61f97e267e6acbb2e7beb373f34  revive.tar.gz' | sha256sum -c - \
    && tar -xzf revive.tar.gz revive
RUN npm install --no-audit --no-fund --ignore-scripts --save-exact \
    @biomejs/cli-linux-x64@2.6.11 @ast-grep/cli-linux-x64-gnu@0.51.4

FROM python:3.11-slim-bookworm
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends libgomp1 openjdk-17-jre-headless \
    && rm -rf /var/lib/apt/lists/*
COPY --from=scanner-tools /opt/scanner-tools/pmd /opt/pmd
COPY --from=scanner-tools /opt/scanner-tools/revive /usr/local/bin/revive
COPY --from=scanner-tools /opt/scanner-tools/node_modules/@biomejs/cli-linux-x64/biome /usr/local/bin/biome
COPY --from=scanner-tools /opt/scanner-tools/node_modules/@ast-grep/cli-linux-x64-gnu/ast-grep /usr/local/bin/ast-grep
COPY backend/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt
COPY backend/main.py backend/config.py ./
COPY backend/routers/ routers/
COPY backend/schemas/ schemas/
COPY backend/services/ services/
COPY backend/models/defect_model_v2.json models/
COPY --from=frontend /build/dist/ /app/public/
ENV FRONTEND_DIST=/app/public \
    REVIEW_DB_PATH=/data/reviews.sqlite3 \
    SESSION_SECURE=true \
    SONARQUBE_ENABLED=false \
    PATH=/opt/pmd/bin:$PATH \
    MPLCONFIGDIR=/tmp/matplotlib
EXPOSE 8000
CMD ["sh", "-c", "exec uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000} --no-access-log"]

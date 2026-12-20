FROM python:3.12-slim-bookworm AS base
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

FROM --platform=$BUILDPLATFORM node:24-bookworm-slim AS ui
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY vite.config.ts tsconfig.json index.html ./
COPY public public
COPY src src
RUN npm run build

FROM base AS service
COPY backend backend
COPY --from=ui /app/dist dist
USER 10001:10001
CMD ["python","-m","backend.server","--hosted"]

FROM service AS checks
COPY tests tests
COPY pyproject.toml .
RUN python -m pytest -q -p no:cacheprovider

FROM service AS production

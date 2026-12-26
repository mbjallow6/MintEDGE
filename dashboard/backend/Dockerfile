FROM python:3.13-slim

ENV SUMO_HOME=/usr/share/sumo
ENV PYTHONUNBUFFERED=1

RUN apt-get update && \
    DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
        sumo sumo-tools && \
    rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt ./requirements.txt
COPY dashboard/backend/requirements.txt ./requirements-backend.txt

RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt -r requirements-backend.txt

COPY . .

WORKDIR /app/dashboard/backend

EXPOSE 8000

CMD ["python", "main.py"]

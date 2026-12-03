# [추가 12/02 · 이우진] 챗봇 서버(FastAPI) 시연용 이미지 · Python 3.11 · 포트 8001
FROM python:3.11-slim
WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 TZ=Asia/Seoul
RUN apt-get update && apt-get install -y --no-install-recommends tzdata && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
EXPOSE 8001
# 개발 때와 달리 --reload 없음 · 컨테이너 밖(backend 컨테이너)에서 부르므로 0.0.0.0
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8001"]

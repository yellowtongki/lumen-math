# 루멘수학 정시 작업용 상자 (구글 Cloud Run 작업)
# 조립은 저장소 맨 위에서:  gcloud builds submit --config cloud/cloudbuild.yaml .
FROM node:22-slim
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates tzdata \
 && rm -rf /var/lib/apt/lists/*
ENV TZ=Asia/Seoul
WORKDIR /app
# 서버 스크립트가 쓰는 부품만 (playwright 는 깔지 않는다 — 수집기는 내부 API 만 부른다)
RUN npm install --no-audit --no-fund --loglevel=error pdf-parse@1.1.1 pdf-lib@1.17.1 @pdf-lib/fontkit@1.1.1
ENV NODE_PATH=/app/node_modules
COPY package.json /app/package.json
COPY sync /app/sync
COPY cloud/runjob.js /app/cloud/runjob.js
ENTRYPOINT ["node", "/app/cloud/runjob.js"]

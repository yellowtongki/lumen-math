#!/usr/bin/env bash
# 구글 클라우드에 정시 작업을 올린다.  bash cloud/deploy.sh [build|jobs|schedule|all]
# 먼저:  gcloud auth activate-service-account --key-file=<열쇠 파일>   (열쇠는 저장소에 두지 않는다)
set -euo pipefail
PROJECT="${GCP_PROJECT:-lumen-math-516604}"
REGION="${GCP_REGION:-asia-northeast3}"          # 서울
IMAGE="$REGION-docker.pkg.dev/$PROJECT/lumen/jobs:latest"
RUNNER="lumen-jobs@$PROJECT.iam.gserviceaccount.com"   # 작업이 쓰는 계정(비밀값 읽기만)
G="gcloud --project $PROJECT --quiet"
what="${1:-all}"

# 작업마다 받는 비밀값 (구글 Secret Manager 에 같은 이름으로 넣는다 — 값은 원장님만 넣는다)
SEC_PLANNER="SUPABASE_URL=SUPABASE_URL:latest,SUPABASE_SERVICE_KEY=SUPABASE_SERVICE_KEY:latest,ANTHROPIC_API_KEY=ANTHROPIC_API_KEY:latest,TELEGRAM_BOT_TOKEN=TELEGRAM_BOT_TOKEN:latest"
SEC_ONDEMAND="SUPABASE_URL=SUPABASE_URL:latest,SUPABASE_SERVICE_KEY=SUPABASE_SERVICE_KEY:latest,ANTHROPIC_API_KEY=ANTHROPIC_API_KEY:latest,MATHFLAT_ID=MATHFLAT_ID:latest,MATHFLAT_PASSWORD=MATHFLAT_PASSWORD:latest,VAPID_PRIVATE_KEY=VAPID_PRIVATE_KEY:latest,MATHSECR_ID=MATHSECR_ID:latest,MATHSECR_PASSWORD=MATHSECR_PASSWORD:latest"

SEC_ALRIMI="SUPABASE_URL=SUPABASE_URL:latest,SUPABASE_SERVICE_KEY=SUPABASE_SERVICE_KEY:latest,ALRIMI_KEY=ALRIMI_KEY:latest"
SEC_WATCH="SUPABASE_URL=SUPABASE_URL:latest,SUPABASE_SERVICE_KEY=SUPABASE_SERVICE_KEY:latest,TELEGRAM_BOT_TOKEN=TELEGRAM_BOT_TOKEN:latest"

SEC_REC="SUPABASE_URL=SUPABASE_URL:latest,SUPABASE_SERVICE_KEY=SUPABASE_SERVICE_KEY:latest,GEMINI_API_KEY=GEMINI_API_KEY:latest,TELEGRAM_BOT_TOKEN=TELEGRAM_BOT_TOKEN:latest"

if [[ $what == build || $what == all ]]; then
  $G artifacts repositories describe lumen --location "$REGION" >/dev/null 2>&1 || \
    $G artifacts repositories create lumen --repository-format docker --location "$REGION"
  $G builds submit --config cloud/cloudbuild.yaml --substitutions "_IMAGE=$IMAGE" .
fi

job() {  # 이름 · 작업 인자 · 제한 시간 · 비밀값
  local verb=create; $G run jobs describe "$1" --region "$REGION" >/dev/null 2>&1 && verb=update
  $G run jobs $verb "$1" --region "$REGION" --image "$IMAGE" --args "$2" --task-timeout "$3" \
    --max-retries 0 --memory 1Gi --cpu 1 --service-account "$RUNNER" --set-secrets "$4" \
    --update-env-vars LUMEN_BACKUP_BUCKET=lumen-math-516604-backups
}
if [[ $what == jobs || $what == all ]]; then
  job lumen-planner-night planner-night 50m "$SEC_PLANNER"
  job lumen-ultra-night   ultra-night   90m "$SEC_PLANNER"
  job lumen-rec-night     rec-night     60m "$SEC_REC"
  job lumen-ondemand      ondemand      65m "$SEC_ONDEMAND"
  job lumen-watch         watch         5m  "$SEC_WATCH"
  job lumen-hwsync-notify hwsync-notify 5m  "$SEC_WATCH"
  job lumen-digest        digest        5m  "$SEC_WATCH"
  job lumen-alrimi        alrimi        40m "$SEC_ALRIMI"
  job lumen-alrimi-probe  alrimi-probe  40m "$SEC_ALRIMI"
fi

sched() {  # 이름 · 시각표(한국시간) · 작업
  local uri="https://run.googleapis.com/v2/projects/$PROJECT/locations/$REGION/jobs/$3:run"
  local verb=create; $G scheduler jobs describe "$1" --location "$REGION" >/dev/null 2>&1 && verb=update
  $G scheduler jobs $verb http "$1" --location "$REGION" --schedule "$2" --time-zone Asia/Seoul \
    --uri "$uri" --http-method POST --oauth-service-account-email "$RUNNER"
}
if [[ $what == schedule || $what == all ]]; then
  sched lumen-planner-night "40 4 * * *"  lumen-planner-night
  sched lumen-ultra-night   "50 4 * * *"  lumen-ultra-night
  sched lumen-rec-night     "10 5 * * *"  lumen-rec-night
  sched lumen-ondemand      "*/5 0,9-23 * * *" lumen-ondemand   # 2026-12-05 GitHub 5분 작업에서 옮김
  sched lumen-watch         "30 6 * * *"  lumen-watch
  sched lumen-hwsync-notify "*/15 0,9-23 * * *" lumen-hwsync-notify
  sched lumen-digest        "30 7 * * *"  lumen-digest
  sched lumen-alrimi        "10 3 * * 0"  lumen-alrimi     # 일요일 03:10 학교알리미
fi
SEC_BOT="SUPABASE_URL=SUPABASE_URL:latest,SUPABASE_SERVICE_KEY=SUPABASE_SERVICE_KEY:latest,TELEGRAM_BOT_TOKEN=TELEGRAM_BOT_TOKEN:latest,TELEGRAM_WEBHOOK_SECRET=TELEGRAM_WEBHOOK_SECRET:latest"
if [[ $what == bot || $what == all ]]; then   # 텔레그램 명령 일꾼 (주소가 공개라 비밀 머리표로 막는다)
  $G run deploy lumen-tgbot --region "$REGION" --image "$IMAGE" --command node --args /app/cloud/tgbot.js \
    --service-account "$RUNNER" --set-secrets "$SEC_BOT" --memory 256Mi --cpu 1 --max-instances 1 --no-invoker-iam-check
fi
echo "끝: $what"

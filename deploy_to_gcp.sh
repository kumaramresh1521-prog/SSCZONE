#!/bin/bash
set -e

echo "=================================================="
echo "🚀 STARTING SSC ZONE DEPLOYMENT TO GOOGLE CLOUD"
echo "=================================================="

# Detect GCP Project ID
PROJECT_ID=$(gcloud config get-value project 2>/dev/null)
if [ -z "$PROJECT_ID" ] || [ "$PROJECT_ID" = "(unset)" ]; then
  PROJECT_ID="project-2f316930-f1ce-4f26-aa2"
  echo "⚠️ Project ID was unset, using default: $PROJECT_ID"
  gcloud config set project "$PROJECT_ID"
else
  echo "✅ Active Google Cloud Project: $PROJECT_ID"
fi

REGION="asia-south1"
SERVICE_NAME="ssczone"
IMAGE_URL="${REGION}-docker.pkg.dev/${PROJECT_ID}/cloud-run-source-deploy/${SERVICE_NAME}:latest"

echo ""
echo "📦 Step 1/2: Building & Pushing Docker container with Cloud Build..."
echo "--------------------------------------------------"
gcloud builds submit --config cloudbuild.yaml .

echo ""
echo "🚢 Step 2/2: Deploying to Google Cloud Run (${SERVICE_NAME})..."
echo "--------------------------------------------------"
gcloud run deploy "$SERVICE_NAME" \
  --image "$IMAGE_URL" \
  --region "$REGION" \
  --platform managed \
  --allow-unauthenticated \
  --port 8080 \
  --memory 2Gi \
  --cpu 2 \
  --min-instances 0 \
  --max-instances 10 \
  --cpu-throttling \
  --update-env-vars "NEXT_PUBLIC_APP_URL=https://ssczone.com,ADMIN_SECRET_KEY=ssczone-secure-gateway-2026"

echo ""
echo "⏱️ Ensuring free 4-minute keep-warm ping (prevents 20s Cloud Run cold starts)..."
echo "--------------------------------------------------"
SERVICE_URL=$(gcloud run services describe "$SERVICE_NAME" --region "$REGION" --format='value(status.url)' 2>/dev/null || true)
WARM_URI="https://ssczone.com/api/health?lite=1"
if [ -n "$SERVICE_URL" ] && [[ "$SERVICE_URL" != https://* ]]; then
  WARM_URI="https://ssczone.com/api/health?lite=1"
fi
if gcloud services enable cloudscheduler.googleapis.com --quiet 2>/dev/null; then
  if gcloud scheduler jobs describe ssczone-keep-warm --location="$REGION" >/dev/null 2>&1; then
    gcloud scheduler jobs update http ssczone-keep-warm \
      --location="$REGION" \
      --schedule="*/4 * * * *" \
      --uri="$WARM_URI" \
      --http-method=GET \
      --quiet 2>/dev/null || echo "⚠️ Could not update keep-warm scheduler job (non-fatal)."
  else
    gcloud scheduler jobs create http ssczone-keep-warm \
      --location="$REGION" \
      --schedule="*/4 * * * *" \
      --uri="$WARM_URI" \
      --http-method=GET \
      --quiet 2>/dev/null || echo "⚠️ Could not create keep-warm scheduler job (enable App Engine/Cloud Scheduler or use UptimeRobot)."
  fi
else
  echo "⚠️ Cloud Scheduler API skipped (enable later or ping $WARM_URI every 4m via free UptimeRobot)."
fi

echo ""
echo "=================================================="
echo "🎉 DEPLOYMENT SUCCESSFUL!"
echo "🌐 Live URL:"
echo "${SERVICE_URL:-https://ssczone.com}"
echo "=================================================="

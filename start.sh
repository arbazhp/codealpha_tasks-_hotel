#!/usr/bin/env bash
# ============================================================
# START SCRIPT: Student Grade Tracker
# Starts both Java backend (port 9090) and React frontend (port 5173)
# ============================================================

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_JAR="$PROJECT_DIR/backend/target/student-grade-tracker-1.0.0.jar"
FRONTEND_DIR="$PROJECT_DIR/frontend"
NODE="/Applications/ChatGPT.app/Contents/Resources/cua_node/bin/node"
VITE="$FRONTEND_DIR/node_modules/.bin/vite"

echo ""
echo "🎓 ========================================"
echo "   Student Grade Tracker — Starting Up"
echo "   ========================================"
echo ""

# Check Java
if ! command -v java &>/dev/null; then
  echo "❌ Java not found. Install JDK 17+ from https://adoptium.net/"
  exit 1
fi
echo "✅ Java: $(java -version 2>&1 | head -1)"

# Kill anything on our ports
lsof -ti:9090 | xargs kill -9 2>/dev/null
lsof -ti:5173 | xargs kill -9 2>/dev/null
sleep 1

# Start Java backend
echo ""
echo "🚀 Starting Java Spring Boot backend on http://localhost:9090 ..."
java -jar "$BACKEND_JAR" > /tmp/student-grade-backend.log 2>&1 &
BACKEND_PID=$!

# Wait for backend
echo "⏳ Waiting for backend..."
for i in {1..20}; do
  if curl -s http://localhost:9090/api/students >/dev/null 2>&1; then
    echo "✅ Java backend is UP!"
    break
  fi
  sleep 1
done

# Start React frontend
echo ""
echo "🚀 Starting React frontend on http://localhost:5173 ..."
cd "$FRONTEND_DIR"
"$NODE" "$VITE" --port 5173 --host > /tmp/student-grade-frontend.log 2>&1 &
FRONTEND_PID=$!
sleep 3

echo ""
echo "=============================================="
echo "  🎓 Student Grade Tracker is RUNNING!"
echo ""
echo "  📍 Frontend (React):  http://localhost:5173"
echo "  📍 Backend  (Java):   http://localhost:9090/api/students"
echo ""
echo "  Press Ctrl+C to stop both servers."
echo "=============================================="
echo ""

trap "echo ''; echo '🛑 Stopping servers...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM
wait

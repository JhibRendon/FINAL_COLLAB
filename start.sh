#!/bin/bash
# Startup script for development servers

echo "🔴 Killing old processes..."
pkill -f "node" || true
pkill -f "npm run dev" || true
sleep 2

echo "🟢 Starting server on port 5001..."
cd "D:/Downloads/FINAAL_SA/FINAL_COLLAB_BACKUP_COM/IPT2_Student-Donation-Drive-Management-System/server"
PORT=5001 npm run dev &
SERVER_PID=$!

sleep 3

echo "🟢 Starting client..."
cd "D:/Downloads/FINAAL_SA/FINAL_COLLAB_BACKUP_COM/IPT2_Student-Donation-Drive-Management-System/client"
npm run dev &

echo "✅ Both servers started!"
echo "   📱 Client: http://localhost:5174"
echo "   🔌 Server: http://localhost:5001"
echo ""
echo "Press Ctrl+C to stop"
wait

#!/bin/bash

# Get admin token
TOKEN=$(curl -s -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@elementedge.com.ng","password":"Admin@ElementEdge2024"}' \
  | grep -o '"token":"[^"]*' | cut -d'"' -f4)

echo "✅ Admin token: ${TOKEN:0:20}..."

# Get students
STUDENTS=$(curl -s -X GET http://localhost:5001/api/admin/students \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json")

STUDENT_ID=$(echo $STUDENTS | grep -o '"_id":"[^"]*' | head -2 | tail -1 | cut -d'"' -f4)
COURSE_ID=$(echo $STUDENTS | grep -o '"_id":"[^"]*' | head -4 | tail -1 | cut -d'"' -f4)

echo "📍 Student ID: $STUDENT_ID"
echo "📍 Course ID: $COURSE_ID"

# Create certificate
RESPONSE=$(curl -s -X POST http://localhost:5001/api/admin/certificates \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"studentId\":\"$STUDENT_ID\",\"courseId\":\"$COURSE_ID\",\"title\":\"Professional Certificate of Completion\",\"description\":\"This certifies successful course completion.\"}")

echo "📄 Response: $RESPONSE"

CERT_ID=$(echo $RESPONSE | grep -o '"_id":"[^"]*' | head -1 | cut -d'"' -f4)
echo "✅ Certificate ID: $CERT_ID"
echo "🔗 Verification URL: http://localhost:3001/verify/$CERT_ID"
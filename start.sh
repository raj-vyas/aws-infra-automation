#!/bin/bash

echo "Starting AWS Infrastructure Automation Platform..."

# Check if MySQL is running
if ! pgrep -x "mysqld" > /dev/null; then
    echo "MySQL is not running. Please start MySQL first."
    exit 1
fi

# Check if database exists
if ! mysql -u raj -praj -e "USE aws_infra_automation;" 2>/dev/null; then
    echo "Setting up database..."
    mysql -u raj -praj < database/schema.sql
    echo "Database created successfully!"
fi

# Start backend
echo "Starting backend server..."
cd backend
npm install > /dev/null 2>&1
npm start &
BACKEND_PID=$!

# Wait for backend to start
sleep 3

# Start frontend
echo "Starting frontend server..."
cd ../frontend
npm install > /dev/null 2>&1
npm start &
FRONTEND_PID=$!

echo ""
echo "Platform started successfully!"
echo ""
echo "Frontend: http://localhost:5001"
echo "Backend:  http://localhost:5000"
echo ""
echo "Login credentials:"
echo "   Username: admin"
echo "   Password: admin123"
echo ""
echo "Press Ctrl+C to stop all services"

# Wait for interrupt
trap "echo ''; echo 'Stopping services...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; pkill -f 'npm start' 2>/dev/null; pkill -f 'react-scripts start' 2>/dev/null; pkill -f 'node server.js' 2>/dev/null; exit 0" INT
wait
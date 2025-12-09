#!/bin/bash

# Distributed Online Exam System - Startup Script

echo "========================================"
echo "  Distributed Online Exam System"
echo "  Parallel Grading Demo"
echo "========================================"

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Install requirements
echo "Installing dependencies..."
pip install -r requirements.txt

# Create necessary directories
mkdir -p data
mkdir -p logs

# Check if questions.json exists, create if not
if [ ! -f "data/questions.json" ]; then
    echo "Creating sample questions..."
    cp sample_questions.json data/questions.json 2>/dev/null || echo "Please create questions.json in data directory"
fi

# Start the Flask server
echo "Starting Flask server on port 5000..."
echo "Access the system at: http://localhost:5000"
echo ""
echo "Available endpoints:"
echo "  GET  /              - Web interface"
echo "  GET  /api/questions - Get exam questions"
echo "  POST /api/submit    - Submit exam answers"
echo "  GET  /api/performance - Performance metrics"
echo ""
echo "Press Ctrl+C to stop the server"
echo ""

# Run the Flask app
cd backend
export FLASK_APP=app.py
export FLASK_ENV=development
python -m flask run --host=0.0.0.0 --port=5000
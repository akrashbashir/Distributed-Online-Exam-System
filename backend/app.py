from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import json
import time
import threading
from queue import Queue
import os
from datetime import datetime
app = Flask(__name__, static_folder='../frontend')
CORS(app)

# Global variables
exam_sessions = {}
results_queue = Queue()
grading_nodes = []

class GradingNode:
    def __init__(self, node_id):
        self.node_id = node_id
        self.is_active = True
        self.graded_count = 0

# Load exam questions
def load_questions():
    try:
        with open('data/questions.json', 'r') as f:
            return json.load(f)
    except Exception as e:
        print(f"Error loading questions: {e}")
        # Default questions if file doesn't exist
        return {
            "exam_id": "midterm_2024",
            "exam_name": "Parallel & Distributed Computing Midterm",
            "duration_minutes": 60,
            "total_questions": 10,
            "questions": [
                {
                    "id": 1,
                    "question": "What is the capital of France?",
                    "options": ["London", "Berlin", "Paris", "Madrid"],
                    "correct_answer": "Paris",
                    "points": 10
                },
                {
                    "id": 2,
                    "question": "Which programming language is known for its use in data science?",
                    "options": ["Java", "Python", "C++", "JavaScript"],
                    "correct_answer": "Python",
                    "points": 10
                }
            ]
        }

# Parallel grading function
def parallel_grade_answers(student_answers, node_id):
    """Grade answers using parallel processing simulation"""
    questions = load_questions()["questions"]
    total_score = 0
    results = []
    
    for answer in student_answers:
        question_id = answer["question_id"]
        student_answer = answer["answer"]
        
        # Find the question
        question = next((q for q in questions if q["id"] == question_id), None)
        
        if question:
            is_correct = (student_answer == question["correct_answer"])
            score = question["points"] if is_correct else 0
            total_score += score
            
            results.append({
                "question_id": question_id,
                "student_answer": student_answer,
                "correct_answer": question["correct_answer"],
                "is_correct": is_correct,
                "score": score,
                "max_points": question["points"]
            })
        else:
            results.append({
                "question_id": question_id,
                "student_answer": student_answer,
                "correct_answer": "N/A",
                "is_correct": False,
                "score": 0,
                "max_points": 0
            })
    
    # Simulate processing time - reduced for better UX
    time.sleep(0.01 * len(student_answers))  # 10ms per answer
    
    return {
        "node_id": node_id,
        "total_score": total_score,
        "detailed_results": results,
        "timestamp": datetime.now().isoformat()
    }

# Distributed grading manager
def distribute_grading(student_answers, student_id):
    """Distribute grading across multiple nodes"""
    num_questions = len(student_answers)
    
    # Determine number of grading nodes to use
    num_nodes = min(4, num_questions)  # Use up to 4 nodes
    if num_nodes < 1:
        num_nodes = 1
    
    # Split answers among nodes
    chunks = []
    chunk_size = num_questions // num_nodes
    remainder = num_questions % num_nodes
    
    start = 0
    for i in range(num_nodes):
        end = start + chunk_size + (1 if i < remainder else 0)
        if start < end:  # Only add non-empty chunks
            chunks.append(student_answers[start:end])
        start = end
    
    # Remove empty chunks
    chunks = [chunk for chunk in chunks if chunk]
    
    # Create grading threads
    threads = []
    results = []
    
    def grade_chunk(chunk, node_id, result_container):
        result = parallel_grade_answers(chunk, node_id)
        result_container.append(result)
    
    # Start grading in parallel
    for i, chunk in enumerate(chunks):
        if chunk:
            result = []
            thread = threading.Thread(
                target=grade_chunk,
                args=(chunk, i, result)
            )
            thread.start()
            threads.append((thread, result))
    
    # Wait for all threads to complete
    for thread, result in threads:
        thread.join()
        if result:
            results.extend(result)
    
    # Combine results
    total_score = sum(r["total_score"] for r in results)
    detailed_results = []
    for r in results:
        detailed_results.extend(r["detailed_results"])
    
    # Calculate max possible score
    questions = load_questions()["questions"]
    max_score = sum(q["points"] for q in questions if any(a["question_id"] == q["id"] for a in student_answers))
    
    return {
        "student_id": student_id,
        "total_score": total_score,
        "max_score": max_score,
        "detailed_results": detailed_results,
        "grading_nodes_used": len(results),
        "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }

# Routes
@app.route('/')
def serve_frontend():
    return send_from_directory('../frontend', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory('../frontend', path)

@app.route('/api/questions')
def get_questions():
    try:
        questions = load_questions()
        # Remove correct answers before sending to student
        safe_questions = questions.copy()
        for q in safe_questions["questions"]:
            q.pop("correct_answer", None)
            q.pop("points", None)  # Remove points too if not needed in frontend
        return jsonify(safe_questions)
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/submit', methods=['POST'])
def submit_exam():
    try:
        data = request.get_json()
        if not data:
            return jsonify({"error": "No data provided"}), 400
            
        student_id = data.get("student_id", "anonymous")
        answers = data.get("answers", [])
        
        if not answers:
            return jsonify({"error": "No answers provided"}), 400
        
        print(f"📝 Grading exam for student: {student_id}, Questions: {len(answers)}")
        
        # Start distributed grading
        start_time = time.time()
        result = distribute_grading(answers, student_id)
        end_time = time.time()
        
        # Add timing information
        result["grading_time"] = round(end_time - start_time, 3)
        result["questions_graded"] = len(answers)
        
        # Store result
        results_queue.put(result)
        save_result(result)
        
        # Return result without detailed results for security
        safe_result = {
            "student_id": result["student_id"],
            "total_score": result["total_score"],
            "max_score": result["max_score"],
            "grading_time": result["grading_time"],
            "nodes_used": result["grading_nodes_used"],
            "questions_graded": result["questions_graded"],
            "timestamp": result["timestamp"]
        }
        
        return jsonify(safe_result)
        
    except Exception as e:
        print(f"❌ Error in submit_exam: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/results', methods=['GET'])
def get_all_results():
    """Get all results for system status"""
    try:
        if os.path.exists('data/results.json'):
            with open('data/results.json', 'r') as f:
                results = json.load(f)
            return jsonify(results)
        return jsonify([])
    except Exception as e:
        print(f"Error reading results: {e}")
        return jsonify([])

@app.route('/api/results/<student_id>', methods=['GET'])
def get_student_results(student_id):
    """Get results for specific student"""
    try:
        if os.path.exists('data/results.json'):
            with open('data/results.json', 'r') as f:
                all_results = json.load(f)
            
            student_results = [r for r in all_results if r.get("student_id") == student_id]
            return jsonify(student_results)
        return jsonify([])
    except Exception as e:
        print(f"Error reading student results: {e}")
        return jsonify([])

@app.route('/api/performance', methods=['GET'])
def get_performance():
    """Endpoint to test grading performance with different node counts"""
    try:
        test_cases = []
        
        # Generate test answers (use all questions)
        questions = load_questions()["questions"]
        
        # Create multiple test sets
        test_sets = []
        for multiplier in [1, 2, 3]:  # Test with 10, 20, 30 questions
            test_answers = []
            for _ in range(multiplier):
                for q in questions:
                    test_answers.append({
                        "question_id": q["id"],
                        "answer": q["correct_answer"]  # All correct for testing
                    })
            test_sets.append(test_answers)
        
        # Test with different node counts
        for node_count in [1, 2, 4]:
            test_results = []
            
            for test_answers in test_sets:
                # Split answers
                chunks = []
                chunk_size = len(test_answers) // node_count
                remainder = len(test_answers) % node_count
                
                start = 0
                for i in range(node_count):
                    end = start + chunk_size + (1 if i < remainder else 0)
                    if start < end:
                        chunks.append(test_answers[start:end])
                    start = end
                
                # Time the grading
                start_time = time.time()
                
                threads = []
                results = []
                
                def grade_test_chunk(chunk, node_id, result_container):
                    result = parallel_grade_answers(chunk, node_id)
                    result_container.append(result)
                
                for i, chunk in enumerate(chunks):
                    if chunk:
                        result = []
                        thread = threading.Thread(
                            target=grade_test_chunk,
                            args=(chunk, i, result)
                        )
                        thread.start()
                        threads.append((thread, result))
                
                for thread, result in threads:
                    thread.join()
                    if result:
                        results.extend(result)
                
                end_time = time.time()
                
                test_results.append({
                    "questions": len(test_answers),
                    "grading_time": round(end_time - start_time, 3),
                    "total_score": sum(r["total_score"] for r in results)
                })
            
            # Calculate average throughput
            avg_time = sum(r["grading_time"] for r in test_results) / len(test_results)
            avg_questions = sum(r["questions"] for r in test_results) / len(test_results)
            throughput = round(avg_questions / avg_time, 2) if avg_time > 0 else 0
            
            test_cases.append({
                "nodes": node_count,
                "grading_time": round(avg_time, 3),
                "questions": int(avg_questions),
                "throughput": throughput,
                "total_score": 100  # Perfect score for test
            })
        
        return jsonify(test_cases)
        
    except Exception as e:
        print(f"❌ Error in performance test: {str(e)}")
        return jsonify({"error": str(e)}), 500

@app.route('/api/system-status', methods=['GET'])
def get_system_status():
    """Get system status information"""
    try:
        total_submissions = 0
        avg_grading_time = 0
        
        if os.path.exists('data/results.json'):
            with open('data/results.json', 'r') as f:
                results = json.load(f)
                total_submissions = len(results)
                if results:
                    avg_grading_time = sum(r.get("grading_time", 0) for r in results) / len(results)
        
        return jsonify({
            "total_submissions": total_submissions,
            "avg_grading_time": round(avg_grading_time, 3),
            "active_nodes": 4,
            "system_status": "operational",
            "uptime": time.time() - app_start_time if 'app_start_time' in globals() else 0
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

def save_result(result):
    """Save result to JSON file"""
    try:
        # Ensure data directory exists
        if not os.path.exists('data'):
            os.makedirs('data')
        
        results_file = 'data/results.json'
        
        # Read existing results
        if os.path.exists(results_file):
            try:
                with open(results_file, 'r') as f:
                    all_results = json.load(f)
            except json.JSONDecodeError:
                all_results = []
            except Exception as e:
                print(f"Error reading results: {e}")
                all_results = []
        else:
            all_results = []
        
        # Add new result
        all_results.append(result)
        
        # Write back
        with open(results_file, 'w') as f:
            json.dump(all_results, f, indent=2, default=str)
        
        print(f"✅ Result saved for student: {result.get('student_id', 'unknown')}")
            
    except Exception as e:
        print(f"❌ Error saving result: {e}")

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "service": "distributed-exam-system"
    })

if __name__ == '__main__':
    # Initialize grading nodes
    for i in range(8):
        grading_nodes.append(GradingNode(i))
    
    # Create data directory if it doesn't exist
    if not os.path.exists('data'):
        os.makedirs('data')
    
    # Create results.json if it doesn't exist
    results_file = 'data/results.json'
    if not os.path.exists(results_file):
        with open(results_file, 'w') as f:
            json.dump([], f)
        print("📁 Created results.json file")
    
    # Create questions.json if it doesn't exist
    questions_file = 'data/questions.json'
    if not os.path.exists(questions_file):
        with open(questions_file, 'w') as f:
            json.dump(load_questions(), f, indent=2)
        print("📝 Created sample questions file")
    
    # Record app start time for uptime calculation
    app_start_time = time.time()
    
    print("🚀 Starting Distributed Online Exam System...")
    print("🌐 Server running at http://localhost:5000")
    print("📊 API Endpoints:")
    print("   GET  /                    - Web interface")
    print("   GET  /api/questions       - Get exam questions")
    print("   POST /api/submit          - Submit exam answers")
    print("   GET  /api/results         - Get all results")
    print("   GET  /api/performance     - Performance metrics")
    print("   GET  /api/system-status   - System status")
    print("   GET  /api/health          - Health check")
    print("\n⚡ Ready to accept connections!")
    print("Press Ctrl+C to stop the server")
    print("=" * 50)
    
    app.run(debug=True, host='0.0.0.0', port=5000, threaded=True)
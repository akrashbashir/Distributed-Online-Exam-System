from flask import Blueprint, request, jsonify
import json
import time

exam_bp = Blueprint('exam', __name__)

@exam_bp.route('/questions', methods=['GET'])
def get_questions():
    """Get exam questions (without answers)"""
    try:
        with open('data/questions.json', 'r') as f:
            data = json.load(f)
        
        # Remove correct answers for security
        for q in data['questions']:
            if 'correct_answer' in q:
                del q['correct_answer']
        
        return jsonify(data)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@exam_bp.route('/submit', methods=['POST'])
def submit_exam():
    """Submit exam for grading"""
    try:
        data = request.get_json()
        if not data:
            return jsonify({'error': 'No data provided'}), 400
        
        # Validate data
        if 'answers' not in data:
            return jsonify({'error': 'No answers provided'}), 400
        
        # Process submission
        result = {
            'student_id': data.get('student_id', 'anonymous'),
            'timestamp': time.strftime('%Y-%m-%d %H:%M:%S'),
            'status': 'graded'
        }
        
        return jsonify(result)
    except Exception as e:
        return jsonify({'error': str(e)}), 500
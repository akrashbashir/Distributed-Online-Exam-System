import json
import re

def validate_student_id(student_id):
    """Validate student ID format"""
    if not student_id or not isinstance(student_id, str):
        return False
    
    # Simple validation: alphanumeric with underscores
    pattern = r'^[A-Za-z0-9_\-]+$'
    return bool(re.match(pattern, student_id))

def validate_answer_format(answer):
    """Validate answer object format"""
    required_fields = ['question_id', 'answer']
    
    if not isinstance(answer, dict):
        return False
    
    for field in required_fields:
        if field not in answer:
            return False
    
    # Validate types
    if not isinstance(answer['question_id'], int):
        return False
    
    if not isinstance(answer['answer'], str):
        return False
    
    return True

def validate_exam_submission(data):
    """Validate complete exam submission"""
    if not data or not isinstance(data, dict):
        return False, "Invalid data format"
    
    # Check required fields
    if 'answers' not in data:
        return False, "Missing answers field"
    
    if not isinstance(data['answers'], list):
        return False, "Answers must be a list"
    
    # Validate each answer
    for i, answer in enumerate(data['answers']):
        if not validate_answer_format(answer):
            return False, f"Invalid answer format at index {i}"
    
    # Validate student ID if provided
    if 'student_id' in data and not validate_student_id(data['student_id']):
        return False, "Invalid student ID format"
    
    return True, "Valid submission"

def load_and_validate_questions():
    """Load questions from file and validate structure"""
    try:
        with open('data/questions.json', 'r') as f:
            data = json.load(f)
        
        required_fields = ['exam_id', 'questions']
        for field in required_fields:
            if field not in data:
                return False, f"Missing field: {field}", None
        
        if not isinstance(data['questions'], list):
            return False, "Questions must be a list", None
        
        # Validate each question
        for i, q in enumerate(data['questions']):
            question_fields = ['id', 'question', 'options', 'correct_answer', 'points']
            for field in question_fields:
                if field not in q:
                    return False, f"Question {i+1} missing field: {field}", None
            
            if not isinstance(q['options'], list) or len(q['options']) < 2:
                return False, f"Question {i+1} must have at least 2 options", None
            
            if q['correct_answer'] not in q['options']:
                return False, f"Question {i+1} correct answer not in options", None
        
        return True, "Valid questions", data
    
    except json.JSONDecodeError:
        return False, "Invalid JSON format", None
    except FileNotFoundError:
        return False, "Questions file not found", None
    except Exception as e:
        return False, str(e), None

# Test the validators
if __name__ == "__main__":
    print("Testing validators...")
    
    # Test student ID validation
    test_ids = ["STU123", "2024_001", "john_doe", "", "invalid@id"]
    for sid in test_ids:
        print(f"Student ID '{sid}': {validate_student_id(sid)}")
    
    # Test answer validation
    test_answer = {"question_id": 1, "answer": "Paris"}
    print(f"\nAnswer validation: {validate_answer_format(test_answer)}")
    
    # Test submission validation
    test_submission = {
        "student_id": "STU123",
        "answers": [{"question_id": 1, "answer": "Paris"}]
    }
    valid, message = validate_exam_submission(test_submission)
    print(f"\nSubmission validation: {valid} - {message}")
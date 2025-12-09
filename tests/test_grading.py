import unittest
import sys
import os
import json
import time

sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'backend'))

from grading import ParallelGradingSystem

class TestParallelGrading(unittest.TestCase):
    
    def setUp(self):
        """Set up test data"""
        self.grader = ParallelGradingSystem()
        
        # Create test questions file
        test_questions = {
            "exam_id": "test_exam",
            "questions": [
                {
                    "id": 1,
                    "question": "Test question 1",
                    "options": ["A", "B", "C", "D"],
                    "correct_answer": "B",
                    "points": 10
                },
                {
                    "id": 2,
                    "question": "Test question 2",
                    "options": ["X", "Y", "Z"],
                    "correct_answer": "X",
                    "points": 5
                }
            ]
        }
        
        # Ensure data directory exists
        os.makedirs('data', exist_ok=True)
        
        with open('data/questions.json', 'w') as f:
            json.dump(test_questions, f)
        
        # Create test answers
        self.test_answers = [
            {"question_id": 1, "answer": "B"},  # Correct
            {"question_id": 2, "answer": "X"},  # Correct
            {"question_id": 1, "answer": "A"},  # Wrong
            {"question_id": 2, "answer": "Y"}   # Wrong
        ]
    
    def test_grade_chunk(self):
        """Test grading a single chunk"""
        result = self.grader.grade_chunk(self.test_answers[:2], 0)
        
        self.assertEqual(result['node_id'], 0)
        self.assertEqual(result['chunk_size'], 2)
        self.assertEqual(result['total_score'], 15)  # 10 + 5
        
        details = result['details']
        self.assertEqual(len(details), 2)
        
        # Check first answer (correct)
        self.assertTrue(details[0]['is_correct'])
        self.assertEqual(details[0]['score'], 10)
        
        # Check second answer (correct)
        self.assertTrue(details[1]['is_correct'])
        self.assertEqual(details[1]['score'], 5)
    
    def test_distribute_grading_single_node(self):
        """Test grading with single node"""
        result = self.grader.distribute_grading(self.test_answers, num_nodes=1)
        
        self.assertEqual(result['nodes_used'], 1)
        self.assertEqual(result['total_score'], 15)  # Only first two are correct
        
        # Check all answers were graded
        self.assertEqual(len(result['details']), 4)
    
    def test_distribute_grading_multiple_nodes(self):
        """Test grading with multiple nodes"""
        # Create more test answers for meaningful distribution
        more_answers = self.test_answers * 3  # 12 answers total
        
        for nodes in [1, 2, 4]:
            start_time = time.time()
            result = self.grader.distribute_grading(more_answers, num_nodes=nodes)
            end_time = time.time()
            
            self.assertEqual(result['nodes_used'], min(nodes, 4))
            self.assertEqual(len(result['details']), len(more_answers))
            
            print(f"Nodes: {nodes}, Time: {end_time - start_time:.3f}s, "
                  f"Score: {result['total_score']}")
    
    def test_performance_scaling(self):
        """Test that more nodes improve performance"""
        # Create large batch of answers
        large_batch = []
        for i in range(100):
            large_batch.append({
                "question_id": (i % 2) + 1,
                "answer": "B" if (i % 2) == 0 else "X"
            })
        
        times = []
        for nodes in [1, 2, 4]:
            start_time = time.time()
            self.grader.distribute_grading(large_batch[:20], num_nodes=nodes)
            end_time = time.time()
            times.append(end_time - start_time)
        
        print(f"\nPerformance scaling:")
        print(f"  1 node:  {times[0]:.3f}s")
        print(f"  2 nodes: {times[1]:.3f}s")
        print(f"  4 nodes: {times[2]:.3f}s")
        
        # With more nodes, time should generally decrease
        # (may not hold for very small batches due to overhead)
        self.assertTrue(times[0] >= times[1] or times[0] >= times[2])
    
    def test_error_handling(self):
        """Test error cases"""
        # Empty answers
        result = self.grader.distribute_grading([], num_nodes=2)
        self.assertIn('error', result)
        
        # Invalid answer format
        invalid_answers = [{"wrong": "format"}]
        result = self.grader.distribute_grading(invalid_answers, num_nodes=1)
        # Should handle gracefully
        self.assertIn('details', result)
    
    def test_performance_data_structure(self):
        """Test performance data collection"""
        performance_data = self.grader.test_performance(40)
        
        self.assertTrue(len(performance_data) > 0)
        
        for data in performance_data:
            self.assertIn('nodes', data)
            self.assertIn('grading_time', data)
            self.assertIn('throughput', data)
            self.assertIn('questions', data)
            
            # Throughput should be positive
            self.assertGreater(data['throughput'], 0)
    
    def tearDown(self):
        """Clean up test files"""
        if os.path.exists('data/questions.json'):
            os.remove('data/questions.json')

def run_tests():
    """Run all tests"""
    print("Running Parallel Grading System Tests...")
    print("=" * 60)
    
    suite = unittest.TestLoader().loadTestsFromTestCase(TestParallelGrading)
    runner = unittest.TextTestRunner(verbosity=2)
    result = runner.run(suite)
    
    print("\n" + "=" * 60)
    print(f"Tests Run: {result.testsRun}")
    print(f"Failures: {len(result.failures)}")
    print(f"Errors: {len(result.errors)}")
    
    return len(result.failures) == 0 and len(result.errors) == 0

if __name__ == '__main__':
    success = run_tests()
    sys.exit(0 if success else 1)
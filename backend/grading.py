import multiprocessing
import time
import json
from typing import List, Dict, Any
import concurrent.futures
import statistics

class ParallelGrader:
    def __init__(self, max_workers: int = 4):
        self.max_workers = max_workers
        self.performance_metrics = []
    
    def grade_single_answer(self, answer_data: Dict) -> Dict:
        """Grade a single answer (simulated heavy computation)"""
        question_id = answer_data["question_id"]
        student_answer = answer_data["answer"]
        
        # Simulate complex grading logic
        time.sleep(0.1)  # Simulate computation time
        
        # Mock grading logic
        is_correct = len(student_answer) > 2  # Simple mock logic
        score = 5 if is_correct else 0
        
        return {
            "question_id": question_id,
            "student_answer": student_answer,
            "is_correct": is_correct,
            "score": score,
            "graded_by": multiprocessing.current_process().name
        }
    
    def grade_batch(self, batch: List[Dict]) -> List[Dict]:
        """Grade a batch of answers using multiprocessing"""
        start_time = time.time()
        
        with concurrent.futures.ProcessPoolExecutor(max_workers=self.max_workers) as executor:
            results = list(executor.map(self.grade_single_answer, batch))
        
        end_time = time.time()
        
        # Record performance
        self.performance_metrics.append({
            "batch_size": len(batch),
            "workers": self.max_workers,
            "time_taken": end_time - start_time,
            "timestamp": time.time()
        })
        
        return results
    
    def grade_distributed(self, all_answers: List[Dict], num_nodes: int = 4) -> Dict:
        """Distribute grading across multiple nodes"""
        start_time = time.time()
        
        # Split answers into chunks for each node
        chunk_size = len(all_answers) // num_nodes
        chunks = []
        
        for i in range(num_nodes):
            start_idx = i * chunk_size
            end_idx = start_idx + chunk_size if i < num_nodes - 1 else len(all_answers)
            chunks.append(all_answers[start_idx:end_idx])
        
        # Grade chunks in parallel
        with concurrent.futures.ProcessPoolExecutor(max_workers=num_nodes) as executor:
            futures = [executor.submit(self.grade_batch, chunk) for chunk in chunks]
            results = []
            
            for future in concurrent.futures.as_completed(futures):
                results.extend(future.result())
        
        # Calculate total score
        total_score = sum(result["score"] for result in results)
        
        end_time = time.time()
        
        return {
            "total_score": total_score,
            "detailed_results": results,
            "grading_time": end_time - start_time,
            "nodes_used": num_nodes,
            "questions_graded": len(all_answers)
        }
    
    def get_performance_stats(self) -> Dict:
        """Get performance statistics"""
        if not self.performance_metrics:
            return {}
        
        times = [m["time_taken"] for m in self.performance_metrics]
        
        return {
            "total_grading_sessions": len(self.performance_metrics),
            "avg_time": statistics.mean(times),
            "min_time": min(times),
            "max_time": max(times),
            "throughput": sum(m["batch_size"] for m in self.performance_metrics) / sum(times)
        }

# Example usage
if __name__ == "__main__":
    grader = ParallelGrader(max_workers=4)
    
    # Test data
    test_answers = [
        {"question_id": i, "answer": f"Answer {i}"}
        for i in range(100)
    ]
    
    # Test different configurations
    for nodes in [1, 2, 4, 8]:
        result = grader.grade_distributed(test_answers[:20], num_nodes=nodes)
        print(f"Nodes: {nodes}, Time: {result['grading_time']:.2f}s, Score: {result['total_score']}")
    
    print("\nPerformance Stats:")
    print(json.dumps(grader.get_performance_stats(), indent=2))
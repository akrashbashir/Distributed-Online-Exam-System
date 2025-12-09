// State Management
let currentQuestions = [];
let selectedAnswers = {};
let currentQuestionIndex = 0;
let performanceChart = null;
let isSubmitting = false;

// Initialize Application
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Distributed Exam System Initialized');
    initializeApp();
});

// Initialize App
function initializeApp() {
    // Setup event listeners
    setupEventListeners();
    
    // Render initial nodes
    renderNodes(4);
    
    // Update system stats
    updateSystemStats();
    
    // Animate elements on load
    animateOnLoad();
    
    // Show welcome notification
    setTimeout(() => {
        showNotification('Welcome to Parallel Exam System!', 'info');
    }, 1000);
}

// Setup Event Listeners
function setupEventListeners() {
    // Student ID input - Enter key support
    const studentIdInput = document.getElementById('studentId');
    studentIdInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            loadExam();
        }
    });
    
    // Input focus effects
    studentIdInput.addEventListener('focus', function() {
        this.parentElement.classList.add('focused');
    });
    
    studentIdInput.addEventListener('blur', function() {
        this.parentElement.classList.remove('focused');
    });
    
    // Option selection animation
    document.addEventListener('click', function(e) {
        if (e.target.closest('.option')) {
            const option = e.target.closest('.option');
            if (!option.classList.contains('selected')) {
                option.style.animation = 'pulse 0.3s';
                setTimeout(() => {
                    option.style.animation = '';
                }, 300);
            }
        }
    });
    
    // Add ripple effect to buttons
    setupRippleEffects();
    
    // Setup tooltip buttons
    setupTooltips();
}

// Setup Ripple Effects for Buttons
function setupRippleEffects() {
    document.querySelectorAll('.btn-primary, .btn-outline, .btn-small, .btn-start').forEach(button => {
        button.addEventListener('click', function(e) {
            // Check if ripple already exists
            if (this.querySelector('.ripple')) return;
            
            const ripple = document.createElement('span');
            const rect = this.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;
            
            ripple.style.cssText = `
                position: absolute;
                border-radius: 50%;
                background: rgba(255, 255, 255, 0.4);
                transform: scale(0);
                width: ${size}px;
                height: ${size}px;
                left: ${x}px;
                top: ${y}px;
                animation: ripple-animation 0.6s linear;
                pointer-events: none;
            `;
            ripple.classList.add('ripple');
            
            this.style.position = 'relative';
            this.style.overflow = 'hidden';
            this.appendChild(ripple);
            
            setTimeout(() => {
                if (ripple.parentNode === this) {
                    this.removeChild(ripple);
                }
            }, 600);
        });
    });
}

// Setup Tooltips for Buttons
function setupTooltips() {
    document.querySelectorAll('[data-tooltip]').forEach(button => {
        button.addEventListener('mouseenter', function() {
            const tooltip = document.createElement('div');
            tooltip.className = 'tooltip';
            tooltip.textContent = this.getAttribute('data-tooltip');
            
            const rect = this.getBoundingClientRect();
            tooltip.style.cssText = `
                position: fixed;
                background: rgba(0, 0, 0, 0.9);
                color: white;
                padding: 6px 12px;
                border-radius: 6px;
                font-size: 0.75rem;
                font-weight: 500;
                white-space: nowrap;
                z-index: 10000;
                pointer-events: none;
                transform: translateX(-50%);
                left: ${rect.left + rect.width / 2}px;
                top: ${rect.top - 40}px;
                opacity: 0;
                animation: tooltip-fade-in 0.2s ease forwards;
            `;
            
            document.body.appendChild(tooltip);
            
            // Store reference for removal
            this._tooltip = tooltip;
        });
        
        button.addEventListener('mouseleave', function() {
            if (this._tooltip) {
                this._tooltip.style.animation = 'tooltip-fade-out 0.2s ease forwards';
                setTimeout(() => {
                    if (this._tooltip && this._tooltip.parentNode) {
                        this._tooltip.parentNode.removeChild(this._tooltip);
                        this._tooltip = null;
                    }
                }, 200);
            }
        });
    });
}

// Animate elements on page load
function animateOnLoad() {
    const elements = document.querySelectorAll('.card, .status-badge, .info-item');
    elements.forEach((el, index) => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
        }, index * 100);
    });
}

// Load Exam Function
async function loadExam() {
    const studentId = document.getElementById('studentId').value.trim();
    
    // Validation
    if (!studentId) {
        showNotification('Please enter your Student ID', 'error');
        document.getElementById('studentId').focus();
        return;
    }
    
    // Update current user display
    updateCurrentUser(studentId);
    
    try {
        showLoading('Loading exam questions...', 'fas fa-spinner fa-spin');
        
        // Add loading state to start button
        const startBtn = document.querySelector('.btn-start');
        if (startBtn) {
            startBtn.classList.add('loading');
            startBtn.disabled = true;
            startBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
        }
        
        const response = await fetch('http://localhost:5000/api/questions');
        
        if (!response.ok) {
            throw new Error(`Server responded with ${response.status}`);
        }
        
        const data = await response.json();
        
        // Store questions and reset state
        currentQuestions = data.questions;
        selectedAnswers = {};
        currentQuestionIndex = 0;
        
        // Update UI
        document.getElementById('submitBtn').disabled = false;
        document.getElementById('submitBtn').innerHTML = '<i class="fas fa-paper-plane"></i> Submit Exam';
        document.getElementById('submitBtn').classList.remove('loading');
        
        // Render first question
        renderQuestion(0);
        
        // Reset start button
        if (startBtn) {
            startBtn.classList.remove('loading');
            startBtn.disabled = false;
            startBtn.innerHTML = '<i class="fas fa-play"></i> Start Exam';
        }
        
        // Show success notification
        hideLoading();
        showNotification(`Exam loaded successfully! ${currentQuestions.length} questions ready`, 'success');
        
        // Add success animation to start button
        if (startBtn) {
            startBtn.classList.add('btn-success');
            setTimeout(() => {
                startBtn.style.animation = 'pulse 2s';
                setTimeout(() => {
                    startBtn.style.animation = '';
                }, 2000);
            }, 100);
        }
        
    } catch (error) {
        console.error('Error loading exam:', error);
        hideLoading();
        
        // Reset start button on error
        const startBtn = document.querySelector('.btn-start');
        if (startBtn) {
            startBtn.classList.remove('loading');
            startBtn.disabled = false;
            startBtn.innerHTML = '<i class="fas fa-play"></i> Start Exam';
        }
        
        showNotification('Failed to load exam. Please check server connection.', 'error');
    }
}

// Render Question
function renderQuestion(index) {
    if (index < 0 || index >= currentQuestions.length) return;
    
    const question = currentQuestions[index];
    const container = document.getElementById('questionContent');
    
    // Create options HTML with enhanced styling
    const optionsHtml = question.options.map((option, optIndex) => {
        const isSelected = selectedAnswers[question.id] === option;
        const letter = String.fromCharCode(65 + optIndex);
        
        return `
            <div class="option ${isSelected ? 'selected' : ''}" 
                 onclick="selectAnswer(${question.id}, '${option.replace(/'/g, "\\'")}')"
                 data-option="${letter}">
                <span class="option-letter">${letter}</span>
                <span class="option-text">${option}</span>
            </div>
        `;
    }).join('');
    
    // Question display HTML
    const questionHtml = `
        <div class="question-display">
            <div class="question-text">
                <span class="question-number">Q${index + 1}.</span>
                ${question.question}
            </div>
            <div class="options-grid">
                ${optionsHtml}
            </div>
        </div>
    `;
    
    container.innerHTML = questionHtml;
    
    // Update progress
    updateProgress(index);
    
    // Update button states
    updateNavigationButtons(index);
    
    // Add fade-in animation
    container.style.animation = 'fadeIn 0.4s ease';
}

// Select Answer
function selectAnswer(questionId, answer) {
    const prevAnswer = selectedAnswers[questionId];
    selectedAnswers[questionId] = answer;
    
    // Visual feedback
    const options = document.querySelectorAll('.option');
    options.forEach(opt => {
        if (opt.onclick && opt.onclick.toString().includes(questionId)) {
            opt.classList.remove('selected');
            if (opt.querySelector('.option-text').textContent === answer) {
                opt.classList.add('selected');
                // Add success animation
                opt.style.animation = 'pulse 0.5s';
                setTimeout(() => {
                    opt.style.animation = '';
                }, 500);
            }
        }
    });
    
    // Check if all questions are answered
    checkAllAnswered();
}

// Check if all questions answered
function checkAllAnswered() {
    const answeredCount = Object.keys(selectedAnswers).length;
    const totalQuestions = currentQuestions.length;
    
    if (answeredCount === totalQuestions) {
        const submitBtn = document.getElementById('submitBtn');
        submitBtn.classList.add('important');
        showNotification('All questions answered! Ready to submit.', 'success');
        
        // Add celebration animation
        setTimeout(() => {
            submitBtn.style.animation = 'pulse-important 2s infinite';
        }, 100);
    }
}

// Update Progress
function updateProgress(index) {
    const progressPercent = ((index + 1) / currentQuestions.length) * 100;
    const progressFill = document.getElementById('progressFill');
    
    // Animate progress bar
    progressFill.style.width = `${progressPercent}%`;
    
    // Update progress text
    document.getElementById('progress').textContent = 
        `Question ${index + 1} of ${currentQuestions.length}`;
    
    // Add progress completion animation
    if (progressPercent === 100) {
        progressFill.style.animation = 'pulse 1s infinite';
    } else {
        progressFill.style.animation = '';
    }
}

// Update Navigation Buttons
function updateNavigationButtons(index) {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    
    // Previous button
    prevBtn.disabled = index === 0;
    if (index === 0) {
        prevBtn.classList.add('disabled');
    } else {
        prevBtn.classList.remove('disabled');
    }
    
    // Next button - special styling for last question
    if (index === currentQuestions.length - 1) {
        nextBtn.innerHTML = '<i class="fas fa-flag-checkered"></i> Finish';
        nextBtn.classList.add('btn-success');
        nextBtn.classList.remove('btn-outline');
    } else {
        nextBtn.innerHTML = 'Next <i class="fas fa-arrow-right"></i>';
        nextBtn.classList.remove('btn-success');
        nextBtn.classList.add('btn-outline');
    }
}

// Navigation Functions
function nextQuestion() {
    if (currentQuestionIndex < currentQuestions.length - 1) {
        currentQuestionIndex++;
        renderQuestion(currentQuestionIndex);
        
        // Smooth scroll to top of question
        document.querySelector('.question-content').scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
        
        // Add navigation animation
        const nextBtn = document.getElementById('nextBtn');
        nextBtn.style.animation = 'bounce 0.5s';
        setTimeout(() => {
            nextBtn.style.animation = '';
        }, 500);
    } else {
        showNotification('You have reached the last question', 'info');
    }
}

function prevQuestion() {
    if (currentQuestionIndex > 0) {
        currentQuestionIndex--;
        renderQuestion(currentQuestionIndex);
        
        // Smooth scroll to top of question
        document.querySelector('.question-content').scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
        
        // Add navigation animation
        const prevBtn = document.getElementById('prevBtn');
        prevBtn.style.animation = 'bounce 0.5s';
        setTimeout(() => {
            prevBtn.style.animation = '';
        }, 500);
    }
}

// Submit Exam
async function submitExam() {
    if (isSubmitting) return;
    
    const studentId = document.getElementById('studentId').value.trim();
    
    if (!studentId) {
        showNotification('Please enter your Student ID', 'error');
        return;
    }
    
    // Check if all questions answered
    const unanswered = currentQuestions.filter(q => !selectedAnswers[q.id]);
    if (unanswered.length > 0) {
        const confirmMsg = `You have ${unanswered.length} unanswered question${unanswered.length > 1 ? 's' : ''}. Submit anyway?`;
        
        if (!confirm(confirmMsg)) {
            // Jump to first unanswered question
            currentQuestionIndex = currentQuestions.findIndex(q => !selectedAnswers[q.id]);
            renderQuestion(currentQuestionIndex);
            
            // Highlight unanswered question
            const questionContent = document.querySelector('.question-content');
            questionContent.style.animation = 'shake 0.5s';
            setTimeout(() => {
                questionContent.style.animation = '';
            }, 500);
            
            return;
        }
    }
    
    try {
        isSubmitting = true;
        
        // Update UI - add loading state to submit button
        const submitBtn = document.getElementById('submitBtn');
        submitBtn.classList.add('loading');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Grading...';
        
        showLoading('Grading your exam with parallel nodes...', 'fas fa-bolt');
        
        // Animate nodes during grading
        animateGradingNodes();
        
        // Prepare submission data
        const answers = Object.entries(selectedAnswers).map(([questionId, answer]) => ({
            question_id: parseInt(questionId),
            answer: answer
        }));
        
        const submissionData = {
            student_id: studentId,
            answers: answers
        };
        
        // Submit to server
        const startTime = Date.now();
        const response = await fetch('http://localhost:5000/api/submit', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(submissionData)
        });
        
        const endTime = Date.now();
        const requestTime = (endTime - startTime) / 1000;
        
        if (!response.ok) {
            const error = await response.text();
            throw new Error(error || 'Submission failed');
        }
        
        const result = await response.json();
        
        // Add request time to result
        result.requestTime = requestTime.toFixed(2);
        
        // Display results
        displayResults(result);
        
        // Update system stats
        updateSystemStats();
        
        // Reset submit button
        submitBtn.classList.remove('loading');
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Exam';
        submitBtn.classList.remove('important');
        submitBtn.style.animation = '';
        
        // Show success notification
        const scorePercentage = (result.total_score / result.max_score * 100).toFixed(1);
        showNotification(`Exam submitted! Score: ${result.total_score}/${result.max_score} (${scorePercentage}%)`, 'success');
        
        // Hide loading overlay
        hideLoading();
        
        // Scroll to results
        document.querySelector('.results-card').scrollIntoView({
            behavior: 'smooth',
            block: 'start'
        });
        
    } catch (error) {
        console.error('Error submitting exam:', error);
        
        // Reset submit button on error
        const submitBtn = document.getElementById('submitBtn');
        submitBtn.classList.remove('loading');
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Exam';
        
        hideLoading();
        showNotification('Failed to submit exam. Please try again.', 'error');
    } finally {
        isSubmitting = false;
    }
}

// Display Results
function displayResults(result) {
    const container = document.getElementById('resultsContent');
    const percentage = (result.total_score / result.max_score) * 100;
    const grade = getGrade(percentage);
    const answeredCount = Object.keys(selectedAnswers).length;
    
    // Calculate performance metrics
    const questionsPerSecond = (result.questions_graded / result.grading_time).toFixed(1);
    const efficiency = (result.nodes_used / 4 * 100).toFixed(0);
    
    const resultsHtml = `
        <div class="results-display">
            <div class="score-display">
                <div class="score">${result.total_score}</div>
                <div class="score-max">/ ${result.max_score}</div>
                <div class="grade">${grade} (${percentage.toFixed(1)}%)</div>
            </div>
            
            <div class="results-stats">
                <div class="stat-card">
                    <div class="stat-label">
                        <i class="fas fa-clock"></i>
                        Grading Time
                    </div>
                    <div class="stat-value">${result.grading_time}s</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">
                        <i class="fas fa-server"></i>
                        Nodes Used
                    </div>
                    <div class="stat-value">${result.nodes_used}</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">
                        <i class="fas fa-check-circle"></i>
                        Questions Answered
                    </div>
                    <div class="stat-value">${answeredCount}/${result.questions_graded}</div>
                </div>
                <div class="stat-card">
                    <div class="stat-label">
                        <i class="fas fa-tachometer-alt"></i>
                        Questions/Second
                    </div>
                    <div class="stat-value">${questionsPerSecond}</div>
                </div>
            </div>
            
            <div style="text-align: center; margin-top: 2rem; color: var(--gray); font-size: 0.9rem;">
                <p>Parallel grading completed using ${result.nodes_used} nodes in ${result.grading_time} seconds</p>
                <p style="margin-top: 0.5rem; font-size: 0.8rem; opacity: 0.8;">
                    Request time: ${result.requestTime}s • Efficiency: ${efficiency}% • Timestamp: ${result.timestamp}
                </p>
            </div>
        </div>
    `;
    
    container.innerHTML = resultsHtml;
    
    // Update nodes visualization
    renderNodes(result.nodes_used);
    
    // Add fade-in animation
    container.style.animation = 'fadeIn 0.6s ease';
    
    // Add confetti effect for high scores
    if (percentage >= 80) {
        triggerConfetti();
    }
}

// Test Performance
async function testPerformance() {
    try {
        // Add loading state to test button
        const testBtn = document.querySelector('[onclick="testPerformance()"]');
        const originalText = testBtn.innerHTML;
        testBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Testing...';
        testBtn.disabled = true;
        
        showLoading('Testing parallel grading performance...', 'fas fa-chart-line');
        
        const response = await fetch('http://localhost:5000/api/performance');
        
        if (!response.ok) {
            throw new Error('Performance test failed');
        }
        
        const data = await response.json();
        
        // Update performance chart
        updatePerformanceChart(data);
        
        // Update performance stats
        updatePerformanceStats(data);
        
        // Reset test button
        testBtn.innerHTML = originalText;
        testBtn.disabled = false;
        
        hideLoading();
        showNotification('Performance test completed!', 'success');
        
        // Animate stats
        animateStats();
        
        // Add success animation to test button
        testBtn.style.animation = 'pulse 0.5s';
        setTimeout(() => {
            testBtn.style.animation = '';
        }, 500);
        
    } catch (error) {
        console.error('Error testing performance:', error);
        
        // Reset test button on error
        const testBtn = document.querySelector('[onclick="testPerformance()"]');
        testBtn.innerHTML = '<i class="fas fa-bolt"></i> Test Performance';
        testBtn.disabled = false;
        
        hideLoading();
        showNotification('Performance test failed', 'error');
    }
}

// Update Performance Chart
function updatePerformanceChart(data) {
    const ctx = document.getElementById('performanceChart').getContext('2d');
    
    // Destroy existing chart
    if (performanceChart) {
        performanceChart.destroy();
    }
    
    // Prepare data
    const labels = data.map(d => `${d.nodes} Node${d.nodes > 1 ? 's' : ''}`);
    const times = data.map(d => d.grading_time);
    const throughput = data.map(d => d.throughput);
    
    // Calculate speedup
    const singleNodeTime = data[0]?.grading_time || 1;
    const speedup = data.map(d => (singleNodeTime / d.grading_time).toFixed(2));
    
    // Create chart
    performanceChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Grading Time (seconds)',
                    data: times,
                    backgroundColor: 'rgba(124, 58, 237, 0.7)',
                    borderColor: 'rgba(124, 58, 237, 1)',
                    borderWidth: 2,
                    borderRadius: 8,
                    borderSkipped: false,
                    yAxisID: 'y',
                },
                {
                    label: 'Throughput (questions/second)',
                    data: throughput,
                    backgroundColor: 'rgba(6, 182, 212, 0.7)',
                    borderColor: 'rgba(6, 182, 212, 1)',
                    borderWidth: 2,
                    type: 'line',
                    tension: 0.4,
                    yAxisID: 'y1',
                    pointStyle: 'circle',
                    pointRadius: 6,
                    pointHoverRadius: 8
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                legend: {
                    labels: {
                        color: '#e2e8f0',
                        font: {
                            size: 12,
                            weight: '600'
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleColor: '#f8fafc',
                    bodyColor: '#cbd5e1',
                    borderColor: 'rgba(124, 58, 237, 0.5)',
                    borderWidth: 1,
                    cornerRadius: 8,
                    callbacks: {
                        label: function(context) {
                            let label = context.dataset.label || '';
                            if (label) {
                                label += ': ';
                            }
                            if (context.datasetIndex === 0) {
                                label += context.parsed.y.toFixed(3) + 's';
                            } else {
                                label += context.parsed.y.toFixed(2) + ' q/s';
                            }
                            return label;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    },
                    ticks: {
                        color: '#94a3b8',
                        font: {
                            weight: '600'
                        }
                    }
                },
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    title: {
                        display: true,
                        text: 'Time (seconds)',
                        color: '#94a3b8'
                    },
                    grid: {
                        color: 'rgba(255, 255, 255, 0.05)'
                    },
                    ticks: {
                        color: '#94a3b8',
                        callback: function(value) {
                            return value.toFixed(2) + 's';
                        }
                    }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    title: {
                        display: true,
                        text: 'Throughput (q/s)',
                        color: '#94a3b8'
                    },
                    grid: {
                        drawOnChartArea: false
                    },
                    ticks: {
                        color: '#94a3b8',
                        callback: function(value) {
                            return value.toFixed(0) + ' q/s';
                        }
                    }
                }
            },
            animation: {
                duration: 1000,
                easing: 'easeOutQuart'
            }
        }
    });
}

// Update Performance Stats
function updatePerformanceStats(data) {
    if (!data || data.length === 0) return;
    
    const singleNodeTime = data[0].grading_time;
    const fourNodeTime = data.find(d => d.nodes === 4)?.grading_time || singleNodeTime;
    
    // Calculate metrics
    const speedup = (singleNodeTime / fourNodeTime).toFixed(2);
    const efficiency = ((speedup / 4) * 100).toFixed(1);
    const avgThroughput = (data.reduce((sum, d) => sum + d.throughput, 0) / data.length).toFixed(1);
    
    // Update UI
    document.getElementById('speedup').textContent = speedup + 'x';
    document.getElementById('throughput').textContent = avgThroughput;
    document.getElementById('avgGradingTime').textContent = singleNodeTime.toFixed(2) + 's';
    
    // Update speedup badge with animation
    const speedupElement = document.getElementById('speedup');
    if (speedup >= 3) {
        speedupElement.style.color = 'var(--success)';
    } else if (speedup >= 2) {
        speedupElement.style.color = 'var(--warning)';
    } else {
        speedupElement.style.color = 'var(--danger)';
    }
    
    // Animate the speedup value
    speedupElement.style.transform = 'scale(1.2)';
    setTimeout(() => {
        speedupElement.style.transform = 'scale(1)';
        speedupElement.style.transition = 'transform 0.3s ease';
    }, 300);
}

// Animate Stats
function animateStats() {
    const stats = document.querySelectorAll('.stat-value');
    stats.forEach(stat => {
        stat.style.transform = 'scale(1.2)';
        setTimeout(() => {
            stat.style.transform = 'scale(1)';
            stat.style.transition = 'transform 0.3s ease';
        }, 300);
    });
}

// Render Nodes
function renderNodes(activeNodes) {
    const container = document.getElementById('nodesGrid');
    if (!container) return;
    
    container.innerHTML = '';
    
    const totalNodes = 4;
    const nodes = [];
    
    for (let i = 0; i < totalNodes; i++) {
        const isActive = i < activeNodes;
        const status = isActive ? 'Active' : 'Standby';
        const icon = isActive ? 'fas fa-bolt' : 'fas fa-server';
        
        const node = document.createElement('div');
        node.className = `node ${isActive ? 'active' : ''}`;
        node.innerHTML = `
            <div class="node-icon">
                <i class="${icon}"></i>
            </div>
            <div class="node-name">Node ${i + 1}</div>
            <div class="node-status">${status}</div>
        `;
        
        // Add click animation
        node.addEventListener('click', () => {
            if (isActive) {
                node.style.animation = 'bounce 0.6s';
                setTimeout(() => {
                    node.style.animation = '';
                }, 600);
            }
        });
        
        nodes.push(node);
    }
    
    // Append with delay for animation
    nodes.forEach((node, index) => {
        setTimeout(() => {
            container.appendChild(node);
            node.style.opacity = '0';
            node.style.transform = 'translateY(20px)';
            
            setTimeout(() => {
                node.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
                node.style.opacity = '1';
                node.style.transform = 'translateY(0)';
            }, 10);
        }, index * 100);
    });
    
    // Update node count
    document.getElementById('nodeCount').textContent = activeNodes;
    document.getElementById('activeNodes').textContent = `${activeNodes} Active`;
}

// Animate Grading Nodes
function animateGradingNodes() {
    const nodes = document.querySelectorAll('.node');
    
    // Reset all nodes
    nodes.forEach(node => {
        node.classList.remove('active');
    });
    
    // Activate nodes in sequence
    nodes.forEach((node, index) => {
        setTimeout(() => {
            node.classList.add('active');
            
            // Add pulse animation
            node.style.animation = 'pulse 0.5s';
            setTimeout(() => {
                node.style.animation = '';
            }, 500);
        }, index * 300);
    });
}

// Update System Stats
async function updateSystemStats() {
    try {
        const response = await fetch('http://localhost:5000/api/results');
        if (!response.ok) return;
        
        const results = await response.json();
        
        if (results.length > 0) {
            // Calculate average grading time
            const totalTime = results.reduce((sum, r) => sum + (r.grading_time || 0), 0);
            const avgTime = (totalTime / results.length).toFixed(2);
            
            // Calculate total throughput
            const totalThroughput = results.reduce((sum, r) => {
                const questions = r.questions_graded || 10;
                const time = r.grading_time || 1;
                return sum + (questions / time);
            }, 0);
            const avgThroughput = (totalThroughput / results.length).toFixed(1);
            
            // Update UI
            document.getElementById('avgGradingTime').textContent = avgTime + 's';
            document.getElementById('throughput').textContent = avgThroughput;
            document.getElementById('totalSubmissions').textContent = results.length;
            
            // Update submissions with animation
            const submissionsElement = document.getElementById('totalSubmissions');
            submissionsElement.style.transform = 'scale(1.2)';
            setTimeout(() => {
                submissionsElement.style.transform = 'scale(1)';
                submissionsElement.style.transition = 'transform 0.3s ease';
            }, 300);
        }
    } catch (error) {
        console.error('Error updating system stats:', error);
    }
}

// Update Current User
function updateCurrentUser(studentId) {
    const userElement = document.querySelector('.student-details h3');
    if (userElement) {
        userElement.textContent = `Student: ${studentId}`;
    }
}

// Get Grade
function getGrade(percentage) {
    if (percentage >= 90) return 'A+';
    if (percentage >= 80) return 'A';
    if (percentage >= 70) return 'B';
    if (percentage >= 60) return 'C';
    if (percentage >= 50) return 'D';
    return 'F';
}

// Show Loading
function showLoading(message, icon = 'fas fa-spinner fa-spin') {
    const overlay = document.getElementById('loadingOverlay');
    const messageEl = document.querySelector('#loadingOverlay p');
    
    if (messageEl) {
        messageEl.innerHTML = `<i class="${icon}"></i> ${message}`;
    }
    
    if (overlay) {
        overlay.style.display = 'flex';
    }
}

// Hide Loading
function hideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.style.display = 'none';
    }
}

// Show Notification
function showNotification(message, type = 'info') {
    const container = document.getElementById('notificationContainer');
    if (!container) return;
    
    // Remove existing notifications
    const existingNotifications = container.querySelectorAll('.notification');
    existingNotifications.forEach(notification => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    });
    
    // Create new notification
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    
    let icon = 'fas fa-info-circle';
    switch (type) {
        case 'success':
            icon = 'fas fa-check-circle';
            break;
        case 'error':
            icon = 'fas fa-exclamation-circle';
            break;
        case 'warning':
            icon = 'fas fa-exclamation-triangle';
            break;
    }
    
    notification.innerHTML = `
        <i class="${icon}"></i>
        <span>${message}</span>
        <button class="notification-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    container.appendChild(notification);
    
    // Add close button styles
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.style.cssText = `
        background: transparent;
        border: none;
        color: inherit;
        cursor: pointer;
        padding: 4px;
        border-radius: 4px;
        transition: background-color 0.2s ease;
    `;
    
    closeBtn.addEventListener('mouseenter', () => {
        closeBtn.style.backgroundColor = 'rgba(255, 255, 255, 0.1)';
    });
    
    closeBtn.addEventListener('mouseleave', () => {
        closeBtn.style.backgroundColor = 'transparent';
    });
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }
    }, 5000);
}

// Refresh System
async function refreshSystem() {
    // Add loading state to refresh button
    const refreshBtn = document.querySelector('.btn-icon');
    const refreshIcon = refreshBtn.querySelector('i');
    const originalTitle = refreshBtn.title;

    refreshBtn.disabled = true;
    refreshBtn.title = 'Refreshing...';
    refreshIcon.style.animation = 'spin-border 1s linear infinite';

    try {
        // Show refreshing notification
        showNotification('Refreshing results and analytics...', 'info');

        // Update system stats and results
        await updateSystemStats();

        // Update performance analytics
        await refreshPerformanceAnalytics();

        // Show success notification
        showNotification('Results and analytics refreshed successfully', 'success');
    } catch (error) {
        console.error('Error refreshing system:', error);
        showNotification('Failed to refresh results and analytics', 'error');
    } finally {
        // Reset button state
        refreshBtn.disabled = false;
        refreshBtn.title = originalTitle;
        refreshIcon.style.animation = '';
    }
}

// Refresh Performance Analytics
async function refreshPerformanceAnalytics() {
    try {
        // Fetch latest performance data
        const response = await fetch('http://localhost:5000/api/performance');

        if (!response.ok) {
            throw new Error('Performance test failed');
        }

        const data = await response.json();

        // Update performance chart
        updatePerformanceChart(data);

        // Update performance stats
        updatePerformanceStats(data);

        console.log('✅ Performance analytics refreshed');
    } catch (error) {
        console.error('Error refreshing performance analytics:', error);
        throw error; // Re-throw to be handled by refreshSystem
    }
}

// Trigger Confetti Effect
function triggerConfetti() {
    const confettiContainer = document.createElement('div');
    confettiContainer.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        z-index: 1000;
    `;
    document.body.appendChild(confettiContainer);
    
    // Create confetti particles
    for (let i = 0; i < 150; i++) {
        const confetti = document.createElement('div');
        confetti.style.cssText = `
            position: absolute;
            width: 10px;
            height: 10px;
            background: ${getRandomColor()};
            top: -10px;
            left: ${Math.random() * 100}%;
            border-radius: 2px;
            opacity: 0.8;
        `;
        
        confettiContainer.appendChild(confetti);
        
        // Animate confetti
        const animation = confetti.animate([
            { transform: 'translateY(0) rotate(0deg)', opacity: 1 },
            { transform: `translateY(${window.innerHeight}px) rotate(${360 + Math.random() * 360}deg)`, opacity: 0 }
        ], {
            duration: 2000 + Math.random() * 2000,
            easing: 'cubic-bezier(0.1, 0.8, 0.8, 1)',
        });
        
        // Remove after animation
        animation.onfinish = () => {
            confetti.remove();
        };
    }
    
    // Remove container after animation
    setTimeout(() => {
        confettiContainer.remove();
    }, 3000);
}

// Get Random Color for Confetti
function getRandomColor() {
    const colors = [
        '#7c3aed', '#8b5cf6', '#a855f7', '#06b6d4', '#22d3ee',
        '#10b981', '#34d399', '#f59e0b', '#fbbf24', '#ef4444'
    ];
    return colors[Math.floor(Math.random() * colors.length)];
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes shake {
        0%, 100% { transform: translateX(0); }
        10%, 30%, 50%, 70%, 90% { transform: translateX(-5px); }
        20%, 40%, 60%, 80% { transform: translateX(5px); }
    }

    @keyframes slideOutRight {
        from {
            opacity: 1;
            transform: translateX(0) scale(1);
        }
        to {
            opacity: 0;
            transform: translateX(100%) scale(0.8);
        }
    }

    @keyframes ripple-animation {
        to {
            transform: scale(4);
            opacity: 0;
        }
    }

    @keyframes tooltip-fade-in {
        from {
            opacity: 0;
            transform: translateX(-50%) translateY(-10px);
        }
        to {
            opacity: 1;
            transform: translateX(-50%) translateY(-4px);
        }
    }

    @keyframes tooltip-fade-out {
        from {
            opacity: 1;
            transform: translateX(-50%) translateY(-4px);
        }
        to {
            opacity: 0;
            transform: translateX(-50%) translateY(-10px);
        }
    }

    @keyframes pulse-important {
        0%, 100% {
            box-shadow: var(--shadow-lg);
        }
        50% {
            box-shadow: var(--shadow-lg), 0 0 0 10px rgba(124, 58, 237, 0.2);
        }
    }

    @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
    }

    .focused {
        border-color: var(--primary) !important;
        box-shadow: 0 0 0 3px rgba(124, 58, 237, 0.2) !important;
    }

    .question-number {
        color: var(--primary);
        font-weight: 700;
        margin-right: 0.5rem;
    }

    .grade {
        font-size: 1.25rem;
        color: var(--primary);
        font-weight: 600;
        margin-top: 0.5rem;
    }

    .notification-close {
        background: transparent;
        border: none;
        color: inherit;
        cursor: pointer;
        padding: 4px;
        border-radius: 4px;
        transition: background-color 0.2s ease;
    }

    .notification-close:hover {
        background-color: rgba(255, 255, 255, 0.1);
    }

    .btn-primary.loading {
        padding-right: 3.5rem;
        position: relative;
    }

    .btn-primary.loading::after {
        content: '';
        position: absolute;
        right: 1.5rem;
        width: 1rem;
        height: 1rem;
        border: 2px solid transparent;
        border-top-color: white;
        border-radius: 50%;
        animation: spin-border 0.8s linear infinite;
    }

    .btn-small.loading i {
        animation: spin-border 1s linear infinite;
    }

    .disabled {
        opacity: 0.5 !important;
        cursor: not-allowed !important;
        pointer-events: none !important;
    }

    @keyframes spin-border {
        0% {
            transform: rotate(0deg);
            border-top-color: var(--primary);
            border-right-color: var(--secondary);
        }
        50% {
            border-top-color: var(--secondary);
            border-right-color: var(--primary);
        }
        100% {
            transform: rotate(360deg);
            border-top-color: var(--primary);
            border-right-color: var(--secondary);
        }
    }
`;

document.head.appendChild(style);
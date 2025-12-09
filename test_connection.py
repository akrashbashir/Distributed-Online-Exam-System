#!/usr/bin/env python3
"""
Test script to verify backend-frontend connection
"""
import requests
import time
import subprocess
import sys
import os

def test_backend_connection():
    """Test if backend is responding"""
    try:
        response = requests.get('http://localhost:5000/api/health', timeout=5)
        if response.status_code == 200:
            print("✅ Backend is running and responding")
            return True
        else:
            print(f"❌ Backend responded with status {response.status_code}")
            return False
    except requests.exceptions.RequestException as e:
        print(f"❌ Cannot connect to backend: {e}")
        return False

def test_frontend_served():
    """Test if frontend is being served"""
    try:
        response = requests.get('http://localhost:5000/', timeout=5)
        if response.status_code == 200 and 'Distributed Exam System' in response.text:
            print("✅ Frontend is being served by backend")
            return True
        else:
            print("❌ Frontend not served properly")
            return False
    except requests.exceptions.RequestException as e:
        print(f"❌ Cannot access frontend: {e}")
        return False

def test_api_endpoints():
    """Test key API endpoints"""
    endpoints = [
        ('/api/questions', 'Questions endpoint'),
        ('/api/system-status', 'System status endpoint'),
        ('/api/performance', 'Performance endpoint')
    ]

    all_passed = True
    for endpoint, description in endpoints:
        try:
            response = requests.get(f'http://localhost:5000{endpoint}', timeout=5)
            if response.status_code == 200:
                print(f"✅ {description} working")
            else:
                print(f"❌ {description} failed with status {response.status_code}")
                all_passed = False
        except requests.exceptions.RequestException as e:
            print(f"❌ {description} failed: {e}")
            all_passed = False

    return all_passed

def main():
    print("🔗 Testing Backend-Frontend Connection")
    print("=" * 50)

    # Check if backend is running
    if not test_backend_connection():
        print("\n❌ Backend is not running. Please start the server first:")
        print("   cd backend && python app.py")
        sys.exit(1)

    # Test frontend serving
    test_frontend_served()

    # Test API endpoints
    api_ok = test_api_endpoints()

    print("\n" + "=" * 50)
    if api_ok:
        print("🎉 Backend-Frontend connection is working!")
        print("\n📱 You can now access the application at:")
        print("   http://localhost:5000")
        print("\n🔧 Available features:")
        print("   • Load exam questions")
        print("   • Submit answers for grading")
        print("   • View performance analytics")
        print("   • Real-time system status")
    else:
        print("⚠️  Some API endpoints are not working properly")

if __name__ == '__main__':
    main()

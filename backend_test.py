import requests
import sys
import time
import os
from datetime import datetime
from pathlib import Path

class ViralClipAPITester:
    def __init__(self, base_url="https://viraclip.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.job_id = None
        self.clip_ids = []

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None, timeout=30):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}" if endpoint else f"{self.api_url}"
        headers = {}
        
        if data and not files:
            headers['Content-Type'] = 'application/json'

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=timeout)
            elif method == 'POST':
                if files:
                    response = requests.post(url, files=files, timeout=timeout)
                else:
                    response = requests.post(url, json=data, headers=headers, timeout=timeout)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=timeout)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return success, response.json() if response.content else {}
                except:
                    return success, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"   Response: {response.text[:200]}")
                except:
                    pass

            return success, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test API root endpoint"""
        success, response = self.run_test(
            "API Root",
            "GET",
            "",
            200
        )
        if success and 'message' in response:
            print(f"   API Message: {response['message']}")
        return success

    def test_upload_invalid_file(self):
        """Test upload with invalid file type"""
        # Create a dummy text file
        test_content = b"This is not a video file"
        files = {'file': ('test.txt', test_content, 'text/plain')}
        
        success, response = self.run_test(
            "Upload Invalid File",
            "POST",
            "upload",
            400,
            files=files
        )
        return success

    def create_test_video(self):
        """Create a small test video file for testing"""
        try:
            # Create a very simple test video using FFmpeg if available
            test_video_path = "/tmp/test_video.mp4"
            
            # Try to create a simple test video
            import subprocess
            cmd = [
                'ffmpeg', '-f', 'lavfi', '-i', 'testsrc=duration=10:size=320x240:rate=1',
                '-f', 'lavfi', '-i', 'sine=frequency=1000:duration=10',
                '-c:v', 'libx264', '-c:a', 'aac', '-shortest',
                test_video_path, '-y'
            ]
            
            result = subprocess.run(cmd, capture_output=True, timeout=30)
            if result.returncode == 0 and os.path.exists(test_video_path):
                return test_video_path
            else:
                print("   Could not create test video with FFmpeg")
                return None
                
        except Exception as e:
            print(f"   Error creating test video: {str(e)}")
            return None

    def test_upload_valid_video(self):
        """Test upload with valid video file"""
        test_video_path = self.create_test_video()
        
        if not test_video_path:
            print("   Skipping video upload test - no test video available")
            return False
        
        try:
            with open(test_video_path, 'rb') as f:
                files = {'file': ('test_video.mp4', f, 'video/mp4')}
                
                success, response = self.run_test(
                    "Upload Valid Video",
                    "POST",
                    "upload",
                    200,
                    files=files,
                    timeout=60
                )
                
                if success and 'id' in response:
                    self.job_id = response['id']
                    print(f"   Job ID: {self.job_id}")
                
                return success
        except Exception as e:
            print(f"   Error in video upload test: {str(e)}")
            return False
        finally:
            # Clean up test file
            try:
                if os.path.exists(test_video_path):
                    os.remove(test_video_path)
            except:
                pass

    def test_get_job_status(self):
        """Test getting job status"""
        if not self.job_id:
            print("   Skipping job status test - no job ID available")
            return False
        
        success, response = self.run_test(
            "Get Job Status",
            "GET",
            f"jobs/{self.job_id}",
            200
        )
        
        if success:
            print(f"   Job Status: {response.get('status', 'unknown')}")
            print(f"   Progress: {response.get('progress', 0)}%")
            print(f"   Message: {response.get('message', 'No message')}")
        
        return success

    def test_get_nonexistent_job(self):
        """Test getting non-existent job"""
        fake_job_id = "00000000-0000-0000-0000-000000000000"
        success, response = self.run_test(
            "Get Non-existent Job",
            "GET",
            f"jobs/{fake_job_id}",
            404
        )
        return success

    def test_get_all_jobs(self):
        """Test getting all jobs"""
        success, response = self.run_test(
            "Get All Jobs",
            "GET",
            "jobs",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} jobs")
        
        return success

    def test_get_job_clips(self):
        """Test getting clips for a job"""
        if not self.job_id:
            print("   Skipping clips test - no job ID available")
            return False
        
        success, response = self.run_test(
            "Get Job Clips",
            "GET",
            f"jobs/{self.job_id}/clips",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   Found {len(response)} clips")
            self.clip_ids = [clip['id'] for clip in response if 'id' in clip]
        
        return success

    def test_download_clip(self):
        """Test downloading a clip"""
        if not self.clip_ids:
            print("   Skipping clip download test - no clips available")
            return False
        
        clip_id = self.clip_ids[0]
        success, _ = self.run_test(
            "Download Clip",
            "GET",
            f"clips/{clip_id}/download",
            200,
            timeout=60
        )
        return success

    def test_download_nonexistent_clip(self):
        """Test downloading non-existent clip"""
        fake_clip_id = "00000000-0000-0000-0000-000000000000"
        success, response = self.run_test(
            "Download Non-existent Clip",
            "GET",
            f"clips/{fake_clip_id}/download",
            404
        )
        return success

    def wait_for_processing(self, max_wait_time=300):
        """Wait for video processing to complete"""
        if not self.job_id:
            return False
        
        print(f"\n⏳ Waiting for processing to complete (max {max_wait_time}s)...")
        start_time = time.time()
        
        while time.time() - start_time < max_wait_time:
            try:
                response = requests.get(f"{self.api_url}/jobs/{self.job_id}", timeout=10)
                if response.status_code == 200:
                    job_data = response.json()
                    status = job_data.get('status', 'unknown')
                    progress = job_data.get('progress', 0)
                    
                    print(f"   Status: {status}, Progress: {progress}%")
                    
                    if status == 'completed':
                        print("✅ Processing completed!")
                        return True
                    elif status == 'failed':
                        print(f"❌ Processing failed: {job_data.get('message', 'Unknown error')}")
                        return False
                
                time.sleep(10)  # Wait 10 seconds between checks
                
            except Exception as e:
                print(f"   Error checking status: {str(e)}")
                time.sleep(5)
        
        print(f"⏰ Processing timeout after {max_wait_time}s")
        return False

def main():
    print("🚀 Starting ViralClip API Tests")
    print("=" * 50)
    
    tester = ViralClipAPITester()
    
    # Basic API tests
    tests = [
        tester.test_root_endpoint,
        tester.test_upload_invalid_file,
        tester.test_upload_valid_video,
        tester.test_get_job_status,
        tester.test_get_nonexistent_job,
        tester.test_get_all_jobs,
    ]
    
    # Run basic tests
    for test in tests:
        try:
            test()
        except Exception as e:
            print(f"❌ Test error: {str(e)}")
    
    # Wait for processing if we have a job
    if tester.job_id:
        processing_completed = tester.wait_for_processing(180)  # 3 minutes max
        
        if processing_completed:
            # Test clip-related endpoints
            tester.test_get_job_clips()
            tester.test_download_clip()
        
        # Test error cases
        tester.test_download_nonexistent_clip()
    
    # Print results
    print("\n" + "=" * 50)
    print(f"📊 Test Results: {tester.tests_passed}/{tester.tests_run} passed")
    
    if tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("⚠️  Some tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())
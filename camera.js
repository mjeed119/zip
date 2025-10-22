// إدارة الكاميرا والتصوير
class CameraManager {
    constructor() {
        this.stream = null;
        this.capturedImage = null;
        this.isCameraActive = false;
        
        this.video = document.getElementById('video');
        this.canvas = document.getElementById('canvas');
        this.context = this.canvas.getContext('2d');
        
        this.bindCameraEvents();
    }
    
    bindCameraEvents() {
        document.getElementById('start-camera-btn').addEventListener('click', () => {
            this.startCamera();
        });
        
        document.getElementById('capture-btn').addEventListener('click', () => {
            this.captureImage();
        });
        
        document.getElementById('reset-camera-btn').addEventListener('click', () => {
            this.resetCamera();
        });
        
        document.getElementById('process-btn').addEventListener('click', () => {
            this.processImage();
        });
    }
    
    async startCamera() {
        try {
            this.stream = await navigator.mediaDevices.getUserMedia({ 
                video: { 
                    facingMode: 'environment',
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                } 
            });
            
            this.video.srcObject = this.stream;
            this.isCameraActive = true;
            
            this.updateCameraControls(true);
            app.showAlert('تم تشغيل الكاميرا بنجاح. قم بتوجيهها نحو ورقة الإجابات.', 'success');
            
        } catch (err) {
            console.error('خطأ في تشغيل الكاميرا:', err);
            app.showAlert('تعذر الوصول إلى الكاميرا. يرجى التحقق من الإعدادات والأذونات.', 'error');
        }
    }
    
    captureImage() {
        if (!this.isCameraActive) return;
        
        this.canvas.width = this.video.videoWidth;
        this.canvas.height = this.video.videoHeight;
        this.context.drawImage(this.video, 0, 0, this.canvas.width, this.canvas.height);
        
        this.capturedImage = this.canvas.toDataURL('image/png');
        
        // إيقاف الكاميرا
        this.stopCamera();
        
        this.video.style.display = 'none';
        this.canvas.style.display = 'block';
        
        this.updateCameraControls(false, true);
        app.showAlert('تم التقاط الصورة بنجاح. يمكنك الآن معالجة الإجابات.', 'success');
    }
    
    resetCamera() {
        this.stopCamera();
        this.capturedImage = null;
        
        this.video.style.display = 'block';
        this.canvas.style.display = 'none';
        
        this.updateCameraControls(false, false);
        document.getElementById('processing-result').innerHTML = '';
    }
    
    stopCamera() {
        if (this.stream) {
            this.stream.getTracks().forEach(track => track.stop());
            this.stream = null;
        }
        this.isCameraActive = false;
    }
    
    processImage() {
        if (!this.capturedImage) {
            app.showAlert('لم يتم التقاط أي صورة. يرجى التقاط صورة أولاً.', 'error');
            return;
        }
        
        const studentId = document.getElementById('student-id').value || `STD${Date.now()}`;
        app.processAnswerSheet(this.capturedImage, studentId);
        
        // إعادة تعيين الحقول
        document.getElementById('student-id').value = '';
        this.capturedImage = null;
        this.updateCameraControls(false, false);
    }
    
    updateCameraControls(cameraActive, imageCaptured = false) {
        document.getElementById('start-camera-btn').disabled = cameraActive;
        document.getElementById('capture-btn').disabled = !cameraActive;
        document.getElementById('reset-camera-btn').disabled = !cameraActive && !imageCaptured;
        document.getElementById('process-btn').disabled = !imageCaptured;
    }
}

// تهيئة مدير الكاميرا
let cameraManager;
document.addEventListener('DOMContentLoaded', function() {
    cameraManager = new CameraManager();
});
// أدوات مساعدة
const Utils = {
    // تنسيق التاريخ
    formatDate(date) {
        return new Date(date).toLocaleDateString('ar-EG');
    },
    
    // توليد معرف فريد
    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    },
    
    // تحميل الصورة
    loadImage(src) {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = reject;
            img.src = src;
        });
    },
    
    // تحويل الصورة إلى بيانات قاعدة64
    imageToDataURL(img) {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        return canvas.toDataURL('image/png');
    },
    
    // تحميل الإعدادات المحفوظة
    loadSavedConfig() {
        const saved = localStorage.getItem('gradingConfig');
        return saved ? JSON.parse(saved) : null;
    },
    
    // حفظ الإعدادات
    saveConfig(config) {
        localStorage.setItem('gradingConfig', JSON.stringify(config));
    }
};

// دالة لتحميل OpenCV.js ديناميكياً
function loadOpenCV() {
    return new Promise((resolve, reject) => {
        if (typeof cv !== 'undefined') {
            resolve(cv);
            return;
        }
        
        const script = document.createElement('script');
        script.src = 'https://docs.opencv.org/4.5.0/opencv.js';
        script.async = true;
        script.onload = () => {
            cv['onRuntimeInitialized'] = () => {
                resolve(cv);
            };
        };
        script.onerror = reject;
        document.head.appendChild(script);
    });
}
// التطبيق الرئيسي - إدارة الحالة والواجهة
class GradingApp {
    constructor() {
        this.testConfig = {
            name: '',
            questionsCount: 20,
            optionsCount: 5,
            correctAnswers: []
        };
        
        this.results = JSON.parse(localStorage.getItem('gradingResults')) || [];
        this.currentTab = 'setup';
        
        this.init();
    }
    
    init() {
        this.bindEvents();
        this.updateCorrectAnswersInputs();
        this.updateAnswerSheetPreview();
        this.updateResultsTable();
        
        // التحقق من دعم OpenCV
        this.checkOpenCVSupport();
    }
    
    bindEvents() {
        // أحداث التبويبات
        document.querySelectorAll('.tab-button').forEach(button => {
            button.addEventListener('click', (e) => {
                this.openTab(e.target.getAttribute('data-tab'));
            });
        });
        
        // أحداث الإعداد
        document.getElementById('questions-count').addEventListener('change', () => {
            this.updateCorrectAnswersInputs();
        });
        
        document.getElementById('options-count').addEventListener('change', () => {
            this.updateCorrectAnswersInputs();
        });
        
        document.getElementById('save-setup-btn').addEventListener('click', () => {
            this.saveTestSetup();
        });
        
        // أحداث ورقة الإجابات
        document.getElementById('print-sheet-btn').addEventListener('click', () => {
            this.printAnswerSheet();
        });
        
        document.getElementById('go-to-correction-btn').addEventListener('click', () => {
            this.openTab('correction');
        });
        
        // أحداث النتائج
        document.getElementById('export-results-btn').addEventListener('click', () => {
            this.exportResults();
        });
        
        document.getElementById('clear-results-btn').addEventListener('click', () => {
            this.clearAllResults();
        });
        
        // أحداث النموذج المنبثق
        document.querySelector('.close').addEventListener('click', () => {
            this.closeModal();
        });
        
        window.addEventListener('click', (e) => {
            if (e.target === document.getElementById('details-modal')) {
                this.closeModal();
            }
        });
    }
    
    openTab(tabName) {
        // إخفاء جميع المحتويات
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.classList.remove('active');
        });
        
        // إلغاء تنشيط جميع الأزرار
        document.querySelectorAll('.tab-button').forEach(button => {
            button.classList.remove('active');
        });
        
        // إظهار المحتوى المحدد وتنشيط الزر
        document.getElementById(tabName).classList.add('active');
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
        
        this.currentTab = tabName;
        
        // إجراءات خاصة بكل تبويب
        if (tabName === 'answer-sheet') {
            this.updateAnswerSheetPreview();
        } else if (tabName === 'results') {
            this.updateResultsTable();
        }
    }
    
    updateCorrectAnswersInputs() {
        const container = document.getElementById('correct-answers-container');
        container.innerHTML = '';
        
        this.testConfig.questionsCount = parseInt(document.getElementById('questions-count').value);
        this.testConfig.optionsCount = parseInt(document.getElementById('options-count').value);
        
        // تقسيم الأسئلة إلى مجموعات
        const questionsPerRow = 5;
        const rowsCount = Math.ceil(this.testConfig.questionsCount / questionsPerRow);
        
        for (let row = 0; row < rowsCount; row++) {
            const rowDiv = document.createElement('div');
            rowDiv.className = 'form-group';
            
            for (let i = row * questionsPerRow; i < Math.min((row + 1) * questionsPerRow, this.testConfig.questionsCount); i++) {
                const questionNum = i + 1;
                const div = document.createElement('div');
                div.style.display = 'flex';
                div.style.alignItems = 'center';
                div.style.marginBottom = '8px';
                
                const label = document.createElement('label');
                label.textContent = `سؤال ${questionNum}:`;
                label.style.width = '70px';
                label.style.marginLeft = '10px';
                label.style.marginBottom = '0';
                
                const select = document.createElement('select');
                select.id = `correct-answer-${questionNum}`;
                select.style.padding = '8px';
                
                // إضافة خيار فارغ
                const emptyOption = document.createElement('option');
                emptyOption.value = '';
                emptyOption.textContent = '--';
                select.appendChild(emptyOption);
                
                // إضافة خيارات
                for (let j = 0; j < this.testConfig.optionsCount; j++) {
                    const option = document.createElement('option');
                    option.value = String.fromCharCode(65 + j);
                    option.textContent = String.fromCharCode(65 + j);
                    select.appendChild(option);
                }
                
                div.appendChild(label);
                div.appendChild(select);
                rowDiv.appendChild(div);
            }
            
            container.appendChild(rowDiv);
        }
    }
    
    saveTestSetup() {
        this.testConfig.name = document.getElementById('test-name').value;
        this.testConfig.questionsCount = parseInt(document.getElementById('questions-count').value);
        this.testConfig.optionsCount = parseInt(document.getElementById('options-count').value);
        
        // جمع الإجابات الصحيحة
        this.testConfig.correctAnswers = [];
        let hasEmptyAnswers = false;
        
        for (let i = 1; i <= this.testConfig.questionsCount; i++) {
            const answer = document.getElementById(`correct-answer-${i}`).value;
            if (!answer) {
                hasEmptyAnswers = true;
            }
            this.testConfig.correctAnswers.push(answer);
        }
        
        if (hasEmptyAnswers) {
            this.showAlert('يوجد أسئلة بدون إجابات صحيحة. يرجى تعيين الإجابات الصحيحة لجميع الأسئلة.', 'error');
            return;
        }
        
        if (!this.testConfig.name) {
            this.showAlert('يرجى إدخال اسم الاختبار.', 'error');
            return;
        }
        
        // حفظ الإعدادات في localStorage
        localStorage.setItem('gradingConfig', JSON.stringify(this.testConfig));
        
        this.showAlert('تم حفظ إعدادات الاختبار بنجاح!', 'success');
        this.openTab('answer-sheet');
    }
    
    updateAnswerSheetPreview() {
        const container = document.getElementById('answer-sheet-preview');
        container.innerHTML = '';
        
        // معلومات الطالب
        const studentInfo = document.createElement('div');
        studentInfo.className = 'student-info';
        studentInfo.innerHTML = `
            <div style="display: flex; justify-content: space-between; margin-bottom: 10px; flex-wrap: wrap;">
                <div style="margin-bottom: 10px;"><strong>اسم الطالب:</strong> ____________</div>
                <div style="margin-bottom: 10px;"><strong>الصف:</strong> ____________</div>
            </div>
            <div style="display: flex; justify-content: space-between; flex-wrap: wrap;">
                <div style="margin-bottom: 10px;"><strong>رقم الطالب:</strong> ____________</div>
                <div style="margin-bottom: 10px;"><strong>التاريخ:</strong> ____________</div>
            </div>
        `;
        container.appendChild(studentInfo);
        
        // تعليمات
        const instructions = document.createElement('div');
        instructions.style.marginBottom = '20px';
        instructions.style.padding = '10px';
        instructions.style.backgroundColor = '#f8f9fa';
        instructions.style.borderRadius = '5px';
        instructions.style.fontSize = '14px';
        instructions.innerHTML = '<strong>تعليمات:</strong> قم بتظليل الدائرة المقابلة للإجابة الصحيحة بقلم رصاص بشكل كامل.';
        container.appendChild(instructions);
        
        // شبكة الأسئلة
        const questionsGrid = document.createElement('div');
        questionsGrid.className = 'questions-grid';
        
        for (let i = 1; i <= this.testConfig.questionsCount; i++) {
            const questionDiv = document.createElement('div');
            questionDiv.className = 'question';
            
            const questionNumber = document.createElement('div');
            questionNumber.className = 'question-number';
            questionNumber.textContent = i;
            
            const labelsDiv = document.createElement('div');
            labelsDiv.className = 'options';
            labelsDiv.style.marginBottom = '5px';
            labelsDiv.style.fontSize = '12px';
            labelsDiv.style.fontWeight = 'bold';
            
            const circlesDiv = document.createElement('div');
            circlesDiv.className = 'options';
            
            for (let j = 0; j < this.testConfig.optionsCount; j++) {
                const label = document.createElement('div');
                label.textContent = String.fromCharCode(65 + j);
                label.style.width = '24px';
                label.style.textAlign = 'center';
                labelsDiv.appendChild(label);
                
                const option = document.createElement('div');
                option.className = 'option';
                circlesDiv.appendChild(option);
            }
            
            questionDiv.appendChild(questionNumber);
            questionDiv.appendChild(labelsDiv);
            questionDiv.appendChild(circlesDiv);
            questionsGrid.appendChild(questionDiv);
        }
        
        container.appendChild(questionsGrid);
    }
    
    printAnswerSheet() {
        const printContent = document.getElementById('answer-sheet-preview').innerHTML;
        const originalContent = document.body.innerHTML;
        
        document.body.innerHTML = `
            <html>
                <head>
                    <title>ورقة الإجابات - ${this.testConfig.name || 'الاختبار'}</title>
                    <style>
                        body { 
                            font-family: Arial, sans-serif; 
                            direction: rtl; 
                            padding: 20px;
                            line-height: 1.5;
                        }
                        .answer-sheet { 
                            border: 2px solid #000; 
                            padding: 25px; 
                            max-width: 800px;
                            margin: 0 auto;
                        }
                        .student-info { 
                            margin-bottom: 25px; 
                            padding-bottom: 15px; 
                            border-bottom: 1px dashed #ddd; 
                        }
                        .questions-grid { 
                            display: grid; 
                            grid-template-columns: repeat(5, 1fr); 
                            gap: 15px; 
                        }
                        .question { 
                            border: 1px solid #ddd; 
                            padding: 12px; 
                            text-align: center; 
                            border-radius: 6px; 
                        }
                        .question-number { 
                            font-weight: bold; 
                            margin-bottom: 8px; 
                        }
                        .options { 
                            display: flex; 
                            justify-content: space-around; 
                        }
                        .option { 
                            width: 24px; 
                            height: 24px; 
                            border: 2px solid #000; 
                            border-radius: 50%; 
                        }
                        @media print {
                            body { padding: 0; }
                            .answer-sheet { border: none; box-shadow: none; }
                        }
                    </style>
                </head>
                <body>
                    <h1 style="text-align: center; margin-bottom: 20px;">${this.testConfig.name || 'اختبار'}</h1>
                    <div class="answer-sheet">${printContent}</div>
                </body>
            </html>
        `;
        
        window.print();
        document.body.innerHTML = originalContent;
        this.openTab(this.currentTab);
    }
    
    processAnswerSheet(imageData, studentId) {
        const resultDiv = document.getElementById('processing-result');
        
        // في التطبيق الحقيقي، سيتم استدعاء دالة معالجة الصور هنا
        const processingResult = ImageProcessor.analyzeAnswerSheet(imageData, this.testConfig);
        
        if (processingResult.success) {
            this.saveResult(processingResult, studentId);
            this.displayProcessingResult(processingResult, resultDiv);
            this.updateResultsTable();
        } else {
            this.showAlert('فشل في معالجة الصورة. يرجى المحاولة مرة أخرى.', 'error', resultDiv);
        }
    }
    
    saveResult(result, studentId) {
        const resultObj = {
            studentId: studentId || `STD${Date.now()}`,
            score: result.score,
            total: result.total,
            percentage: result.percentage,
            grade: result.grade,
            date: new Date().toLocaleDateString('ar-EG'),
            answers: result.studentAnswers,
            answerDetails: result.answerDetails
        };
        
        this.results.push(resultObj);
        localStorage.setItem('gradingResults', JSON.stringify(this.results));
    }
    
    displayProcessingResult(result, container) {
        let detailsHTML = '';
        
        result.answerDetails.forEach(detail => {
            const statusClass = detail.isCorrect ? 'correct-answer' : 'incorrect-answer';
            const statusIcon = detail.isCorrect ? '✓' : '✗';
            
            detailsHTML += `
                <div class="answer-detail-row">
                    <span>سؤال ${detail.question}</span>
                    <span class="${statusClass}">${detail.studentAnswer} ${statusIcon}</span>
                    <span>الإجابة الصحيحة: ${detail.correctAnswer}</span>
                </div>
            `;
        });
        
        container.innerHTML = `
            <div class="result-card">
                <div class="alert alert-success">
                    <span class="status-indicator status-success"></span>
                    تم معالجة إجابات الطالب بنجاح!
                </div>
                
                <div style="display: flex; justify-content: space-between; flex-wrap: wrap; margin-bottom: 20px;">
                    <div><strong>رقم الطالب:</strong> ${result.studentId}</div>
                    <div><strong>التاريخ:</strong> ${result.date}</div>
                </div>
                
                <div class="score-display">
                    ${result.score} / ${result.total}
                </div>
                
                <div style="text-align: center; margin-bottom: 20px;">
                    <div style="font-size: 1.2rem; margin-bottom: 5px;"><strong>النسبة المئوية:</strong> ${result.percentage}%</div>
                    <div style="font-size: 1.2rem;"><strong>التقدير:</strong> ${result.grade}</div>
                </div>
                
                <div style="margin-top: 20px;">
                    <h3 style="color: var(--primary-color); margin-bottom: 15px;">تفاصيل الإجابات:</h3>
                    <div style="max-height: 300px; overflow-y: auto;">
                        ${detailsHTML}
                    </div>
                </div>
            </div>
        `;
    }
    
    updateResultsTable() {
        const tbody = document.getElementById('results-body');
        const totalStudents = document.getElementById('total-students');
        const averageScore = document.getElementById('average-score');
        
        tbody.innerHTML = '';
        
        if (this.results.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">لا توجد نتائج لعرضها</td></tr>';
            totalStudents.textContent = '0';
            averageScore.textContent = '0%';
            return;
        }
        
        // حساب المتوسط
        const totalPercentage = this.results.reduce((sum, result) => sum + parseFloat(result.percentage), 0);
        const averagePercentage = (totalPercentage / this.results.length).toFixed(2);
        
        totalStudents.textContent = this.results.length;
        averageScore.textContent = `${averagePercentage}%`;
        
        // ملء الجدول
        this.results.forEach(result => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${result.studentId}</td>
                <td>${result.score} / ${result.total}</td>
                <td>${result.percentage}%</td>
                <td>${result.grade}</td>
                <td>${result.date}</td>
                <td>
                    <button onclick="app.viewDetails('${result.studentId}')" class="secondary">عرض التفاصيل</button>
                    <button onclick="app.deleteResult('${result.studentId}')" class="danger">حذف</button>
                </td>
            `;
            tbody.appendChild(row);
        });
    }
    
    viewDetails(studentId) {
        const result = this.results.find(r => r.studentId === studentId);
        if (!result) return;
        
        const modal = document.getElementById('details-modal');
        const studentInfo = document.getElementById('modal-student-info');
        const answersDetails = document.getElementById('modal-answers-details');
        
        studentInfo.innerHTML = `
            <div style="display: flex; justify-content: space-between; flex-wrap: wrap; margin-bottom: 20px; padding: 15px; background-color: #f8f9fa; border-radius: 6px;">
                <div><strong>رقم الطالب:</strong> ${result.studentId}</div>
                <div><strong>الدرجة:</strong> ${result.score}/${result.total}</div>
                <div><strong>النسبة:</strong> ${result.percentage}%</div>
                <div><strong>التقدير:</strong> ${result.grade}</div>
                <div><strong>التاريخ:</strong> ${result.date}</div>
            </div>
        `;
        
        let detailsHTML = '';
        result.answerDetails.forEach(detail => {
            const statusClass = detail.isCorrect ? 'correct-answer' : 'incorrect-answer';
            const statusText = detail.isCorrect ? 'صحيح' : 'خطأ';
            
            detailsHTML += `
                <div class="answer-detail-row">
                    <span><strong>سؤال ${detail.question}</strong></span>
                    <span>إجابة الطالب: <span class="${statusClass}">${detail.studentAnswer}</span></span>
                    <span>الإجابة الصحيحة: ${detail.correctAnswer}</span>
                    <span class="${statusClass}">${statusText}</span>
                </div>
            `;
        });
        
        answersDetails.innerHTML = detailsHTML;
        modal.style.display = 'block';
    }
    
    closeModal() {
        document.getElementById('details-modal').style.display = 'none';
    }
    
    deleteResult(studentId) {
        if (confirm('هل أنت متأكد من حذف هذه النتيجة؟')) {
            this.results = this.results.filter(r => r.studentId !== studentId);
            localStorage.setItem('gradingResults', JSON.stringify(this.results));
            this.updateResultsTable();
            this.showAlert('تم حذف النتيجة بنجاح', 'success');
        }
    }
    
    clearAllResults() {
        if (confirm('هل أنت متأكد من حذف جميع النتائج؟ لا يمكن التراجع عن هذا الإجراء.')) {
            this.results = [];
            localStorage.setItem('gradingResults', JSON.stringify(this.results));
            this.updateResultsTable();
            this.showAlert('تم حذف جميع النتائج بنجاح', 'success');
        }
    }
    
    exportResults() {
        if (this.results.length === 0) {
            this.showAlert('لا توجد نتائج لتصديرها', 'error');
            return;
        }
        
        let csvContent = "رقم الطالب,الدرجة,الإجمالي,النسبة المئوية,التقدير,التاريخ\n";
        
        this.results.forEach(result => {
            csvContent += `${result.studentId},${result.score},${result.total},${result.percentage},${result.grade},${result.date}\n`;
        });
        
        const blob = new Blob(["\uFEFF" + csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        
        link.setAttribute("href", url);
        link.setAttribute("download", `نتائج_${this.testConfig.name || 'الاختبار'}_${new Date().toISOString().split('T')[0]}.csv`);
        link.style.visibility = 'hidden';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        this.showAlert('تم تصدير النتائج بنجاح', 'success');
    }
    
    showAlert(message, type, container = null) {
        const alertDiv = document.createElement('div');
        alertDiv.className = `alert alert-${type}`;
        alertDiv.innerHTML = `
            <span class="status-indicator status-${type}"></span>
            ${message}
        `;
        
        if (container) {
            container.innerHTML = '';
            container.appendChild(alertDiv);
        } else {
            const activeTab = document.querySelector('.tab-content.active');
            activeTab.insertBefore(alertDiv, activeTab.firstChild);
            
            setTimeout(() => {
                if (alertDiv.parentNode) {
                    alertDiv.remove();
                }
            }, 5000);
        }
    }
    
    checkOpenCVSupport() {
        if (typeof cv === 'undefined') {
            console.warn('OpenCV.js غير محمل. سيتم استخدام المحاكاة لمعالجة الصور.');
            this.showAlert('ملاحظة: النظام يعمل في وضع المحاكاة. لمعالجة الصور الحقيقية، يلزم تحميل OpenCV.js', 'warning');
        }
    }
}

// تهيئة التطبيق عند تحميل الصفحة
let app;
document.addEventListener('DOMContentLoaded', function() {
    app = new GradingApp();
});
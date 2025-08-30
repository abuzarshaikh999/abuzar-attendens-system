// Global variables
let students = JSON.parse(localStorage.getItem('students')) || [];
let classes = JSON.parse(localStorage.getItem('classes')) || [];
let attendance = JSON.parse(localStorage.getItem('attendance')) || {};
let archivedStudents = JSON.parse(localStorage.getItem('archivedStudents')) || [];
let mailHistory = JSON.parse(localStorage.getItem('mailHistory')) || [];
let scene, camera, renderer, particles;

// Initialize Three.js background
function initThreeJS() {
    const canvas = document.getElementById('three-canvas');
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    renderer = new THREE.WebGLRenderer({ alpha: true });
    
    renderer.setSize(window.innerWidth - 280, window.innerHeight);
    canvas.appendChild(renderer.domElement);
    
    // Create floating particles
    const geometry = new THREE.BufferGeometry();
    const particleCount = 100;
    const positions = new Float32Array(particleCount * 3);
    
    for (let i = 0; i < particleCount * 3; i++) {
        positions[i] = (Math.random() - 0.5) * 20;
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    
    const material = new THREE.PointsMaterial({
        color: 0x667eea,
        size: 0.1,
        transparent: true,
        opacity: 0.6
    });
    
    particles = new THREE.Points(geometry, material);
    scene.add(particles);
    
    camera.position.z = 5;
    
    animate();
}

function animate() {
    requestAnimationFrame(animate);
    
    if (particles) {
        particles.rotation.x += 0.001;
        particles.rotation.y += 0.002;
    }
    
    renderer.render(scene, camera);
}

// Navigation functions
function showSection(sectionId) {
    // Hide all sections
    const sections = document.querySelectorAll('.content-section');
    sections.forEach(section => section.classList.remove('active'));
    
    // Show selected section
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
        targetSection.classList.add('active');
    }
    
    // Load content based on section
    switch(sectionId) {
        case 'active-students':
            displayStudents();
            loadClassOptions();
            break;
        case 'classes':
            displayClasses();
            break;
        case 'attendance':
            setupAttendance();
            break;
        case 'admin':
            updateAdminStats();
            break;
        case 'archive-students':
            displayArchivedStudents();
            break;
        case 'mails':
            loadEmailConfig();
            displayMailHistory();
            loadMailRecipients();
            break;
        case 'reports':
            setupReports();
            break;
    }
}

// Age calculation
function calculateAge() {
    const dobInput = document.getElementById('dob');
    const ageInput = document.getElementById('age');
    
    if (dobInput.value) {
        const dob = new Date(dobInput.value);
        const today = new Date();
        let age = today.getFullYear() - dob.getFullYear();
        const monthDiff = today.getMonth() - dob.getMonth();
        
        if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < dob.getDate())) {
            age--;
        }
        
        ageInput.value = age;
    }
}

// Photo preview
function setupPhotoPreview() {
    const photoInput = document.getElementById('photo');
    const photoPreview = document.getElementById('photoPreview');
    
    photoInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(e) {
                photoPreview.innerHTML = `<img src="${e.target.result}" alt="Student Photo">`;
            };
            reader.readAsDataURL(file);
        }
    });
}

// Form validation
function validateForm() {
    const requiredFields = [
        'firstName', 'lastName', 'dob', 'gender', 'nationality', 
        'contactNo', 'email', 'parentFirstName', 'parentLastName', 
        'parentEmail', 'parentMobile', 'address', 'city', 'state', 
        'postalCode', 'country'
    ];
    
    let isValid = true;
    const errors = [];
    
    requiredFields.forEach(fieldId => {
        const field = document.getElementById(fieldId);
        if (!field.value.trim()) {
            isValid = false;
            errors.push(`${field.previousElementSibling.textContent.replace('*', '')} is required`);
            field.style.borderColor = '#dc3545';
        } else {
            field.style.borderColor = '#e9ecef';
        }
    });
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const studentEmail = document.getElementById('email').value;
    const parentEmail = document.getElementById('parentEmail').value;
    
    if (studentEmail && !emailRegex.test(studentEmail)) {
        isValid = false;
        errors.push('Student email format is invalid');
    }
    
    if (parentEmail && !emailRegex.test(parentEmail)) {
        isValid = false;
        errors.push('Parent email format is invalid');
    }
    
    return { isValid, errors };
}

// Form submission
function handleFormSubmit(e) {
    e.preventDefault();
    
    const validation = validateForm();
    if (!validation.isValid) {
        showMessage(validation.errors.join('<br>'), 'error');
        return;
    }
    
    const formData = new FormData(e.target);
    const studentData = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        // Student Details
        firstName: formData.get('firstName'),
        lastName: formData.get('lastName'),
        dob: formData.get('dob'),
        age: formData.get('age'),
        gender: formData.get('gender'),
        nationality: formData.get('nationality'),
        contactNo: formData.get('contactNo'),
        email: formData.get('email'),
        // Parent Details
        parentFirstName: formData.get('parentFirstName'),
        parentLastName: formData.get('parentLastName'),
        parentEmail: formData.get('parentEmail'),
        parentMobile: formData.get('parentMobile'),
        occupation: formData.get('occupation'),
        address: formData.get('address'),
        city: formData.get('city'),
        state: formData.get('state'),
        postalCode: formData.get('postalCode'),
        country: formData.get('country')
    };
    
    // Handle photo
    const photoFile = formData.get('photo');
    if (photoFile && photoFile.size > 0) {
        const reader = new FileReader();
        reader.onload = function(e) {
            studentData.photo = e.target.result;
            saveStudent(studentData);
        };
        reader.readAsDataURL(photoFile);
    } else {
        saveStudent(studentData);
    }
}

// Save student data
function saveStudent(studentData) {
    students.push(studentData);
    localStorage.setItem('students', JSON.stringify(students));
    
    // Export to Excel
    exportToExcel(studentData);
    
    showMessage(`Student ${studentData.firstName} ${studentData.lastName} added successfully!`, 'success');
    resetForm();
}

// Export to Excel
function exportToExcel(studentData) {
    const wb = XLSX.utils.book_new();
    
    // Check if existing data exists
    let existingData = [];
    try {
        const existingWb = XLSX.readFile('students_data.xlsx');
        const ws = existingWb.Sheets['Students'];
        if (ws) {
            existingData = XLSX.utils.sheet_to_json(ws);
        }
    } catch (e) {
        // File doesn't exist, start fresh
    }
    
    // Add new student data
    const newRow = {
        'Student ID': studentData.id,
        'Timestamp': studentData.timestamp,
        'First Name': studentData.firstName,
        'Last Name': studentData.lastName,
        'Date of Birth': studentData.dob,
        'Age': studentData.age,
        'Gender': studentData.gender,
        'Nationality': studentData.nationality,
        'Contact No': studentData.contactNo,
        'Email': studentData.email,
        'Parent First Name': studentData.parentFirstName,
        'Parent Last Name': studentData.parentLastName,
        'Parent Email': studentData.parentEmail,
        'Parent Mobile': studentData.parentMobile,
        'Occupation': studentData.occupation,
        'Address': studentData.address,
        'City': studentData.city,
        'State': studentData.state,
        'Postal Code': studentData.postalCode,
        'Country': studentData.country
    };
    
    existingData.push(newRow);
    
    const ws = XLSX.utils.json_to_sheet(existingData);
    XLSX.utils.book_append_sheet(wb, ws, 'Students');
    
    // Download the file
    XLSX.writeFile(wb, 'students_data.xlsx');
}

// Reset form
function resetForm() {
    document.getElementById('studentForm').reset();
    document.getElementById('photoPreview').innerHTML = '';
    
    // Reset border colors
    const inputs = document.querySelectorAll('input, select, textarea');
    inputs.forEach(input => {
        input.style.borderColor = '#e9ecef';
    });
}

// Classes Management
function addClass() {
    const className = document.getElementById('className').value;
    const classTeacher = document.getElementById('classTeacher').value;
    const classRoom = document.getElementById('classRoom').value;
    const classCapacity = document.getElementById('classCapacity').value;
    
    if (!className || !classTeacher) {
        showMessage('Class name and teacher are required', 'error');
        return;
    }
    
    const newClass = {
        id: Date.now(),
        name: className,
        teacher: classTeacher,
        room: classRoom,
        capacity: classCapacity || 30,
        students: []
    };
    
    classes.push(newClass);
    localStorage.setItem('classes', JSON.stringify(classes));
    
    document.getElementById('className').value = '';
    document.getElementById('classTeacher').value = '';
    document.getElementById('classRoom').value = '';
    document.getElementById('classCapacity').value = '';
    
    displayClasses();
    showMessage('Class added successfully!', 'success');
}

function displayClasses() {
    const classesList = document.getElementById('classesList');
    classesList.innerHTML = '';
    
    classes.forEach(cls => {
        const classCard = document.createElement('div');
        classCard.className = 'class-card';
        classCard.innerHTML = `
            <h4>${cls.name}</h4>
            <p><strong>Teacher:</strong> ${cls.teacher}</p>
            <p><strong>Room:</strong> ${cls.room || 'Not assigned'}</p>
            <p><strong>Capacity:</strong> ${cls.capacity}</p>
            <p><strong>Students:</strong> ${cls.students.length}</p>
            <div class="student-actions">
                <button class="btn btn-small btn-secondary" onclick="deleteClass(${cls.id})">Delete</button>
            </div>
        `;
        classesList.appendChild(classCard);
    });
}

function deleteClass(classId) {
    classes = classes.filter(cls => cls.id !== classId);
    localStorage.setItem('classes', JSON.stringify(classes));
    displayClasses();
    showMessage('Class deleted successfully!', 'success');
}

// Attendance Management
function setupAttendance() {
    document.getElementById('attendanceDate').value = new Date().toISOString().split('T')[0];
    loadClassOptions();
}

function loadClassOptions() {
    const classSelect = document.getElementById('classSelect');
    const filterClass = document.getElementById('filterClass');
    
    if (classSelect) {
        classSelect.innerHTML = '<option value="">Select Class</option>';
        classes.forEach(cls => {
            classSelect.innerHTML += `<option value="${cls.id}">${cls.name}</option>`;
        });
    }
    
    if (filterClass) {
        filterClass.innerHTML = '<option value="">All Classes</option>';
        classes.forEach(cls => {
            filterClass.innerHTML += `<option value="${cls.id}">${cls.name}</option>`;
        });
    }
}

function loadAttendance() {
    const date = document.getElementById('attendanceDate').value;
    const classId = document.getElementById('classSelect').value;
    
    if (!date || !classId) {
        showMessage('Please select date and class', 'error');
        return;
    }
    
    const attendanceList = document.getElementById('attendanceList');
    const classStudents = students.filter(s => s.classId == classId);
    
    if (classStudents.length === 0) {
        attendanceList.innerHTML = '<p>No students in this class</p>';
        return;
    }
    
    attendanceList.innerHTML = '';
    
    classStudents.forEach(student => {
        const attendanceItem = document.createElement('div');
        attendanceItem.className = 'attendance-item';
        const key = `${date}_${classId}_${student.id}`;
        const currentStatus = attendance[key] || 'absent';
        
        attendanceItem.innerHTML = `
            <div>
                <strong>${student.firstName} ${student.lastName}</strong>
                <br><small>${student.email}</small>
            </div>
            <div class="attendance-toggle">
                <button class="attendance-btn ${currentStatus === 'present' ? 'present active' : ''}" 
                        onclick="markAttendance('${student.id}', '${date}', '${classId}', 'present')">
                    Present
                </button>
                <button class="attendance-btn ${currentStatus === 'absent' ? 'absent active' : ''}" 
                        onclick="markAttendance('${student.id}', '${date}', '${classId}', 'absent')">
                    Absent
                </button>
            </div>
        `;
        attendanceList.appendChild(attendanceItem);
    });
    
    document.getElementById('attendanceActions').style.display = 'block';
}

function markAttendance(studentId, date, classId, status) {
    const key = `${date}_${classId}_${studentId}`;
    attendance[key] = status;
    loadAttendance();
}

function saveAttendance() {
    localStorage.setItem('attendance', JSON.stringify(attendance));
    showMessage('Attendance saved successfully!', 'success');
}

// Display students
function displayStudents() {
    const studentsList = document.getElementById('studentsList');
    studentsList.innerHTML = '';
    
    if (students.length === 0) {
        studentsList.innerHTML = '<p>No students found. Add some students first.</p>';
        return;
    }
    
    students.forEach(student => {
        const studentCard = document.createElement('div');
        studentCard.className = 'student-card';
        const className = classes.find(c => c.id == student.classId)?.name || 'No Class';
        
        studentCard.innerHTML = `
            <h4>${student.firstName} ${student.lastName}</h4>
            <p><strong>Class:</strong> ${className}</p>
            <p><strong>Age:</strong> ${student.age}</p>
            <p><strong>Gender:</strong> ${student.gender}</p>
            <p><strong>Email:</strong> ${student.email}</p>
            <p><strong>Contact:</strong> ${student.contactNo}</p>
            <p><strong>Parent:</strong> ${student.parentFirstName} ${student.parentLastName}</p>
            <p><strong>Parent Contact:</strong> ${student.parentMobile}</p>
            <div class="student-actions">
                <button class="btn btn-small btn-secondary" onclick="archiveStudent(${student.id})">Archive</button>
                <button class="btn btn-small btn-primary" onclick="editStudent(${student.id})">Edit</button>
            </div>
        `;
        studentsList.appendChild(studentCard);
    });
}

function searchStudents() {
    const searchTerm = document.getElementById('searchStudents').value.toLowerCase();
    const cards = document.querySelectorAll('.student-card');
    
    cards.forEach(card => {
        const text = card.textContent.toLowerCase();
        card.style.display = text.includes(searchTerm) ? 'block' : 'none';
    });
}

function filterStudents() {
    const classId = document.getElementById('filterClass').value;
    displayStudents();
    
    if (classId) {
        const cards = document.querySelectorAll('.student-card');
        cards.forEach((card, index) => {
            const student = students[index];
            card.style.display = student.classId == classId ? 'block' : 'none';
        });
    }
}

function archiveStudent(studentId) {
    const student = students.find(s => s.id === studentId);
    if (student) {
        archivedStudents.push({...student, archivedDate: new Date().toISOString()});
        students = students.filter(s => s.id !== studentId);
        
        localStorage.setItem('students', JSON.stringify(students));
        localStorage.setItem('archivedStudents', JSON.stringify(archivedStudents));
        
        displayStudents();
        showMessage('Student archived successfully!', 'success');
    }
}

function displayArchivedStudents() {
    const archivedList = document.getElementById('archivedStudentsList');
    archivedList.innerHTML = '';
    
    if (archivedStudents.length === 0) {
        archivedList.innerHTML = '<p>No archived students found.</p>';
        return;
    }
    
    archivedStudents.forEach(student => {
        const studentCard = document.createElement('div');
        studentCard.className = 'student-card';
        studentCard.innerHTML = `
            <h4>${student.firstName} ${student.lastName}</h4>
            <p><strong>Archived:</strong> ${new Date(student.archivedDate).toLocaleDateString()}</p>
            <p><strong>Age:</strong> ${student.age}</p>
            <p><strong>Email:</strong> ${student.email}</p>
            <div class="student-actions">
                <button class="btn btn-small btn-primary" onclick="restoreStudent(${student.id})">Restore</button>
            </div>
        `;
        archivedList.appendChild(studentCard);
    });
}

function restoreStudent(studentId) {
    const student = archivedStudents.find(s => s.id === studentId);
    if (student) {
        delete student.archivedDate;
        students.push(student);
        archivedStudents = archivedStudents.filter(s => s.id !== studentId);
        
        localStorage.setItem('students', JSON.stringify(students));
        localStorage.setItem('archivedStudents', JSON.stringify(archivedStudents));
        
        displayArchivedStudents();
        showMessage('Student restored successfully!', 'success');
    }
}

// Show messages
function showMessage(message, type) {
    const messageContainer = document.getElementById('messageContainer');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}`;
    messageDiv.innerHTML = message;
    
    messageContainer.appendChild(messageDiv);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        messageDiv.remove();
    }, 5000);
}

// Initialize application
document.addEventListener('DOMContentLoaded', function() {
    initThreeJS();
    setupPhotoPreview();
    initEmailJS();
    
    // Form submission
    document.getElementById('studentForm').addEventListener('submit', handleFormSubmit);
    
    // Window resize handler
    window.addEventListener('resize', function() {
        if (camera && renderer) {
            camera.aspect = (window.innerWidth - 280) / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth - 280, window.innerHeight);
        }
    });
    
    // Show default section
    showSection('add-student');
});

// Export functions for global access
window.showSection = showSection;
window.calculateAge = calculateAge;
window.resetForm = resetForm;
// Admin Dashboard
function updateAdminStats() {
    document.getElementById('totalStudents').textContent = students.length;
    document.getElementById('totalClasses').textContent = classes.length;
    document.getElementById('archivedCount').textContent = archivedStudents.length;
    
    // Calculate today's attendance
    const today = new Date().toISOString().split('T')[0];
    const todayAttendance = Object.keys(attendance).filter(key => key.startsWith(today));
    const presentCount = todayAttendance.filter(key => attendance[key] === 'present').length;
    const attendanceRate = todayAttendance.length > 0 ? Math.round((presentCount / todayAttendance.length) * 100) : 0;
    document.getElementById('todayAttendance').textContent = attendanceRate + '%';
}

function exportAllData() {
    const allData = {
        students,
        classes,
        attendance,
        archivedStudents,
        mailHistory,
        exportDate: new Date().toISOString()
    };
    
    const wb = XLSX.utils.book_new();
    
    // Students sheet
    if (students.length > 0) {
        const studentsWs = XLSX.utils.json_to_sheet(students);
        XLSX.utils.book_append_sheet(wb, studentsWs, 'Students');
    }
    
    // Classes sheet
    if (classes.length > 0) {
        const classesWs = XLSX.utils.json_to_sheet(classes);
        XLSX.utils.book_append_sheet(wb, classesWs, 'Classes');
    }
    
    // Attendance sheet
    const attendanceData = Object.keys(attendance).map(key => {
        const [date, classId, studentId] = key.split('_');
        const student = students.find(s => s.id == studentId);
        const className = classes.find(c => c.id == classId)?.name;
        return {
            date,
            className,
            studentName: student ? `${student.firstName} ${student.lastName}` : 'Unknown',
            status: attendance[key]
        };
    });
    
    if (attendanceData.length > 0) {
        const attendanceWs = XLSX.utils.json_to_sheet(attendanceData);
        XLSX.utils.book_append_sheet(wb, attendanceWs, 'Attendance');
    }
    
    XLSX.writeFile(wb, `school_data_${new Date().toISOString().split('T')[0]}.xlsx`);
    showMessage('All data exported successfully!', 'success');
}

function clearAllData() {
    if (confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
        localStorage.clear();
        students = [];
        classes = [];
        attendance = {};
        archivedStudents = [];
        mailHistory = [];
        
        updateAdminStats();
        showMessage('All data cleared successfully!', 'success');
    }
}

// Reports
function setupReports() {
    const today = new Date();
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
    
    document.getElementById('reportDateFrom').value = lastMonth.toISOString().split('T')[0];
    document.getElementById('reportDateTo').value = today.toISOString().split('T')[0];
}

function generateReport() {
    const reportType = document.getElementById('reportType').value;
    const dateFrom = document.getElementById('reportDateFrom').value;
    const dateTo = document.getElementById('reportDateTo').value;
    const reportContent = document.getElementById('reportContent');
    
    if (!reportType) {
        reportContent.innerHTML = '<p>Please select a report type.</p>';
        return;
    }
    
    switch(reportType) {
        case 'attendance':
            generateAttendanceReport(dateFrom, dateTo, reportContent);
            break;
        case 'students':
            generateStudentsReport(reportContent);
            break;
        case 'classes':
            generateClassesReport(reportContent);
            break;
    }
}

function generateAttendanceReport(dateFrom, dateTo, container) {
    const filteredAttendance = Object.keys(attendance).filter(key => {
        const date = key.split('_')[0];
        return date >= dateFrom && date <= dateTo;
    });
    
    const reportData = {};
    
    filteredAttendance.forEach(key => {
        const [date, classId, studentId] = key.split('_');
        const student = students.find(s => s.id == studentId);
        const className = classes.find(c => c.id == classId)?.name;
        
        if (!reportData[className]) reportData[className] = { present: 0, absent: 0, total: 0 };
        
        reportData[className][attendance[key]]++;
        reportData[className].total++;
    });
    
    let html = '<h3>Attendance Report</h3><table style="width:100%; border-collapse: collapse;">';
    html += '<tr style="background: #f8f9fa;"><th style="border: 1px solid #dee2e6; padding: 10px;">Class</th><th style="border: 1px solid #dee2e6; padding: 10px;">Present</th><th style="border: 1px solid #dee2e6; padding: 10px;">Absent</th><th style="border: 1px solid #dee2e6; padding: 10px;">Attendance Rate</th></tr>';
    
    Object.keys(reportData).forEach(className => {
        const data = reportData[className];
        const rate = Math.round((data.present / data.total) * 100);
        html += `<tr><td style="border: 1px solid #dee2e6; padding: 10px;">${className}</td><td style="border: 1px solid #dee2e6; padding: 10px;">${data.present}</td><td style="border: 1px solid #dee2e6; padding: 10px;">${data.absent}</td><td style="border: 1px solid #dee2e6; padding: 10px;">${rate}%</td></tr>`;
    });
    
    html += '</table>';
    container.innerHTML = html;
}

function generateStudentsReport(container) {
    const classStats = {};
    
    students.forEach(student => {
        const className = classes.find(c => c.id == student.classId)?.name || 'No Class';
        if (!classStats[className]) classStats[className] = { male: 0, female: 0, other: 0, total: 0 };
        
        classStats[className][student.gender.toLowerCase()]++;
        classStats[className].total++;
    });
    
    let html = '<h3>Students Report</h3><table style="width:100%; border-collapse: collapse;">';
    html += '<tr style="background: #f8f9fa;"><th style="border: 1px solid #dee2e6; padding: 10px;">Class</th><th style="border: 1px solid #dee2e6; padding: 10px;">Male</th><th style="border: 1px solid #dee2e6; padding: 10px;">Female</th><th style="border: 1px solid #dee2e6; padding: 10px;">Other</th><th style="border: 1px solid #dee2e6; padding: 10px;">Total</th></tr>';
    
    Object.keys(classStats).forEach(className => {
        const stats = classStats[className];
        html += `<tr><td style="border: 1px solid #dee2e6; padding: 10px;">${className}</td><td style="border: 1px solid #dee2e6; padding: 10px;">${stats.male}</td><td style="border: 1px solid #dee2e6; padding: 10px;">${stats.female}</td><td style="border: 1px solid #dee2e6; padding: 10px;">${stats.other}</td><td style="border: 1px solid #dee2e6; padding: 10px;">${stats.total}</td></tr>`;
    });
    
    html += '</table>';
    container.innerHTML = html;
}

function generateClassesReport(container) {
    let html = '<h3>Classes Report</h3><table style="width:100%; border-collapse: collapse;">';
    html += '<tr style="background: #f8f9fa;"><th style="border: 1px solid #dee2e6; padding: 10px;">Class Name</th><th style="border: 1px solid #dee2e6; padding: 10px;">Teacher</th><th style="border: 1px solid #dee2e6; padding: 10px;">Room</th><th style="border: 1px solid #dee2e6; padding: 10px;">Capacity</th><th style="border: 1px solid #dee2e6; padding: 10px;">Enrolled</th></tr>';
    
    classes.forEach(cls => {
        const enrolled = students.filter(s => s.classId == cls.id).length;
        html += `<tr><td style="border: 1px solid #dee2e6; padding: 10px;">${cls.name}</td><td style="border: 1px solid #dee2e6; padding: 10px;">${cls.teacher}</td><td style="border: 1px solid #dee2e6; padding: 10px;">${cls.room || 'N/A'}</td><td style="border: 1px solid #dee2e6; padding: 10px;">${cls.capacity}</td><td style="border: 1px solid #dee2e6; padding: 10px;">${enrolled}</td></tr>`;
    });
    
    html += '</table>';
    container.innerHTML = html;
}

// Email Management with EmailJS
let emailConfig = JSON.parse(localStorage.getItem('emailConfig')) || {};

function initEmailJS() {
    if (emailConfig.publicKey) {
        emailjs.init(emailConfig.publicKey);
    }
}

function saveEmailConfig() {
    emailConfig = {
        serviceId: document.getElementById('emailjsServiceId').value,
        templateId: document.getElementById('emailjsTemplateId').value,
        publicKey: document.getElementById('emailjsPublicKey').value,
        senderEmail: document.getElementById('senderEmail').value
    };
    
    if (!emailConfig.serviceId || !emailConfig.templateId || !emailConfig.publicKey || !emailConfig.senderEmail) {
        showMessage('Please fill all configuration fields', 'error');
        return;
    }
    
    localStorage.setItem('emailConfig', JSON.stringify(emailConfig));
    emailjs.init(emailConfig.publicKey);
    showMessage('Email configuration saved successfully!', 'success');
}

function loadEmailConfig() {
    if (emailConfig.serviceId) {
        document.getElementById('emailjsServiceId').value = emailConfig.serviceId;
        document.getElementById('emailjsTemplateId').value = emailConfig.templateId;
        document.getElementById('emailjsPublicKey').value = emailConfig.publicKey;
        document.getElementById('senderEmail').value = emailConfig.senderEmail;
    }
}

function testEmailConfig() {
    if (!emailConfig.serviceId || !emailConfig.templateId || !emailConfig.publicKey) {
        showMessage('Please save configuration first', 'error');
        return;
    }
    
    const testParams = {
        to_email: emailConfig.senderEmail,
        from_name: 'SAMS System',
        subject: 'Test Email Configuration',
        message: 'This is a test email to verify your EmailJS configuration is working correctly.',
        reply_to: emailConfig.senderEmail
    };
    
    emailjs.send(emailConfig.serviceId, emailConfig.templateId, testParams)
        .then(() => {
            showMessage('Test email sent successfully! Check your inbox.', 'success');
        })
        .catch((error) => {
            showMessage('Test email failed: ' + error.text, 'error');
        });
}

function loadMailRecipients() {
    const select = document.getElementById('mailRecipients');
    select.innerHTML = '<option value="all-students">All Students</option><option value="all-parents">All Parents</option>';
    
    classes.forEach(cls => {
        select.innerHTML += `<option value="class-${cls.id}">Class: ${cls.name}</option>`;
    });
}

function getEmailList(recipients) {
    let emails = [];
    
    recipients.forEach(recipient => {
        if (recipient === 'all-students') {
            emails = emails.concat(students.map(s => ({ email: s.email, name: `${s.firstName} ${s.lastName}`, type: 'student' })));
        } else if (recipient === 'all-parents') {
            emails = emails.concat(students.map(s => ({ email: s.parentEmail, name: `${s.parentFirstName} ${s.parentLastName}`, type: 'parent' })));
        } else if (recipient.startsWith('class-')) {
            const classId = recipient.replace('class-', '');
            const classStudents = students.filter(s => s.classId == classId);
            emails = emails.concat(classStudents.map(s => ({ email: s.email, name: `${s.firstName} ${s.lastName}`, type: 'student' })));
            emails = emails.concat(classStudents.map(s => ({ email: s.parentEmail, name: `${s.parentFirstName} ${s.parentLastName}`, type: 'parent' })));
        }
    });
    
    // Remove duplicates
    return emails.filter((email, index, self) => 
        index === self.findIndex(e => e.email === email.email)
    );
}

async function sendEmails() {
    if (!emailConfig.serviceId || !emailConfig.templateId || !emailConfig.publicKey) {
        showMessage('Please configure EmailJS settings first', 'error');
        return;
    }
    
    const recipients = Array.from(document.getElementById('mailRecipients').selectedOptions).map(o => o.value);
    const subject = document.getElementById('mailSubject').value;
    const message = document.getElementById('mailMessage').value;
    const sendIndividual = document.getElementById('sendIndividual').checked;
    
    if (!subject || !message || recipients.length === 0) {
        showMessage('Please fill all fields and select recipients', 'error');
        return;
    }
    
    const emailList = getEmailList(recipients);
    
    if (emailList.length === 0) {
        showMessage('No valid email addresses found for selected recipients', 'error');
        return;
    }
    
    const emailRecord = {
        id: Date.now(),
        recipients: recipients,
        subject: subject,
        message: message,
        sentDate: new Date().toISOString(),
        status: 'pending',
        emailsSent: 0,
        emailsTotal: emailList.length,
        failedEmails: []
    };
    
    // Show progress
    document.getElementById('emailProgress').style.display = 'block';
    document.getElementById('sendEmailBtn').disabled = true;
    
    let successCount = 0;
    let failedCount = 0;
    
    if (sendIndividual) {
        // Send individual emails
        for (let i = 0; i < emailList.length; i++) {
            const recipient = emailList[i];
            
            const params = {
                to_email: recipient.email,
                to_name: recipient.name,
                from_name: emailConfig.senderEmail,
                subject: subject,
                message: message,
                reply_to: emailConfig.senderEmail
            };
            
            try {
                await emailjs.send(emailConfig.serviceId, emailConfig.templateId, params);
                successCount++;
            } catch (error) {
                failedCount++;
                emailRecord.failedEmails.push({ email: recipient.email, error: error.text });
            }
            
            // Update progress
            const progress = ((i + 1) / emailList.length) * 100;
            document.getElementById('progressFill').style.width = progress + '%';
            document.getElementById('progressText').textContent = `Sending emails... ${i + 1}/${emailList.length}`;
            
            // Small delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 500));
        }
    } else {
        // Send bulk email (BCC)
        const params = {
            to_email: emailConfig.senderEmail,
            bcc_emails: emailList.map(e => e.email).join(','),
            from_name: emailConfig.senderEmail,
            subject: subject,
            message: message,
            reply_to: emailConfig.senderEmail
        };
        
        try {
            await emailjs.send(emailConfig.serviceId, emailConfig.templateId, params);
            successCount = emailList.length;
        } catch (error) {
            failedCount = emailList.length;
            emailRecord.failedEmails.push({ error: error.text });
        }
        
        document.getElementById('progressFill').style.width = '100%';
    }
    
    // Update email record
    emailRecord.emailsSent = successCount;
    emailRecord.status = failedCount === 0 ? 'sent' : (successCount === 0 ? 'failed' : 'partial');
    
    mailHistory.push(emailRecord);
    localStorage.setItem('mailHistory', JSON.stringify(mailHistory));
    
    // Hide progress and reset form
    document.getElementById('emailProgress').style.display = 'none';
    document.getElementById('sendEmailBtn').disabled = false;
    
    if (failedCount === 0) {
        showMessage(`All ${successCount} emails sent successfully!`, 'success');
    } else if (successCount === 0) {
        showMessage(`All emails failed to send. Check your configuration.`, 'error');
    } else {
        showMessage(`${successCount} emails sent, ${failedCount} failed.`, 'error');
    }
    
    // Clear form
    document.getElementById('mailSubject').value = '';
    document.getElementById('mailMessage').value = '';
    
    displayMailHistory();
}

function displayMailHistory() {
    const historyList = document.getElementById('mailHistoryList');
    historyList.innerHTML = '';
    
    if (mailHistory.length === 0) {
        historyList.innerHTML = '<p>No emails sent yet.</p>';
        return;
    }
    
    mailHistory.slice().reverse().forEach(mail => {
        const statusClass = mail.status === 'sent' ? 'status-sent' : 
                           mail.status === 'failed' ? 'status-failed' : 'status-pending';
        
        const mailItem = document.createElement('div');
        mailItem.className = 'mail-item';
        mailItem.innerHTML = `
            <h4>${mail.subject} <span class="email-status ${statusClass}">${mail.status.toUpperCase()}</span></h4>
            <p><strong>To:</strong> ${mail.recipients.join(', ')}</p>
            <p><strong>Sent:</strong> ${new Date(mail.sentDate).toLocaleString()}</p>
            <p><strong>Success:</strong> ${mail.emailsSent}/${mail.emailsTotal} emails</p>
            ${mail.failedEmails && mail.failedEmails.length > 0 ? 
                `<p><strong>Failed:</strong> ${mail.failedEmails.length} emails</p>` : ''}
            <p>${mail.message.substring(0, 100)}${mail.message.length > 100 ? '...' : ''}</p>
        `;
        historyList.appendChild(mailItem);
    });
}

// Update form submission to include class assignment
const originalHandleFormSubmit = handleFormSubmit;
function handleFormSubmit(e) {
    e.preventDefault();
    
    const validation = validateForm();
    if (!validation.isValid) {
        showMessage(validation.errors.join('<br>'), 'error');
        return;
    }
    
    // Show class selection modal
    if (classes.length > 0) {
        const classId = prompt(`Select a class for the student:\n${classes.map((c, i) => `${i + 1}. ${c.name}`).join('\n')}\n\nEnter class number (or leave empty for no class):`);
        
        if (classId && classId > 0 && classId <= classes.length) {
            const selectedClass = classes[classId - 1];
            
            const formData = new FormData(e.target);
            const studentData = {
                id: Date.now(),
                timestamp: new Date().toISOString(),
                classId: selectedClass.id,
                firstName: formData.get('firstName'),
                lastName: formData.get('lastName'),
                dob: formData.get('dob'),
                age: formData.get('age'),
                gender: formData.get('gender'),
                nationality: formData.get('nationality'),
                contactNo: formData.get('contactNo'),
                email: formData.get('email'),
                parentFirstName: formData.get('parentFirstName'),
                parentLastName: formData.get('parentLastName'),
                parentEmail: formData.get('parentEmail'),
                parentMobile: formData.get('parentMobile'),
                occupation: formData.get('occupation'),
                address: formData.get('address'),
                city: formData.get('city'),
                state: formData.get('state'),
                postalCode: formData.get('postalCode'),
                country: formData.get('country')
            };
            
            const photoFile = formData.get('photo');
            if (photoFile && photoFile.size > 0) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    studentData.photo = e.target.result;
                    saveStudent(studentData);
                };
                reader.readAsDataURL(photoFile);
            } else {
                saveStudent(studentData);
            }
        }
    } else {
        showMessage('Please create at least one class first', 'error');
        showSection('classes');
    }
}

// Export global functions
window.addClass = addClass;
window.deleteClass = deleteClass;
window.loadAttendance = loadAttendance;
window.markAttendance = markAttendance;
window.saveAttendance = saveAttendance;
window.searchStudents = searchStudents;
window.filterStudents = filterStudents;
window.archiveStudent = archiveStudent;
window.restoreStudent = restoreStudent;
window.exportAllData = exportAllData;
window.clearAllData = clearAllData;
window.generateReport = generateReport;
window.sendEmails = sendEmails;
window.saveEmailConfig = saveEmailConfig;
window.testEmailConfig = testEmailConfig;
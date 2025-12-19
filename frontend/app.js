// ============================================
// STUDENT MANAGEMENT SYSTEM - MAIN APPLICATION
// ============================================

// Configuration
const API_BASE = "http://localhost:5550/api/students";
const ITEMS_PER_PAGE = 10;

// Global Variables
let students = [];
let isEditing = false;
let currentEditRollNo = null;
let currentPage = 1;
let totalPages = 1;
let sortColumn = "rollNo";
let sortDirection = "asc";
let searchTerm = "";

// DOM Elements
const studentForm = document.getElementById('studentForm');
const searchForm = document.getElementById('searchForm');
const tableBody = document.getElementById('tableBody');
const submitBtn = document.getElementById('submitBtn');
const submitText = document.getElementById('submitText');
const cancelBtn = document.getElementById('cancelBtn');
const clearBtn = document.getElementById('clearBtn');
const refreshBtn = document.getElementById('refreshBtn');
const formTitle = document.getElementById('form-title');
const searchResult = document.getElementById('searchResult');
const closeResult = document.getElementById('closeResult');
const editResultBtn = document.getElementById('editResultBtn');
const deleteResultBtn = document.getElementById('deleteResultBtn');
const tableSearch = document.getElementById('tableSearch');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const pageNumbers = document.getElementById('pageNumbers');
const showingCount = document.getElementById('showingCount');
const totalCount = document.getElementById('totalCount');
const exportBtn = document.getElementById('exportBtn');
const toast = document.getElementById('toast');
const confirmModal = document.getElementById('confirmModal');
const modalConfirm = document.getElementById('modalConfirm');
const modalCancel = document.getElementById('modalCancel');
const modalMessage = document.getElementById('modalMessage');
const totalStudents = document.getElementById('totalStudents');
const avgPercentage = document.getElementById('avgPercentage');
const classTotal = document.getElementById('classTotal');
const classPercentage = document.getElementById('classPercentage');
const classGrade = document.getElementById('classGrade');

// ============================================
// EVENT LISTENERS
// ============================================

// DOM Content Loaded
document.addEventListener('DOMContentLoaded', () => {
    loadStudents();
    setupEventListeners();
    setupSorting();
    setupRealTimeUpdates();
});

// Setup all event listeners
function setupEventListeners() {
    // Form submissions
    studentForm.addEventListener('submit', handleStudentSubmit);
    searchForm.addEventListener('submit', handleSearch);
    
    // Button clicks
    clearBtn.addEventListener('click', resetForm);
    cancelBtn.addEventListener('click', resetForm);
    refreshBtn.addEventListener('click', loadStudents);
    closeResult.addEventListener('click', () => {
        searchResult.style.display = 'none';
    });
    
    // Search result actions
    editResultBtn.addEventListener('click', () => {
        if (currentEditRollNo) {
            editStudent(currentEditRollNo);
            searchResult.style.display = 'none';
        }
    });
    
    deleteResultBtn.addEventListener('click', () => {
        if (currentEditRollNo) {
            deleteStudent(currentEditRollNo);
            searchResult.style.display = 'none';
        }
    });
    
    // Table search
    tableSearch.addEventListener('input', (e) => {
        searchTerm = e.target.value.toLowerCase();
        currentPage = 1;
        renderTable();
    });
    
    // Pagination
    prevBtn.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            renderTable();
        }
    });
    
    nextBtn.addEventListener('click', () => {
        if (currentPage < totalPages) {
            currentPage++;
            renderTable();
        }
    });
    
    // Export button
    exportBtn.addEventListener('click', exportData);
    
    // Modal actions
    modalCancel.addEventListener('click', () => {
        confirmModal.classList.remove('show');
    });
    
    modalConfirm.addEventListener('click', () => {
        const action = modalConfirm.dataset.action;
        const rollNo = modalConfirm.dataset.rollNo;
        
        if (action === 'delete' && rollNo) {
            performDelete(rollNo);
        }
        
        confirmModal.classList.remove('show');
    });
    
    // Close modal on X click
    document.querySelector('.modal-close').addEventListener('click', () => {
        confirmModal.classList.remove('show');
    });
    
    // Close modal on outside click
    confirmModal.addEventListener('click', (e) => {
        if (e.target === confirmModal) {
            confirmModal.classList.remove('show');
        }
    });
    
    // Real-time form preview
    ['maths', 'physics', 'chemistry'].forEach(subject => {
        document.getElementById(subject).addEventListener('input', updatePreview);
    });
}

// Setup table column sorting
function setupSorting() {
    document.querySelectorAll('.sortable').forEach(header => {
        header.addEventListener('click', () => {
            const column = header.dataset.sort;
            
            if (sortColumn === column) {
                sortDirection = sortDirection === 'asc' ? 'desc' : 'asc';
            } else {
                sortColumn = column;
                sortDirection = 'asc';
            }
            
            // Update sort indicators
            document.querySelectorAll('.sortable i').forEach(icon => {
                icon.className = 'fas fa-sort';
            });
            
            header.querySelector('i').className = 
                sortDirection === 'asc' ? 'fas fa-sort-up' : 'fas fa-sort-down';
            
            renderTable();
        });
    });
}

// Setup real-time form updates
function setupRealTimeUpdates() {
    const formInputs = studentForm.querySelectorAll('input');
    formInputs.forEach(input => {
        input.addEventListener('input', () => {
            const previewCard = document.getElementById('previewCard');
            const hasValues = Array.from(formInputs).some(inp => inp.value.trim() !== '');
            
            if (hasValues) {
                previewCard.style.display = 'block';
                updatePreview();
            } else {
                previewCard.style.display = 'none';
            }
        });
    });
}

// ============================================
// API FUNCTIONS
// ============================================

// Load all students from API
async function loadStudents() {
    try {
        showLoading();
        const response = await fetch(API_BASE);
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        students = await response.json();
        
        // Update statistics
        updateStatistics();
        
        // Render table with pagination
        renderTable();
        
        showToast('Students loaded successfully!', 'success');
    } catch (error) {
        console.error('Error loading students:', error);
        showToast('Failed to load students. Please try again.', 'error');
        
        // Show empty state
        tableBody.innerHTML = `
            <tr class="empty-row">
                <td colspan="9">
                    <div class="empty-state">
                        <i class="fas fa-exclamation-triangle"></i>
                        <p>Unable to load student data</p>
                        <p class="empty-hint">Check if the server is running</p>
                    </div>
                </td>
            </tr>
        `;
    } finally {
        hideLoading();
    }
}

// Get single student by roll number
async function getStudent(rollNo) {
    try {
        const response = await fetch(`${API_BASE}/${rollNo}`);
        
        if (!response.ok) {
            throw new Error('Student not found');
        }
        
        return await response.json();
    } catch (error) {
        throw error;
    }
}

// Create new student
async function createStudent(studentData) {
    try {
        const response = await fetch(API_BASE, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(studentData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to create student');
        }
        
        return await response.json();
    } catch (error) {
        throw error;
    }
}

// Update existing student
async function updateStudent(rollNo, studentData) {
    try {
        const response = await fetch(`${API_BASE}/${rollNo}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(studentData)
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to update student');
        }
        
        return await response.json();
    } catch (error) {
        throw error;
    }
}

// Delete student
async function deleteStudent(rollNo) {
    showConfirmation(
        `Are you sure you want to delete student with Roll No: ${rollNo}?`,
        'delete',
        rollNo
    );
}

// Perform actual delete after confirmation
async function performDelete(rollNo) {
    try {
        const response = await fetch(`${API_BASE}/${rollNo}`, {
            method: 'DELETE'
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.error || 'Failed to delete student');
        }
        
        showToast('Student deleted successfully!', 'success');
        loadStudents();
        
        // Clear search result if deleted student is displayed
        if (currentEditRollNo === parseInt(rollNo)) {
            searchResult.style.display = 'none';
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// ============================================
// FORM HANDLERS
// ============================================

// Handle student form submission (Create/Update)
async function handleStudentSubmit(e) {
    e.preventDefault();
    
    // Validate form
    if (!validateForm()) {
        return;
    }
    
    const studentData = {
        name: document.getElementById('name').value.trim(),
        rollNo: parseInt(document.getElementById('rollNo').value),
        password: document.getElementById('password').value,
        maths: parseInt(document.getElementById('maths').value),
        physics: parseInt(document.getElementById('physics').value),
        chemistry: parseInt(document.getElementById('chemistry').value)
    };
    
    try {
        if (isEditing) {
            // Update existing student
            await updateStudent(currentEditRollNo, studentData);
            showToast('Student updated successfully!', 'success');
        } else {
            // Create new student
            await createStudent(studentData);
            showToast('Student added successfully!', 'success');
        }
        
        resetForm();
        loadStudents();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

// Handle search form submission
async function handleSearch(e) {
    e.preventDefault();
    
    const rollNo = document.getElementById('searchRollNo').value.trim();
    
    if (!rollNo) {
        showToast('Please enter a roll number to search', 'warning');
        return;
    }
    
    try {
        const student = await getStudent(rollNo);
        
        // Update search result display
        document.getElementById('resultName').textContent = student.name;
        document.getElementById('resultRollNo').textContent = student.rollNo;
        document.getElementById('resultMaths').textContent = student.maths;
        document.getElementById('resultPhysics').textContent = student.physics;
        document.getElementById('resultChemistry').textContent = student.chemistry;
        
        const total = student.maths + student.physics + student.chemistry;
        const percentage = ((total / 300) * 100).toFixed(2);
        const grade = getGrade(percentage);
        
        document.getElementById('resultTotal').textContent = total;
        document.getElementById('resultPercentage').textContent = `${percentage}%`;
        document.getElementById('resultGrade').textContent = grade;
        document.getElementById('resultGrade').className = `stat-value grade-${grade}`;
        
        currentEditRollNo = student.rollNo;
        searchResult.style.display = 'block';
        
    } catch (error) {
        showToast('Student not found', 'error');
        searchResult.style.display = 'none';
    }
}

// ============================================
// TABLE FUNCTIONS
// ============================================

// Render table with pagination and sorting
function renderTable() {
    // Filter students based on search term
    let filteredStudents = students.filter(student => {
        return (
            student.name.toLowerCase().includes(searchTerm) ||
            student.rollNo.toString().includes(searchTerm) ||
            (student.maths + student.physics + student.chemistry).toString().includes(searchTerm)
        );
    });
    
    // Sort students
    filteredStudents.sort((a, b) => {
        let aValue, bValue;
        
        switch (sortColumn) {
            case 'name':
                aValue = a.name.toLowerCase();
                bValue = b.name.toLowerCase();
                break;
            case 'rollNo':
                aValue = a.rollNo;
                bValue = b.rollNo;
                break;
            case 'maths':
                aValue = a.maths;
                bValue = b.maths;
                break;
            case 'physics':
                aValue = a.physics;
                bValue = b.physics;
                break;
            case 'chemistry':
                aValue = a.chemistry;
                bValue = b.chemistry;
                break;
            case 'total':
                aValue = a.maths + a.physics + a.chemistry;
                bValue = b.maths + b.physics + b.chemistry;
                break;
            case 'percentage':
                aValue = (a.maths + a.physics + a.chemistry) / 3;
                bValue = (b.maths + b.physics + b.chemistry) / 3;
                break;
            default:
                aValue = a.rollNo;
                bValue = b.rollNo;
        }
        
        if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
        if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
        return 0;
    });
    
    // Calculate pagination
    const totalItems = filteredStudents.length;
    totalPages = Math.ceil(totalItems / ITEMS_PER_PAGE);
    
    // Ensure current page is valid
    if (currentPage > totalPages) currentPage = Math.max(1, totalPages);
    
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, totalItems);
    const pageStudents = filteredStudents.slice(startIndex, endIndex);
    
    // Update pagination info
    showingCount.textContent = `${startIndex + 1}-${endIndex}`;
    totalCount.textContent = totalItems;
    
    // Update pagination controls
    updatePaginationControls();
    
    // Clear table body
    tableBody.innerHTML = '';
    
    // Render table rows
    if (pageStudents.length === 0) {
        tableBody.innerHTML = `
            <tr class="empty-row">
                <td colspan="9">
                    <div class="empty-state">
                        <i class="fas fa-search"></i>
                        <p>No students found</p>
                        <p class="empty-hint">Try changing your search or add a new student</p>
                    </div>
                </td>
            </tr>
        `;
        return;
    }
    
    pageStudents.forEach(student => {
        const total = student.maths + student.physics + student.chemistry;
        const percentage = ((total / 300) * 100).toFixed(2);
        const grade = getGrade(percentage);
        
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${student.rollNo}</td>
            <td>
                <div class="student-name">
                    <strong>${student.name}</strong>
                    <small class="student-id">ID: ${student._id.substring(0, 8)}</small>
                </div>
            </td>
            <td>${student.maths}</td>
            <td>${student.physics}</td>
            <td>${student.chemistry}</td>
            <td><strong>${total}</strong></td>
            <td><strong>${percentage}%</strong></td>
            <td><span class="grade-${grade}">${grade}</span></td>
            <td>
                <div class="action-buttons">
                    <button class="action-btn action-btn-edit" onclick="editStudent(${student.rollNo})">
                        <i class="fas fa-edit"></i> Edit
                    </button>
                    <button class="action-btn action-btn-delete" onclick="deleteStudent(${student.rollNo})">
                        <i class="fas fa-trash"></i> Delete
                    </button>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });
    
    // Update footer statistics
    updateTableFooter();
}

// Update pagination controls
function updatePaginationControls() {
    // Update previous/next buttons
    prevBtn.disabled = currentPage === 1;
    nextBtn.disabled = currentPage === totalPages;
    
    // Update page numbers
    pageNumbers.innerHTML = '';
    
    const maxVisiblePages = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
    
    if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }
    
    // Add page buttons
    for (let i = startPage; i <= endPage; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.className = `page-btn ${i === currentPage ? 'active' : ''}`;
        pageBtn.textContent = i;
        pageBtn.addEventListener('click', () => {
            currentPage = i;
            renderTable();
        });
        pageNumbers.appendChild(pageBtn);
    }
}

// Update table footer statistics
function updateTableFooter() {
    if (students.length === 0) {
        classTotal.textContent = '0';
        classPercentage.textContent = '0%';
        classGrade.textContent = '-';
        return;
    }
    
    const totals = students.reduce((acc, student) => {
        const total = student.maths + student.physics + student.chemistry;
        const percentage = (total / 300) * 100;
        
        acc.totalSum += total;
        acc.percentageSum += percentage;
        
        return acc;
    }, { totalSum: 0, percentageSum: 0 });
    
    const avgTotal = (totals.totalSum / students.length).toFixed(1);
    const avgPercentage = (totals.percentageSum / students.length).toFixed(1);
    const avgGrade = getGrade(avgPercentage);
    
    classTotal.textContent = avgTotal;
    classPercentage.textContent = `${avgPercentage}%`;
    classGrade.textContent = avgGrade;
    classGrade.className = `grade-${avgGrade}`;
}

// ============================================
// EDIT FUNCTIONS
// ============================================

// Edit student function
async function editStudent(rollNo) {
    try {
        const student = await getStudent(rollNo);
        
        // Fill form with student data
        document.getElementById('name').value = student.name;
        document.getElementById('rollNo').value = student.rollNo;
        document.getElementById('password').value = student.password;
        document.getElementById('maths').value = student.maths;
        document.getElementById('physics').value = student.physics;
        document.getElementById('chemistry').value = student.chemistry;
        
        // Set edit mode
        isEditing = true;
        currentEditRollNo = rollNo;
        
        // Update UI for edit mode
        formTitle.innerHTML = '<i class="fas fa-user-edit"></i> Edit Student';
        submitText.textContent = 'Update Student';
        submitBtn.innerHTML = '<i class="fas fa-save"></i> Update Student';
        cancelBtn.style.display = 'block';
        
        // Show preview
        document.getElementById('previewCard').style.display = 'block';
        updatePreview();
        
        // Scroll to form
        document.querySelector('.form-section').scrollIntoView({ 
            behavior: 'smooth', 
            block: 'start' 
        });
        
        showToast(`Editing student: ${student.name}`, 'info');
        
    } catch (error) {
        showToast('Error loading student data', 'error');
    }
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

// Reset form to initial state
function resetForm() {
    studentForm.reset();
    isEditing = false;
    currentEditRollNo = null;
    
    formTitle.innerHTML = '<i class="fas fa-user-plus"></i> Add New Student';
    submitText.textContent = 'Add Student';
    submitBtn.innerHTML = '<i class="fas fa-save"></i> Add Student';
    cancelBtn.style.display = 'none';
    
    document.getElementById('previewCard').style.display = 'none';
}

// Update form preview
function updatePreview() {
    try {
        const maths = parseInt(document.getElementById('maths').value) || 0;
        const physics = parseInt(document.getElementById('physics').value) || 0;
        const chemistry = parseInt(document.getElementById('chemistry').value) || 0;
        
        const total = maths + physics + chemistry;
        const percentage = ((total / 300) * 100).toFixed(2);
        const grade = getGrade(percentage);
        
        document.getElementById('previewTotal').textContent = total;
        document.getElementById('previewPercentage').textContent = `${percentage}%`;
        document.getElementById('previewGrade').textContent = grade;
        document.getElementById('previewGrade').className = `grade-${grade}`;
        
    } catch (error) {
        // Ignore preview errors
    }
}

// Validate form data
function validateForm() {
    const name = document.getElementById('name').value.trim();
    const rollNo = document.getElementById('rollNo').value;
    const password = document.getElementById('password').value;
    const maths = document.getElementById('maths').value;
    const physics = document.getElementById('physics').value;
    const chemistry = document.getElementById('chemistry').value;
    
    if (!name || !rollNo || !password || !maths || !physics || !chemistry) {
        showToast('Please fill in all fields', 'warning');
        return false;
    }
    
    if (password.length < 6) {
        showToast('Password must be at least 6 characters', 'warning');
        return false;
    }
    
    if (maths < 0 || maths > 100 || physics < 0 || physics > 100 || chemistry < 0 || chemistry > 100) {
        showToast('Marks must be between 0 and 100', 'warning');
        return false;
    }
    
    return true;
}

// Calculate grade from percentage
function getGrade(percentage) {
    if (percentage >= 90) return 'A';
    if (percentage >= 80) return 'B';
    if (percentage >= 70) return 'C';
    if (percentage >= 60) return 'D';
    return 'F';
}

// Update overall statistics
function updateStatistics() {
    if (students.length === 0) {
        totalStudents.textContent = '0';
        avgPercentage.textContent = '0%';
        return;
    }
    
    totalStudents.textContent = students.length;
    
    const avgPerc = students.reduce((sum, student) => {
        const total = student.maths + student.physics + student.chemistry;
        return sum + (total / 300) * 100;
    }, 0) / students.length;
    
    avgPercentage.textContent = `${avgPerc.toFixed(1)}%`;
}

// Export data as CSV
function exportData() {
    if (students.length === 0) {
        showToast('No data to export', 'warning');
        return;
    }
    
    const headers = ['Roll No', 'Name', 'Maths', 'Physics', 'Chemistry', 'Total', 'Percentage', 'Grade'];
    const csvData = [
        headers.join(','),
        ...students.map(student => {
            const total = student.maths + student.physics + student.chemistry;
            const percentage = ((total / 300) * 100).toFixed(2);
            const grade = getGrade(percentage);
            
            return [
                student.rollNo,
                `"${student.name}"`,
                student.maths,
                student.physics,
                student.chemistry,
                total,
                percentage,
                grade
            ].join(',');
        })
    ].join('\n');
    
    const blob = new Blob([csvData], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    
    a.href = url;
    a.download = `students_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
    
    showToast('Data exported successfully!', 'success');
}

// ============================================
// UI UTILITIES
// ============================================

// Show toast notification
function showToast(message, type = 'success') {
    const toastMessage = toast.querySelector('.toast-message');
    const toastIcon = toast.querySelector('i');
    
    // Set icon based on type
    switch (type) {
        case 'success':
            toastIcon.className = 'fas fa-check-circle';
            toastIcon.style.color = '#10b981';
            break;
        case 'error':
            toastIcon.className = 'fas fa-exclamation-circle';
            toastIcon.style.color = '#ef4444';
            break;
        case 'warning':
            toastIcon.className = 'fas fa-exclamation-triangle';
            toastIcon.style.color = '#f59e0b';
            break;
        case 'info':
            toastIcon.className = 'fas fa-info-circle';
            toastIcon.style.color = '#3b82f6';
            break;
    }
    
    toastMessage.textContent = message;
    toast.classList.add('show');
    
    // Remove progress bar animation
    const progress = toast.querySelector('.toast-progress');
    progress.style.animation = 'none';
    
    // Trigger reflow
    void progress.offsetWidth;
    
    // Restart animation
    progress.style.animation = 'progress 3s linear forwards';
    
    // Auto-hide toast
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// Show confirmation modal
function showConfirmation(message, action, rollNo) {
    modalMessage.textContent = message;
    modalConfirm.dataset.action = action;
    modalConfirm.dataset.rollNo = rollNo;
    confirmModal.classList.add('show');
}

// Show loading state
function showLoading() {
    document.body.style.cursor = 'wait';
    refreshBtn.disabled = true;
    refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
}

// Hide loading state
function hideLoading() {
    document.body.style.cursor = 'default';
    refreshBtn.disabled = false;
    refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i> Refresh';
}

// ============================================
// EXPORT FUNCTIONS FOR GLOBAL USE
// ============================================

// Export functions that need to be called from HTML onclick
window.editStudent = editStudent;
window.deleteStudent = deleteStudent;
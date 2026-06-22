document.addEventListener('DOMContentLoaded', () => {
    const dropZone = document.getElementById('drop-zone');
    const fileInput = document.getElementById('file-input');
    const browseBtn = document.getElementById('browse-btn');
    const selectedFilesContainer = document.getElementById('selected-files');
    const fileList = document.getElementById('file-list');
    const analyzeBtn = document.getElementById('analyze-btn');
    
    const uploadSection = document.getElementById('upload-section');
    const loadingSection = document.getElementById('loading-section');
    const resultsSection = document.getElementById('results-section');
    const reportContainer = document.getElementById('report-container');
    const resetBtn = document.getElementById('reset-btn');

    let selectedFiles = [];

    // Drag and Drop Events
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => {
            dropZone.classList.add('dragover');
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, () => {
            dropZone.classList.remove('dragover');
        }, false);
    });

    dropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        handleFiles(files);
    });

    browseBtn.addEventListener('click', () => {
        fileInput.click();
    });

    fileInput.addEventListener('change', function() {
        handleFiles(this.files);
    });

    function handleFiles(files) {
        // Append new files
        selectedFiles = [...selectedFiles, ...Array.from(files)];
        updateFileList();
    }

    function updateFileList() {
        if (selectedFiles.length > 0) {
            selectedFilesContainer.style.display = 'block';
            fileList.innerHTML = '';
            
            selectedFiles.forEach((file, index) => {
                const li = document.createElement('li');
                li.textContent = `${file.name} (${formatBytes(file.size)})`;
                fileList.appendChild(li);
            });
        } else {
            selectedFilesContainer.style.display = 'none';
        }
    }

    function formatBytes(bytes, decimals = 2) {
        if (!+bytes) return '0 Bytes';
        const k = 1024;
        const dm = decimals < 0 ? 0 : decimals;
        const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`;
    }

    // Analyze Button Click
    analyzeBtn.addEventListener('click', async () => {
        if (selectedFiles.length === 0) return;

        // Show loading state
        uploadSection.style.display = 'none';
        loadingSection.style.display = 'block';

        const formData = new FormData();
        selectedFiles.forEach(file => {
            formData.append('documents', file);
        });

        try {
            const response = await fetch('/api/analyze', {
                method: 'POST',
                body: formData
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Failed to analyze documents');
            }

            // Render Markdown
            renderResults(data.result);

        } catch (error) {
            console.error('Analysis Error:', error);
            alert('Error during analysis: ' + error.message);
            // Revert UI
            loadingSection.style.display = 'none';
            uploadSection.style.display = 'block';
        }
    });

    function renderResults(markdownText) {
        // Hide loading, show results
        loadingSection.style.display = 'none';
        resultsSection.style.display = 'block';
        
        // Parse markdown to HTML using marked.js
        // Configure marked to use GFM (GitHub Flavored Markdown) for better tables
        marked.setOptions({
            gfm: true,
            breaks: true
        });
        
        reportContainer.innerHTML = marked.parse(markdownText);
    }

    // Reset Button
    resetBtn.addEventListener('click', () => {
        selectedFiles = [];
        fileInput.value = '';
        updateFileList();
        
        resultsSection.style.display = 'none';
        uploadSection.style.display = 'block';
        reportContainer.innerHTML = '';
    });
});

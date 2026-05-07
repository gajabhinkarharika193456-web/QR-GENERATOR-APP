// DOM Elements
const textarea = document.getElementById('qrDataInput');
const generateBtn = document.getElementById('generateQRBtn');
const downloadBtn = document.getElementById('downloadQRBtn');
const clearBtn = document.getElementById('clearAllBtn');
const qrContainer = document.getElementById('qrcode-container');
const statusEl = document.getElementById('qrStatusMsg');

// Global state
let currentQRInstance = null;
let lastGeneratedText = '';

// Helper: Clear QR visual from container
function clearQRVisual() {
    while (qrContainer.firstChild) {
        qrContainer.removeChild(qrContainer.firstChild);
    }
    currentQRInstance = null;
}

// Helper: Update status message with styling
function updateStatus(message, isError = false, isSuccess = false) {
    statusEl.innerHTML = `<i class="fas ${isError ? 'fa-exclamation-triangle' : (isSuccess ? 'fa-check-circle' : 'fa-info-circle')}"></i> ${message}`;
    if (isError) {
        statusEl.style.background = "#ffefef";
        statusEl.style.color = "#b13e3e";
        statusEl.style.borderLeft = "3px solid #b13e3e";
        const qrArea = document.querySelector('.qr-display');
        qrArea.classList.add('error-shake');
        setTimeout(() => qrArea.classList.remove('error-shake'), 400);
    } else if (isSuccess) {
        statusEl.style.background = "#e6f4ea";
        statusEl.style.color = "#1f6e43";
        statusEl.style.borderLeft = "3px solid #2c8f5a";
    } else {
        statusEl.style.background = "#f0f6fa";
        statusEl.style.color = "#2c627e";
        statusEl.style.borderLeft = "none";
    }
}

// Core function: Generate QR code
function generateQRCode(inputText) {
    if (!inputText || inputText.trim() === '') {
        updateStatus("⛔ Cannot generate empty QR. Enter text, URL or data.", true, false);
        clearQRVisual();
        lastGeneratedText = '';
        return false;
    }

    const trimmedText = inputText.trim();
    try {
        clearQRVisual();
        
        currentQRInstance = new QRCode(qrContainer, {
            text: trimmedText,
            width: 210,
            height: 210,
            colorDark: "#1A2F3F",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.M
        });
        
        lastGeneratedText = trimmedText;
        updateStatus(`✅ QR generated! Content: "${trimmedText.length > 45 ? trimmedText.substring(0, 42) + '...' : trimmedText}"`, false, true);
        return true;
    } catch (err) {
        console.error("QR generation error:", err);
        updateStatus("❌ Error creating QR code — check input or try different text.", true, false);
        clearQRVisual();
        lastGeneratedText = '';
        return false;
    }
}

// Download functionality
function downloadQRAsPNG() {
    if (!lastGeneratedText || lastGeneratedText === '') {
        if (textarea.value.trim() !== '') {
            updateStatus("⏳ No QR found. Generating one before download...", false, false);
            const success = generateQRCode(textarea.value);
            if (success) {
                setTimeout(() => {
                    performDownloadFromContainer();
                }, 100);
            } else {
                updateStatus("❌ Cannot download — generation failed. Check input.", true);
            }
        } else {
            updateStatus("⚠️ Please generate a QR code first using 'Generate QR' button.", true);
        }
        return;
    }
    performDownloadFromContainer();
}

function performDownloadFromContainer() {
    const qrElement = qrContainer.querySelector('img') || 
                      qrContainer.querySelector('canvas') || 
                      qrContainer.querySelector('table');
    
    if (!qrElement) {
        updateStatus("⚠️ QR visual not found — try generating again.", true);
        return;
    }
    
    if (qrElement.tagName === 'IMG') {
        const img = qrElement;
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width || 210;
        canvas.height = img.naturalHeight || img.height || 210;
        const ctx = canvas.getContext('2d');
        if (img.complete && img.naturalWidth > 0) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            triggerDownload(canvas.toDataURL('image/png'));
            updateStatus("📸 QR code saved as PNG!", false, true);
        } else {
            img.onload = () => {
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                triggerDownload(canvas.toDataURL('image/png'));
                updateStatus("✅ PNG saved successfully.", false, true);
            };
            img.onerror = () => {
                updateStatus("❌ Failed to load QR image for download.", true);
            };
        }
        return;
    }
    
    if (qrElement.tagName === 'TABLE') {
        const tempDiv = document.createElement('div');
        tempDiv.style.position = 'absolute';
        tempDiv.style.left = '-9999px';
        tempDiv.style.top = '-9999px';
        document.body.appendChild(tempDiv);
        
        const silentQR = new QRCode(tempDiv, {
            text: lastGeneratedText,
            width: 280,
            height: 280,
            colorDark: "#1A2F3F",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.M
        });
        
        setTimeout(() => {
            const tempImg = tempDiv.querySelector('img') || tempDiv.querySelector('table');
            if (tempImg && tempImg.tagName === 'IMG') {
                const canvas = document.createElement('canvas');
                canvas.width = tempImg.width;
                canvas.height = tempImg.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(tempImg, 0, 0);
                triggerDownload(canvas.toDataURL('image/png'));
                updateStatus("✅ QR exported as PNG (high quality).", false, true);
            } else if (tempImg && tempImg.tagName === 'TABLE') {
                updateStatus("🖼️ Right-click on the QR and 'Save image as...' works perfectly.", false);
                triggerDownload(null, true);
            } else {
                updateStatus("❌ Could not convert QR, but you can take a screenshot.", true);
            }
            document.body.removeChild(tempDiv);
        }, 80);
        return;
    }
    
    if (qrElement.tagName === 'CANVAS') {
        const canvas = qrElement;
        triggerDownload(canvas.toDataURL('image/png'));
        updateStatus("✅ QR saved as PNG (canvas mode).", false, true);
        return;
    }
    
    updateStatus("⚠️ Unsupported QR format, try 'Generate' again.", true);
}

function triggerDownload(dataURL, silentFail = false) {
    if (!dataURL && !silentFail) {
        updateStatus("Download failed — try different browser or right-click save.", true);
        return;
    }
    if (dataURL) {
        const link = document.createElement('a');
        const timestamp = new Date().toISOString().slice(0,19).replace(/:/g, '-');
        link.download = `QR_${timestamp}.png`;
        link.href = dataURL;
        link.click();
    }
}

// Reset everything
function resetEverything() {
    textarea.value = '';
    clearQRVisual();
    lastGeneratedText = '';
    updateStatus("✨ Cleared — Ready for new data. Paste any link or text.", false, false);
    statusEl.style.background = "#f0f6fa";
    statusEl.style.color = "#2c627e";
}

// Event Listeners
generateBtn.addEventListener('click', () => {
    const userInput = textarea.value;
    if (!userInput.trim()) {
        updateStatus("⚠️ Input is empty. Please write some text, URL, or contact info.", true);
        textarea.classList.add('error-shake');
        setTimeout(() => textarea.classList.remove('error-shake'), 400);
        return;
    }
    generateQRCode(userInput);
});

downloadBtn.addEventListener('click', () => {
    downloadQRAsPNG();
});

clearBtn.addEventListener('click', () => {
    resetEverything();
});

// Keyboard shortcut: Ctrl + Enter
textarea.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (textarea.value.trim()) {
            generateQRCode(textarea.value);
        } else {
            updateStatus("👉 Type something and press Ctrl+Enter to generate QR", true);
        }
    }
});

// Initial status message
updateStatus("📱 Enter any text or link → click Generate", false);
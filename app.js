// State Management
let currentInvitationId = null;
let uploadedPhotos = [];

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    // Check if there's an invitation ID in URL
    const urlParams = new URLSearchParams(window.location.search);
    const invitationId = urlParams.get('id');
    
    if (invitationId) {
        currentInvitationId = invitationId;
        const invitation = getInvitation(invitationId);
        
        if (invitation) {
            loadInvitation(invitation);
            showPage('invitationPage');
        } else {
            showPage('landingPage');
        }
    } else {
        showPage('landingPage');
    }
});

// Page Navigation
function showPage(pageId) {
    document.querySelectorAll('.page').forEach(page => {
        page.classList.remove('active');
    });
    document.getElementById(pageId).classList.add('active');
    window.scrollTo(0, 0);
}

function showLanding() {
    showPage('landingPage');
}

function showCreateForm() {
    showPage('createFormPage');
}

function showInvitation() {
    if (currentInvitationId) {
        const invitation = getInvitation(currentInvitationId);
        loadInvitation(invitation);
        showPage('invitationPage');
    }
}

function showAdminPanel() {
    if (currentInvitationId) {
        loadAdminData();
        showPage('adminPanel');
    }
}

// Photo Upload Handler
function handlePhotoUpload(event) {
    const files = event.target.files;
    const preview = document.getElementById('photoPreview');
    preview.innerHTML = '';
    uploadedPhotos = [];
    
    // Limit to 3 photos
    const maxFiles = Math.min(files.length, 3);
    
    for (let i = 0; i < maxFiles; i++) {
        const file = files[i];
        const reader = new FileReader();
        
        reader.onload = function(e) {
            uploadedPhotos.push(e.target.result);
            const img = document.createElement('img');
            img.src = e.target.result;
            preview.appendChild(img);
        };
        
        reader.readAsDataURL(file);
    }
}

// Create Invitation
function createInvitation(event) {
    event.preventDefault();
    
    // Generate unique ID
    const invitationId = generateId();
    
    // Collect form data
    const invitationData = {
        id: invitationId,
        brideName: document.getElementById('brideName').value,
        groomName: document.getElementById('groomName').value,
        weddingDate: document.getElementById('weddingDate').value,
        weddingTime: document.getElementById('weddingTime').value,
        venue: document.getElementById('venue').value,
        dressCode: document.getElementById('dressCode').value,
        message: document.getElementById('message').value,
        photos: uploadedPhotos,
        rsvpList: [],
        createdAt: new Date().toISOString()
    };
    
    // Save to localStorage
    saveInvitation(invitationData);
    currentInvitationId = invitationId;
    
    // Show success page
    const link = `${window.location.origin}${window.location.pathname}?id=${invitationId}`;
    document.getElementById('invitationLink').value = link;
    showPage('successPage');
}

// View invitation from success page
function viewInvitation() {
    const invitation = getInvitation(currentInvitationId);
    loadInvitation(invitation);
    showPage('invitationPage');
}

function viewAdmin() {
    loadAdminData();
    showPage('adminPanel');
}

// Load Invitation Data
function loadInvitation(invitation) {
    // Set names
    document.getElementById('displayBrideName').textContent = invitation.brideName;
    document.getElementById('displayGroomName').textContent = invitation.groomName;
    
    // Format and set date
    const date = new Date(invitation.weddingDate);
    const dateOptions = { year: 'numeric', month: 'long', day: 'numeric' };
    document.getElementById('displayDate').textContent = date.toLocaleDateString('ru-RU', dateOptions);
    
    // Set time
    document.getElementById('displayTime').textContent = invitation.weddingTime;
    
    // Set venue
    document.getElementById('displayVenue').textContent = invitation.venue;
    
    // Set dress code (if exists)
    if (invitation.dressCode) {
        document.getElementById('displayDressCode').textContent = invitation.dressCode;
        document.getElementById('dressCodeCard').style.display = 'flex';
    }
    
    // Set message (if exists)
    if (invitation.message) {
        document.getElementById('displayMessage').textContent = invitation.message;
        document.getElementById('messageSection').style.display = 'block';
    }
    
    // Load photos
    const photosContainer = document.getElementById('invitationPhotos');
    if (invitation.photos && invitation.photos.length > 0) {
        const img = document.createElement('img');
        img.src = invitation.photos[0];
        img.alt = 'Фото молодоженов';
        photosContainer.innerHTML = '';
        photosContainer.appendChild(img);
    }
    
    // Reset RSVP form
    document.getElementById('rsvpForm').reset();
    document.getElementById('rsvpSuccess').style.display = 'none';
}

// Submit RSVP
function submitRSVP(event) {
    event.preventDefault();
    
    const guestData = {
        name: document.getElementById('guestName').value,
        phone: document.getElementById('guestPhone').value,
        attendance: document.querySelector('input[name="attendance"]:checked').value,
        guestCount: parseInt(document.getElementById('guestCount').value) || 1,
        submittedAt: new Date().toISOString()
    };
    
    // Save RSVP
    saveRSVP(currentInvitationId, guestData);
    
    // Show success message
    document.getElementById('rsvpForm').style.display = 'none';
    document.getElementById('rsvpSuccess').style.display = 'block';
}

// Load Admin Data
function loadAdminData() {
    const invitation = getInvitation(currentInvitationId);
    const rsvpList = invitation.rsvpList || [];
    
    const confirmed = rsvpList.filter(r => r.attendance === 'yes');
    const declined = rsvpList.filter(r => r.attendance === 'no');
    
    const totalGuestCount = confirmed.reduce((sum, r) => sum + r.guestCount, 0);
    
    // Update stats
    document.getElementById('totalGuests').textContent = rsvpList.length;
    document.getElementById('confirmедGuests').textContent = confirmed.length;
    document.getElementById('declinedGuests').textContent = declined.length;
    
    // Render confirmed guests
    const confirmedList = document.getElementById('confirmedList');
    if (confirmed.length > 0) {
        confirmedList.innerHTML = confirmed.map(guest => `
            <div class="guest-item">
                <div class="guest-info">
                    <div class="guest-name">${guest.name}</div>
                    ${guest.phone ? `<div class="guest-phone">${guest.phone}</div>` : ''}
                </div>
                <div class="guest-count">${guest.guestCount} ${pluralize(guest.guestCount, 'гость', 'гостя', 'гостей')}</div>
            </div>
        `).join('');
    } else {
        confirmedList.innerHTML = '<div class="empty-state">Пока никто не подтвердил участие</div>';
    }
    
    // Render declined guests
    const declinedList = document.getElementById('declinedList');
    if (declined.length > 0) {
        declinedList.innerHTML = declined.map(guest => `
            <div class="guest-item">
                <div class="guest-info">
                    <div class="guest-name">${guest.name}</div>
                    ${guest.phone ? `<div class="guest-phone">${guest.phone}</div>` : ''}
                </div>
            </div>
        `).join('');
    } else {
        declinedList.innerHTML = '<div class="empty-state">Все готовы прийти! 🎉</div>';
    }
}

// Copy invitation link
function copyInvitationLink() {
    const link = `${window.location.origin}${window.location.pathname}?id=${currentInvitationId}`;
    copyToClipboard(link);
    alert('Ссылка скопирована в буфер обмена!');
}

function copyLink() {
    const linkInput = document.getElementById('invitationLink');
    linkInput.select();
    document.execCommand('copy');
    alert('Ссылка скопирована!');
}

// Export guest list
function exportGuestList() {
    const invitation = getInvitation(currentInvitationId);
    const rsvpList = invitation.rsvpList || [];
    
    let csv = 'Имя,Телефон,Присутствие,Количество гостей,Дата ответа\n';
    
    rsvpList.forEach(guest => {
        const attendance = guest.attendance === 'yes' ? 'Да' : 'Нет';
        csv += `"${guest.name}","${guest.phone || ''}","${attendance}","${guest.guestCount}","${new Date(guest.submittedAt).toLocaleDateString('ru-RU')}"\n`;
    });
    
    // Download CSV
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `guests_${invitation.brideName}_${invitation.groomName}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// LocalStorage Functions
function saveInvitation(data) {
    const invitations = JSON.parse(localStorage.getItem('wedding_invitations') || '{}');
    invitations[data.id] = data;
    localStorage.setItem('wedding_invitations', JSON.stringify(invitations));
}

function getInvitation(id) {
    const invitations = JSON.parse(localStorage.getItem('wedding_invitations') || '{}');
    return invitations[id];
}

function saveRSVP(invitationId, guestData) {
    const invitation = getInvitation(invitationId);
    if (!invitation.rsvpList) {
        invitation.rsvpList = [];
    }
    invitation.rsvpList.push(guestData);
    saveInvitation(invitation);
}

// Utility Functions
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function copyToClipboard(text) {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
}

function pluralize(number, one, two, five) {
    let n = Math.abs(number);
    n %= 100;
    if (n >= 5 && n <= 20) {
        return five;
    }
    n %= 10;
    if (n === 1) {
        return one;
    }
    if (n >= 2 && n <= 4) {
        return two;
    }
    return five;
}

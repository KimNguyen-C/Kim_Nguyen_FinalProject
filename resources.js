const pdfForm = document.getElementById('pdfForm');
const resourceSuccess = document.getElementById('resourceSuccess');
const sendSmsBtn = document.getElementById('sendSmsBtn');
const studentFullName = document.getElementById('studentFullName');
const programName = document.getElementById('programName');
const arrivalTerm = document.getElementById('arrivalTerm');
const phoneNumber = document.getElementById('phoneNumber');

function showResourceBanner(message, type = 'success') {
  resourceSuccess.textContent = message;
  resourceSuccess.className = `success-banner ${type}`;
  setTimeout(() => {
    resourceSuccess.textContent = '';
    resourceSuccess.className = 'success-banner';
  }, 2500);
}

function createPdf() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.text('Uni Reminder Buddy Checklist', 14, 22);

  doc.setFontSize(12);
  doc.text(`Student name: ${studentFullName.value || 'N/A'}`, 14, 36);
  doc.text(`Program / Major: ${programName.value || 'N/A'}`, 14, 46);
  doc.text(`Arrival term: ${arrivalTerm.value || 'N/A'}`, 14, 56);

  doc.text('Checklist:', 14, 72);
  doc.setFontSize(11);
  const items = [
    'Bring passport and immigration documents.',
    'Complete OIA check-in after arrival.',
    'Review course registration and advising notes.',
    'Set reminders for tuition, housing, and health forms.'
  ];

  items.forEach((item, index) => {
    doc.text(`- ${item}`, 14, 84 + index * 8);
  });

  doc.save('uni-reminder-checklist.pdf');
}

pdfForm.addEventListener('submit', (event) => {
  event.preventDefault();

  if (!studentFullName.value || !programName.value || !arrivalTerm.value) {
    showResourceBanner('Please fill in all required fields.', 'error');
    return;
  }

  createPdf();
  showResourceBanner('PDF generated successfully!');
});

window.addEventListener("DOMContentLoaded", () => {
  gsap.from(".card", {
    opacity: 0,
    y: 30,
    duration: 0.7,
    stagger: 0.15,
    ease: "power2.out"
  });

  gsap.from(".resource-item", {
    opacity: 0,
    x: -20,
    duration: 0.6,
    stagger: 0.12,
    delay: 0.3,
    ease: "power2.out"
  });
});

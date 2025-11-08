// Simple test script to create sample invoices via API
const API_BASE = 'http://localhost:3000';

async function createSampleInvoice() {
  try {
    // First, get a student
    const studentsResponse = await fetch(`${API_BASE}/api/students/for-payments?include=enrollments`);
    const students = await studentsResponse.json();
    
    if (!students || students.length === 0) {
      console.error('No students found');
      return;
    }
    
    const student = students[0];
    console.log('Using student:', student.name);
    
    // Create sample invoice
    const invoiceData = {
      studentId: student.id,
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      taxRate: 5,
      discountAmount: 0,
      notes: 'Sample invoice for testing',
      items: [
        {
          description: 'Mathematics Course Fee',
          descriptionAr: 'رسوم دورة الرياضيات',
          quantity: 1,
          unitPrice: 500,
        },
        {
          description: 'Study Materials',
          descriptionAr: 'المواد الدراسية',
          quantity: 1,
          unitPrice: 50,
        }
      ]
    };
    
    const createResponse = await fetch(`${API_BASE}/api/invoices`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(invoiceData)
    });
    
    const invoice = await createResponse.json();
    
    if (createResponse.ok) {
      console.log('✅ Invoice created successfully:', invoice.invoiceNumber);
      console.log('   Total:', invoice.totalAmount);
    } else {
      console.error('❌ Failed to create invoice:', invoice.error);
    }
    
  } catch (error) {
    console.error('Error:', error);
  }
}

// Run the test
createSampleInvoice();
// Using dynamic import for node-fetch to ensure compatibility
import fetch from 'node-fetch';

async function createSampleInvoices() {
  const API_BASE = 'http://localhost:3000';
  
  try {
    console.log('🔍 Fetching students...');
    
    // Get students
    const studentsRes = await fetch(`${API_BASE}/api/students/for-payments?include=enrollments`);
    const studentsData = await studentsRes.text();
    
    let students;
    try {
      students = JSON.parse(studentsData);
    } catch (e) {
      console.log('Raw response:', studentsData);
      throw new Error('Failed to parse students JSON');
    }
    
    if (!students || students.length === 0) {
      console.log('❌ No students found. Response:', studentsData);
      return;
    }
    
    console.log(`✅ Found ${students.length} students`);
    
    const invoices = [
      {
        studentId: students[0].id,
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        taxRate: 5,
        discountAmount: 0,
        notes: 'Mathematics course enrollment',
        items: [
          {
            description: 'Mathematics Course Fee',
            descriptionAr: 'رسوم دورة الرياضيات',
            quantity: 1,
            unitPrice: 500
          },
          {
            description: 'Study Materials',
            descriptionAr: 'المواد الدراسية',
            quantity: 1,
            unitPrice: 50
          }
        ]
      },
      {
        studentId: students[0].id,
        dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        taxRate: 5,
        discountAmount: 25,
        notes: 'Literature course with early bird discount',
        items: [
          {
            description: 'Literature Course Fee',
            descriptionAr: 'رسوم دورة الأدب',
            quantity: 1,
            unitPrice: 450
          }
        ]
      },
      {
        studentId: students[0].id,
        dueDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 5 days ago (overdue)
        taxRate: 0,
        discountAmount: 0,
        notes: 'Private tutoring sessions - OVERDUE',
        items: [
          {
            description: 'Private Tutoring (2 hours)',
            descriptionAr: 'تدريس خاص (ساعتان)',
            quantity: 3,
            unitPrice: 75
          }
        ]
      }
    ];
    
    console.log('📝 Creating sample invoices...');
    
    for (let i = 0; i < invoices.length; i++) {
      const invoiceData = invoices[i];
      
      try {
        const response = await fetch(`${API_BASE}/api/invoices`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(invoiceData)
        });
        
        const result = await response.json();
        
        if (response.ok) {
          console.log(`✅ Invoice ${i + 1} created: ${result.invoiceNumber} - Total: $${result.totalAmount}`);
          
          // Update status for some invoices
          if (i === 2) { // Make the third invoice overdue
            await fetch(`${API_BASE}/api/invoices/${result.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: 'OVERDUE' })
            });
            console.log(`   → Updated to OVERDUE status`);
          } else if (i === 0) { // Make the first invoice sent
            await fetch(`${API_BASE}/api/invoices/${result.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: 'SENT' })
            });
            console.log(`   → Updated to SENT status`);
          }
        } else {
          console.log(`❌ Failed to create invoice ${i + 1}:`, result);
        }
        
        // Small delay between requests
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (error) {
        console.error(`❌ Error creating invoice ${i + 1}:`, error.message);
      }
    }
    
    console.log('🎉 Sample invoices creation completed!');
    
  } catch (error) {
    console.error('❌ Main error:', error.message);
  }
}

createSampleInvoices();
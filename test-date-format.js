// Quick test to verify our date formatting fix
const { formatDate } = require('./src/lib/hooks/useI18n.ts');

// Test cases
console.log('Testing formatDate function:');

// Valid date string
console.log('Valid date string:', formatDate('2023-09-15', 'en'));

// Valid Date object
console.log('Valid Date object:', formatDate(new Date('2023-09-15'), 'en'));

// Invalid date string
console.log('Invalid date string:', formatDate('invalid-date', 'en'));

// Null/undefined
console.log('Null:', formatDate(null, 'en'));
console.log('Undefined:', formatDate(undefined, 'en'));

// Empty string
console.log('Empty string:', formatDate('', 'en'));

// Arabic formatting
console.log('Arabic format:', formatDate('2023-09-15', 'ar'));
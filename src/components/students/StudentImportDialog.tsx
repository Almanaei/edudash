'use client';

import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Upload, Download, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';


interface ImportError {
  row: number;
  field: string;
  message: string;
  value: any;
}

interface ImportResult {
  success: boolean;
  totalRows: number;
  successfulRows: number;
  errors: ImportError[];
  data?: any[];
}

interface StudentImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportComplete?: (result: ImportResult) => void;
}

const StudentImportDialog: React.FC<StudentImportDialogProps> = ({
  open,
  onOpenChange,
  onImportComplete,
}) => {
  const { t } = useTranslation(['students', 'common']);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [_isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [currentStep, setCurrentStep] = useState<'upload' | 'preview' | 'processing' | 'results'>('upload');

  const sampleData = [
    ['firstName', 'lastName', 'email', 'phone', 'dateOfBirth', 'address', 'emergencyContact', 'emergencyPhone', 'grade', 'section'],
    ['أحمد', 'محمد', 'ahmed.mohammed@example.com', '+966501234567', '2005-03-15', 'الرياض', 'فاطمة محمد', '+966507654321', '10', 'A'],
    ['سارة', 'علي', 'sara.ali@example.com', '+966502345678', '2005-07-22', 'جدة', 'نور علي', '+966508765432', '10', 'B'],
    ['محمد', 'خالد', 'mohammed.khalid@example.com', '+966503456789', '2005-11-08', 'الدمام', 'عائشة خالد', '+966509876543', '11', 'A'],
  ];

  const downloadTemplate = async () => {
    try {
      const response = await fetch('/api/students/import', {
        method: 'GET'
      });
      
      if (!response.ok) {
        throw new Error('Failed to download template');
      }
      
      const blob = await response.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'student_import_template.csv';
      link.click();
      URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error('Error downloading template:', error);
      // Fallback to local template
      const csvContent = sampleData.map(row => row.join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'student_import_template.csv';
      link.click();
      URL.revokeObjectURL(link.href);
    }
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      parseFile(file);
    }
  };

  const parseFile = async (file: File) => {
    const text = await file.text();
    const lines = text.split('\n').filter(line => line.trim());
    const headers = lines[0].split(',').map(h => h.trim());
    const data = lines.slice(1).map((line, index) => {
      const values = line.split(',').map(v => v.trim());
      const row: any = { _rowIndex: index + 2 };
      headers.forEach((header, i) => {
        row[header] = values[i] || '';
      });
      return row;
    });
    
    setPreviewData(data);
    setCurrentStep('preview');
  };

  const validateData = (data: any[]): ImportError[] => {
    const errors: ImportError[] = [];
    const requiredFields = ['firstName', 'lastName', 'email'];
    
    data.forEach((row, _index) => {
      requiredFields.forEach(field => {
        if (!row[field] || row[field].toString().trim() === '') {
          errors.push({
            row: row._rowIndex,
            field,
            message: t('students:import.errors.required'),
            value: row[field]
          });
        }
      });

      // Email validation
      if (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) {
        errors.push({
          row: row._rowIndex,
          field: 'email',
          message: t('students:import.errors.invalidEmail'),
          value: row.email
        });
      }

      // Date validation
      if (row.dateOfBirth && isNaN(Date.parse(row.dateOfBirth))) {
        errors.push({
          row: row._rowIndex,
          field: 'dateOfBirth',
          message: t('students:import.errors.invalidDate'),
          value: row.dateOfBirth
        });
      }
    });

    return errors;
  };

  const processImport = async () => {
    if (!previewData.length) return;

    setIsProcessing(true);
    setCurrentStep('processing');
    setProgress(0);

    try {
      const errors = validateData(previewData);
      
      if (errors.length > 0) {
        setImportResult({
          success: false,
          totalRows: previewData.length,
          successfulRows: 0,
          errors,
        });
        setCurrentStep('results');
        setIsProcessing(false);
        return;
      }

      // Make the actual API call to import students
      if (!selectedFile) {
        throw new Error('No file selected');
      }

      const formData = new FormData();
      formData.append('file', selectedFile);

      const response = await fetch('/api/students/import', {
        method: 'POST',
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Import failed');
      }

      const result: ImportResult = await response.json();

      setImportResult(result);
      setCurrentStep('results');
      
      if (onImportComplete) {
        onImportComplete(result);
      }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (_error) {
      setImportResult({
        success: false,
        totalRows: previewData.length,
        successfulRows: 0,
        errors: [{ row: 0, field: 'general', message: 'Import failed', value: '' }],
      });
      setCurrentStep('results');
    } finally {
      setIsProcessing(false);
    }
  };

  const resetDialog = () => {
    setCurrentStep('upload');
    setSelectedFile(null);
    setPreviewData([]);
    setImportResult(null);
    setProgress(0);
    setIsProcessing(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    resetDialog();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto bg-background/95 backdrop-blur-sm border border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            {t('students:import.title')}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {currentStep === 'upload' && (
            <div className="space-y-4">
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {t('students:import.instructions')}
                </AlertDescription>
              </Alert>

              <div className="flex gap-4">
                <Button
                  variant="outline"
                  onClick={downloadTemplate}
                  className="flex items-center gap-2"
                >
                  <Download className="h-4 w-4" />
                  {t('students:import.downloadTemplate')}
                </Button>
              </div>

              <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileSelect}
                  className="hidden"
                />
                <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-lg font-medium mb-2">{t('students:import.dropZone.title')}</p>
                <p className="text-muted-foreground mb-4">{t('students:import.dropZone.subtitle')}</p>
                <Button onClick={() => fileInputRef.current?.click()}>
                  {t('students:import.selectFile')}
                </Button>
              </div>
            </div>
          )}

          {currentStep === 'preview' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-medium">{t('students:import.preview.title')}</h3>
                  <p className="text-muted-foreground">
                    {t('students:import.preview.subtitle', { count: previewData.length })}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => setCurrentStep('upload')}>
                    {t('common:back')}
                  </Button>
                  <Button onClick={processImport}>
                    {t('students:import.startImport')}
                  </Button>
                </div>
              </div>

              <div className="border rounded-lg max-h-96 overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{t('students:firstName')}</TableHead>
                      <TableHead>{t('students:lastName')}</TableHead>
                      <TableHead>{t('students:email')}</TableHead>
                      <TableHead>{t('students:phone')}</TableHead>
                      <TableHead>{t('students:dateOfBirth')}</TableHead>
                      <TableHead>{t('students:grade')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {previewData.slice(0, 10).map((student, index) => (
                      <TableRow key={index}>
                        <TableCell>{student.firstName}</TableCell>
                        <TableCell>{student.lastName}</TableCell>
                        <TableCell>{student.email}</TableCell>
                        <TableCell>{student.phone}</TableCell>
                        <TableCell>{student.dateOfBirth}</TableCell>
                        <TableCell>{student.grade}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {previewData.length > 10 && (
                <p className="text-sm text-muted-foreground text-center">
                  {t('students:import.preview.showingFirst', { count: 10, total: previewData.length })}
                </p>
              )}
            </div>
          )}

          {currentStep === 'processing' && (
            <div className="space-y-4 text-center py-8">
              <div className="w-16 h-16 mx-auto bg-primary/10 rounded-full flex items-center justify-center">
                <Upload className="h-8 w-8 text-primary animate-pulse" />
              </div>
              <h3 className="text-lg font-medium">{t('students:import.processing.title')}</h3>
              <p className="text-muted-foreground">{t('students:import.processing.subtitle')}</p>
              <div className="max-w-md mx-auto">
                <Progress value={progress} className="h-2" />
                <p className="text-sm text-muted-foreground mt-2">{progress}%</p>
              </div>
            </div>
          )}

          {currentStep === 'results' && importResult && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {importResult.success ? (
                    <CheckCircle className="h-5 w-5 text-green-500" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-red-500" />
                  )}
                  <h3 className="text-lg font-medium">
                    {importResult.success ? t('students:import.success.title') : t('students:import.error.title')}
                  </h3>
                </div>
                <Button onClick={handleClose}>
                  {t('common:close')}
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="bg-muted p-4 rounded-lg text-center">
                  <p className="text-2xl font-bold">{importResult.totalRows}</p>
                  <p className="text-muted-foreground">{t('students:import.results.total')}</p>
                </div>
                <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg text-center">
                  <p className="text-2xl font-bold text-green-600">{importResult.successfulRows}</p>
                  <p className="text-muted-foreground">{t('students:import.results.successful')}</p>
                </div>
                <div className="bg-red-50 dark:bg-red-900/20 p-4 rounded-lg text-center">
                  <p className="text-2xl font-bold text-red-600">{importResult.errors.length}</p>
                  <p className="text-muted-foreground">{t('students:import.results.errors')}</p>
                </div>
              </div>

              {importResult.errors.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-medium text-red-600">{t('students:import.errors.title')}</h4>
                  <div className="border rounded-lg max-h-64 overflow-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>{t('students:import.errors.row')}</TableHead>
                          <TableHead>{t('students:import.errors.field')}</TableHead>
                          <TableHead>{t('students:import.errors.message')}</TableHead>
                          <TableHead>{t('students:import.errors.value')}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {importResult.errors.map((error, index) => (
                          <TableRow key={index}>
                            <TableCell>{error.row}</TableCell>
                            <TableCell>
                              <Badge variant="secondary">{error.field}</Badge>
                            </TableCell>
                            <TableCell className="text-red-600">{error.message}</TableCell>
                            <TableCell className="font-mono text-sm">{error.value}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {importResult.success && (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    {t('students:import.success.message', { count: importResult.successfulRows })}
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default StudentImportDialog;
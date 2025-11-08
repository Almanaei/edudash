'use client';

import React, { useState, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  Upload, 
  FileText, 
  Image, 
  File, 
  X, 
  Eye, 
  Download, 
  Trash2,
  Plus,
  Folder
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';


export interface StudentDocument {
  id: string;
  name: string;
  originalName: string;
  type: string;
  size: number;
  url: string;
  category: 'academic' | 'medical' | 'administrative' | 'personal' | 'financial';
  uploadDate: Date;
  uploadedBy: string;
  description?: string;
  isPublic: boolean;
  expiryDate?: Date;
  status: 'active' | 'archived' | 'expired';
}

interface DocumentUploadData {
  file: File;
  category: string;
  description: string;
  isPublic: boolean;
  expiryDate?: Date;
}

interface DocumentManagerProps {
  _studentId: string;
  documents: StudentDocument[];
  onUpload: (data: DocumentUploadData) => Promise<void>;
  onDelete: (documentId: string) => Promise<void>;
  _onUpdate: (documentId: string, updates: Partial<StudentDocument>) => Promise<void>;
  onDownload: (document: StudentDocument) => void;
  canEdit?: boolean;
}

const DocumentManager: React.FC<DocumentManagerProps> = ({
  _studentId,
  documents,
  onUpload,
  onDelete,
  _onUpdate,
  onDownload,
  canEdit = true,
}) => {
  const { t } = useTranslation(['students', 'common']);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [category, setCategory] = useState<string>('academic');
  const [description, setDescription] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [expiryDate, setExpiryDate] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const categories = [
    { value: 'academic', label: t('students:documentCategories.academic'), icon: FileText, color: 'bg-blue-50 text-blue-600 dark:bg-blue-900/20' },
    { value: 'medical', label: t('students:documentCategories.medical'), icon: FileText, color: 'bg-red-50 text-red-600 dark:bg-red-900/20' },
    { value: 'administrative', label: t('students:documentCategories.administrative'), icon: File, color: 'bg-purple-50 text-purple-600 dark:bg-purple-900/20' },
    { value: 'personal', label: t('students:documentCategories.personal'), icon: FileText, color: 'bg-green-50 text-green-600 dark:bg-green-900/20' },
    { value: 'financial', label: t('students:documentCategories.financial'), icon: FileText, color: 'bg-yellow-50 text-yellow-600 dark:bg-yellow-900/20' },
  ];

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return Image;
    if (type.includes('pdf')) return FileText;
    return File;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getCategoryConfig = (categoryValue: string) => {
    return categories.find(cat => cat.value === categoryValue) || categories[0];
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    setSelectedFiles(files);
    if (files.length > 0) {
      setUploadDialogOpen(true);
    }
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;

    setUploading(true);
    setUploadProgress(0);

    try {
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        await onUpload({
          file,
          category,
          description,
          isPublic,
          expiryDate: expiryDate ? new Date(expiryDate) : undefined,
        });
        
        setUploadProgress(((i + 1) / selectedFiles.length) * 100);
        
        // Simulate upload delay
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      setUploadDialogOpen(false);
      setSelectedFiles([]);
      setDescription('');
      setExpiryDate('');
      resetFileInput();
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const resetFileInput = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const filteredDocuments = selectedCategory === 'all' 
    ? documents 
    : documents.filter(doc => doc.category === selectedCategory);

  const getStatusBadge = (status: string, expiryDate?: Date) => {
    if (expiryDate && new Date(expiryDate) < new Date()) {
      return <Badge variant="destructive">{t('students:documents.expired')}</Badge>;
    }
    
    switch (status) {
      case 'active':
        return <Badge variant="default">{t('students:documents.active')}</Badge>;
      case 'archived':
        return <Badge variant="secondary">{t('students:documents.archived')}</Badge>;
      case 'expired':
        return <Badge variant="destructive">{t('students:documents.expired')}</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-medium">{t('students:documents.title')}</h3>
          <p className="text-sm text-muted-foreground">
            {t('students:documents.description')}
          </p>
        </div>
        {canEdit && (
          <div className="flex gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              onChange={handleFileSelect}
              className="hidden"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.txt,.xlsx,.xls"
            />
            <Button onClick={() => fileInputRef.current?.click()}>
              <Plus className="h-4 w-4 mr-2" />
              {t('students:documents.upload')}
            </Button>
          </div>
        )}
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={selectedCategory === 'all' ? 'default' : 'outline'}
          size="sm"
          onClick={() => setSelectedCategory('all')}
        >
          {t('common:all')} ({documents.length})
        </Button>
        {categories.map((cat) => {
          const count = documents.filter(doc => doc.category === cat.value).length;
          const Icon = cat.icon;
          return (
            <Button
              key={cat.value}
              variant={selectedCategory === cat.value ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedCategory(cat.value)}
              className="gap-2"
            >
              <Icon className="h-4 w-4" />
              {cat.label} ({count})
            </Button>
          );
        })}
      </div>

      {/* Documents Grid */}
      {filteredDocuments.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Folder className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">{t('students:documents.empty.title')}</h3>
            <p className="text-muted-foreground text-center mb-4">
              {t('students:documents.empty.description')}
            </p>
            {canEdit && (
              <Button onClick={() => fileInputRef.current?.click()}>
                <Upload className="h-4 w-4 mr-2" />
                {t('students:documents.upload')}
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredDocuments.map((document) => {
            const FileIcon = getFileIcon(document.type);
            const categoryConfig = getCategoryConfig(document.category);
            const CategoryIcon = categoryConfig.icon;

            return (
              <Card key={document.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <FileIcon className="h-5 w-5 text-muted-foreground" />
                      <Badge className={categoryConfig.color}>
                        <CategoryIcon className="h-3 w-3 mr-1" />
                        {categoryConfig.label}
                      </Badge>
                    </div>
                    {getStatusBadge(document.status, document.expiryDate)}
                  </div>
                  <CardTitle className="text-sm line-clamp-2">{document.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="text-xs text-muted-foreground space-y-1">
                    <div className="flex justify-between">
                      <span>{t('common:size')}</span>
                      <span>{formatFileSize(document.size)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>{t('common:uploaded')}</span>
                      <span>{new Date(document.uploadDate).toLocaleDateString()}</span>
                    </div>
                    {document.expiryDate && (
                      <div className="flex justify-between">
                        <span>{t('students:documents.expires')}</span>
                        <span>{new Date(document.expiryDate).toLocaleDateString()}</span>
                      </div>
                    )}
                    {document.description && (
                      <div className="pt-2">
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {document.description}
                        </p>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex gap-1">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => onDownload(document)}
                      className="flex-1"
                    >
                      <Eye className="h-3 w-3 mr-1" />
                      {t('common:view')}
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => onDownload(document)}
                    >
                      <Download className="h-3 w-3" />
                    </Button>
                    {canEdit && (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => onDelete(document.id)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Upload Dialog */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t('students:documents.uploadDialog.title')}</DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            {/* Selected Files */}
            <div className="space-y-2">
              <Label>{t('students:documents.selectedFiles')}</Label>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {selectedFiles.map((file, index) => (
                  <div key={index} className="flex items-center justify-between p-2 border rounded">
                    <div className="flex items-center gap-2">
                      <File className="h-4 w-4" />
                      <span className="text-sm">{file.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({formatFileSize(file.size)})
                      </span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedFiles(files => files.filter((_, i) => i !== index))}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Upload Form */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t('students:documents.category')}</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => {
                      const Icon = cat.icon;
                      return (
                        <SelectItem key={cat.value} value={cat.value}>
                          <div className="flex items-center gap-2">
                            <Icon className="h-4 w-4" />
                            {cat.label}
                          </div>
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>{t('students:documents.expiryDate')} ({t('common:optional')})</Label>
                <Input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t('common:description')} ({t('common:optional')})</Label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t('students:documents.descriptionPlaceholder')}
                rows={3}
              />
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="isPublic"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="rounded"
              />
              <Label htmlFor="isPublic" className="text-sm">
                {t('students:documents.makePublic')}
              </Label>
            </div>

            {/* Upload Progress */}
            {uploading && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm">{t('students:documents.uploading')}</span>
                  <span className="text-sm">{Math.round(uploadProgress)}%</span>
                </div>
                <Progress value={uploadProgress} />
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-2">
              <Button 
                variant="outline" 
                onClick={() => setUploadDialogOpen(false)}
                disabled={uploading}
              >
                {t('common:cancel')}
              </Button>
              <Button 
                onClick={handleUpload} 
                disabled={selectedFiles.length === 0 || uploading}
              >
                <Upload className="h-4 w-4 mr-2" />
                {uploading ? t('students:documents.uploading') : t('students:documents.upload')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default DocumentManager;
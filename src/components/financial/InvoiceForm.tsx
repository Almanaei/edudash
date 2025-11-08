'use client'

import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { AlertCircle, CheckCircle, Plus, Trash2 } from 'lucide-react'

interface Student {
  id: string
  name: string
  email: string
  enrollments: {
    course: {
      id: string
      name: string
      nameAr: string
      fee: number
    }
  }[]
}

interface InvoiceItem {
  description: string
  descriptionAr?: string
  quantity: number
  unitPrice: number
  totalPrice: number
  courseId?: string
}

interface InvoiceFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function InvoiceForm({ open, onOpenChange, onSuccess }: InvoiceFormProps) {
  const { t } = useTranslation('financial')
  const [students, setStudents] = useState<Student[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  
  const [formData, setFormData] = useState({
    studentId: '',
    dueDate: '',
    taxRate: 0,
    discountAmount: 0,
    notes: '',
  })

  const [items, setItems] = useState<InvoiceItem[]>([
    {
      description: '',
      descriptionAr: '',
      quantity: 1,
      unitPrice: 0,
      totalPrice: 0,
      courseId: ''
    }
  ])

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null)

  // Load students when dialog opens
  useEffect(() => {
    if (open) {
      fetchStudents()
      resetForm()
    }
  }, [open])

  const resetForm = () => {
    setFormData({
      studentId: '',
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days from now
      taxRate: 0,
      discountAmount: 0,
      notes: '',
    })
    setItems([{
      description: '',
      descriptionAr: '',
      quantity: 1,
      unitPrice: 0,
      totalPrice: 0,
      courseId: ''
    }])
    setSelectedStudent(null)
    setError(null)
    setSuccess(false)
  }

  const fetchStudents = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/students/for-payments?include=enrollments')
      if (response.ok) {
        const studentsData = await response.json()
        setStudents(studentsData)
      } else {
        setError('Failed to load students')
      }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (_error) {
      setError('Failed to load students')
    } finally {
      setIsLoading(false)
    }
  }

  const handleStudentChange = (studentId: string) => {
    const student = students.find(s => s.id === studentId)
    setSelectedStudent(student || null)
    setFormData(prev => ({ ...prev, studentId }))
  }

  const handleAddItem = () => {
    setItems([...items, {
      description: '',
      descriptionAr: '',
      quantity: 1,
      unitPrice: 0,
      totalPrice: 0,
      courseId: ''
    }])
  }

  const handleRemoveItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index))
    }
  }

  const handleItemChange = (index: number, field: string, value: any) => {
    const newItems = [...items]
    newItems[index] = { ...newItems[index], [field]: value }
    
    // If course is selected, auto-fill description and price
    if (field === 'courseId' && selectedStudent) {
      const enrollment = selectedStudent.enrollments.find(e => e.course.id === value)
      if (enrollment) {
        newItems[index].description = enrollment.course.name
        newItems[index].descriptionAr = enrollment.course.nameAr
        newItems[index].unitPrice = enrollment.course.fee
      }
    }

    // Calculate total price
    if (field === 'quantity' || field === 'unitPrice') {
      newItems[index].totalPrice = newItems[index].quantity * newItems[index].unitPrice
    }

    setItems(newItems)
  }

  const calculateSubtotal = () => {
    return items.reduce((sum, item) => sum + item.totalPrice, 0)
  }

  const calculateTaxAmount = () => {
    return calculateSubtotal() * (formData.taxRate / 100)
  }

  const calculateTotal = () => {
    return calculateSubtotal() + calculateTaxAmount() - formData.discountAmount
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.studentId) {
      setError('Please select a student')
      return
    }

    if (items.some(item => !item.description || item.unitPrice <= 0)) {
      setError('Please fill in all item descriptions and prices')
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const response = await fetch('/api/invoices', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentId: formData.studentId,
          dueDate: formData.dueDate,
          taxRate: formData.taxRate,
          discountAmount: formData.discountAmount,
          notes: formData.notes,
          items: items.map(item => ({
            description: item.description,
            descriptionAr: item.descriptionAr,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            courseId: item.courseId || undefined
          }))
        }),
      })

      if (response.ok) {
        setSuccess(true)
        setTimeout(() => {
          onSuccess()
          onOpenChange(false)
        }, 1500)
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Failed to create invoice')
      }
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (_error) {
      setError('Failed to create invoice')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (success) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-md">
          <div className="flex flex-col items-center justify-center py-8">
            <CheckCircle className="h-12 w-12 text-green-600 mb-4" />
            <h3 className="text-lg font-semibold mb-2">{t('invoiceCreated')}</h3>
            <p className="text-sm text-muted-foreground text-center">
              {t('invoiceCreatedSuccess')}
            </p>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('createInvoice')}</DialogTitle>
          <DialogDescription>
            {t('createInvoiceDescription')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Student and Basic Info */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="student">{t('student')} *</Label>
              <Select 
                value={formData.studentId} 
                onValueChange={handleStudentChange}
                disabled={isLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t('selectStudent')} />
                </SelectTrigger>
                <SelectContent>
                  {students.map(student => (
                    <SelectItem key={student.id} value={student.id}>
                      {student.name} ({student.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="dueDate">{t('dueDate')} *</Label>
              <Input
                id="dueDate"
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData(prev => ({ ...prev, dueDate: e.target.value }))}
                required
              />
            </div>
          </div>

          {/* Invoice Items */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label className="text-base font-medium">{t('invoiceItems')} *</Label>
              <Button type="button" onClick={handleAddItem} variant="outline" size="sm">
                <Plus className="h-4 w-4 mr-2" />
                {t('addItem')}
              </Button>
            </div>

            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('description')}</TableHead>
                    <TableHead className="w-32">{t('quantity')}</TableHead>
                    <TableHead className="w-32">{t('unitPrice')}</TableHead>
                    <TableHead className="w-32">{t('total')}</TableHead>
                    <TableHead className="w-16">{t('actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell>
                        <div className="space-y-2">
                          {selectedStudent && selectedStudent.enrollments.length > 0 && (
                            <Select
                              value={item.courseId}
                              onValueChange={(value) => handleItemChange(index, 'courseId', value)}
                            >
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder={t('selectCourse')} />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="">{t('customItem')}</SelectItem>
                                {selectedStudent.enrollments.map(enrollment => (
                                  <SelectItem key={enrollment.course.id} value={enrollment.course.id}>
                                    {enrollment.course.name} - ${enrollment.course.fee}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          )}
                          <Input
                            placeholder={t('itemDescription')}
                            value={item.description}
                            onChange={(e) => handleItemChange(index, 'description', e.target.value)}
                            required
                          />
                        </div>
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          min="1"
                          value={item.quantity}
                          onChange={(e) => handleItemChange(index, 'quantity', parseInt(e.target.value) || 1)}
                          required
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          value={item.unitPrice}
                          onChange={(e) => handleItemChange(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                          required
                        />
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">
                          ${(item.quantity * item.unitPrice).toFixed(2)}
                        </div>
                      </TableCell>
                      <TableCell>
                        {items.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveItem(index)}
                            className="text-red-600 hover:text-red-800"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Tax and Discount */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="taxRate">{t('taxRate')} (%)</Label>
              <Input
                id="taxRate"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={formData.taxRate}
                onChange={(e) => setFormData(prev => ({ ...prev, taxRate: parseFloat(e.target.value) || 0 }))}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="discountAmount">{t('discountAmount')}</Label>
              <Input
                id="discountAmount"
                type="number"
                step="0.01"
                min="0"
                value={formData.discountAmount}
                onChange={(e) => setFormData(prev => ({ ...prev, discountAmount: parseFloat(e.target.value) || 0 }))}
              />
            </div>
          </div>

          {/* Invoice Summary */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="space-y-2">
              <div className="flex justify-between">
                <span>{t('subtotal')}:</span>
                <span className="font-medium">${calculateSubtotal().toFixed(2)}</span>
              </div>
              
              {formData.taxRate > 0 && (
                <div className="flex justify-between">
                  <span>{t('tax')} ({formData.taxRate}%):</span>
                  <span className="font-medium">${calculateTaxAmount().toFixed(2)}</span>
                </div>
              )}
              
              {formData.discountAmount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>{t('discount')}:</span>
                  <span className="font-medium">-${formData.discountAmount.toFixed(2)}</span>
                </div>
              )}
              
              <div className="flex justify-between text-lg font-bold border-t pt-2">
                <span>{t('total')}:</span>
                <span>${calculateTotal().toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label htmlFor="notes">{t('notes')} ({t('optional')})</Label>
            <Textarea
              id="notes"
              placeholder={t('invoiceNotes')}
              value={formData.notes}
              onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              rows={3}
            />
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-md">
              <AlertCircle className="h-4 w-4 text-red-600" />
              <span className="text-sm text-red-600">{error}</span>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {t('cancel')}
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || isLoading || calculateTotal() <= 0}
            >
              {isSubmitting ? t('creating') : t('createInvoice')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
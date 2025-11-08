'use client';

import React, { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { 
  ArrowLeft, 
  Edit, 
  FileText, 
  GraduationCap, 
  Phone, 
  Mail, 
  MapPin, 
  Calendar,
  User,
  BookOpen,
  Award,
  Upload,
  Download,
  Eye,
  Trash
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';

import { Label } from '@/components/ui/label';
import { StudentFormDialog } from '@/components/students/StudentFormDialog';

interface StudentProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  address: string;
  emergencyContact: string;
  emergencyPhone: string;
  grade: string;
  section: string;
  status: 'active' | 'inactive' | 'graduated' | 'transferred';
  avatar?: string;
  registrationDate: string;
  parentName?: string;
  parentEmail?: string;
  parentPhone?: string;
  medicalInfo?: string;
  notes?: string;
}

interface Course {
  id: string;
  name: string;
  teacher: string;
  grade: number;
  attendance: number;
  totalClasses: number;
  status: 'passing' | 'failing' | 'excellent';
}

interface Document {
  id: string;
  name: string;
  type: string;
  size: string;
  uploadDate: string;
  category: 'academic' | 'medical' | 'administrative' | 'personal';
  url?: string;
}

interface AcademicRecord {
  semester: string;
  subject: string;
  grade: number;
  letterGrade: string;
  teacher: string;
  credits: number;
}

const StudentProfilePage: React.FC = () => {
  const { t } = useTranslation(['students', 'common']);
  const router = useRouter();
  const params = useParams();
  const studentId = params?.id as string;

  const [student, setStudent] = useState<StudentProfile | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [academicRecords, setAcademicRecords] = useState<AcademicRecord[]>([]);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Mock data - in real app, fetch from API
  useEffect(() => {
    // If the route param is "add", this page is being used incorrectly for the add flow.
    // Redirect back to the students list so the Add dialog can be used from there.
    if (studentId === 'add') {
      // Navigate to the students list and ask it to open the Add dialog via query param
      router.replace('/dashboard/students?modal=add')
      return
    }

    const fetchStudentData = async () => {
      setLoading(true);
      
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockStudent: StudentProfile = {
        id: studentId,
        firstName: 'أحمد',
        lastName: 'محمد',
        email: 'ahmed.mohammed@example.com',
        phone: '+966501234567',
        dateOfBirth: '2005-03-15',
        address: 'الرياض، المملكة العربية السعودية',
        emergencyContact: 'فاطمة محمد',
        emergencyPhone: '+966507654321',
        grade: '10',
        section: 'A',
        status: 'active',
        registrationDate: '2023-09-01',
        parentName: 'محمد علي',
        parentEmail: 'mohammed.ali@example.com',
        parentPhone: '+966501111111',
        medicalInfo: 'لا توجد حساسيات معروفة',
        notes: 'طالب متفوق ونشط في الأنشطة المدرسية',
      };

      const mockCourses: Course[] = [
        { id: '1', name: 'الرياضيات', teacher: 'د. سارة أحمد', grade: 92, attendance: 28, totalClasses: 30, status: 'excellent' },
        { id: '2', name: 'الفيزياء', teacher: 'أ. محمد خالد', grade: 85, attendance: 27, totalClasses: 30, status: 'passing' },
        { id: '3', name: 'الكيمياء', teacher: 'د. نور علي', grade: 78, attendance: 25, totalClasses: 30, status: 'passing' },
        { id: '4', name: 'اللغة العربية', teacher: 'أ. فاطمة محمد', grade: 88, attendance: 29, totalClasses: 30, status: 'passing' },
        { id: '5', name: 'اللغة الإنجليزية', teacher: 'Ms. Sarah Johnson', grade: 90, attendance: 28, totalClasses: 30, status: 'excellent' },
      ];

      const mockDocuments: Document[] = [
        { id: '1', name: 'شهادة الميلاد', type: 'PDF', size: '2.1 MB', uploadDate: '2023-09-01', category: 'administrative' },
        { id: '2', name: 'التقرير الطبي', type: 'PDF', size: '1.5 MB', uploadDate: '2023-09-05', category: 'medical' },
        { id: '3', name: 'الشهادات الأكاديمية', type: 'PDF', size: '3.2 MB', uploadDate: '2023-09-10', category: 'academic' },
        { id: '4', name: 'صورة شخصية', type: 'JPG', size: '456 KB', uploadDate: '2023-09-01', category: 'personal' },
      ];

      const mockAcademicRecords: AcademicRecord[] = [
        { semester: 'الفصل الأول 2023', subject: 'الرياضيات', grade: 92, letterGrade: 'A', teacher: 'د. سارة أحمد', credits: 3 },
        { semester: 'الفصل الأول 2023', subject: 'الفيزياء', grade: 85, letterGrade: 'B+', teacher: 'أ. محمد خالد', credits: 3 },
        { semester: 'الفصل الأول 2023', subject: 'الكيمياء', grade: 78, letterGrade: 'B', teacher: 'د. نور علي', credits: 3 },
        { semester: 'الفصل الثاني 2023', subject: 'الرياضيات', grade: 94, letterGrade: 'A', teacher: 'د. سارة أحمد', credits: 3 },
        { semester: 'الفصل الثاني 2023', subject: 'الفيزياء', grade: 88, letterGrade: 'B+', teacher: 'أ. محمد خالد', credits: 3 },
      ];

      setStudent(mockStudent);
      setCourses(mockCourses);
      setDocuments(mockDocuments);
      setAcademicRecords(mockAcademicRecords);
      setLoading(false);
    };

    if (studentId) {
      fetchStudentData();
    }
  }, [studentId, router]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'inactive': return 'bg-gray-500';
      case 'graduated': return 'bg-blue-500';
      case 'transferred': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  const getCourseStatusColor = (status: string) => {
    switch (status) {
      case 'excellent': return 'text-green-600 bg-green-50 dark:bg-green-900/20';
      case 'passing': return 'text-blue-600 bg-blue-50 dark:bg-blue-900/20';
      case 'failing': return 'text-red-600 bg-red-50 dark:bg-red-900/20';
      default: return 'text-gray-600 bg-gray-50 dark:bg-gray-900/20';
    }
  };

  const getDocumentCategoryColor = (category: string) => {
    switch (category) {
      case 'academic': return 'text-blue-600 bg-blue-50 dark:bg-blue-900/20';
      case 'medical': return 'text-red-600 bg-red-50 dark:bg-red-900/20';
      case 'administrative': return 'text-purple-600 bg-purple-50 dark:bg-purple-900/20';
      case 'personal': return 'text-green-600 bg-green-50 dark:bg-green-900/20';
      default: return 'text-gray-600 bg-gray-50 dark:bg-gray-900/20';
    }
  };

  const calculateGPA = () => {
    if (academicRecords.length === 0) return 0;
    const totalCredits = academicRecords.reduce((sum, record) => sum + record.credits, 0);
    const weightedSum = academicRecords.reduce((sum, record) => sum + (record.grade * record.credits), 0);
    return Math.round((weightedSum / totalCredits) * 100) / 100;
  };

  const calculateAttendancePercentage = () => {
    if (courses.length === 0) return 0;
    const totalAttended = courses.reduce((sum, course) => sum + course.attendance, 0);
    const totalClasses = courses.reduce((sum, course) => sum + course.totalClasses, 0);
    return Math.round((totalAttended / totalClasses) * 100);
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/4 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-1">
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
            <div className="md:col-span-2">
              <div className="h-64 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="container mx-auto p-6">
        <Alert>
          <AlertDescription>
            {t('students:profile.notFound')}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            {t('common:back')}
          </Button>
          <div>
            <h1 className="text-2xl font-bold">
              {student.firstName} {student.lastName}
            </h1>
            <p className="text-muted-foreground">
              {t('students:grade')} {student.grade} - {t('students:section')} {student.section}
            </p>
          </div>
        </div>
        <Button onClick={() => setIsEditDialogOpen(true)}>
          <Edit className="h-4 w-4 mr-2" />
          {t('common:edit')}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Student Info Card */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader className="text-center">
              <Avatar className="h-24 w-24 mx-auto mb-4">
                <AvatarImage src={student.avatar} />
                <AvatarFallback className="text-lg">
                  {student.firstName[0]}{student.lastName[0]}
                </AvatarFallback>
              </Avatar>
              <CardTitle className="text-xl">
                {student.firstName} {student.lastName}
              </CardTitle>
              <div className="flex items-center justify-center gap-2">
                <div className={`w-2 h-2 rounded-full ${getStatusColor(student.status)}`}></div>
                <span className="text-sm text-muted-foreground">
                  {t(`students:statuses.${student.status}`)}
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{student.email}</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{student.phone}</span>
              </div>
              <div className="flex items-center gap-3">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{new Date(student.dateOfBirth).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-3">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">{student.address}</span>
              </div>
              <div className="flex items-center gap-3">
                <GraduationCap className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm">
                  {t('students:grade')} {student.grade} - {t('students:section')} {student.section}
                </span>
              </div>

              <Separator />

              {/* Academic Overview */}
              <div className="space-y-3">
                <h4 className="font-medium">{t('students:profile.academicOverview')}</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="text-2xl font-bold text-primary">{calculateGPA()}</div>
                    <div className="text-xs text-muted-foreground">{t('students:profile.gpa')}</div>
                  </div>
                  <div className="text-center p-3 bg-muted rounded-lg">
                    <div className="text-2xl font-bold text-green-600">{calculateAttendancePercentage()}%</div>
                    <div className="text-xs text-muted-foreground">{t('students:profile.attendance')}</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="courses" className="space-y-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="courses" className="flex items-center gap-2">
                <BookOpen className="h-4 w-4" />
                {t('students:profile.courses')}
              </TabsTrigger>
              <TabsTrigger value="academic" className="flex items-center gap-2">
                <Award className="h-4 w-4" />
                {t('students:profile.academic')}
              </TabsTrigger>
              <TabsTrigger value="documents" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                {t('students:profile.documents')}
              </TabsTrigger>
              <TabsTrigger value="details" className="flex items-center gap-2">
                <User className="h-4 w-4" />
                {t('students:profile.details')}
              </TabsTrigger>
            </TabsList>

            {/* Courses Tab */}
            <TabsContent value="courses">
              <Card>
                <CardHeader>
                  <CardTitle>{t('students:profile.currentCourses')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {courses.map((course) => (
                      <div key={course.id} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-3">
                          <div>
                            <h4 className="font-medium">{course.name}</h4>
                            <p className="text-sm text-muted-foreground">{course.teacher}</p>
                          </div>
                          <Badge className={getCourseStatusColor(course.status)}>
                            {t(`students:courseStatus.${course.status}`)}
                          </Badge>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-medium">{t('students:profile.grade')}</span>
                              <span className="text-sm font-bold">{course.grade}%</span>
                            </div>
                            <Progress value={course.grade} className="h-2" />
                          </div>
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm font-medium">{t('students:profile.attendance')}</span>
                              <span className="text-sm font-bold">
                                {course.attendance}/{course.totalClasses}
                              </span>
                            </div>
                            <Progress 
                              value={(course.attendance / course.totalClasses) * 100} 
                              className="h-2" 
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Academic Records Tab */}
            <TabsContent value="academic">
              <Card>
                <CardHeader>
                  <CardTitle>{t('students:profile.academicHistory')}</CardTitle>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t('students:profile.semester')}</TableHead>
                        <TableHead>{t('students:profile.subject')}</TableHead>
                        <TableHead>{t('students:profile.grade')}</TableHead>
                        <TableHead>{t('students:profile.letterGrade')}</TableHead>
                        <TableHead>{t('students:profile.teacher')}</TableHead>
                        <TableHead>{t('students:profile.credits')}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {academicRecords.map((record, index) => (
                        <TableRow key={index}>
                          <TableCell>{record.semester}</TableCell>
                          <TableCell>{record.subject}</TableCell>
                          <TableCell>
                            <span className="font-medium">{record.grade}%</span>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{record.letterGrade}</Badge>
                          </TableCell>
                          <TableCell>{record.teacher}</TableCell>
                          <TableCell>{record.credits}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Documents Tab */}
            <TabsContent value="documents">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>{t('students:profile.documents')}</CardTitle>
                  <Button size="sm">
                    <Upload className="h-4 w-4 mr-2" />
                    {t('students:profile.uploadDocument')}
                  </Button>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {documents.map((document) => (
                      <div key={document.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <FileText className="h-8 w-8 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{document.name}</p>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Badge className={getDocumentCategoryColor(document.category)}>
                                {t(`students:documentCategories.${document.category}`)}
                              </Badge>
                              <span>{document.type}</span>
                              <span>{document.size}</span>
                              <span>{new Date(document.uploadDate).toLocaleDateString()}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="sm">
                            <Trash className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Personal Details Tab */}
            <TabsContent value="details">
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>{t('students:profile.personalInfo')}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">
                          {t('students:firstName')}
                        </Label>
                        <p>{student.firstName}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">
                          {t('students:lastName')}
                        </Label>
                        <p>{student.lastName}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">
                          {t('students:dateOfBirth')}
                        </Label>
                        <p>{new Date(student.dateOfBirth).toLocaleDateString()}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">
                          {t('students:registrationDate')}
                        </Label>
                        <p>{new Date(student.registrationDate).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-muted-foreground">
                        {t('students:address')}
                      </Label>
                      <p>{student.address}</p>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>{t('students:profile.parentInfo')}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">
                          {t('students:parentName')}
                        </Label>
                        <p>{student.parentName}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">
                          {t('students:parentEmail')}
                        </Label>
                        <p>{student.parentEmail}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">
                          {t('students:parentPhone')}
                        </Label>
                        <p>{student.parentPhone}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>{t('students:profile.emergencyContact')}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">
                          {t('students:emergencyContact')}
                        </Label>
                        <p>{student.emergencyContact}</p>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-muted-foreground">
                          {t('students:emergencyPhone')}
                        </Label>
                        <p>{student.emergencyPhone}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {student.medicalInfo && (
                  <Card>
                    <CardHeader>
                      <CardTitle>{t('students:profile.medicalInfo')}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p>{student.medicalInfo}</p>
                    </CardContent>
                  </Card>
                )}

                {student.notes && (
                  <Card>
                    <CardHeader>
                      <CardTitle>{t('students:profile.notes')}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p>{student.notes}</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Edit Student Dialog */}
      <StudentFormDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        student={null}
        onSubmit={async (_data) => {
          // Handle student update here
          setIsEditDialogOpen(false);
          // Refresh student data
        }}
      />
    </div>
  );
};

export default StudentProfilePage;
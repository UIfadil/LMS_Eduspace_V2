import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Plus, Edit, Trash2, Users, Settings, Upload, Loader2, BookOpen, FileText, Award, MessageSquare } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import ManageMaterials from "../components/manage/ManageMaterials";
import ManageAssignments from "../components/manage/ManageAssignments";
import ManageQuizzes from "../components/manage/ManageQuizzes";
import CourseStudents from "../components/manage/CourseStudents";
import DiscussionsList from "../components/course/DiscussionsList";

export default function ManageCourses() {
  const [user, setUser] = useState(null);
  const [showDialog, setShowDialog] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    subject: "",
    cover_image: ""
  });
  const queryClient = useQueryClient();

  useEffect(() => {
    const loadUser = async () => {
      try {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
      } catch (error) {
        console.error("Error loading user:", error);
      }
    };
    loadUser();
  }, []);

  const { data: myCreatedCourses = [] } = useQuery({
    queryKey: ['my-created-courses', user?.id],
    queryFn: () => base44.entities.Course.filter({ teacher_id: user.id }),
    enabled: !!user,
  });

  const { data: myEnrollments = [] } = useQuery({
    queryKey: ['my-enrollments', user?.id],
    queryFn: () => base44.entities.Enrollment.filter({ student_id: user.id }),
    enabled: !!user,
  });

  const { data: allCourses = [] } = useQuery({
    queryKey: ['all-courses'],
    queryFn: () => base44.entities.Course.list(),
    enabled: !!user,
  });

  const coTeacherCourseIds = myEnrollments
    .filter(e => e.role === 'co_teacher')
    .map(e => e.course_id);
  
  const coTeacherCourses = allCourses.filter(c => coTeacherCourseIds.includes(c.id));
  const courses = [...myCreatedCourses, ...coTeacherCourses];

  const { data: enrollments = [] } = useQuery({
    queryKey: ['all-enrollments'],
    queryFn: () => base44.entities.Enrollment.list(),
    enabled: !!user,
  });

  const { data: discussions = [] } = useQuery({
    queryKey: ['course-discussions', selectedCourse?.id],
    queryFn: () => base44.entities.Discussion.filter({ course_id: selectedCourse.id }),
    enabled: !!selectedCourse,
  });

  const createCourseMutation = useMutation({
    mutationFn: async (data) => {
      const classCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      const newCourse = await base44.entities.Course.create({
        ...data,
        teacher_id: user.id,
        teacher_name: user.full_name,
        class_code: classCode,
        status: 'active'
      });
      
      return newCourse;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['my-created-courses']);
      queryClient.invalidateQueries(['all-courses']);
      setShowDialog(false);
      resetForm();
      alert("✅ Kelas berhasil dibuat!");
    },
    onError: (error) => {
      console.error("Create course error:", error);
      alert("❌ Gagal membuat kelas: " + error.message);
    }
  });

  const updateCourseMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      return base44.entities.Course.update(id, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['my-created-courses']);
      queryClient.invalidateQueries(['all-courses']);
      setShowDialog(false);
      setEditingCourse(null);
      resetForm();
      alert("✅ Kelas berhasil diupdate!");
    },
    onError: (error) => {
      console.error("Update course error:", error);
      alert("❌ Gagal mengupdate kelas: " + error.message);
    }
  });

  const deleteCourseMutation = useMutation({
    mutationFn: async (id) => {
      // Hapus semua enrollments terkait
      const courseEnrollments = await base44.entities.Enrollment.filter({ course_id: id });
      await Promise.all(courseEnrollments.map(e => base44.entities.Enrollment.delete(e.id)));
      
      // Hapus course
      return base44.entities.Course.delete(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['my-created-courses']);
      queryClient.invalidateQueries(['all-courses']);
      queryClient.invalidateQueries(['all-enrollments']);
      alert("✅ Kelas berhasil dihapus!");
    },
    onError: (error) => {
      console.error("Delete course error:", error);
      alert("❌ Gagal menghapus kelas: " + error.message);
    }
  });

  const handleCoverImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData({ ...formData, cover_image: file_url });
    } catch (error) {
      console.error("Error uploading file:", error);
    }
    setIsUploading(false);
  };

  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      subject: "",
      cover_image: ""
    });
    setEditingCourse(null);
  };

  const handleSubmit = () => {
    if (editingCourse) {
      updateCourseMutation.mutate({ id: editingCourse.id, data: formData });
    } else {
      createCourseMutation.mutate(formData);
    }
  };

  const handleEdit = (course) => {
    setEditingCourse(course);
    setFormData({
      title: course.title,
      description: course.description || "",
      subject: course.subject,
      cover_image: course.cover_image || ""
    });
    setShowDialog(true);
  };

  const handleDelete = (course) => {
    const isOwner = course.teacher_id === user.id;
    
    if (!isOwner) {
      alert('❌ Hanya pembuat kelas yang bisa menghapus kelas ini');
      return;
    }
    
    if (confirm('Yakin ingin menghapus kelas ini?')) {
      deleteCourseMutation.mutate(course.id);
    }
  };

  const getStudentCount = (courseId) => {
    return enrollments.filter(
      e => e.course_id === courseId && e.role === "student"
    ).length;
  };

  const canDeleteCourse = (course) => {
    return course.teacher_id === user?.id;
  };

  const canEditCourse = (course) => {
    return course.teacher_id === user?.id || coTeacherCourseIds.includes(course.id);
  };

  if (selectedCourse) {
    return (
      <div className="p-6 md:p-8">
        <Button
          variant="outline"
          onClick={() => setSelectedCourse(null)}
          className="mb-6"
        >
          ← Kembali ke Daftar Kelas
        </Button>

        <div className="bg-gradient-to-r from-blue-600 to-green-600 rounded-2xl p-8 text-white mb-8">
          <h1 className="text-3xl font-bold mb-2">{selectedCourse.title}</h1>
          <p className="text-blue-100">{selectedCourse.description}</p>
          <div className="flex items-center gap-4 mt-4">
            <Badge className="bg-white/20 backdrop-blur-sm text-white">
              {selectedCourse.subject}
            </Badge>
            <span className="text-sm">Kode: {selectedCourse.class_code}</span>
            {coTeacherCourseIds.includes(selectedCourse.id) && (
              <Badge className="bg-green-500 text-white">
                Anda: Pengajar
              </Badge>
            )}
          </div>
        </div>

        <Tabs defaultValue="materials" className="space-y-6">
          <TabsList className="bg-white shadow-lg p-1 rounded-xl">

            <TabsTrigger value="materials" className="gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-green-500 data-[state=active]:text-white">
              <BookOpen className="w-4 h-4" />
              Materi
            </TabsTrigger>

            <TabsTrigger value="assignments" className="gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-green-500 data-[state=active]:text-white">
              <FileText className="w-4 h-4" />
              Tugas
            </TabsTrigger>

            <TabsTrigger value="quizzes" className="gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-green-500 data-[state=active]:text-white">
              <Award className="w-4 h-4" />
              Kuis
            </TabsTrigger>

            <TabsTrigger value="discussions" className="gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-green-500 data-[state=active]:text-white">
              <MessageSquare className="w-4 h-4" />
              Diskusi
            </TabsTrigger>

            <TabsTrigger value="students" className="gap-2 data-[state=active]:bg-gradient-to-r data-[state=active]:from-blue-500 data-[state=active]:to-green-500 data-[state=active]:text-white">
              <Users className="w-4 h-4" />
              Anggota
            </TabsTrigger>

          </TabsList>

          {/* CONTENT */}
          <TabsContent value="materials">
            <ManageMaterials courseId={selectedCourse.id} />
          </TabsContent>

          <TabsContent value="assignments">
            <ManageAssignments courseId={selectedCourse.id} />
          </TabsContent>

          <TabsContent value="quizzes">
            <ManageQuizzes courseId={selectedCourse.id} />
          </TabsContent>

          <TabsContent value="discussions">
            <DiscussionsList discussions={discussions} courseId={selectedCourse.id} user={user} />
          </TabsContent>

          <TabsContent value="students">
            <CourseStudents courseId={selectedCourse.id} />
          </TabsContent>
        </Tabs>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Kelola Kelas</h1>
          <p className="text-gray-500 mt-1">Buat dan kelola kelas pembelajaran Anda</p>
        </div>
        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-blue-600 to-green-600" onClick={resetForm}>
              <Plus className="w-4 h-4 mr-2" />
              Buat Kelas Baru
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingCourse ? "Edit Kelas" : "Buat Kelas Baru"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Judul Kelas</Label>
                <Input
                  placeholder="Contoh: Matematika Kelas 10"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Deskripsi</Label>
                <Textarea
                  placeholder="Deskripsi singkat tentang kelas ini..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                />
              </div>
              <div className="space-y-2">
                <Label>Mata Pelajaran</Label>
                <Input
                  placeholder="Contoh: Matematika, Fisika, Bahasa Indonesia, dll"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                />
                <p className="text-xs text-gray-500">Anda dapat mengisi mata pelajaran dengan nama bebas</p>
              </div>
              <div className="space-y-2">
                <Label>Gambar Cover</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="URL gambar atau upload"
                    value={formData.cover_image}
                    onChange={(e) => setFormData({ ...formData, cover_image: e.target.value })}
                    className="flex-1"
                  />
                  <label className="cursor-pointer">
                    <Button type="button" variant="outline" disabled={isUploading} asChild>
                      <span>
                        {isUploading ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Upload className="w-4 h-4" />
                        )}
                      </span>
                    </Button>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleCoverImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
                {formData.cover_image && (
                  <img src={formData.cover_image} alt="Preview" className="w-full h-32 object-cover rounded-lg mt-2" />
                )}
              </div>
              <Button
                onClick={handleSubmit}
                disabled={!formData.title || !formData.subject || isUploading}
                className="w-full"
              >
                {editingCourse ? "Update Kelas" : "Buat Kelas"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {courses.length === 0 ? (
        <Card className="p-16 text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Plus className="w-10 h-10 text-blue-600" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Belum Ada Kelas</h3>
          <p className="text-gray-500 mb-6">Mulai dengan membuat kelas pertama Anda</p>
          <Button onClick={() => setShowDialog(true)} className="bg-gradient-to-r from-blue-600 to-green-600">
            <Plus className="w-4 h-4 mr-2" />
            Buat Kelas Pertama
          </Button>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {courses.map((course, index) => {
            const isOwner = course.teacher_id === user?.id;
            const isCoTeacher = coTeacherCourseIds.includes(course.id);
            
            return (
              <motion.div
                key={course.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Card className="hover:shadow-xl transition-all duration-300 overflow-hidden group">
                  <div className="h-40 bg-gradient-to-br from-blue-500 to-green-500 relative overflow-hidden cursor-pointer" onClick={() => setSelectedCourse(course)}>
                    {course.cover_image ? (
                      <img src={course.cover_image} alt={course.title} className="w-full h-full object-cover" />
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <Settings className="w-16 h-16 text-white opacity-50" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                    <Badge className="absolute top-3 right-3 bg-white text-gray-900">
                      {course.subject}
                    </Badge>
                    {isCoTeacher && (
                      <Badge className="absolute top-3 left-3 bg-green-500 text-white">
                        Pengajar
                      </Badge>
                    )}
                  </div>
                  <CardContent className="p-6">
                    <h3 className="font-bold text-lg mb-2 group-hover:text-blue-600 transition-colors cursor-pointer" onClick={() => setSelectedCourse(course)}>
                      {course.title}
                    </h3>
                    <p className="text-sm text-gray-500 line-clamp-2 mb-4">
                      {course.description}
                    </p>
                    <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4" />
                        <span>{getStudentCount(course.id)} siswa</span>
                      </div>
                      <span className="text-xs bg-blue-50 px-2 py-1 rounded">
                        {course.class_code}
                      </span>
                    </div>
                    <div className="flex gap-2">
                      {canEditCourse(course) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEdit(course)}
                          className="flex-1"
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          Edit
                        </Button>
                      )}
                      {canDeleteCourse(course) && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(course)}
                          className="text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
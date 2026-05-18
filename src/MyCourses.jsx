import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BookOpen, Search, Users, Plus } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

export default function MyCourses() {
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const queryClient = useQueryClient();
  const [openJoinModal, setOpenJoinModal] = useState(false);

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

  const { data: allCourses = [] } = useQuery({
    queryKey: ['all-courses'],
    queryFn: () => base44.entities.Course.filter({ status: 'active' }),
    enabled: !!user,
  });

  const { data: enrollments = [] } = useQuery({
    queryKey: ['my-enrollments', user?.id],
    queryFn: () => base44.entities.Enrollment.filter({ student_id: user.id }),
    enabled: !!user,
  });

  const joinCourseMutation = useMutation({
    mutationFn: async (courseId) => {
      // Cek apakah sudah terdaftar
      const existing = await base44.entities.Enrollment.filter({
        course_id: courseId,
        student_id: user.id
      });
      
      if (existing.length > 0) {
        throw new Error("Anda sudah terdaftar di kelas ini");
      }
      
      const enrollment = await base44.entities.Enrollment.create({
        course_id: courseId,
        student_id: user.id,
        student_name: user.full_name,
        role: 'student',
        joined_at: new Date().toISOString(),
        progress: 0,
        total_assignments: 0,
        completed_assignments: 0,
        average_score: 0
      });
      
      // Dapatkan info kelas
      const courses = await base44.entities.Course.list();
      const course = courses.find(c => c.id === courseId);
      
      // Buat notifikasi untuk user
      await base44.entities.Notification.create({
        user_id: user.id,
        title: "Bergabung Kelas Berhasil",
        message: `Anda berhasil bergabung dengan kelas "${course?.title || 'Kelas'}"`,
        type: "announcement",
        course_id: courseId,
        link: `/course-detail?id=${courseId}`,
        is_read: false
      });
      
      return enrollment;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['my-enrollments']);
      queryClient.invalidateQueries(['notifications']);
      setJoinCode("");
      setOpenJoinModal(false);
      alert("✅ Berhasil bergabung dengan kelas!");
    },
    onError: (error) => {
      console.error("Join course error:", error);
      alert("❌ " + error.message);
    }
  });

  const enrolledCourseIds = enrollments.map(e => e.course_id);
  const myCourses = allCourses.filter(c => enrolledCourseIds.includes(c.id));
  const availableCourses = allCourses.filter(c => !enrolledCourseIds.includes(c.id));

  const filteredMyCourses = myCourses.filter(course =>
    course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    course.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredAvailableCourses = availableCourses.filter(course =>
    course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    course.subject.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleJoinByCode = () => {
    if (!joinCode.trim()) {
      alert("❌ Masukkan kode kelas terlebih dahulu");
      return;
    }
    
    const course = allCourses.find(c => c.class_code === joinCode.trim().toUpperCase());
    if (!course) {
      alert("❌ Kode kelas tidak ditemukan");
      return;
    }
    
    joinCourseMutation.mutate(course.id);
  };

  return (
    <div className="p-6 md:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Kelas Saya</h1>
          <p className="text-gray-500 mt-1">Kelola dan ikuti kelas pembelajaran Anda</p>
        </div>
        <Dialog open={openJoinModal} onOpenChange={setOpenJoinModal}>
          <DialogTrigger asChild>
            <Button onClick={() => setOpenJoinModal(true)} className="bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700">
                <Plus className="w-4 h-4 mr-2" />
                Gabung Kelas
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Gabung Kelas dengan Kode</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Kode Kelas</Label>
                <Input
                  placeholder="Masukkan kode kelas"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                />
              </div>
              <Button 
                onClick={handleJoinByCode}
                className="w-full"
                disabled={!joinCode}
              >
                Gabung
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
        <Input
          placeholder="Cari kelas..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
      </div>

      {/* My Enrolled Courses */}
      <div>
        <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-blue-600" />
          Kelas yang Diikuti ({myCourses.length})
        </h2>
        {filteredMyCourses.length === 0 ? (
          <Card className="p-12 text-center">
            <BookOpen className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500">Anda belum mengikuti kelas apapun</p>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMyCourses.map((course, index) => (
              <motion.div
                key={course.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Link to={`${createPageUrl("CourseDetail")}?id=${course.id}`}>
                  <Card className="hover:shadow-xl transition-all duration-300 overflow-hidden group cursor-pointer h-full">
                    <div className="h-40 bg-gradient-to-br from-blue-500 to-green-500 relative overflow-hidden">
                      {course.cover_image ? (
                        <img src={course.cover_image} alt={course.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="flex items-center justify-center h-full">
                          <BookOpen className="w-16 h-16 text-white opacity-50" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                      <Badge className="absolute top-3 right-3 bg-white text-gray-900">
                        {course.subject}
                      </Badge>
                    </div>
                    <CardContent className="p-6">
                      <h3 className="font-bold text-lg mb-2 group-hover:text-blue-600 transition-colors">
                        {course.title}
                      </h3>
                      <p className="text-sm text-gray-500 line-clamp-2 mb-4">
                        {course.description}
                      </p>
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Users className="w-4 h-4" />
                        <span>{course.teacher_name}</span>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
          </div>
        )}
      </div>


    </div>
  );
}
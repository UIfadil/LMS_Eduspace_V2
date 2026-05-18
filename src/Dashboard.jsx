import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen, FileText, MessageSquare, TrendingUp, Plus, Users } from "lucide-react";
import { motion } from "framer-motion";

import StatsCard from "../components/dashboard/StatsCard";
import RecentActivity from "../components/dashboard/RecentActivity";
import UpcomingAssignments from "../components/dashboard/UpcomingAssignments";

export default function Dashboard() {
  const [user, setUser] = useState(null);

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

  const { data: courses = [] } = useQuery({
    queryKey: ['courses'],
    queryFn: () => base44.entities.Course.list('-created_date'),
    enabled: !!user,
  });

  const { data: enrollments = [] } = useQuery({
    queryKey: ['enrollments', user?.id],
    queryFn: () => base44.entities.Enrollment.list(),
    enabled: !!user,
  });

  const { data: assignments = [] } = useQuery({
    queryKey: ['assignments'],
    queryFn: () => base44.entities.Assignment.list('-created_date', 50),
    enabled: !!user,
  });

  const { data: submissions = [] } = useQuery({
    queryKey: ['my-submissions', user?.id],
    queryFn: () => base44.entities.Submission.filter({ student_id: user.id }),
    enabled: !!user,
  });

  const { data: quizzes = [] } = useQuery({
    queryKey: ['quizzes'],
    queryFn: () => base44.entities.Quiz.list(),
    enabled: !!user,
  });

  const { data: quizResults = [] } = useQuery({
    queryKey: ['my-quiz-results', user?.id],
    queryFn: () => base44.entities.QuizResult.filter({ student_id: user.id }),
    enabled: !!user,
  });

  const { data: discussions = [] } = useQuery({
    queryKey: ['discussions'],
    queryFn: () => base44.entities.Discussion.list(),
    enabled: !!user,
  });

  // My created courses
  const myCreatedCourses = courses.filter(c => c.created_by === user?.email);
  
  // Courses I'm enrolled in
  const myEnrollments = enrollments.filter(e => e.student_id === user?.id);
  const enrolledCourses = courses.filter(c => myEnrollments.some(e => e.course_id === c.id));

  // Calculate progress based on completed assignments and quizzes
  const avgProgress = React.useMemo(() => {
    const enrolledCourseIds = myEnrollments.map(e => e.course_id);
    
    // Get published assignments from enrolled courses
    const relevantAssignments = assignments.filter(a => 
      a.status === 'published' && enrolledCourseIds.includes(a.course_id)
    );
    
    // Get published quizzes from enrolled courses
    const relevantQuizzes = quizzes.filter(q => 
      q.status === 'published' && enrolledCourseIds.includes(q.course_id)
    );
    
    const totalTasks = relevantAssignments.length + relevantQuizzes.length;
    if (totalTasks === 0) return 0;
    
    // Get latest submissions per assignment
    const latestSubmissions = new Map();
    submissions.forEach(s => {
      const existing = latestSubmissions.get(s.assignment_id);
      if (!existing || new Date(s.submitted_at) > new Date(existing.submitted_at)) {
        latestSubmissions.set(s.assignment_id, s);
      }
    });
    
    const completedAssignments = relevantAssignments.filter(a => 
      latestSubmissions.has(a.id)
    ).length;
    
    const completedQuizzes = relevantQuizzes.filter(q => 
      quizResults.some(qr => qr.quiz_id === q.id)
    ).length;
    
    const completedTasks = completedAssignments + completedQuizzes;
    
    return (completedTasks / totalTasks) * 100;
  }, [myEnrollments, assignments, quizzes, submissions, quizResults]);

  return (
    <div className="p-6 md:p-8 space-y-8">
      {/* Welcome Section */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-blue-600 to-green-600 rounded-2xl p-8 text-white shadow-xl"
      >
        <h1 className="text-3xl font-bold mb-2">
          Selamat Datang, {user?.username || user?.full_name || 'Pengguna'}! 👋
        </h1>
        <p className="text-blue-100 text-lg">
          Mari mulai perjalanan belajar Anda hari ini
        </p>
      </motion.div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Kelas Saya Ajar"
          value={myCreatedCourses.length}
          icon={BookOpen}
          color="blue"
          trend="Kelas yang saya buat"
        />
        <StatsCard
          title="Kelas Diikuti"
          value={enrolledCourses.length}
          icon={Users}
          color="green"
          trend="Sebagai siswa"
        />
        <StatsCard
          title="Diskusi"
          value={discussions.length}
          icon={MessageSquare}
          color="purple"
          trend="Aktif"
        />
        <StatsCard
          title="Progress"
          value={`${avgProgress.toFixed(0)}%`}
          icon={TrendingUp}
          color="orange"
          trend="Rata-rata"
        />
      </div>

      {/* Main Content */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Kelas Saya */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="shadow-lg border-none bg-white/80 backdrop-blur-sm">
            <CardHeader className="border-b bg-gradient-to-r from-blue-50 to-green-50">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-blue-600" />
                  Kelas yang Saya Ikuti
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              {enrolledCourses.length === 0 ? (
                <div className="text-center py-12">
                  <BookOpen className="w-16 h-16 mx-auto text-gray-300 mb-4" />
                  <p className="text-gray-500 mb-4">Belum ada kelas yang diikuti</p>
                  <Link to={createPageUrl("MyCourses")}>
                    <Button className="bg-gradient-to-r from-blue-600 to-green-600">
                      Cari Kelas
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="grid gap-4">
                  {enrolledCourses.slice(0, 3).map((course, index) => (
                    <motion.div
                      key={course.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                    >
                      <Link to={`${createPageUrl("CourseDetail")}?id=${course.id}`}>
                        <div className="p-4 border rounded-xl hover:shadow-md transition-all duration-200 hover:border-blue-300 bg-white">
                          <div className="flex items-start gap-4">
                            <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-blue-500 to-green-500 flex items-center justify-center text-white font-bold text-xl">
                              {course.title.charAt(0)}
                            </div>
                            <div className="flex-1">
                              <h3 className="font-semibold text-lg text-gray-900">{course.title}</h3>
                              <p className="text-sm text-gray-500 mt-1">{course.subject}</p>
                              <div className="flex items-center gap-2 mt-2">
                                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full">
                                  {course.teacher_name}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <RecentActivity discussions={discussions} />
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <UpcomingAssignments assignments={assignments} submissions={submissions} enrollments={myEnrollments} />
          
          {/* Quick Actions */}
          <Card className="shadow-lg border-none bg-gradient-to-br from-green-50 to-blue-50">
            <CardHeader>
              <CardTitle className="text-lg">Aksi Cepat</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link to={createPageUrl("ManageCourses")}>
                <Button className="w-full justify-start gap-2 bg-white hover:bg-gray-50 text-gray-900 border">
                  <Plus className="w-4 h-4" />
                  Buat Kelas Baru
                </Button>
              </Link>
              <Link to={createPageUrl("MyCourses")}>
                <Button className="w-full justify-start gap-2 bg-white hover:bg-gray-50 text-gray-900 border">
                  <BookOpen className="w-4 h-4" />
                  Jelajahi Kelas
                </Button>
              </Link>
              <Link to={createPageUrl("Assignments")}>
                <Button className="w-full justify-start gap-2 bg-white hover:bg-gray-50 text-gray-900 border">
                  <FileText className="w-4 h-4" />
                  Lihat Tugas
                </Button>
              </Link>
              <Link to={createPageUrl("Discussions")}>
                <Button className="w-full justify-start gap-2 bg-white hover:bg-gray-50 text-gray-900 border">
                  <MessageSquare className="w-4 h-4" />
                  Forum Diskusi
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
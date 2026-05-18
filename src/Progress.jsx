import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BookOpen, Award, TrendingUp, FileText, EyeOff, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Progress as ProgressBar } from "@/components/ui/progress";

export default function Progress() {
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

  const { data: enrollments = [] } = useQuery({
    queryKey: ['my-enrollments', user?.id],
    queryFn: () => base44.entities.Enrollment.filter({ student_id: user.id }),
    enabled: !!user,
  });

  const { data: courses = [] } = useQuery({
    queryKey: ['courses'],
    queryFn: () => base44.entities.Course.list(),
    enabled: !!user,
  });

  const { data: allSubmissions = [] } = useQuery({
    queryKey: ['my-submissions', user?.id],
    queryFn: () => base44.entities.Submission.filter({ student_id: user.id }),
    enabled: !!user,
  });

  const { data: quizResults = [] } = useQuery({
    queryKey: ['my-quiz-results', user?.id],
    queryFn: () => base44.entities.QuizResult.filter({ student_id: user.id }),
    enabled: !!user,
  });

  const { data: allAssignments = [] } = useQuery({
    queryKey: ['all-assignments'],
    queryFn: () => base44.entities.Assignment.list(),
    enabled: !!user,
  });

  // Get latest submission per assignment
  const latestSubmissions = React.useMemo(() => {
    const map = new Map();
    allSubmissions.forEach(s => {
      const existing = map.get(s.assignment_id);
      if (!existing || new Date(s.submitted_at) > new Date(existing.submitted_at)) {
        map.set(s.assignment_id, s);
      }
    });
    return Array.from(map.values());
  }, [allSubmissions]);

  const totalCourses = enrollments.length;
  
  // Hitung rata-rata progress berdasarkan tugas yang dikerjakan
  const avgProgress = React.useMemo(() => {
    if (enrollments.length === 0) return 0;
    
    let totalPercentage = 0;
    enrollments.forEach(enrollment => {
      const courseAssignments = allAssignments.filter(a => a.course_id === enrollment.course_id && a.status === 'published');
      const totalAssignments = courseAssignments.length;
      const completedAssignments = latestSubmissions.filter(s => 
        courseAssignments.some(a => a.id === s.assignment_id)
      ).length;
      
      const percentage = totalAssignments > 0 ? (completedAssignments / totalAssignments) * 100 : 0;
      totalPercentage += percentage;
    });
    
    return totalPercentage / enrollments.length;
  }, [enrollments, allAssignments, latestSubmissions]);

  const gradedSubmissions = latestSubmissions.filter(s => s.status === 'graded');
  const gradedQuizzes = quizResults;

  const totalGraded = gradedSubmissions.length + gradedQuizzes.length;

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 rounded-2xl p-8 text-white">
        <div className="flex items-center gap-3 mb-2">
          <Lock className="w-8 h-8" />
          <h1 className="text-3xl font-bold">Progress Belajar</h1>
        </div>
        <p className="text-purple-100 text-lg">
          Pantau perkembangan belajar Anda. Nilai detail dapat dilihat oleh orang tua.
        </p>
      </div>

      {/* Info Box */}
      <Card className="bg-gradient-to-r from-purple-50 to-blue-50 border-purple-200">
        <CardContent className="p-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center flex-shrink-0">
              <EyeOff className="w-6 h-6 text-purple-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-purple-900 mb-2">Tentang Nilai & Progress</h3>
              <p className="text-sm text-purple-700 leading-relaxed">
                Anda dapat melihat progress umum dan jumlah tugas yang sudah dinilai, tetapi <strong>detail nilai angka</strong> hanya dapat dilihat oleh orang tua/wali Anda melalui Portal Orang Tua. Ini bertujuan agar orang tua dapat langsung memantau perkembangan Anda dan memberikan bimbingan yang sesuai.
              </p>
              <p className="text-xs text-purple-600 mt-2">
                💡 Fokus pada proses belajar dan usaha terbaik Anda!
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">Total Kelas</p>
                <p className="text-3xl font-bold text-blue-900 mt-2">{totalCourses}</p>
              </div>
              <div className="w-14 h-14 bg-blue-200 rounded-full flex items-center justify-center">
                <BookOpen className="w-7 h-7 text-blue-700" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-600 font-medium">Progress Rata-rata</p>
                <p className="text-3xl font-bold text-green-900 mt-2">{avgProgress.toFixed(0)}%</p>
              </div>
              <div className="w-14 h-14 bg-green-200 rounded-full flex items-center justify-center">
                <TrendingUp className="w-7 h-7 text-green-700" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-purple-600 font-medium">Tugas Dinilai</p>
                <p className="text-3xl font-bold text-purple-900 mt-2">{totalGraded}</p>
              </div>
              <div className="w-14 h-14 bg-purple-200 rounded-full flex items-center justify-center">
                <FileText className="w-7 h-7 text-purple-700" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Progress per Class */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600" />
            Progress per Kelas
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {enrollments.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">Belum ada kelas yang diikuti</p>
            </div>
          ) : (
            <div className="space-y-6">
              {enrollments.map((enrollment) => {
                const course = courses.find(c => c.id === enrollment.course_id);
                
                // Hitung tugas di kelas ini
                const courseAssignments = allAssignments.filter(a => a.course_id === enrollment.course_id && a.status === 'published');
                const totalAssignments = courseAssignments.length;
                
                // Hitung tugas yang sudah dikerjakan
                const completedAssignments = latestSubmissions.filter(s => 
                  courseAssignments.some(a => a.id === s.assignment_id)
                ).length;
                
                // Hitung persentase
                const assignmentPercentage = totalAssignments > 0 
                  ? Math.round((completedAssignments / totalAssignments) * 100)
                  : 0;
                
                return (
                  <div key={enrollment.id} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h4 className="font-semibold text-gray-900">{course?.title}</h4>
                        <p className="text-sm text-gray-500">{course?.subject}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Badge variant="outline" className="text-green-600 border-green-300">
                          <FileText className="w-3 h-3 mr-1" />
                          {completedAssignments}/{totalAssignments} Tugas
                        </Badge>
                        <Badge variant="outline" className="text-blue-600">
                          {assignmentPercentage}%
                        </Badge>
                      </div>
                    </div>
                    <ProgressBar value={assignmentPercentage} className="h-3" />
                    <p className="text-xs text-gray-500 text-right">
                      {completedAssignments} dari {totalAssignments} tugas telah dikerjakan
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Graded Work - Hidden Scores */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2">
            <Award className="w-5 h-5 text-green-600" />
            Riwayat Penilaian Terbaru
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {totalGraded === 0 ? (
            <div className="text-center py-12">
              <Award className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">Belum ada tugas atau kuis yang dinilai</p>
            </div>
          ) : (
            <div className="space-y-3">
              {gradedSubmissions.slice(0, 5).map((submission) => {
                const assignment = allAssignments.find(a => a.id === submission.assignment_id);
                return (
                  <div key={submission.id} className="p-4 border rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <FileText className="w-4 h-4 text-blue-600" />
                          <h4 className="font-semibold text-gray-900">Tugas: {assignment?.title || 'Tugas'}</h4>
                        </div>
                        <p className="text-sm text-gray-600">
                          Dinilai pada {new Date(submission.updated_date).toLocaleDateString('id-ID')}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge className="bg-purple-100 text-purple-700 gap-1">
                          <Lock className="w-3 h-3" />
                          Nilai Tersembunyi
                        </Badge>
                        <p className="text-xs text-gray-500 mt-1">Lihat di Portal Orang Tua</p>
                      </div>
                    </div>
                  </div>
                );
              })}
              {gradedQuizzes.slice(0, 5).map((result) => (
                <div key={result.id} className="p-4 border rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <Award className="w-4 h-4 text-green-600" />
                        <h4 className="font-semibold text-gray-900">Kuis</h4>
                      </div>
                      <p className="text-sm text-gray-600">
                        Selesai pada {new Date(result.completed_at).toLocaleDateString('id-ID')}
                      </p>
                    </div>
                    <div className="text-right">
                      <Badge className="bg-purple-100 text-purple-700 gap-1">
                        <Lock className="w-3 h-3" />
                        Nilai Tersembunyi
                      </Badge>
                      <p className="text-xs text-gray-500 mt-1">Lihat di Portal Orang Tua</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
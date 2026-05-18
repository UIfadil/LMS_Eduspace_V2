import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Award, CheckCircle, Clock, XCircle, Users, ArrowLeft } from "lucide-react";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function QuizDetail() {
  const [user, setUser] = useState(null);
  const [selectedResult, setSelectedResult] = useState(null);
  const [showGradeDialog, setShowGradeDialog] = useState(false);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const queryClient = useQueryClient();

  const urlParams = new URLSearchParams(window.location.search);
  const quizId = urlParams.get("id");

  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    };
    loadUser();
  }, []);

  const { data: quiz, isLoading: quizLoading } = useQuery({
    queryKey: ["quiz", quizId],
    queryFn: async () => {
      const result = await base44.entities.Quiz.filter({ id: quizId });
      return result[0] || null;
    },
    enabled: !!quizId,
  });

  const { data: course } = useQuery({
    queryKey: ["course", quiz?.course_id],
    queryFn: async () => {
      const result = await base44.entities.Course.filter({ id: quiz.course_id });
      return result[0] || null;
    },
    enabled: !!quiz?.course_id,
  });

  const { data: enrollments = [] } = useQuery({
    queryKey: ["course-enrollments", quiz?.course_id],
    queryFn: () => base44.entities.Enrollment.filter({ course_id: quiz.course_id }),
    enabled: !!quiz?.course_id,
  });

  const { data: allResults = [] } = useQuery({
    queryKey: ["quiz-results", quizId],
    queryFn: () => base44.entities.QuizResult.filter({ quiz_id: quizId }),
    enabled: !!quizId,
  });

  const { data: myEnrollment } = useQuery({
    queryKey: ["my-enrollment", quiz?.course_id, user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const result = await base44.entities.Enrollment.filter({
        course_id: quiz.course_id,
        student_id: user.id,
      });
      return result[0] || null;
    },
    enabled: !!quiz?.course_id && !!user?.id,
  });

  const isTeacher = course?.created_by === user?.email || myEnrollment?.role === "co_teacher";

  const updateScoreMutation = useMutation({
    mutationFn: async ({ resultId, newScore, feedback }) => {
      return base44.entities.QuizResult.update(resultId, {
        score: parseFloat(newScore),
        feedback: feedback,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(["quiz-results"]);
      setShowGradeDialog(false);
      setSelectedResult(null);
      setScore("");
      setFeedback("");
      alert("✅ Nilai berhasil diperbarui");
    },
    onError: (error) => {
      alert("❌ Gagal memperbarui nilai: " + error.message);
    },
  });

  const handleGrade = () => {
    if (!score || parseFloat(score) < 0 || parseFloat(score) > selectedResult.max_score) {
      alert(`❌ Nilai harus antara 0 - ${selectedResult.max_score}`);
      return;
    }
    updateScoreMutation.mutate({
      resultId: selectedResult.id,
      newScore: score,
      feedback: feedback,
    });
  };

  const students = enrollments.filter((e) => e.role === "student");
  const completedResults = allResults.filter((r) => r.score !== undefined);
  const completedStudentIds = allResults.map((r) => r.student_id);
  const notCompletedStudents = students.filter(
    (s) => !completedStudentIds.includes(s.student_id)
  );

  if (quizLoading) {
    return (
      <div className="p-6 md:p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="p-6 md:p-8 text-center">
        <p className="text-gray-500">Kuis tidak ditemukan</p>
      </div>
    );
  }

  if (!isTeacher) {
    return (
      <div className="p-6 md:p-8 text-center">
        <p className="text-gray-500">Anda tidak memiliki akses untuk melihat halaman ini</p>
      </div>
    );
  }

  const totalQuestions = quiz.questions?.length || 0;
  const totalPossibleScore = quiz.questions?.reduce((sum, q) => sum + (q.points || 0), 0) || 0;

  return (
    <div className="p-6 md:p-8 space-y-6">
      <Button
        variant="outline"
        onClick={() => window.history.back()}
        className="mb-4"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Kembali
      </Button>

      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-8 text-white">
        <div className="flex items-center gap-3 mb-4">
          <Award className="w-8 h-8" />
          <div>
            <h1 className="text-3xl font-bold">{quiz.title}</h1>
            <p className="text-purple-100">{course?.title}</p>
          </div>
        </div>
        {quiz.description && (
          <p className="text-purple-100 mb-4">{quiz.description}</p>
        )}
        <div className="flex flex-wrap gap-4">
          <Badge className="bg-white/20 backdrop-blur-sm text-white">
            <Clock className="w-3 h-3 mr-1" />
            {quiz.duration} menit
          </Badge>
          <Badge className="bg-white/20 backdrop-blur-sm text-white">
            {totalQuestions} soal
          </Badge>
          <Badge className="bg-white/20 backdrop-blur-sm text-white">
            Total: {totalPossibleScore} poin
          </Badge>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Siswa</p>
                <p className="text-2xl font-bold text-gray-900">{students.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Sudah Mengerjakan</p>
                <p className="text-2xl font-bold text-gray-900">{completedResults.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <XCircle className="w-6 h-6 text-red-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Belum Mengerjakan</p>
                <p className="text-2xl font-bold text-gray-900">{notCompletedStudents.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Completed Results */}
      <div>
        <h2 className="text-xl font-bold mb-4">Sudah Mengerjakan ({completedResults.length})</h2>
        {completedResults.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-gray-500">Belum ada siswa yang mengerjakan kuis ini</p>
          </Card>
        ) : (
          <div className="space-y-3">
            {completedResults.map((result) => (
              <Card key={result.id} className="hover:shadow-md transition-all">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1">
                      <p className="font-semibold text-lg mb-1">{result.student_name}</p>
                      <div className="flex items-center gap-4 flex-wrap text-sm">
                        <Badge
                          className={
                            (result.score / result.max_score) * 100 >= 75
                              ? "bg-green-100 text-green-700"
                              : (result.score / result.max_score) * 100 >= 50
                              ? "bg-yellow-100 text-yellow-700"
                              : "bg-red-100 text-red-700"
                          }
                        >
                          Nilai: {result.score} / {result.max_score}
                        </Badge>
                        <span className="text-gray-500">
                          Dikerjakan: {format(new Date(result.completed_at), "d MMM yyyy, HH:mm", { locale: id })}
                        </span>
                      </div>
                      {result.feedback && (
                        <p className="text-sm text-gray-600 mt-2">
                          <strong>Feedback:</strong> {result.feedback}
                        </p>
                      )}
                    </div>
                    <Button
                      onClick={() => {
                        setSelectedResult(result);
                        setScore(result.score.toString());
                        setFeedback(result.feedback || "");
                        setShowGradeDialog(true);
                      }}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      Edit Nilai
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Not Completed Students */}
      <div>
        <h2 className="text-xl font-bold mb-4">Belum Mengerjakan ({notCompletedStudents.length})</h2>
        {notCompletedStudents.length === 0 ? (
          <Card className="p-8 text-center">
            <CheckCircle className="w-16 h-16 mx-auto text-green-500 mb-4" />
            <p className="text-gray-500">Semua siswa sudah mengerjakan kuis ini!</p>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {notCompletedStudents.map((student) => (
              <Card key={student.id}>
                <CardContent className="p-4">
                  <p className="font-medium">{student.student_name}</p>
                  <Badge variant="outline" className="mt-2 text-orange-600 border-orange-300">
                    Belum Dikerjakan
                  </Badge>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Grade Dialog */}
      <Dialog open={showGradeDialog} onOpenChange={setShowGradeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Nilai - {selectedResult?.student_name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Nilai (0 - {selectedResult?.max_score})</Label>
              <Input
                type="number"
                value={score}
                onChange={(e) => setScore(e.target.value)}
                placeholder="Masukkan nilai"
                min="0"
                max={selectedResult?.max_score}
              />
            </div>
            <div className="space-y-2">
              <Label>Feedback (opsional)</Label>
              <Textarea
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="Berikan feedback..."
                rows={4}
              />
            </div>
            <Button onClick={handleGrade} disabled={!score} className="w-full">
              Simpan Nilai
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
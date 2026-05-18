import React, { useState, useEffect, useMemo } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
  CheckCircle2, 
  XCircle, 
  Award, 
  Clock,
  FileText,
  Users,
  ArrowLeft,
  Eye,
  Lock,
  Loader2
} from "lucide-react";
import { format } from "date-fns";
import { motion } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function AssignmentDetail() {
  const [user, setUser] = useState(null);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const [isGrading, setIsGrading] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const urlParams = new URLSearchParams(window.location.search);
  const assignmentId = urlParams.get('id');

  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    };
    loadUser();
  }, []);

  const { data: assignment } = useQuery({
    queryKey: ['assignment', assignmentId],
    queryFn: async () => {
      const assignments = await base44.entities.Assignment.list();
      return assignments.find(a => a.id === assignmentId);
    },
    enabled: !!assignmentId,
  });

  const { data: course } = useQuery({
    queryKey: ['course-detail', assignment?.course_id],
    queryFn: async () => {
      const courses = await base44.entities.Course.list();
      return courses.find(c => c.id === assignment.course_id);
    },
    enabled: !!assignment,
  });

  const { data: enrollments = [] } = useQuery({
    queryKey: ['course-enrollments', assignment?.course_id],
    queryFn: async () => {
      const allEnrollments = await base44.entities.Enrollment.list();
      return allEnrollments.filter(e => e.course_id === assignment.course_id);
    },
    enabled: !!assignment,
  });

  const { data: allSubmissions = [] } = useQuery({
    queryKey: ['assignment-submissions', assignmentId],
    queryFn: async () => {
      const submissions = await base44.entities.Submission.list();
      return submissions.filter(s => s.assignment_id === assignmentId);
    },
    enabled: !!assignmentId,
  });

  // IMPORTANT: All hooks must be called before any conditional returns
  // Calculate all derived state here
  const myEnrollment = useMemo(() => enrollments.find(e => e.student_id === user?.id), [enrollments, user?.id]);
  const isTeacher = useMemo(() => course?.teacher_id === user?.id, [course?.teacher_id, user?.id]);
  const isCoTeacher = useMemo(() => myEnrollment?.role === 'co_teacher', [myEnrollment?.role]);
  const isParent = useMemo(() => myEnrollment?.role === 'parent', [myEnrollment?.role]);
  const canManage = useMemo(() => isTeacher || isCoTeacher, [isTeacher, isCoTeacher]);
  const canViewAsParent = useMemo(() => isParent, [isParent]);
  const hasAccess = useMemo(() => canManage || canViewAsParent, [canManage, canViewAsParent]);
  const canGrade = useMemo(() => canManage && !isParent, [canManage, isParent]);

  const visibleSubmissions = useMemo(() => {
    if (isParent && myEnrollment?.parent_of_student_id) {
      return allSubmissions.filter(s => s.student_id === myEnrollment.parent_of_student_id);
    }
    return allSubmissions;
  }, [isParent, myEnrollment?.parent_of_student_id, allSubmissions]);

  const visibleEnrollments = useMemo(() => {
    if (isParent && myEnrollment?.parent_of_student_id) {
      return enrollments.filter(e => e.student_id === myEnrollment.parent_of_student_id);
    }
    return enrollments.filter(e => e.role === 'student');
  }, [isParent, myEnrollment?.parent_of_student_id, enrollments]);

  const latestSubmissionByStudent = useMemo(() => {
    const map = new Map();
    for (const s of visibleSubmissions) {
      const sid = s.student_id;
      if (!sid) continue;
      const prev = map.get(sid);
      const prevTime = prev ? new Date(prev.submitted_at || prev.created_date).getTime() : 0;
      const thisTime = new Date(s.submitted_at || s.created_date).getTime();
      if (!prev || thisTime >= prevTime) map.set(sid, s);
    }
    return map;
  }, [visibleSubmissions]);

  const submittedStudentIdsSet = useMemo(() => {
    const set = new Set();
    for (const [studentId] of latestSubmissionByStudent.entries()) {
      set.add(studentId);
    }
    return set;
  }, [latestSubmissionByStudent]);

  const uniqueSubmittedCount = useMemo(() => submittedStudentIdsSet.size, [submittedStudentIdsSet]);

  const gradedStudentIdsSet = useMemo(() => {
    const set = new Set();
    for (const [studentId, sub] of latestSubmissionByStudent.entries()) {
      if (sub.status === 'sudah_dinilai') set.add(studentId);
    }
    return set;
  }, [latestSubmissionByStudent]);

  const uniqueGradedCount = useMemo(() => gradedStudentIdsSet.size, [gradedStudentIdsSet]);

  const studentsSubmitted = useMemo(() => {
    return visibleEnrollments.filter(e => submittedStudentIdsSet.has(e.student_id));
  }, [visibleEnrollments, submittedStudentIdsSet]);

  const studentsNotSubmitted = useMemo(() => {
    return visibleEnrollments.filter(e => !submittedStudentIdsSet.has(e.student_id));
  }, [visibleEnrollments, submittedStudentIdsSet]);

  const gradedSubmissions = useMemo(() => {
    const arr = [];
    for (const [studentId, sub] of latestSubmissionByStudent.entries()) {
      if (sub.status === 'sudah_dinilai') arr.push(sub);
    }
    return arr;
  }, [latestSubmissionByStudent]);

  const handleSubmitGrade = async () => {
    if (!score || parseFloat(score) < 0) {
      alert("Mohon masukkan nilai yang valid");
      return;
    }

    const numScore = parseFloat(score);
    if (numScore > assignment.max_score) {
      alert(`Nilai tidak boleh lebih dari ${assignment.max_score}`);
      return;
    }

    setIsGrading(true);

    try {
      console.log("Starting grading process...");
      console.log("Submission ID:", selectedSubmission.id);
      console.log("Score:", numScore);
      console.log("Feedback:", feedback);
      console.log("Teacher email:", user.email);

      // Step 1: Update submission dengan graded_by
      console.log("Updating submission...");
      await base44.entities.Submission.update(selectedSubmission.id, {
        score: numScore,
        feedback: feedback || "",
        status: 'sudah_dinilai',
        graded_at: new Date().toISOString(),
        graded_by: user.email
      });
      console.log("Submission updated successfully");

      // Step 2: Create notification
      console.log("Creating notification...");
      await base44.entities.Notification.create({
        user_id: selectedSubmission.student_id,
        title: "Tugas Telah Dinilai",
        message: `Tugas "${assignment?.title}" telah dinilai oleh guru`,
        type: "grade",
        related_id: assignmentId,
        link: createPageUrl("Assignments"),
        is_read: false
      });
      console.log("Notification created successfully");

      // Step 3: Invalidate queries
      await queryClient.invalidateQueries(['assignment-submissions']);
      await queryClient.invalidateQueries(['notifications']);
      await queryClient.invalidateQueries(['all-submissions']);
      await queryClient.invalidateQueries(['my-submissions']);
      await queryClient.refetchQueries(['assignment-submissions']);

      // Step 4: Reset form
      setSelectedSubmission(null);
      setScore("");
      setFeedback("");
      
      alert("✅ Nilai berhasil diberikan!");

    } catch (error) {
      console.error("Grading error:", error);
      console.error("Error details:", {
        message: error.message,
        stack: error.stack
      });
      alert("❌ Gagal memberikan nilai: " + (error.message || "Unknown error"));
    } finally {
      setIsGrading(false);
    }
  };

  const handleGrade = (submission) => {
    setSelectedSubmission(submission);
    setScore(submission.score?.toString() || "");
    setFeedback(submission.feedback || "");
  };

  // NOW we can do conditional returns after all hooks are called
  if (!assignment || !course) {
    return (
      <div className="p-6 md:p-8">
        <p className="text-center text-gray-500">Memuat...</p>
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="p-6 md:p-8">
        <Card className="p-12 text-center">
          <XCircle className="w-16 h-16 mx-auto text-red-300 mb-4" />
          <p className="text-gray-500">Anda tidak memiliki akses untuk melihat halaman ini</p>
          <Button onClick={() => navigate(createPageUrl("Dashboard"))} className="mt-4">
            Kembali
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 space-y-8">
      {/* Back Button */}
      <Button
        variant="outline"
        onClick={() => navigate(isParent ? createPageUrl("ParentDashboard") : createPageUrl("ManageCourses"))}
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Kembali
      </Button>

      {/* Parent Access Badge */}
      {isParent && (
        <Card className="bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Eye className="w-5 h-5 text-purple-600" />
              <div>
                <p className="font-semibold text-purple-900">Mode Orang Tua - Hanya Melihat</p>
                <p className="text-sm text-purple-700">Anda dapat melihat data anak Anda, tetapi tidak dapat memberikan nilai</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Assignment Header */}
      <div className="bg-gradient-to-r from-blue-600 to-green-600 rounded-2xl p-8 text-white">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <Badge className="bg-white/20 backdrop-blur-sm text-white mb-3">
              {course.subject}
            </Badge>
            <h1 className="text-3xl font-bold mb-2">{assignment.title}</h1>
            <p className="text-blue-100 mb-4">{assignment.description}</p>
            <div className="flex items-center gap-4 text-sm">
              <span>Batas: {format(new Date(assignment.due_date), "d MMM yyyy, HH:mm")}</span>
              <span>•</span>
              <span>Nilai Maksimal: {assignment.max_score}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid md:grid-cols-4 gap-6">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">
                  {isParent ? "Anak Anda" : "Total Siswa"}
                </p>
                <p className="text-3xl font-bold text-blue-900 mt-2">{visibleEnrollments.length}</p>
              </div>
              <div className="w-14 h-14 bg-blue-200 rounded-full flex items-center justify-center">
                <Users className="w-7 h-7 text-blue-700" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-600 font-medium">Sudah Mengumpulkan</p>
                <p className="text-3xl font-bold text-green-900 mt-2">{uniqueSubmittedCount}</p>
              </div>
              <div className="w-14 h-14 bg-green-200 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7 text-green-700" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-red-600 font-medium">Belum Mengumpulkan</p>
                <p className="text-3xl font-bold text-red-900 mt-2">{studentsNotSubmitted.length}</p>
              </div>
              <div className="w-14 h-14 bg-red-200 rounded-full flex items-center justify-center">
                <XCircle className="w-7 h-7 text-red-700" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-purple-600 font-medium">Sudah Dinilai</p>
                <p className="text-3xl font-bold text-purple-900 mt-2">{uniqueGradedCount}</p>
              </div>
              <div className="w-14 h-14 bg-purple-200 rounded-full flex items-center justify-center">
                <Award className="w-7 h-7 text-purple-700" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Students Who Submitted */}
      <Card>
        <CardHeader className="border-b bg-gradient-to-r from-green-50 to-green-100">
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-green-600" />
            {isParent ? "Anak yang Sudah Mengumpulkan" : "Siswa yang Sudah Mengumpulkan"} ({studentsSubmitted.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {studentsSubmitted.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">Belum ada yang mengumpulkan tugas</p>
            </div>
          ) : (
            <div className="space-y-3">
              {studentsSubmitted.map((enrollment, index) => {
                const submission = latestSubmissionByStudent.get(enrollment.student_id);
                const isGraded = submission?.status === 'sudah_dinilai';
                
                return (
                  <motion.div
                    key={enrollment.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                  >
                    <Card className="hover:shadow-md transition-all">
                      <CardContent className="p-5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4 flex-1">
                            <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-teal-500 rounded-full flex items-center justify-center text-white font-bold text-lg">
                              {enrollment.student_name?.charAt(0) || 'S'}
                            </div>
                            <div className="flex-1">
                              <h4 className="font-semibold text-lg">{enrollment.student_name}</h4>
                              <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                                <span className="flex items-center gap-1">
                                  <Clock className="w-4 h-4" />
                                  {submission && format(new Date(submission.submitted_at), "d MMM yyyy, HH:mm")}
                                </span>
                                {isGraded && (
                                  <Badge className="bg-green-100 text-green-700 gap-1">
                                    <Eye className="w-3 h-3" />
                                    Nilai: {submission.score}/{assignment.max_score}
                                  </Badge>
                                )}
                              </div>
                              {submission?.content && (
                                <p className="text-sm text-gray-600 mt-2 line-clamp-2">{submission.content}</p>
                              )}
                              {isGraded && submission?.feedback && (
                                <div className="mt-2 p-2 bg-green-50 rounded border border-green-200">
                                  <p className="text-xs font-semibold text-green-700">Feedback Guru:</p>
                                  <p className="text-xs text-green-600 mt-1">{submission.feedback}</p>
                                </div>
                              )}
                            </div>
                          </div>
                          {canGrade && (
                            <Button
                              onClick={() => handleGrade(submission)}
                              className={isGraded ? "bg-gray-600 hover:bg-gray-700" : "bg-blue-600 hover:bg-blue-700"}
                              disabled={isGrading}
                            >
                              <Award className="w-4 h-4 mr-2" />
                              {isGraded ? "Edit Nilai" : "Beri Nilai"}
                            </Button>
                          )}
                          {isParent && (
                            <Badge variant="outline" className="text-purple-600 border-purple-300">
                              <Lock className="w-3 h-3 mr-1" />
                              Hanya Lihat
                            </Badge>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Students Who Haven't Submitted */}
      <Card>
        <CardHeader className="border-b bg-gradient-to-r from-red-50 to-red-100">
          <CardTitle className="flex items-center gap-2">
            <XCircle className="w-5 h-5 text-red-600" />
            {isParent ? "Anak yang Belum Mengumpulkan" : "Siswa yang Belum Mengumpulkan"} ({studentsNotSubmitted.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {studentsNotSubmitted.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle2 className="w-16 h-16 mx-auto text-green-300 mb-4" />
              <p className="text-green-600 font-medium">
                {isParent ? "Anak Anda sudah mengumpulkan tugas! 🎉" : "Semua siswa sudah mengumpulkan tugas! 🎉"}
              </p>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {studentsNotSubmitted.map((enrollment) => (
                <Badge
                  key={enrollment.id}
                  variant="outline"
                  className="text-red-600 border-red-300 px-4 py-2 text-sm"
                >
                  {enrollment.student_name}
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Grading Dialog - Only for teachers */}
      {canGrade && (
        <Dialog open={!!selectedSubmission} onOpenChange={() => setSelectedSubmission(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Beri Nilai Tugas</DialogTitle>
            </DialogHeader>
            {selectedSubmission && (
              <div className="space-y-4 py-4">
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <p className="text-sm text-blue-600 mb-1">Siswa</p>
                  <p className="font-semibold text-blue-900">{selectedSubmission.student_name}</p>
                </div>

                {selectedSubmission.content && (
                  <div className="space-y-2">
                    <Label>Jawaban Siswa</Label>
                    <div className="p-4 bg-gray-50 rounded-lg border max-h-64 overflow-y-auto">
                      <p className="text-sm whitespace-pre-wrap">{selectedSubmission.content}</p>
                    </div>
                  </div>
                )}

                {selectedSubmission.file_url && (
                  <div className="space-y-2">
                    <Label>File Tugas</Label>
                    <a 
                      href={selectedSubmission.file_url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline text-sm"
                    >
                      📎 Lihat file yang diupload
                    </a>
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Nilai (Maksimal: {assignment.max_score})</Label>
                  <Input
                    type="number"
                    placeholder={`0-${assignment.max_score}`}
                    value={score}
                    onChange={(e) => setScore(e.target.value)}
                    min="0"
                    max={assignment.max_score}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Feedback (Opsional)</Label>
                  <Textarea
                    placeholder="Berikan feedback untuk siswa..."
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    rows={4}
                  />
                </div>

                <Button
                  onClick={handleSubmitGrade}
                  disabled={!score || isGrading}
                  className="w-full"
                >
                  {isGrading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    "Simpan Nilai"
                  )}
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
  Award, 
  FileText, 
  CheckCircle2, 
  Clock, 
  Filter 
} from "lucide-react";
import { format } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function GradeAssignments() {
  const [user, setUser] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState("all");
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const queryClient = useQueryClient();

  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    };
    loadUser();
  }, []);

  const { data: myCourses = [] } = useQuery({
    queryKey: ['my-courses', user?.id],
    queryFn: () => base44.entities.Course.filter({ teacher_id: user.id }),
    enabled: !!user,
  });

  const { data: allAssignments = [] } = useQuery({
    queryKey: ['all-assignments'],
    queryFn: () => base44.entities.Assignment.list(),
    enabled: !!user,
  });

  const { data: allSubmissions = [] } = useQuery({
    queryKey: ['all-submissions'],
    queryFn: () => base44.entities.Submission.list(),
    enabled: !!user,
  });

  const gradeMutation = useMutation({
    mutationFn: async ({ submissionId, score, feedback }) => {
      await base44.entities.Submission.update(submissionId, {
        score: parseFloat(score),
        feedback,
        status: 'sudah_dinilai',
        graded_at: new Date().toISOString(),
        graded_by: user.email
      });

      const submission = allSubmissions.find(s => s.id === submissionId);
      if (submission) {
        await base44.entities.Notification.create({
          user_id: submission.student_id,
          title: "Tugas Telah Dinilai",
          message: `Tugas Anda telah dinilai dengan skor ${score}`,
          type: "grade",
          related_id: submission.assignment_id,
          link: `/assignments`,
          is_read: false
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['all-submissions']);
      queryClient.invalidateQueries(['notifications']);
      setSelectedSubmission(null);
      setScore("");
      setFeedback("");
      alert("✅ Nilai berhasil diberikan!");
    },
  });

  const myCourseIds = myCourses.map(c => c.id);
  const myAssignments = allAssignments.filter(a => myCourseIds.includes(a.course_id));
  const myAssignmentIds = myAssignments.map(a => a.id);
  const submissions = allSubmissions.filter(s => myAssignmentIds.includes(s.assignment_id));

  const filteredSubmissions = selectedCourse === "all" 
    ? submissions 
    : submissions.filter(s => {
        const assignment = allAssignments.find(a => a.id === s.assignment_id);
        return assignment?.course_id === selectedCourse;
      });

  // Get latest submission per student per assignment to avoid counting duplicates
  const latestSubmissionMap = new Map();
  filteredSubmissions.forEach(s => {
    const key = `${s.student_id}_${s.assignment_id}`;
    const existing = latestSubmissionMap.get(key);
    if (!existing || new Date(s.submitted_at) > new Date(existing.submitted_at)) {
      latestSubmissionMap.set(key, s);
    }
  });
  const latestSubmissions = Array.from(latestSubmissionMap.values());

  const ungradedCount = latestSubmissions.filter(s => s.status !== 'sudah_dinilai').length;
  const gradedCount = latestSubmissions.filter(s => s.status === 'sudah_dinilai').length;

  const handleGrade = (submission) => {
    setSelectedSubmission(submission);
    setScore(submission.score?.toString() || "");
    setFeedback(submission.feedback || "");
  };

  const handleSubmitGrade = () => {
    if (!score || parseFloat(score) < 0) {
      alert("Mohon masukkan nilai yang valid");
      return;
    }

    gradeMutation.mutate({
      submissionId: selectedSubmission.id,
      score,
      feedback
    });
  };

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Penilaian Tugas</h1>
          <p className="text-gray-500 mt-1">Beri nilai dan feedback untuk tugas siswa</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-orange-600 font-medium">Belum Dinilai</p>
                <p className="text-3xl font-bold text-orange-900 mt-2">{ungradedCount}</p>
              </div>
              <div className="w-14 h-14 bg-orange-200 rounded-full flex items-center justify-center">
                <Clock className="w-7 h-7 text-orange-700" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-600 font-medium">Sudah Dinilai</p>
                <p className="text-3xl font-bold text-green-900 mt-2">{gradedCount}</p>
              </div>
              <div className="w-14 h-14 bg-green-200 rounded-full flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7 text-green-700" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">Total Submission</p>
                <p className="text-3xl font-bold text-blue-900 mt-2">{latestSubmissions.length}</p>
              </div>
              <div className="w-14 h-14 bg-blue-200 rounded-full flex items-center justify-center">
                <FileText className="w-7 h-7 text-blue-700" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-4">
            <Filter className="w-5 h-5 text-gray-500" />
            <Select value={selectedCourse} onValueChange={setSelectedCourse}>
              <SelectTrigger className="w-64">
                <SelectValue placeholder="Filter by Course" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua Kelas</SelectItem>
                {myCourses.map(course => (
                  <SelectItem key={course.id} value={course.id}>
                    {course.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Submissions List */}
      <div className="space-y-4">
        {latestSubmissions.length === 0 ? (
          <Card className="p-12 text-center">
            <FileText className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-500">Belum ada tugas yang dikumpulkan</p>
          </Card>
        ) : (
          latestSubmissions.map(submission => {
            const assignment = allAssignments.find(a => a.id === submission.assignment_id);
            const course = myCourses.find(c => c.id === assignment?.course_id);
            const isGraded = submission.status === 'sudah_dinilai';
            const isLate = submission.status === 'dikumpulkan_terlambat';
            
            return (
              <Card key={submission.id} className="hover:shadow-lg transition-all">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline">{course?.title}</Badge>
                        {isGraded ? (
                          <Badge className="bg-green-100 text-green-700">Sudah Dinilai</Badge>
                        ) : isLate ? (
                          <Badge className="bg-red-100 text-red-700">Dikumpulkan Terlambat</Badge>
                        ) : (
                          <Badge className="bg-orange-100 text-orange-700">Belum Dinilai</Badge>
                        )}
                      </div>
                      <h3 className="font-semibold text-lg mb-1">{assignment?.title}</h3>
                      <p className="text-sm text-gray-600 mb-2">
                        Siswa: <span className="font-medium">{submission.student_name}</span>
                      </p>
                      <div className="flex items-center gap-4 text-sm">
                        {isGraded && (
                          <span className="text-gray-500">
                            Nilai: <span className="font-bold text-green-600">{submission.score}</span>
                          </span>
                        )}
                        <span className="text-gray-500">
                          Dikumpulkan: {format(new Date(submission.submitted_at), "d MMM yyyy, HH:mm")}
                        </span>
                      </div>
                      {submission.content && (
                        <p className="text-sm text-gray-700 mt-3 p-3 bg-gray-50 rounded-lg line-clamp-3">
                          {submission.content}
                        </p>
                      )}
                      {isGraded && submission.feedback && (
                        <div className="mt-3 p-3 bg-green-50 rounded-lg border border-green-200">
                          <p className="text-xs text-green-600 font-medium mb-1">Feedback:</p>
                          <p className="text-sm text-green-800">{submission.feedback}</p>
                        </div>
                      )}
                    </div>
                    <Button 
                      onClick={() => handleGrade(submission)} 
                      className={isGraded ? "bg-gray-600 hover:bg-gray-700" : "bg-blue-600 hover:bg-blue-700"}
                    >
                      <Award className="w-4 h-4 mr-2" />
                      {isGraded ? "Edit Nilai" : "Beri Nilai"}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {/* Grading Dialog */}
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
                <Label>Nilai</Label>
                <Input
                  type="number"
                  placeholder="0-100"
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                  min="0"
                  max="100"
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
                disabled={!score || gradeMutation.isPending}
                className="w-full"
              >
                {gradeMutation.isPending ? "Menyimpan..." : "Simpan Nilai"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, Clock, CheckCircle, AlertCircle, Calendar, BookOpen, Award, Eye, EyeOff } from "lucide-react";
import { format, isPast } from "date-fns";
import { motion } from "framer-motion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function Assignments() {
  const [user, setUser] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all");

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

  const { data: assignments = [] } = useQuery({
    queryKey: ['assignments'],
    queryFn: () => base44.entities.Assignment.list(),
    enabled: !!user,
  });

  const { data: submissions = [] } = useQuery({
    queryKey: ['my-submissions', user?.id],
    queryFn: () => base44.entities.Submission.filter({ student_id: user.id }),
    enabled: !!user,
  });

  const enrolledCourseIds = enrollments.map(e => e.course_id);
  const myAssignments = assignments.filter(a => enrolledCourseIds.includes(a.course_id));

  const assignmentsWithStatus = myAssignments.map(assignment => {
    const course = courses.find(c => c.id === assignment.course_id);
    const assignmentSubmissions = submissions.filter(s => s.assignment_id === assignment.id);
    const submission = assignmentSubmissions.sort((a, b) => 
      new Date(b.submitted_at) - new Date(a.submitted_at)
    )[0];
    const isOverdue = isPast(new Date(assignment.due_date)) && !submission;
    
    let status = 'pending';
    if (submission) {
      if (submission.status === 'sudah_dinilai') {
        status = 'graded';
      } else if (submission.status === 'dikumpulkan_terlambat') {
        status = 'submitted_late';
      } else {
        status = 'submitted';
      }
    } else if (isOverdue) {
      status = 'overdue';
    }

    return {
      ...assignment,
      course,
      submission,
      status
    };
  });

  const filteredAssignments = filterStatus === 'all' 
    ? assignmentsWithStatus 
    : assignmentsWithStatus.filter(a => a.status === filterStatus);

  const statusCounts = {
    all: assignmentsWithStatus.length,
    pending: assignmentsWithStatus.filter(a => a.status === 'pending').length,
    overdue: assignmentsWithStatus.filter(a => a.status === 'overdue').length,
    submitted: assignmentsWithStatus.filter(a => a.status === 'submitted' || a.status === 'submitted_late').length,
    graded: assignmentsWithStatus.filter(a => a.status === 'graded').length,
  };

  const getStatusBadge = (status, score, maxScore) => {
    switch (status) {
      case 'pending':
        return (
          <Badge className="bg-blue-100 text-blue-700 gap-1">
            <Clock className="w-3 h-3" />
            Belum Dikerjakan
          </Badge>
        );
      case 'overdue':
        return (
          <Badge className="bg-red-100 text-red-700 gap-1">
            <AlertCircle className="w-3 h-3" />
            Terlambat
          </Badge>
        );
      case 'submitted':
        return (
          <Badge className="bg-yellow-100 text-yellow-700 gap-1">
            <CheckCircle className="w-3 h-3" />
            Menunggu Penilaian
          </Badge>
        );
      case 'submitted_late':
        return (
          <Badge className="bg-orange-100 text-orange-700 gap-1">
            <AlertCircle className="w-3 h-3" />
            Terlambat (Menunggu Penilaian)
          </Badge>
        );
      case 'graded':
        return (
          <Badge className="bg-green-100 text-green-700 gap-1 group relative">
            <Award className="w-3 h-3" />
            Sudah Dinilai
            <EyeOff className="w-3 h-3 ml-1 opacity-50" />
            <span className="absolute -top-8 right-0 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
              Nilai hanya bisa dilihat orang tua
            </span>
          </Badge>
        );
      default:
        return null;
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-5 h-5 text-blue-600" />;
      case 'overdue':
        return <AlertCircle className="w-5 h-5 text-red-600" />;
      case 'submitted':
        return <CheckCircle className="w-5 h-5 text-yellow-600" />;
      case 'graded':
        return <Award className="w-5 h-5 text-green-600" />;
      default:
        return <FileText className="w-5 h-5 text-gray-600" />;
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Tugas Saya</h1>
          <p className="text-gray-500 mt-1">Kelola dan kerjakan tugas dari semua kelas</p>
        </div>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua ({statusCounts.all})</SelectItem>
            <SelectItem value="pending">Belum Dikerjakan ({statusCounts.pending})</SelectItem>
            <SelectItem value="overdue">Terlambat ({statusCounts.overdue})</SelectItem>
            <SelectItem value="submitted">Menunggu Penilaian ({statusCounts.submitted})</SelectItem>
            <SelectItem value="graded">Sudah Dinilai ({statusCounts.graded})</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Info Box for Grading Policy */}
      <Card className="bg-gradient-to-r from-purple-50 to-blue-50 border-purple-200">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <EyeOff className="w-5 h-5 text-purple-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-purple-900">Tentang Nilai</p>
              <p className="text-xs text-purple-700 mt-1">
                Nilai tugas hanya dapat dilihat oleh orang tua/wali Anda melalui Portal Orang Tua. Ini bertujuan agar orang tua dapat langsung memantau perkembangan Anda dan memberikan dukungan yang tepat.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {filteredAssignments.length === 0 ? (
        <Card className="p-16 text-center">
          <FileText className="w-20 h-20 mx-auto text-gray-300 mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Tidak Ada Tugas</h3>
          <p className="text-gray-500">
            {filterStatus === 'all' 
              ? 'Belum ada tugas dari kelas yang Anda ikuti'
              : `Tidak ada tugas dengan status "${filterStatus}"`
            }
          </p>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredAssignments.map((assignment, index) => (
            <motion.div
              key={assignment.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
            >
              <Link to={`${createPageUrl("CourseDetail")}?id=${assignment.course_id}`}>
                <Card className="hover:shadow-lg transition-all duration-200 hover:border-blue-300 cursor-pointer">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                        assignment.status === 'overdue' ? 'bg-red-100' :
                        assignment.status === 'graded' ? 'bg-green-100' :
                        assignment.status === 'submitted' ? 'bg-yellow-100' :
                        'bg-blue-100'
                      }`}>
                        {getStatusIcon(assignment.status)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg text-gray-900 mb-1">
                              {assignment.title}
                            </h3>
                            <div className="flex items-center gap-2 flex-wrap">
                              <Badge variant="outline" className="gap-1">
                                <BookOpen className="w-3 h-3" />
                                {assignment.course?.title}
                              </Badge>
                              {getStatusBadge(assignment.status, assignment.submission?.score, assignment.max_score)}
                            </div>
                          </div>
                        </div>
                        
                        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                          {assignment.description}
                        </p>
                        
                        <div className="flex items-center gap-4 text-sm text-gray-500">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-4 h-4" />
                            <span>
                              Batas: {format(new Date(assignment.due_date), "d MMM yyyy, HH:mm")}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Award className="w-4 h-4" />
                            <span>Max: {assignment.max_score} poin</span>
                          </div>
                        </div>

                        {assignment.submission && (
                          <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                            <p className="text-xs font-semibold text-gray-700 mb-1">
                              Status Pengumpulan:
                            </p>
                            <p className="text-xs text-gray-600">
                              Dikumpulkan pada {format(new Date(assignment.submission.submitted_at), "d MMM yyyy, HH:mm")}
                            </p>
                            {assignment.status === 'graded' && (
                              <div className="mt-2 p-2 bg-purple-50 rounded border border-purple-200">
                                <div className="flex items-center gap-2 text-xs text-purple-800">
                                  <EyeOff className="w-3 h-3" />
                                  <span className="font-semibold">Tugas sudah dinilai oleh guru</span>
                                </div>
                                <p className="text-xs text-purple-600 mt-1">
                                  Nilai dan feedback dapat dilihat oleh orang tua Anda melalui Portal Orang Tua
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Bell, 
  CheckCircle, 
  Trash2, 
  FileText, 
  MessageSquare, 
  Award, 
  BookOpen, 
  Megaphone,
  HelpCircle,
  Loader2
} from "lucide-react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// Helper to format relative time
const formatRelativeTime = (dateStr) => {
  if (!dateStr) return "baru saja";
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now - date;
  const diffMinutes = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMinutes < 1) return "baru saja";
  if (diffMinutes < 60) return `${diffMinutes} menit yang lalu`;
  if (diffHours < 24) return `${diffHours} jam yang lalu`;
  return `${diffDays} hari yang lalu`;
};

const typeIcons = {
  assignment: FileText,
  quiz: HelpCircle,
  grade: Award,
  discussion: MessageSquare,
  material: BookOpen,
  announcement: Megaphone,
};

const typeColors = {
  assignment: "from-blue-500 to-blue-600",
  quiz: "from-purple-500 to-purple-600",
  grade: "from-green-500 to-green-600",
  discussion: "from-orange-500 to-orange-600",
  material: "from-teal-500 to-teal-600",
  announcement: "from-pink-500 to-pink-600",
};

export default function Notifications() {
  const [user, setUser] = useState(null);
  const [filterType, setFilterType] = useState("all");
  const [filterRead, setFilterRead] = useState("all");
  const [deletingId, setDeletingId] = useState(null);
  const [acceptingId, setAcceptingId] = useState(null);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    };
    loadUser();
  }, []);

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: async () => {
      const allNotifications = await base44.entities.Notification.list('-created_date');
      return allNotifications.filter(n => n.user_id === user.id);
    },
    enabled: !!user,
  });

  const markAsReadMutation = useMutation({
    mutationFn: (notificationId) => 
      base44.entities.Notification.update(notificationId, { is_read: true }),
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
    },
  });

  const markAllAsReadMutation = useMutation({
    mutationFn: async () => {
      const unreadNotifications = notifications.filter(n => !n.is_read);
      await Promise.all(
        unreadNotifications.map(n => 
          base44.entities.Notification.update(n.id, { is_read: true })
        )
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notifications']);
    },
  });

  const handleDeleteNotification = async (notificationId) => {
    if (!confirm("Hapus notifikasi ini?")) {
      return;
    }

    setDeletingId(notificationId);
    
    try {
      console.log("Deleting notification:", notificationId);
      await base44.entities.Notification.delete(notificationId);
      console.log("Delete successful");
      
      // Force refetch
      await queryClient.invalidateQueries(['notifications']);
      await queryClient.refetchQueries(['notifications']);
    } catch (error) {
      console.error("Delete error:", error);
      alert("❌ Gagal menghapus notifikasi: " + (error.message || "Unknown error"));
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteAllRead = async () => {
    const readNotifications = notifications.filter(n => n.is_read);
    
    if (readNotifications.length === 0) {
      alert("Tidak ada notifikasi yang sudah dibaca");
      return;
    }

    if (!confirm(`Hapus ${readNotifications.length} notifikasi yang sudah dibaca?`)) {
      return;
    }

    setIsDeletingAll(true);

    try {
      console.log("Deleting all read notifications:", readNotifications.length);
      
      for (const notification of readNotifications) {
        await base44.entities.Notification.delete(notification.id);
      }
      
      console.log("All read notifications deleted successfully");
      
      await queryClient.invalidateQueries(['notifications']);
      await queryClient.refetchQueries(['notifications']);
      
      alert(`✅ ${readNotifications.length} notifikasi berhasil dihapus`);
    } catch (error) {
      console.error("Delete all error:", error);
      alert("❌ Gagal menghapus notifikasi: " + (error.message || "Unknown error"));
    } finally {
      setIsDeletingAll(false);
    }
  };

  const handleAcceptInvitation = async (parentStudentId) => {
    setAcceptingId(parentStudentId);
    
    try {
      console.log("Starting accept invitation process...");
      console.log("ParentStudent ID:", parentStudentId);
      console.log("User:", user);
      
      // Step 1: Get ParentStudent
      const allParentStudents = await base44.entities.ParentStudent.list();
      console.log("All ParentStudents:", allParentStudents);
      
      const parentStudent = allParentStudents.find(ps => ps.id === parentStudentId);
      console.log("Found ParentStudent:", parentStudent);
      
      if (!parentStudent) {
        throw new Error("Undangan tidak ditemukan");
      }

      if (parentStudent.status !== 'pending') {
        throw new Error("Undangan sudah diproses sebelumnya");
      }

      if (parentStudent.parent_email !== user.email) {
        throw new Error("Undangan ini bukan untuk email Anda");
      }

      // Step 2: Update ParentStudent
      console.log("Updating ParentStudent status...");
      await base44.entities.ParentStudent.update(parentStudentId, {
        parent_id: user.id,
        parent_name: user.full_name,
        status: "active",
        accepted_at: new Date().toISOString()
      });
      console.log("ParentStudent updated successfully");

      // Step 3: Get child's enrollments
      const allEnrollments = await base44.entities.Enrollment.list();
      console.log("All Enrollments:", allEnrollments.length);
      
      const childEnrollments = allEnrollments.filter(e => 
        e.student_id === parentStudent.student_id && 
        (e.role === 'student' || e.role === 'owner' || !e.role)
      );
      console.log("Child Enrollments:", childEnrollments);

      // Step 4: Check existing parent enrollments
      const existingParentEnrollments = allEnrollments.filter(e => 
        e.student_id === user.id && e.role === 'parent'
      );
      console.log("Existing Parent Enrollments:", existingParentEnrollments);

      // Step 5: Create new enrollments
      const coursesToEnroll = childEnrollments.filter(childEnrollment => 
        !existingParentEnrollments.some(pe => pe.course_id === childEnrollment.course_id)
      );
      console.log("Courses to enroll:", coursesToEnroll);

      for (const childEnrollment of coursesToEnroll) {
        console.log("Creating enrollment for course:", childEnrollment.course_id);
        await base44.entities.Enrollment.create({
          course_id: childEnrollment.course_id,
          student_id: user.id,
          student_name: user.full_name,
          role: "parent",
          parent_of_student_id: parentStudent.student_id,
          joined_at: new Date().toISOString(),
          progress: 0,
          total_assignments: 0,
          completed_assignments: 0,
          average_score: 0
        });
        console.log("Enrollment created for course:", childEnrollment.course_id);
      }

      // Step 6: Update user type
      console.log("Updating user type to parent...");
      await base44.auth.updateMe({
        user_type: "parent"
      });
      console.log("User type updated successfully");

      // Step 7: Invalidate queries
      await queryClient.invalidateQueries(['notifications']);
      await queryClient.invalidateQueries(['parent-students']);
      await queryClient.invalidateQueries(['enrollments']);
      await queryClient.invalidateQueries(['my-enrollments']);
      await queryClient.invalidateQueries(['course-enrollments']);

      alert(`✅ Undangan diterima! Anda sekarang terhubung dengan ${parentStudent.student_name} dan menjadi anggota ${coursesToEnroll.length} kelas.`);
      
      console.log("Redirecting to ParentDashboard...");
      setTimeout(() => {
        window.location.href = createPageUrl("ParentDashboard");
      }, 1000);

    } catch (error) {
      console.error("Accept invitation error:", error);
      console.error("Error details:", {
        message: error.message,
        stack: error.stack,
        error: error
      });
      alert(`❌ ${error.message || "Gagal menerima undangan"}. Silakan coba lagi.`);
    } finally {
      setAcceptingId(null);
    }
  };

  const handleNotificationClick = async (notification) => {
    if (!notification.is_read) {
      await markAsReadMutation.mutateAsync(notification.id);
    }

    if (notification.link) {
      navigate(notification.link);
    }
  };

  const filteredNotifications = notifications.filter(n => {
    const typeMatch = filterType === "all" || n.type === filterType;
    const readMatch = filterRead === "all" || 
                     (filterRead === "unread" && !n.is_read) ||
                     (filterRead === "read" && n.is_read);
    return typeMatch && readMatch;
  });

  const unreadCount = notifications.filter(n => !n.is_read).length;
  const readCount = notifications.filter(n => n.is_read).length;

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Notifikasi</h1>
          <p className="text-gray-500 mt-1">
            {unreadCount} notifikasi belum dibaca
          </p>
        </div>
        <div className="flex gap-2">
          {unreadCount > 0 && (
            <Button
              variant="outline"
              onClick={() => markAllAsReadMutation.mutate()}
              disabled={markAllAsReadMutation.isPending || isDeletingAll}
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Tandai Semua Dibaca
            </Button>
          )}
          {readCount > 0 && (
            <Button
              variant="outline"
              onClick={handleDeleteAllRead}
              disabled={isDeletingAll || markAllAsReadMutation.isPending}
              className="text-red-600 hover:text-red-700"
            >
              {isDeletingAll ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Menghapus...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Hapus Sudah Dibaca
                </>
              )}
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-full md:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Tipe</SelectItem>
            <SelectItem value="assignment">Tugas</SelectItem>
            <SelectItem value="quiz">Kuis</SelectItem>
            <SelectItem value="grade">Nilai</SelectItem>
            <SelectItem value="discussion">Diskusi</SelectItem>
            <SelectItem value="material">Materi</SelectItem>
            <SelectItem value="announcement">Pengumuman</SelectItem>
          </SelectContent>
        </Select>

        <Select value={filterRead} onValueChange={setFilterRead}>
          <SelectTrigger className="w-full md:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Status</SelectItem>
            <SelectItem value="unread">Belum Dibaca</SelectItem>
            <SelectItem value="read">Sudah Dibaca</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filteredNotifications.length === 0 ? (
        <Card className="p-16 text-center">
          <Bell className="w-20 h-20 mx-auto text-gray-300 mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Tidak Ada Notifikasi</h3>
          <p className="text-gray-500">Anda tidak memiliki notifikasi saat ini</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredNotifications.map((notification, index) => {
            const Icon = typeIcons[notification.type] || Bell;
            const colorClass = typeColors[notification.type] || "from-gray-500 to-gray-600";
            const isParentInvitation = notification.type === 'announcement' && 
                                      notification.title.includes('Hubungkan Anak');

            const isDeleting = deletingId === notification.id;
            const isAccepting = acceptingId === notification.related_id;

            return (
              <motion.div
                key={notification.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className={`hover:shadow-md transition-all ${
                  !notification.is_read ? 'border-l-4 border-l-blue-500 bg-blue-50/30' : ''
                }`}>
                  <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${colorClass} flex items-center justify-center flex-shrink-0`}>
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-semibold text-lg">{notification.title}</h3>
                            {!notification.is_read && (
                              <Badge className="bg-blue-500 text-white">Baru</Badge>
                            )}
                            <Badge variant="outline" className="text-xs">
                              {notification.type}
                            </Badge>
                          </div>
                        </div>
                        <p className="text-gray-600 mb-3">{notification.message}</p>
                        <p className="text-sm text-gray-400 mb-3">
                          {formatRelativeTime(notification.created_date)}
                        </p>
                        <div className="flex items-center gap-2 flex-wrap">
                          {isParentInvitation && notification.related_id && (
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                              onClick={() => handleAcceptInvitation(notification.related_id)}
                              disabled={isAccepting || deletingId !== null || isDeletingAll}
                            >
                              {isAccepting ? (
                                <>
                                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                  Memproses...
                                </>
                              ) : (
                                "Terima Undangan"
                              )}
                            </Button>
                          )}
                          {notification.link && !isParentInvitation && (
                            <Button
                              size="sm"
                              onClick={() => handleNotificationClick(notification)}
                            >
                              Lihat Detail
                            </Button>
                          )}
                          {!notification.is_read && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => markAsReadMutation.mutate(notification.id)}
                              disabled={markAsReadMutation.isPending || isDeleting || isAccepting}
                            >
                              <CheckCircle className="w-4 h-4 mr-2" />
                              Tandai Dibaca
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={() => handleDeleteNotification(notification.id)}
                            disabled={isDeleting || acceptingId !== null || isDeletingAll}
                          >
                            {isDeleting ? (
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4 mr-2" />
                            )}
                            Hapus
                          </Button>
                        </div>
                      </div>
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
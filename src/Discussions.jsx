import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { MessageSquare, Plus, ThumbsUp, Send, Search, Edit, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { formatDistanceToNow } from "date-fns";
import { id } from "date-fns/locale";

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
import { motion } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";

export default function Discussions() {
  const [user, setUser] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [courseId, setCourseId] = useState("");
  const [replyContent, setReplyContent] = useState("");
  const [selectedDiscussion, setSelectedDiscussion] = useState(null);
  const [editingDiscussion, setEditingDiscussion] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [showEditDialog, setShowEditDialog] = useState(false);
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

  const { data: courses = [] } = useQuery({
    queryKey: ['courses'],
    queryFn: () => base44.entities.Course.list(),
    enabled: !!user,
  });

  const { data: enrollments = [] } = useQuery({
    queryKey: ['enrollments'],
    queryFn: () => base44.entities.Enrollment.list(),
    enabled: !!user,
  });

  const { data: discussions = [] } = useQuery({
    queryKey: ['all-discussions'],
    queryFn: () => base44.entities.Discussion.list('-created_date'),
    enabled: !!user,
  });

  const createDiscussionMutation = useMutation({
    mutationFn: async (data) => {
      return base44.entities.Discussion.create({
        course_id: data.courseId,
        title: data.title,
        content: data.content,
        author_id: user.id,
        author_name: user.full_name,
        replies: [],
        likes: 0
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['all-discussions']);
      setShowNewDialog(false);
      setTitle("");
      setContent("");
      setCourseId("");
    },
  });

  const addReplyMutation = useMutation({
    mutationFn: async ({ discussionId, reply }) => {
      const discussion = discussions.find(d => d.id === discussionId);
      const updatedReplies = [
        ...(discussion.replies || []),
        {
          author_id: user.id,
          author_name: user.full_name,
          content: reply,
          created_at: new Date().toISOString()
        }
      ];
      return base44.entities.Discussion.update(discussionId, { replies: updatedReplies });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['all-discussions']);
      setReplyContent("");
    },
  });

  const likeMutation = useMutation({
    mutationFn: async (discussionId) => {
      const discussion = discussions.find(d => d.id === discussionId);
      const likedBy = discussion.liked_by || [];
      
      if (likedBy.includes(user.id)) {
        // Unlike - remove user from liked_by
        return base44.entities.Discussion.update(discussionId, {
          likes: Math.max(0, (discussion.likes || 0) - 1),
          liked_by: likedBy.filter(id => id !== user.id)
        });
      } else {
        // Like - add user to liked_by
        return base44.entities.Discussion.update(discussionId, {
          likes: (discussion.likes || 0) + 1,
          liked_by: [...likedBy, user.id]
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['all-discussions']);
    },
  });

  const deleteDiscussionMutation = useMutation({
    mutationFn: (discussionId) => base44.entities.Discussion.delete(discussionId),
    onSuccess: () => {
      queryClient.invalidateQueries(['all-discussions']);
      alert("✅ Diskusi berhasil dihapus");
    },
  });

  const updateDiscussionMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.Discussion.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['all-discussions']);
      alert("✅ Diskusi berhasil diupdate");
    },
  });

  // Get courses where I'm enrolled or I created
  const myEnrolledCourseIds = enrollments.filter(e => e.student_id === user?.id).map(e => e.course_id);
  const myCreatedCourseIds = courses.filter(c => c.created_by === user?.email).map(c => c.id);
  const accessibleCourseIds = [...new Set([...myEnrolledCourseIds, ...myCreatedCourseIds])];

  const accessibleCourses = courses.filter(c => accessibleCourseIds.includes(c.id));

  const filteredDiscussions = discussions.filter(d => {
    const inMyCourses = accessibleCourseIds.includes(d.course_id);
    const matchesCourse = selectedCourse === "all" || d.course_id === selectedCourse;
    const matchesSearch = d.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         d.content.toLowerCase().includes(searchQuery.toLowerCase());
    
    return inMyCourses && matchesCourse && matchesSearch;
  });

  const handleCreateDiscussion = () => {
    createDiscussionMutation.mutate({ title, content, courseId });
  };

  const handleAddReply = (discussionId) => {
    if (replyContent.trim()) {
      addReplyMutation.mutate({ discussionId, reply: replyContent });
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Forum Diskusi</h1>
          <p className="text-gray-500 mt-1">Berkolaborasi dan berdiskusi dengan siswa lainnya</p>
        </div>
        <Dialog open={showNewDialog} onOpenChange={setShowNewDialog}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-purple-600 to-pink-600">
              <Plus className="w-4 h-4 mr-2" />
              Buat Diskusi
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Buat Diskusi Baru</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Kelas</Label>
                <Select value={courseId} onValueChange={setCourseId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Pilih kelas" />
                  </SelectTrigger>
                  <SelectContent>
                    {accessibleCourses.map(course => (
                      <SelectItem key={course.id} value={course.id}>
                        {course.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Judul Diskusi</Label>
                <Input
                  placeholder="Judul diskusi..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Isi Diskusi</Label>
                <Textarea
                  placeholder="Apa yang ingin Anda diskusikan?"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={6}
                />
              </div>
              <Button
                onClick={handleCreateDiscussion}
                disabled={!title || !content || !courseId}
                className="w-full"
              >
                Posting Diskusi
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Diskusi</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Judul Diskusi</Label>
                <Input
                  placeholder="Judul diskusi..."
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>Isi Diskusi</Label>
                <Textarea
                  placeholder="Apa yang ingin Anda diskusikan?"
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  rows={6}
                />
              </div>
              <Button
                onClick={() => {
                  updateDiscussionMutation.mutate({
                    id: editingDiscussion.id,
                    data: { title: editTitle, content: editContent }
                  });
                  setShowEditDialog(false);
                }}
                disabled={!editTitle || !editContent}
                className="w-full"
              >
                Update Diskusi
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <Input
            placeholder="Cari diskusi..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={selectedCourse} onValueChange={setSelectedCourse}>
          <SelectTrigger className="w-full md:w-64">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Kelas</SelectItem>
            {accessibleCourses.map(course => (
              <SelectItem key={course.id} value={course.id}>
                {course.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filteredDiscussions.length === 0 ? (
        <Card className="p-12 text-center">
          <MessageSquare className="w-16 h-16 mx-auto text-gray-300 mb-4" />
          <p className="text-gray-500">
            {searchQuery ? "Tidak ada diskusi yang sesuai" : "Belum ada diskusi. Jadilah yang pertama!"}
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {filteredDiscussions.map((discussion, index) => {
            const course = courses.find(c => c.id === discussion.course_id);

            return (
              <motion.div
                key={discussion.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="hover:shadow-lg transition-all duration-300">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <Avatar className="w-12 h-12">
                        <AvatarFallback className="bg-gradient-to-br from-purple-500 to-pink-500 text-white font-semibold">
                          {discussion.author_name?.charAt(0) || 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <span className="font-semibold">{discussion.author_name}</span>
                          <span className="text-xs text-gray-400">
                            {formatRelativeTime(discussion.created_date)}
                          </span>
                          <Badge variant="outline" className="text-xs">
                            {course?.title}
                          </Badge>
                        </div>
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg mb-2">{discussion.title}</h3>
                            <p className="text-gray-600 mb-4">{discussion.content}</p>
                          </div>
                          {discussion.author_id === user?.id && (
                            <div className="flex gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setEditingDiscussion(discussion);
                                  setEditTitle(discussion.title);
                                  setEditContent(discussion.content);
                                  setShowEditDialog(true);
                                }}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  if (confirm('Yakin ingin menghapus diskusi ini?')) {
                                    deleteDiscussionMutation.mutate(discussion.id);
                                  }
                                }}
                                className="text-red-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-4 text-sm text-gray-500 mb-4 pb-4 border-b">
                          <button
                            onClick={() => likeMutation.mutate(discussion.id)}
                            className={`flex items-center gap-1 transition-colors ${
                              discussion.liked_by?.includes(user.id) 
                                ? 'text-purple-600' 
                                : 'hover:text-purple-600'
                            }`}
                          >
                            <ThumbsUp className={`w-4 h-4 ${discussion.liked_by?.includes(user.id) ? 'fill-purple-600' : ''}`} />
                            <span>{discussion.likes || 0}</span>
                          </button>
                          <span className="flex items-center gap-1">
                            <MessageSquare className="w-4 h-4" />
                            {discussion.replies?.length || 0} balasan
                          </span>
                        </div>

                        {discussion.replies && discussion.replies.length > 0 && (
                          <div className="space-y-3 mb-4">
                            {discussion.replies.map((reply, rIndex) => (
                              <div key={rIndex} className="flex items-start gap-3 pl-4 border-l-2 border-purple-200">
                                <Avatar className="w-8 h-8">
                                  <AvatarFallback className="bg-gray-300 text-gray-700 text-xs">
                                    {reply.author_name?.charAt(0) || 'U'}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="font-medium text-sm">{reply.author_name}</span>
                                    <span className="text-xs text-gray-400">
                                      {formatRelativeTime(reply.created_at)}
                                    </span>
                                  </div>
                                  <p className="text-sm text-gray-600">{reply.content}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex gap-2">
                          <Input
                            placeholder="Tulis balasan..."
                            value={selectedDiscussion === discussion.id ? replyContent : ""}
                            onChange={(e) => {
                              setSelectedDiscussion(discussion.id);
                              setReplyContent(e.target.value);
                            }}
                            onKeyPress={(e) => {
                              if (e.key === 'Enter' && selectedDiscussion === discussion.id) {
                                handleAddReply(discussion.id);
                              }
                            }}
                          />
                          <Button
                            size="icon"
                            onClick={() => handleAddReply(discussion.id)}
                            disabled={!replyContent.trim() || selectedDiscussion !== discussion.id}
                            className="bg-purple-600 hover:bg-purple-700"
                          >
                            <Send className="w-4 h-4" />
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
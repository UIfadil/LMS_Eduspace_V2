import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User, Mail, Phone, MapPin, Calendar, Building, Camera, Loader2, Save } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";

export default function Profile() {
  const [user, setUser] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [formData, setFormData] = useState({
    username: "",
    profile_picture: "",
    bio: "",
    phone: "",
    address: "",
    date_of_birth: "",
    institution: ""
  });
  const queryClient = useQueryClient();

  useEffect(() => {
    const loadUser = async () => {
      try {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
        setFormData({
          username: currentUser.username || "",
          profile_picture: currentUser.profile_picture || "",
          bio: currentUser.bio || "",
          phone: currentUser.phone || "",
          address: currentUser.address || "",
          date_of_birth: currentUser.date_of_birth || "",
          institution: currentUser.institution || ""
        });
      } catch (error) {
        console.error("Error loading user:", error);
      }
    };
    loadUser();
  }, []);

  const updateProfileMutation = useMutation({
    mutationFn: async (data) => {
      return base44.auth.updateMe(data);
    },
    onSuccess: async () => {
      const updatedUser = await base44.auth.me();
      setUser(updatedUser);
      setIsEditing(false);
    },
  });

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      setFormData({ ...formData, profile_picture: file_url });
      await updateProfileMutation.mutateAsync({ profile_picture: file_url });
    } catch (error) {
      console.error("Error uploading file:", error);
    }
    setIsUploading(false);
  };

  const handleSubmit = () => {
    updateProfileMutation.mutate(formData);
  };

  const handleCancel = () => {
    setFormData({
      username: user.username || "",
      profile_picture: user.profile_picture || "",
      bio: user.bio || "",
      phone: user.phone || "",
      address: user.address || "",
      date_of_birth: user.date_of_birth || "",
      institution: user.institution || ""
    });
    setIsEditing(false);
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-gradient-to-r from-blue-600 to-green-600 rounded-2xl p-8 text-white relative overflow-hidden"
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/10 rounded-full -ml-24 -mb-24" />
        <div className="relative flex items-center gap-6">
          <div className="relative">
            <Avatar className="w-32 h-32 border-4 border-white shadow-xl">
              {user.profile_picture ? (
                <AvatarImage src={user.profile_picture} alt={user.full_name} />
              ) : (
                <AvatarFallback className="bg-white text-blue-600 text-4xl font-bold">
                  {user.full_name?.charAt(0) || 'U'}
                </AvatarFallback>
              )}
            </Avatar>
            <label className="absolute bottom-0 right-0 w-10 h-10 bg-white rounded-full flex items-center justify-center cursor-pointer hover:bg-gray-100 transition-colors shadow-lg">
              {isUploading ? (
                <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
              ) : (
                <Camera className="w-5 h-5 text-blue-600" />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
                disabled={isUploading}
              />
            </label>
          </div>
          <div className="flex-1">
            <h1 className="text-3xl font-bold mb-2">{user.full_name}</h1>
            {user.username && (
              <p className="text-white/90 text-lg mb-1">@{user.username}</p>
            )}
            <p className="text-blue-100 mb-3">{user.email}</p>
            <Badge className="bg-white/20 backdrop-blur-sm text-white">
              {user.role === 'admin' ? 'Pengajar' : 'Siswa'}
            </Badge>
          </div>
          <Button
            variant="outline"
            className="bg-white/20 backdrop-blur-sm text-white border-white hover:bg-white/30"
            onClick={() => isEditing ? handleCancel() : setIsEditing(true)}
          >
            {isEditing ? 'Batal' : 'Edit Profil'}
          </Button>
        </div>
      </motion.div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Info Card */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="text-lg">Informasi Dasar</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3 text-sm">
              <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center">
                <User className="w-5 h-5 text-indigo-600" />
              </div>
              <div className="flex-1">
                <p className="text-gray-500">Username</p>
                {isEditing ? (
                  <Input
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    placeholder="Nama panggilan"
                    className="mt-1"
                  />
                ) : (
                  <p className="font-medium">{user.username || '-'}</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 text-sm">
              <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                <Mail className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-gray-500">Email</p>
                <p className="font-medium">{user.email}</p>
              </div>
            </div>

            {(user.phone || isEditing) && (
              <div className="flex items-center gap-3 text-sm">
                <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                  <Phone className="w-5 h-5 text-green-600" />
                </div>
                <div className="flex-1">
                  <p className="text-gray-500">Telepon</p>
                  {isEditing ? (
                    <Input
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="08xxx"
                      className="mt-1"
                    />
                  ) : (
                    <p className="font-medium">{user.phone || '-'}</p>
                  )}
                </div>
              </div>
            )}

            {(user.date_of_birth || isEditing) && (
              <div className="flex items-center gap-3 text-sm">
                <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-purple-600" />
                </div>
                <div className="flex-1">
                  <p className="text-gray-500">Tanggal Lahir</p>
                  {isEditing ? (
                    <Input
                      type="date"
                      value={formData.date_of_birth}
                      onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                      className="mt-1"
                    />
                  ) : (
                    <p className="font-medium">
                      {user.date_of_birth ? new Date(user.date_of_birth).toLocaleDateString('id-ID') : '-'}
                    </p>
                  )}
                </div>
              </div>
            )}

            {(user.institution || isEditing) && (
              <div className="flex items-center gap-3 text-sm">
                <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
                  <Building className="w-5 h-5 text-orange-600" />
                </div>
                <div className="flex-1">
                  <p className="text-gray-500">Institusi</p>
                  {isEditing ? (
                    <Input
                      value={formData.institution}
                      onChange={(e) => setFormData({ ...formData, institution: e.target.value })}
                      placeholder="Nama sekolah/universitas"
                      className="mt-1"
                    />
                  ) : (
                    <p className="font-medium">{user.institution || '-'}</p>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Bio & Address */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Tentang Saya</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <User className="w-4 h-4" />
                Bio
              </Label>
              {isEditing ? (
                <Textarea
                  value={formData.bio}
                  onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
                  placeholder="Ceritakan tentang diri Anda..."
                  rows={4}
                />
              ) : (
                <p className="text-gray-600 p-4 bg-gray-50 rounded-lg">
                  {user.bio || 'Belum ada bio. Klik "Edit Profil" untuk menambahkan bio Anda.'}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Alamat
              </Label>
              {isEditing ? (
                <Textarea
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="Alamat lengkap Anda..."
                  rows={3}
                />
              ) : (
                <p className="text-gray-600 p-4 bg-gray-50 rounded-lg">
                  {user.address || 'Belum ada alamat'}
                </p>
              )}
            </div>

            {isEditing && (
              <div className="flex gap-3 pt-4">
                <Button
                  onClick={handleSubmit}
                  disabled={updateProfileMutation.isPending}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-green-600"
                >
                  {updateProfileMutation.isPending ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 mr-2" />
                      Simpan Perubahan
                    </>
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={handleCancel}
                  disabled={updateProfileMutation.isPending}
                >
                  Batal
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Additional Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Informasi Akun</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-gray-500 mb-1">Tipe Akun</p>
              <p className="font-medium">{user.role === 'admin' ? 'Pengajar' : 'Siswa'}</p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">Tanggal Bergabung</p>
              <p className="font-medium">
                {new Date(user.created_date).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
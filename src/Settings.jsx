import React, { useState, useEffect } from "react";
import { base44 } from "@/api/base44Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Settings as SettingsIcon, User, Bell, Lock, LogOut, Palette, Globe } from "lucide-react";
import { motion } from "framer-motion";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

export default function Settings() {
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

  const handleLogout = () => {
    if (confirm('Yakin ingin keluar?')) {
      base44.auth.logout();
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Pengaturan</h1>
        <p className="text-gray-500">Kelola preferensi dan pengaturan akun Anda</p>
      </motion.div>

      {/* Account Info */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2">
            <User className="w-5 h-5 text-blue-600" />
            Informasi Akun
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Nama Lengkap</p>
              <p className="font-medium">{user?.full_name}</p>
            </div>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Email</p>
              <p className="font-medium">{user?.email}</p>
            </div>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-500">Bergabung Sejak</p>
              <p className="font-medium">
                {user?.created_date && new Date(user.created_date).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric'
                })}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Notifications Settings */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-purple-600" />
            Notifikasi
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="email-notif">Notifikasi Email</Label>
              <p className="text-sm text-gray-500">Terima notifikasi melalui email</p>
            </div>
            <Switch id="email-notif" defaultChecked />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="tugas-notif">Notifikasi Tugas Baru</Label>
              <p className="text-sm text-gray-500">Beritahu saat ada tugas baru</p>
            </div>
            <Switch id="tugas-notif" defaultChecked />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="nilai-notif">Notifikasi Nilai</Label>
              <p className="text-sm text-gray-500">Beritahu saat tugas dinilai</p>
            </div>
            <Switch id="nilai-notif" defaultChecked />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="diskusi-notif">Notifikasi Diskusi</Label>
              <p className="text-sm text-gray-500">Beritahu saat ada balasan diskusi</p>
            </div>
            <Switch id="diskusi-notif" defaultChecked />
          </div>
        </CardContent>
      </Card>

      {/* Preferences */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2">
            <Palette className="w-5 h-5 text-orange-600" />
            Preferensi
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label>Bahasa</Label>
              <p className="text-sm text-gray-500">Pilih bahasa tampilan</p>
            </div>
            <div className="flex items-center gap-2 px-3 py-2 border rounded-lg">
              <Globe className="w-4 h-4" />
              <span className="text-sm">Bahasa Indonesia</span>
            </div>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="dark-mode">Mode Gelap</Label>
              <p className="text-sm text-gray-500">Gunakan tema gelap</p>
            </div>
            <Switch id="dark-mode" />
          </div>
        </CardContent>
      </Card>

      {/* Security */}
      <Card>
        <CardHeader className="border-b">
          <CardTitle className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-red-600" />
            Keamanan & Privasi
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label>Ubah Password</Label>
              <p className="text-sm text-gray-500">Perbarui password akun Anda</p>
            </div>
            <Button variant="outline" size="sm">
              Ubah
            </Button>
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label>Autentikasi 2 Faktor</Label>
              <p className="text-sm text-gray-500">Tambahkan lapisan keamanan ekstra</p>
            </div>
            <Button variant="outline" size="sm">
              Aktifkan
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Logout */}
      <Card className="border-red-200">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-semibold text-red-900 mb-1">Keluar dari Akun</h3>
              <p className="text-sm text-gray-600">
                Keluar dari akun Anda di perangkat ini
              </p>
            </div>
            <Button
              variant="destructive"
              onClick={handleLogout}
              className="gap-2"
            >
              <LogOut className="w-4 h-4" />
              Keluar
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* App Info */}
      <Card className="bg-gradient-to-r from-blue-50 to-green-50">
        <CardContent className="p-6 text-center">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-green-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <SettingsIcon className="w-8 h-8 text-white" />
          </div>
          <h3 className="font-bold text-lg mb-2">EduSpace</h3>
          <p className="text-sm text-gray-600 mb-4">Platform Pembelajaran Interaktif</p>
          <div className="inline-block px-3 py-1 bg-white rounded-full text-sm text-gray-700 border">
            Versi 1.0.0
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
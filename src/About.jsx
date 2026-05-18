import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { GraduationCap, Target, Users, Award, BookOpen, Lightbulb, Mail, Phone } from "lucide-react";
import { motion } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

export default function About() {
  const [selectedGuru, setSelectedGuru] = useState(null);

  const guruList = [
    { 
      name: "Dr. H. Ahmad Fauzi, M.Pd", 
      role: "Kepala Sekolah", 
      img: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&h=150&fit=crop&crop=face",
      email: "ahmad.fauzi@smktmplus.sch.id",
      phone: "0812-3456-7890",
      bio: "Memiliki pengalaman lebih dari 20 tahun di bidang pendidikan. Meraih gelar Doktor dari Universitas Pendidikan Indonesia dengan spesialisasi Manajemen Pendidikan.",
      pendidikan: ["S3 Manajemen Pendidikan - UPI", "S2 Administrasi Pendidikan - UPI", "S1 Pendidikan - IKIP Bandung"],
      keahlian: ["Manajemen Sekolah", "Kepemimpinan Pendidikan", "Pengembangan Kurikulum"]
    },
    { 
      name: "Ir. Budi Santoso, M.T", 
      role: "Wakil Kepala Sekolah", 
      img: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&h=150&fit=crop&crop=face",
      email: "budi.santoso@smktmplus.sch.id",
      phone: "0813-4567-8901",
      bio: "Berpengalaman dalam bidang teknik dan pendidikan kejuruan. Aktif dalam pengembangan kurikulum SMK berbasis industri.",
      pendidikan: ["S2 Teknik Mesin - ITB", "S1 Teknik Mesin - ITB"],
      keahlian: ["Teknik Mesin", "Manajemen Bengkel", "Kurikulum Vokasi"]
    },
    { 
      name: "Siti Nurhaliza, S.Pd", 
      role: "Guru Matematika", 
      img: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop&crop=face",
      email: "siti.nurhaliza@smktmplus.sch.id",
      phone: "0814-5678-9012",
      bio: "Guru matematika berdedikasi dengan metode pengajaran inovatif. Peraih penghargaan Guru Teladan Kabupaten Cianjur 2023.",
      pendidikan: ["S1 Pendidikan Matematika - UPI"],
      keahlian: ["Matematika Terapan", "Statistika", "Metode Pembelajaran Aktif"]
    },
    { 
      name: "Drs. Hendra Wijaya", 
      role: "Guru Teknik Mesin", 
      img: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&h=150&fit=crop&crop=face",
      email: "hendra.wijaya@smktmplus.sch.id",
      phone: "0815-6789-0123",
      bio: "Praktisi industri selama 15 tahun sebelum menjadi guru. Memiliki sertifikasi asesor kompetensi nasional.",
      pendidikan: ["S1 Teknik Mesin - Universitas Trisakti"],
      keahlian: ["CNC", "CAD/CAM", "Pemesinan Konvensional"]
    },
    { 
      name: "Dewi Lestari, S.Kom", 
      role: "Guru TKJ", 
      img: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop&crop=face",
      email: "dewi.lestari@smktmplus.sch.id",
      phone: "0816-7890-1234",
      bio: "Spesialis jaringan komputer dengan sertifikasi Cisco. Aktif mengikuti perkembangan teknologi terkini.",
      pendidikan: ["S1 Teknik Informatika - STMIK Bandung"],
      keahlian: ["Jaringan Komputer", "Cisco Networking", "Linux Administration"]
    },
    { 
      name: "Muhammad Rizki, S.T", 
      role: "Guru Teknik Elektro", 
      img: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&h=150&fit=crop&crop=face",
      email: "muhammad.rizki@smktmplus.sch.id",
      phone: "0817-8901-2345",
      bio: "Ahli di bidang instalasi listrik dan elektronika. Berpengalaman dalam proyek-proyek instalasi industri.",
      pendidikan: ["S1 Teknik Elektro - Polban"],
      keahlian: ["Instalasi Listrik", "PLC", "Elektronika Industri"]
    },
    { 
      name: "Rina Wulandari, M.Pd", 
      role: "Guru Bahasa Indonesia", 
      img: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&h=150&fit=crop&crop=face",
      email: "rina.wulandari@smktmplus.sch.id",
      phone: "0818-9012-3456",
      bio: "Guru bahasa dengan passion di bidang literasi. Pembina ekstrakulikuler jurnalistik dan penulisan kreatif.",
      pendidikan: ["S2 Pendidikan Bahasa Indonesia - UPI", "S1 Sastra Indonesia - Unpad"],
      keahlian: ["Sastra Indonesia", "Jurnalistik", "Public Speaking"]
    },
    { 
      name: "Agus Prasetyo, S.Pd.I", 
      role: "Guru PAI", 
      img: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=150&h=150&fit=crop&crop=face",
      email: "agus.prasetyo@smktmplus.sch.id",
      phone: "0819-0123-4567",
      bio: "Hafiz Quran dan pembina kegiatan keagamaan sekolah. Aktif dalam organisasi Muhammadiyah.",
      pendidikan: ["S1 Pendidikan Agama Islam - UIN Bandung"],
      keahlian: ["Fiqih", "Tahfidz", "Dakwah"]
    },
  ];

  return (
    <div className="p-6 md:p-8 space-y-8">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center"
      >
        <div className="inline-flex items-center justify-center w-32 h-32 bg-white rounded-full mb-6 shadow">
          <img
            src="https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSeFIcOp1yIjNCFfhIDgz9EElX9oMNOs5drlQ&s"
            alt="Logo SMK Muh Haurwangi Cianjur"
            className="w-28 h-28 object-contain rounded-full"
          />
        </div>
        <h1 className="text-4xl font-bold text-gray-900 mb-4">Learning Management System</h1>
        <p className="text-xl text-gray-600 max-w-3xl mx-auto">
          Solusi Inovatif Tingkatkan Pembelajaran di SMK Muh Haurwangi Cianjur
        </p>
      </motion.div>

      {/* Visi & Misi */}
      <div className="grid md:grid-cols-2 gap-6">
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card className="h-full bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
            <CardContent className="p-8">
              <Target className="w-12 h-12 text-blue-600 mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Visi Kami</h2>
              <p className="text-gray-700 leading-relaxed">
                Menjadi platform pembelajaran digital terdepan yang mendukung transformasi pendidikan 
                di SMK Muh Haurwangi Cianjur menuju pembelajaran yang lebih efektif, 
                efisien, dan menyenangkan.
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card className="h-full bg-gradient-to-br from-green-50 to-green-100 border-green-200">
            <CardContent className="p-8">
              <Lightbulb className="w-12 h-12 text-green-600 mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Misi Kami</h2>
              <ul className="space-y-2 text-gray-700">
                <li className="flex items-start gap-2">
                  <span className="text-green-600 mt-1">✓</span>
                  <span>Menyediakan platform pembelajaran yang mudah diakses dan user-friendly</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 mt-1">✓</span>
                  <span>Memfasilitasi kolaborasi antara guru, siswa, dan orang tua</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-green-600 mt-1">✓</span>
                  <span>Meningkatkan kualitas pembelajaran melalui teknologi digital</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Fitur Utama */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
      >
        <h2 className="text-3xl font-bold text-gray-900 mb-6 text-center">Fitur Utama</h2>
        <div className="grid md:grid-cols-3 gap-6">
          <Card className="hover:shadow-xl transition-all duration-300">
            <CardContent className="p-6 text-center">
              <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <BookOpen className="w-8 h-8 text-blue-600" />
              </div>
              <h3 className="font-bold text-lg mb-2">Manajemen Kelas</h3>
              <p className="text-gray-600 text-sm">
                Kelola kelas, materi, tugas, dan kuis dengan mudah dalam satu platform terintegrasi
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-xl transition-all duration-300">
            <CardContent className="p-6 text-center">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-green-600" />
              </div>
              <h3 className="font-bold text-lg mb-2">Forum Diskusi</h3>
              <p className="text-gray-600 text-sm">
                Diskusi interaktif, tugas kolaboratif, dan komunikasi real-time antara guru dan siswa
              </p>
            </CardContent>
          </Card>

          <Card className="hover:shadow-xl transition-all duration-300">
            <CardContent className="p-6 text-center">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Award className="w-8 h-8 text-purple-600" />
              </div>
              <h3 className="font-bold text-lg mb-2">Monitoring Progress</h3>
              <p className="text-gray-600 text-sm">
                Pantau perkembangan belajar siswa dengan dashboard khusus untuk guru dan orang tua
              </p>
            </CardContent>
          </Card>
        </div>
      </motion.div>

      {/* Foto Sekolah */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
      >
        <h2 className="text-3xl font-bold text-gray-900 mb-6 text-center">Galeri Sekolah</h2>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="rounded-xl overflow-hidden shadow-lg">
            <img 
              src="https://images.unsplash.com/photo-1580582932707-520aed937b7b?w=400&h=300&fit=crop" 
              alt="Gedung Sekolah"
              className="w-full h-48 object-cover hover:scale-105 transition-transform duration-300"
            />
            <p className="text-center py-2 bg-white text-sm font-medium">Gedung Utama</p>
          </div>
          <div className="rounded-xl overflow-hidden shadow-lg">
            <img 
              src="https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=400&h=300&fit=crop" 
              alt="Ruang Kelas"
              className="w-full h-48 object-cover hover:scale-105 transition-transform duration-300"
            />
            <p className="text-center py-2 bg-white text-sm font-medium">Ruang Kelas</p>
          </div>
          <div className="rounded-xl overflow-hidden shadow-lg">
            <img 
              src="https://images.unsplash.com/photo-1581092921461-eab62e97a780?w=400&h=300&fit=crop" 
              alt="Laboratorium"
              className="w-full h-48 object-cover hover:scale-105 transition-transform duration-300"
            />
            <p className="text-center py-2 bg-white text-sm font-medium">Laboratorium</p>
          </div>
        </div>
      </motion.div>

      {/* Daftar Guru */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
      >
        <h2 className="text-3xl font-bold text-gray-900 mb-6 text-center">Tenaga Pengajar</h2>
        <div className="grid md:grid-cols-4 gap-6">
          {guruList.map((guru, index) => (
            <Card 
              key={index} 
              className="hover:shadow-xl transition-all duration-300 text-center cursor-pointer hover:border-blue-300"
              onClick={() => setSelectedGuru(guru)}
            >
              <CardContent className="p-6">
                <img
                  src={guru.img}
                  alt={guru.name}
                  className="w-24 h-24 rounded-full mx-auto mb-4 object-cover border-4 border-blue-100"
                />
                <h4 className="font-semibold text-gray-900">{guru.name}</h4>
                <p className="text-sm text-gray-500">{guru.role}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </motion.div>

      {/* Dialog Detail Guru */}
      <Dialog open={!!selectedGuru} onOpenChange={() => setSelectedGuru(null)}>
        <DialogContent className="max-w-2xl">
          {selectedGuru && (
            <>
              <DialogHeader>
                <DialogTitle>Profil Pengajar</DialogTitle>
              </DialogHeader>
              <div className="space-y-6 py-4">
                <div className="flex flex-col md:flex-row gap-6 items-center md:items-start">
                  <img
                    src={selectedGuru.img}
                    alt={selectedGuru.name}
                    className="w-32 h-32 rounded-full object-cover border-4 border-blue-200 shadow-lg"
                  />
                  <div className="text-center md:text-left flex-1">
                    <h3 className="text-2xl font-bold text-gray-900">{selectedGuru.name}</h3>
                    <Badge className="bg-blue-100 text-blue-700 mt-2">{selectedGuru.role}</Badge>
                    <p className="text-gray-600 mt-4 leading-relaxed">{selectedGuru.bio}</p>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                      <Mail className="w-4 h-4 text-blue-600" /> Kontak
                    </h4>
                    <div className="space-y-2 text-sm text-gray-600">
                      <p className="flex items-center gap-2">
                        <Mail className="w-4 h-4" /> {selectedGuru.email}
                      </p>
                      <p className="flex items-center gap-2">
                        <Phone className="w-4 h-4" /> {selectedGuru.phone}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-green-600" /> Pendidikan
                    </h4>
                    <ul className="space-y-1 text-sm text-gray-600">
                      {selectedGuru.pendidikan.map((edu, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="text-green-500 mt-1">•</span>
                          {edu}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                    <Award className="w-4 h-4 text-purple-600" /> Bidang Keahlian
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedGuru.keahlian.map((skill, i) => (
                      <Badge key={i} variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Tentang SMK */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
      >
        <Card className="bg-gradient-to-br from-gray-50 to-gray-100">
          <CardContent className="p-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-6 text-center">
              Tentang SMK Muh Haurwangi Cianjur
            </h2>
            <div className="space-y-4 text-gray-700 max-w-4xl mx-auto">
              <p className="leading-relaxed">
                <strong>SMK Muh Haurwangi Cianjur</strong> adalah lembaga pendidikan menengah kejuruan 
                yang berkomitmen menghasilkan lulusan berkualitas dengan kompetensi teknik yang mumpuni 
                dan karakter Islami yang kuat.
              </p>
              <p className="leading-relaxed">
                Dengan menggabungkan kurikulum nasional dan nilai-nilai Muhammadiyah, kami mempersiapkan 
                siswa untuk menjadi tenaga profesional yang siap kerja, berakhlak mulia, dan mampu 
                bersaing di era digital.
              </p>
              <div className="grid md:grid-cols-2 gap-6 mt-6">
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-blue-600 rounded-full mt-2"></div>
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-1">Pendidikan Berkualitas</h4>
                    <p className="text-sm text-gray-600">
                      Tenaga pengajar profesional dan fasilitas pembelajaran modern
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-green-600 rounded-full mt-2"></div>
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-1">Karakter Islami</h4>
                    <p className="text-sm text-gray-600">
                      Pembinaan akhlak dan spiritual berbasis nilai-nilai Islam
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-purple-600 rounded-full mt-2"></div>
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-1">Kompetensi Teknik</h4>
                    <p className="text-sm text-gray-600">
                      Program keahlian yang sesuai dengan kebutuhan industri
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-2 h-2 bg-orange-600 rounded-full mt-2"></div>
                  <div>
                    <h4 className="font-semibold text-gray-900 mb-1">Kesiapan Kerja</h4>
                    <p className="text-sm text-gray-600">
                      Kerja sama dengan industri dan program magang berkualitas
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Footer */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
        className="text-center pt-8 border-t"
      >
        <p className="text-gray-500">
          © 2025 EduSpace - SMK Muh Haurwangi Cianjur
        </p>
      </motion.div>
    </div>
  );
}
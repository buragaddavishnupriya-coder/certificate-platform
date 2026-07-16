"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { FileText, Upload, Search, User as UserIcon, Shield, GraduationCap, LayoutDashboard, Plus, X, ExternalLink, Eye, Building2, CheckCircle, XCircle, Clock, UserPlus } from "lucide-react";
import { User, Certificate, DEPARTMENTS } from "@/lib/mock-data";
import { supabase } from "@/lib/supabase";

export default function DashboardPage() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  
  // App State
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  
  // UI State
  const [searchQuery, setSearchQuery] = useState("");
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadTargetId, setUploadTargetId] = useState<string>("");
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // New State for viewing student certificates
  const [viewingStudent, setViewingStudent] = useState<User | null>(null);

  // Admin filter state
  const [adminFilter, setAdminFilter] = useState<"ALL" | "STUDENT" | "TEACHER">("ALL");

  // Registration Modal State
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [newUserRole, setNewUserRole] = useState<"STUDENT" | "TEACHER">("STUDENT");

  useEffect(() => {
    const storedUser = localStorage.getItem("currentUser");
    if (!storedUser) {
      router.push("/login");
      return;
    }
    const user = JSON.parse(storedUser);
    setCurrentUser(user);
    setUploadTargetId(user.id);
    
    fetchData(user);
  }, [router]);

  const fetchData = async (user: User) => {
    setLoadingData(true);
    
    // Fetch users (if admin or teacher)
    if (user.role === 'ADMIN' || user.role === 'TEACHER') {
      const { data: usersData } = await supabase.from('users').select('*');
      if (usersData) setUsers(usersData);
    }

    // Fetch certificates
    const { data: certsData } = await supabase.from('certificates').select('*');
    if (certsData) {
      // Map db fields to match our TS interface
      const mappedCerts = certsData.map((c: any) => ({
        id: c.id,
        ownerId: c.owner_id,
        title: c.title,
        date: c.date,
        issuedBy: c.issued_by,
        fileUrl: c.file_url,
        status: c.status || 'APPROVED'
      }));
      setCertificates(mappedCerts);
    }
    
    setLoadingData(false);
  };

  const handleUpdateStatus = async (certId: string, newStatus: 'APPROVED' | 'REJECTED') => {
    const { error } = await supabase
      .from('certificates')
      .update({ status: newStatus })
      .eq('id', certId);

    if (error) {
      alert("Failed to update certificate status.");
      console.error(error);
      return;
    }

    // Update local state
    setCertificates(prev => 
      prev.map(c => c.id === certId ? { ...c, status: newStatus } : c)
    );
  };

  const handleLogout = () => {
    localStorage.removeItem("currentUser");
    router.push("/login");
  };

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsUploading(true);
    const formData = new FormData(e.currentTarget);
    const file = fileInputRef.current?.files?.[0];
    
    let fileUrl = null;

    if (file) {
      const fileExt = file.name.split('.').pop();
      const fileName = `${uploadTargetId}-${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('certificates')
        .upload(filePath, file);

      if (uploadError) {
        console.error("Upload error:", uploadError);
        alert("Failed to upload the file to Supabase Storage.");
        setIsUploading(false);
        return;
      }

      const { data: publicUrlData } = supabase.storage.from('certificates').getPublicUrl(filePath);
      fileUrl = publicUrlData.publicUrl;
    }
    
    const initialStatus = currentUser!.role === 'STUDENT' ? 'PENDING' : 'APPROVED';

    const newCert = {
      owner_id: uploadTargetId,
      title: formData.get("title") as string,
      issued_by: formData.get("issuedBy") as string,
      date: formData.get("date") as string,
      file_url: fileUrl,
      status: initialStatus
    };
    
    const { data, error } = await supabase.from('certificates').insert([newCert]).select();
    
    if (!error && data) {
      const addedCert: Certificate = {
        id: data[0].id,
        ownerId: data[0].owner_id,
        title: data[0].title,
        date: data[0].date,
        issuedBy: data[0].issued_by,
        fileUrl: data[0].file_url,
        status: data[0].status
      };
      setCertificates([addedCert, ...certificates]);
      setIsUploadModalOpen(false);
    } else {
      console.error(error);
      alert("Error saving certificate details to the database.");
    }
    setIsUploading(false);
  };

  const handleAddUser = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsAddingUser(true);
    const formData = new FormData(e.currentTarget);
    
    const role = currentUser!.role === 'TEACHER' ? 'STUDENT' : newUserRole;
    const branchId = currentUser!.role === 'TEACHER' ? currentUser!.branchId : formData.get("branchId") as string;
    
    const newUser = {
      name: formData.get("name") as string,
      role: role,
      password: formData.get("password") as string,
      branch_id: branchId,
      roll_number: role === 'STUDENT' ? formData.get("rollNumber") as string : null,
      email: role === 'TEACHER' ? formData.get("email") as string : null,
    };

    const { data, error } = await supabase.from('users').insert([newUser]).select();
    
    if (!error && data) {
      const addedUser: User = {
        id: data[0].id,
        name: data[0].name,
        role: data[0].role,
        branchId: data[0].branch_id,
        rollNumber: data[0].roll_number,
        email: data[0].email,
      };
      setUsers([...users, addedUser]);
      setIsAddUserModalOpen(false);
    } else {
      console.error(error);
      alert("Error saving user to database.");
    }
    setIsAddingUser(false);
  };

  if (!currentUser) return null;

  const renderStudentDashboard = () => {
    const myCerts = certificates.filter(c => c.ownerId === currentUser.id);
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900">My Certificates</h2>
          <button 
            onClick={() => { setUploadTargetId(currentUser.id); setIsUploadModalOpen(true); }}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 transition shadow-sm"
          >
            <Upload className="h-4 w-4" /> Upload New
          </button>
        </div>
        {loadingData ? <p className="text-slate-500">Loading certificates...</p> : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {myCerts.map(cert => (
              <CertificateCard key={cert.id} cert={cert} canVerify={false} />
            ))}
            {myCerts.length === 0 && <p className="text-slate-500">No certificates found.</p>}
          </div>
        )}
      </div>
    );
  };

  const renderTeacherDashboard = () => {
    const branchStudents = users.filter(u => u.role === "STUDENT" && u.branchId === currentUser.branchId);
    const filteredStudents = branchStudents.filter(s => 
      s.rollNumber?.toLowerCase().includes(searchQuery.toLowerCase()) || 
      s.name.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const myCerts = certificates.filter(c => c.ownerId === currentUser.id);

    return (
      <div className="space-y-10">
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900">Department Students (Branch {currentUser.branchId})</h2>
            
            <button 
              onClick={() => setIsAddUserModalOpen(true)}
              className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition shadow-sm"
            >
              <UserPlus className="h-4 w-4" /> Register Student
            </button>
          </div>
          
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by Roll Number or Name..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white shadow-sm py-3 pl-10 pr-4 text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {loadingData ? <p className="text-slate-500">Loading data...</p> : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredStudents.map(student => {
                const studentCerts = certificates.filter(c => c.ownerId === student.id);
                const pendingCount = studentCerts.filter(c => c.status === 'PENDING').length;

                return (
                  <UserCard 
                    key={student.id} 
                    user={student} 
                    certsCount={studentCerts.length}
                    pendingCount={pendingCount}
                    onAddCert={() => {
                      setUploadTargetId(student.id);
                      setIsUploadModalOpen(true);
                    }}
                    onViewCerts={() => setViewingStudent(student)}
                  />
                )
              })}
            </div>
          )}
        </div>

        <div className="space-y-6 border-t border-slate-200 pt-10">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900">My Certificates</h2>
            <button 
              onClick={() => { setUploadTargetId(currentUser.id); setIsUploadModalOpen(true); }}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500 shadow-sm transition"
            >
              <Upload className="h-4 w-4" /> Upload New
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {myCerts.map(cert => (
              <CertificateCard key={cert.id} cert={cert} canVerify={false} />
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderAdminDashboard = () => {
    let directoryUsers = users.filter(u => u.role === "STUDENT" || u.role === "TEACHER");
    
    if (adminFilter !== "ALL") {
      directoryUsers = directoryUsers.filter(u => u.role === adminFilter);
    }

    const filteredUsers = directoryUsers.filter(u => 
      u.rollNumber?.toLowerCase().includes(searchQuery.toLowerCase()) || 
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      u.branchId?.includes(searchQuery)
    );

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900">Global Directory</h2>
          <button 
            onClick={() => { setNewUserRole("STUDENT"); setIsAddUserModalOpen(true); }}
            className="flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition shadow-sm"
          >
            <UserPlus className="h-4 w-4" /> Register New User
          </button>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="relative w-full max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search by Name, Roll No, Email, Branch..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white shadow-sm py-3 pl-10 pr-4 text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
          
          <div className="flex rounded-lg border border-slate-200 bg-white p-1 shadow-sm w-full sm:w-auto">
            <button
              onClick={() => setAdminFilter("ALL")}
              className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition ${adminFilter === "ALL" ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}
            >
              All
            </button>
            <button
              onClick={() => setAdminFilter("STUDENT")}
              className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition ${adminFilter === "STUDENT" ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}
            >
              Students
            </button>
            <button
              onClick={() => setAdminFilter("TEACHER")}
              className={`flex-1 rounded-md px-4 py-2 text-sm font-medium transition ${adminFilter === "TEACHER" ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}
            >
              Faculty
            </button>
          </div>
        </div>

        {loadingData ? <p className="text-slate-500">Loading data...</p> : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredUsers.map(user => {
              const userCerts = certificates.filter(c => c.ownerId === user.id);
              const pendingCount = userCerts.filter(c => c.status === 'PENDING').length;
              
              return (
                <UserCard 
                  key={user.id} 
                  user={user} 
                  certsCount={userCerts.length}
                  pendingCount={pendingCount}
                  onAddCert={() => {
                    setUploadTargetId(user.id);
                    setIsUploadModalOpen(true);
                  }}
                  onViewCerts={() => setViewingStudent(user)}
                />
              )
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navbar */}
      <nav className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                <LayoutDashboard className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-slate-900">CertiVault</h1>
                <p className="text-xs text-indigo-600 font-medium">
                  {currentUser.role === 'ADMIN' ? 'Admin Portal' : 
                   currentUser.role === 'TEACHER' ? `Teacher Portal • Dept ${currentUser.branchId}` : 
                   'Student Portal'}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="hidden md:block text-right">
                <p className="text-sm font-bold text-slate-900">{currentUser.name}</p>
                <p className="text-xs text-slate-500">{currentUser.rollNumber || currentUser.id}</p>
              </div>
              <button 
                onClick={handleLogout}
                className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition shadow-sm"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
          {currentUser.role === "STUDENT" && renderStudentDashboard()}
          {currentUser.role === "TEACHER" && renderTeacherDashboard()}
          {currentUser.role === "ADMIN" && renderAdminDashboard()}
        </motion.div>
      </main>

      {/* Register User Modal */}
      {isAddUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} 
            animate={{ opacity: 1, scale: 1 }} 
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/50">
              <h3 className="text-lg font-bold text-slate-900">
                Register New {currentUser.role === 'TEACHER' ? 'Student' : 'User'}
              </h3>
              <button onClick={() => setIsAddUserModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddUser} className="p-6 space-y-4">
              {currentUser.role === 'ADMIN' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">User Role</label>
                  <select 
                    value={newUserRole} 
                    onChange={(e) => setNewUserRole(e.target.value as "STUDENT" | "TEACHER")}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="STUDENT">Student</option>
                    <option value="TEACHER">Faculty</option>
                  </select>
                </div>
              )}
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                <input required name="name" type="text" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-slate-900 focus:border-indigo-500 focus:outline-none" placeholder="e.g. John Doe" />
              </div>

              {(newUserRole === 'STUDENT' || currentUser.role === 'TEACHER') ? (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Roll Number</label>
                  <input required name="rollNumber" type="text" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-slate-900 focus:border-indigo-500 focus:outline-none" placeholder="e.g. 24481A54A0" />
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                  <input required name="email" type="email" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-slate-900 focus:border-indigo-500 focus:outline-none" placeholder="e.g. john@college.edu" />
                </div>
              )}

              {currentUser.role === 'ADMIN' && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Department (Branch Code)</label>
                  <select required name="branchId" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-slate-900 focus:border-indigo-500 focus:outline-none">
                    {Object.entries(DEPARTMENTS).map(([code, name]) => (
                      <option key={code} value={code}>{code} - {name}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Temporary Password</label>
                <input required name="password" type="text" defaultValue="password123" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-slate-900 focus:border-indigo-500 focus:outline-none" />
              </div>
              
              <div className="mt-6">
                <button disabled={isAddingUser} type="submit" className="w-full rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white hover:bg-slate-800 transition shadow-sm disabled:opacity-50 flex justify-center items-center gap-2">
                  {isAddingUser ? "Registering..." : "Register"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* Upload Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} 
            animate={{ opacity: 1, scale: 1 }} 
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/50">
              <h3 className="text-lg font-bold text-slate-900">Upload Certificate</h3>
              <button onClick={() => setIsUploadModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleUpload} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Certificate Title</label>
                <input required name="title" type="text" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-slate-900 focus:border-indigo-500 focus:outline-none" placeholder="e.g. React Developer Course" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Issued By</label>
                <input required name="issuedBy" type="text" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-slate-900 focus:border-indigo-500 focus:outline-none" placeholder="e.g. Coursera" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Date</label>
                <input required name="date" type="date" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-slate-900 focus:border-indigo-500 focus:outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Certificate File (PDF or Image)</label>
                <input required ref={fileInputRef} type="file" accept="image/*,.pdf" className="w-full rounded-xl border border-slate-200 bg-white py-2 px-3 text-slate-900 focus:border-indigo-500 focus:outline-none text-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-600 hover:file:bg-indigo-100" />
              </div>
              <div className="mt-6">
                <button disabled={isUploading} type="submit" className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition shadow-sm disabled:opacity-50 flex justify-center items-center gap-2">
                  {isUploading ? "Uploading to Cloud..." : "Save Certificate"}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}

      {/* View User Certificates Modal */}
      {viewingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} 
            animate={{ opacity: 1, scale: 1 }} 
            className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border border-slate-200 bg-slate-50 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 bg-white">
              <div>
                <h3 className="text-xl font-bold text-slate-900">{viewingStudent.name}'s Certificates</h3>
                <p className="text-sm font-medium text-indigo-600">{viewingStudent.role === "TEACHER" ? viewingStudent.email : viewingStudent.rollNumber}</p>
              </div>
              <button onClick={() => setViewingStudent(null)} className="text-slate-400 hover:text-slate-700 bg-slate-100 p-2 rounded-lg hover:bg-slate-200 transition">
                <X className="h-5 w-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 bg-slate-50">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {certificates.filter(c => c.ownerId === viewingStudent.id).map(cert => (
                  <CertificateCard 
                    key={cert.id} 
                    cert={cert} 
                    canVerify={currentUser.role !== 'STUDENT'}
                    onUpdateStatus={handleUpdateStatus}
                  />
                ))}
                {certificates.filter(c => c.ownerId === viewingStudent.id).length === 0 && (
                  <div className="col-span-full py-10 text-center text-slate-400">
                    <FileText className="h-12 w-12 mx-auto text-slate-300 mb-3" />
                    <p>No certificates uploaded yet.</p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

// Subcomponents
function CertificateCard({ 
  cert, 
  canVerify, 
  onUpdateStatus 
}: { 
  cert: Certificate;
  canVerify: boolean;
  onUpdateStatus?: (id: string, status: 'APPROVED' | 'REJECTED') => void;
}) {
  const isImage = cert.fileUrl && /\.(jpg|jpeg|png|gif|webp)$/i.test(cert.fileUrl);

  const StatusBadge = () => {
    if (cert.status === 'APPROVED') {
      return (
        <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-green-50 text-green-700 border border-green-200 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm z-10">
          <CheckCircle className="h-3 w-3" /> Verified
        </div>
      );
    }
    if (cert.status === 'REJECTED') {
      return (
        <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-red-50 text-red-700 border border-red-200 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm z-10">
          <XCircle className="h-3 w-3" /> Rejected
        </div>
      );
    }
    return (
      <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-yellow-50 text-yellow-700 border border-yellow-200 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shadow-sm z-10">
        <Clock className="h-3 w-3" /> Pending Review
      </div>
    );
  };

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition duration-300">
      <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-indigo-50 blur-2xl group-hover:bg-indigo-100 transition" />
      
      <StatusBadge />
      
      {isImage ? (
        <div className="mb-4 mt-2 h-32 w-full overflow-hidden rounded-xl border border-slate-100 relative group-hover:border-indigo-200 transition shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img 
            src={cert.fileUrl} 
            alt={cert.title} 
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </div>
      ) : (
        <FileText className="mb-4 mt-2 h-8 w-8 text-indigo-500" />
      )}

      <h3 className="text-lg font-bold text-slate-900 truncate pr-20">{cert.title}</h3>
      <p className="mt-1 text-sm text-slate-500">{cert.issuedBy}</p>
      
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 mt-auto pt-4 border-t border-slate-100">
        <div className="flex flex-wrap gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700 bg-indigo-50 w-fit px-2.5 py-1 rounded-md border border-indigo-100">
            {cert.date}
          </div>
          {cert.fileUrl && (
            <a 
              href={cert.fileUrl} 
              target="_blank" 
              rel="noreferrer"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 w-fit px-2.5 py-1 rounded-md transition border border-slate-200"
            >
              <ExternalLink className="h-3.5 w-3.5" /> {isImage ? "Full Image" : "View File"}
            </a>
          )}
        </div>
      </div>

      {canVerify && cert.status === 'PENDING' && onUpdateStatus && (
        <div className="mt-4 flex items-center gap-2 pt-4 border-t border-slate-100">
          <button
            onClick={() => onUpdateStatus(cert.id, 'APPROVED')}
            className="flex-1 flex justify-center items-center gap-2 bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 py-2 rounded-lg text-sm font-semibold transition"
          >
            <CheckCircle className="h-4 w-4" /> Approve
          </button>
          <button
            onClick={() => onUpdateStatus(cert.id, 'REJECTED')}
            className="flex-1 flex justify-center items-center gap-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 py-2 rounded-lg text-sm font-semibold transition"
          >
            <XCircle className="h-4 w-4" /> Reject
          </button>
        </div>
      )}
    </div>
  );
}

function UserCard({ user, certsCount, pendingCount, onAddCert, onViewCerts }: { user: User, certsCount: number, pendingCount?: number, onAddCert: () => void, onViewCerts: () => void }) {
  const isTeacher = user.role === "TEACHER";
  
  // Parse year for students
  const joinYear = !isTeacher ? 2000 + parseInt(user.rollNumber?.substring(0, 2) || "0") : 0;
  const yearOfStudy = !isTeacher ? 2026 - joinYear + 1 : 0;
  
  const branchName = DEPARTMENTS[(user.branchId as keyof typeof DEPARTMENTS)] || "Unknown";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md hover:border-indigo-300 transition duration-300 flex flex-col relative overflow-hidden group">
      
      {/* Alert badge if there are pending certificates */}
      {pendingCount && pendingCount > 0 ? (
        <div className="absolute top-0 right-0 bg-yellow-400 text-yellow-900 text-[10px] font-bold px-3 py-1 rounded-bl-lg shadow-sm flex items-center gap-1">
          <Clock className="h-3 w-3" /> {pendingCount} PENDING
        </div>
      ) : null}

      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition">
            {isTeacher ? <Building2 className="h-5 w-5" /> : <GraduationCap className="h-5 w-5" />}
          </div>
          <div>
            <h3 className="text-md font-bold text-slate-900 pr-16">{user.name}</h3>
            <p className="text-xs font-medium text-slate-500">{isTeacher ? user.email : user.rollNumber}</p>
          </div>
        </div>
      </div>
      
      <div className="mt-4 grid grid-cols-2 gap-2 text-sm">
        {isTeacher ? (
          <>
            <div className="rounded-lg bg-slate-50 p-2 text-center border border-slate-100">
              <p className="text-xs text-slate-400 font-medium">Role</p>
              <p className="font-bold text-slate-700">Faculty</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-2 text-center border border-slate-100">
              <p className="text-xs text-slate-400 font-medium">Department</p>
              <p className="font-bold text-slate-700 truncate" title={branchName}>{user.branchId}</p>
            </div>
          </>
        ) : (
          <>
            <div className="rounded-lg bg-slate-50 p-2 text-center border border-slate-100">
              <p className="text-xs text-slate-400 font-medium">Year</p>
              <p className="font-bold text-slate-700">{yearOfStudy}{yearOfStudy === 1 ? 'st' : yearOfStudy === 2 ? 'nd' : yearOfStudy === 3 ? 'rd' : 'th'}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-2 text-center border border-slate-100">
              <p className="text-xs text-slate-400 font-medium">Branch</p>
              <p className="font-bold text-slate-700 truncate" title={branchName}>{branchName}</p>
            </div>
          </>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
        <div className="text-sm font-semibold text-indigo-600 flex items-center gap-2">
          {certsCount} Certificates
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={onViewCerts}
            className="flex items-center justify-center h-8 px-3 text-xs font-medium rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 transition gap-1.5 border border-slate-200"
            title="View Certificates"
          >
            <Eye className="h-3.5 w-3.5" /> View
          </button>
          
          <button 
            onClick={onAddCert}
            className="flex items-center justify-center h-8 w-8 rounded-full bg-indigo-600 text-white hover:bg-indigo-500 transition shadow-sm"
            title={`Add Certificate for ${isTeacher ? 'Faculty' : 'Student'}`}
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect } from "react";
import { 
  User, 
  Complaint, 
  Department, 
  Supervisor, 
  AuditLog, 
  AppNotification, 
  CLW_CENTRAL_COORDINATES 
} from "./types";
import MapCanvas from "./components/MapCanvas";
import MobileSimulator from "./components/MobileSimulator";
import SuperAdminDashboard from "./components/SuperAdminDashboard";
import DeptAdminDashboard from "./components/DeptAdminDashboard";
import SupervisorDashboard from "./components/SupervisorDashboard";
import { 
  Building2, 
  Compass, 
  Smartphone, 
  ShieldCheck, 
  Settings, 
  Bell, 
  Moon, 
  Sun, 
  RefreshCw, 
  Database,
  Users,
  AlertTriangle,
  Flame,
  CheckCircle,
  HelpCircle,
  Wrench,
  FileText,
  QrCode
} from "lucide-react";

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [showQrModal, setShowQrModal] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [pureMobileMode, setPureMobileMode] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      const isMobile = window.innerWidth < 768;
      setIsMobileViewport(isMobile);
      if (isMobile) {
        setPureMobileMode(true);
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  
  // App views: 'simulator' (shows smartphone + GIS side-by-side) 
  // or dashboards based on the logged in role.
  const [activePortal, setActivePortal] = useState<'simulator' | 'super_admin' | 'dept_admin' | 'supervisor'>('simulator');

  // Backend Synchronized States
  const [users, setUsers] = useState<User[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [supervisors, setSupervisors] = useState<Supervisor[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  
  // Session Current User (for simulator and general web interface)
  const [currentSessionUser, setCurrentSessionUser] = useState<User | null>(null);

  // Simulated GPS positioning
  const [simulateLocation, setSimulateLocation] = useState({
    lat: 23.8582,
    lng: 86.9044 // Standard Shop 19 coords to start inside geofence
  });

  const [selectedComplaintId, setSelectedComplaintId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'incident' | 'personnel'>('overview');
  const [adminDropdownOpen, setAdminDropdownOpen] = useState(false);

  // Load database arrays
  const fetchAllData = async () => {
    setRefreshing(true);
    try {
      const [usersRes, compRes, deptRes, auditRes] = await Promise.all([
        fetch("/api/employees"),
        fetch("/api/complaints"),
        fetch("/api/departments"),
        fetch("/api/audit-logs")
      ]);

      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setUsers(usersData.employees);
        
        // Derive supervisors
        const derivedSVs: Supervisor[] = usersData.employees
          .filter((u: any) => u.role === 'SUPERVISOR')
          .map((u: any, idx: number) => ({
            id: u.id,
            name: u.name,
            department: u.department || "Civil Maintenance",
            mobile: u.mobile,
            jurisdictionZone: u.designation || "Assigned Sectors",
            status: "Active"
          }));
        setSupervisors(derivedSVs);
      }

      if (compRes.ok) {
        const compData = await compRes.json();
        setComplaints(compData.complaints);
      }

      if (deptRes.ok) {
        const deptData = await deptRes.json();
        setDepartments(deptData.departments);
      }

      if (auditRes.ok) {
        const auditData = await auditRes.json();
        setAuditLogs(auditData.logs);
      }
    } catch (err) {
      console.warn("REST APIs not running or bundling, running with fallback mocks:", err);
    } finally {
      setTimeout(() => setRefreshing(false), 400);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Watch for active real-life Geolocation coordinates from the user's browser/device
  useEffect(() => {
    if (typeof window !== 'undefined' && navigator && navigator.geolocation) {
      const handleSuccess = (position: GeolocationPosition) => {
        setSimulateLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      };
      const handleError = (error: GeolocationPositionError) => {
        console.warn("Live GPS lookup failed, defaulting to CLW Shop 19 campus region:", error.message);
      };

      // Query active location immediately
      navigator.geolocation.getCurrentPosition(handleSuccess, handleError, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      });

      // Continuously keep synchronized with real-world positioning
      const watchId = navigator.geolocation.watchPosition(handleSuccess, handleError, {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      });

      return () => {
        navigator.geolocation.clearWatch(watchId);
      };
    }
  }, []);

  const handleUpdateSimulatedLocation = (lat: number, lng: number) => {
    setSimulateLocation({ lat, lng });
  };

  const handleSelectComplaint = (id: string) => {
    setSelectedComplaintId(id);
    // Find complaint and expand details if in simulator
    const comp = complaints.find(c => c.id === id);
    if (comp) {
      // Auto travel simulation destination coordinates
      setSimulateLocation({ lat: comp.latitude, lng: comp.longitude });
    }
  };

  // Helper alert generators
  const addNotificationGlobal = (title: string, message: string, type: 'INFO' | 'ALERT' | 'STATUS_CHANGE') => {
    const newLog: AuditLog = {
      id: `AUD-${Date.now()}`,
      userId: currentSessionUser?.id || "ANONYMOUS",
      userName: currentSessionUser?.name || "Visitor Simulator",
      userRole: (currentSessionUser?.role as any) || "EMPLOYEE",
      action: title.toUpperCase(),
      details: message,
      ipAddress: "127.0.0.1",
      timestamp: new Date().toISOString()
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  // Quick auto login as specific roles for sandbox convenience
  const quickAuthAs = (role: 'SUPER_ADMIN' | 'DEPT_ADMIN_ELECTRICAL' | 'DEPT_ADMIN_ENHM' | 'EXECUTIVE' | 'SUPERVISOR' | 'EMPLOYEE') => {
    let targetUser: User | null = null;
    
    if (role === 'SUPER_ADMIN') {
      targetUser = users.find(u => u.role === 'SUPER_ADMIN') || {
        id: "CLW0001",
        name: "Rajesh Kumar (Principal CPO)",
        designation: "Principal Chief Personnel Officer",
        role: "SUPER_ADMIN",
        department: "CLW Headquarters",
        email: "pcpo@clw.railnet.gov.in",
        mobile: "9472190001",
        status: "Active",
        createdAt: new Date().toISOString()
      };
      setActivePortal('super_admin');
    } else if (role === 'DEPT_ADMIN_ELECTRICAL') {
      targetUser = users.find(u => u.role === 'DEPT_ADMIN' && u.department.includes("Electrical")) || {
        id: "CLW2001",
        name: "Amit Sharma (Dy. CEE)",
        designation: "Deputy Chief Electrical Engineer",
        role: "DEPT_ADMIN",
        department: "Electrical Maintenance",
        email: "dycee@clw.railnet.gov.in",
        mobile: "9472190002",
        status: "Active",
        createdAt: new Date().toISOString()
      };
      setActivePortal('dept_admin');
    } else if (role === 'DEPT_ADMIN_ENHM') {
      targetUser = users.find(u => u.role === 'DEPT_ADMIN' && u.department.includes("Housekeeping")) || {
        id: "CLW3001",
        name: "S. K. Sengupta (Sr. DME)",
        designation: "Senior Div Mechanical Engineer",
        role: "DEPT_ADMIN",
        department: "Environment & Housekeeping",
        email: "srdme.enh@clw.railnet.gov.in",
        mobile: "9472190003",
        status: "Active",
        createdAt: new Date().toISOString()
      };
      setActivePortal('dept_admin');
    } else if (role === 'SUPERVISOR') {
      targetUser = users.find(u => u.role === 'SUPERVISOR') || {
        id: "CLW1022",
        name: "Madan Gopal",
        designation: "Senior Section Engineer (Electrical)",
        role: "SUPERVISOR",
        department: "Electrical Maintenance",
        email: "gopal.elec@clw.railnet.gov.in",
        mobile: "9872223331",
        status: "Active",
        createdAt: new Date().toISOString()
      };
      setActivePortal('supervisor');
    } else if (role === 'EXECUTIVE') {
      targetUser = users.find(u => u.role === 'EXECUTIVE') || {
        id: "CLW5002",
        name: "A. K. Sharma (Executive)",
        designation: "Executive Engineer (Electrical)",
        role: "EXECUTIVE",
        department: "Electrical Maintenance",
        email: "exe.elec@clw.railnet.gov.in",
        mobile: "9472190011",
        status: "Active",
        createdAt: new Date().toISOString()
      };
      setActivePortal('dept_admin');
    } else {
      targetUser = users.find(u => u.role === 'EMPLOYEE') || {
        id: "CLW9001",
        name: "Dilip Kumar",
        designation: "Senior Technician (Shop 19)",
        role: "EMPLOYEE",
        department: "",
        email: "dilip.tech@clw.railnet.gov.in",
        mobile: "9876500001",
        status: "Active",
        createdAt: new Date().toISOString()
      };
      setActivePortal('simulator');
    }

    setCurrentSessionUser(targetUser);
  };

  if (pureMobileMode && activePortal === 'simulator') {
    return (
      <div className="relative w-full min-h-screen bg-slate-950 overflow-hidden">
        <MobileSimulator 
          currentUser={currentSessionUser}
          onLoginSuccess={(user) => {
            setCurrentSessionUser(user);
            addNotificationGlobal("SIM_LOGIN", `${user.name} secure logged in into CLW EnHM.`, "INFO");
          }}
          onLogout={() => {
            setCurrentSessionUser(null);
          }}
          simulateLocation={simulateLocation}
          complaints={complaints}
          setComplaints={setComplaints}
          addNotificationGlobal={addNotificationGlobal}
          theme={theme}
          users={users}
          setUsers={setUsers}
          departments={departments}
          setDepartments={setDepartments}
          auditLogs={auditLogs}
          fullscreen={true}
        />
        
        {/* Subtle developer floating overlay to return to desktop workspace */}
        <button 
          onClick={() => setPureMobileMode(false)}
          className="fixed bottom-4 right-4 z-[999] bg-slate-900/90 text-[10px] uppercase font-bold text-slate-300 hover:text-white px-3 py-2.5 rounded-xl border border-slate-75 *::hover bg-slate-800 shadow-xl flex items-center gap-1.5 backdrop-blur cursor-pointer"
        >
          <Building2 className="w-3.5 h-3.5 text-rose-500" />
          <span>Exit Full Mobile View</span>
        </button>
      </div>
    );
  }

  return (
    <div className={`min-h-screen font-sans transition-colors duration-300 ${theme === 'dark' ? 'bg-slate-950 text-slate-100' : 'bg-slate-100 text-slate-900'}`}>
      
      {/* Dynamic HUD Control Header */}
      <header className="bg-slate-900 text-white p-3 border-b border-slate-800 shadow-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          
          <div className="flex items-center gap-3">
            <div className="bg-emerald-600 text-white rounded-lg p-1 flex items-center justify-center font-bold text-sm select-none border border-emerald-500/20">
              <img 
                src="https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?w=60&auto=format&fit=crop&q=80" 
                alt="Jungle Logo" 
                className="w-7 h-7 rounded-md object-cover"
                referrerPolicy="no-referrer"
              />
            </div>
            <div>
              <h1 className="font-display font-bold text-sm tracking-tight flex items-center gap-1.5">
                Environment & Housekeeping Management <span className="text-[9px] bg-emerald-950 text-emerald-400 px-1.5 py-0.2 rounded border border-emerald-900 font-mono">ECO-PORTAL v4.1</span>
              </h1>
              <p className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider">Chittaranjan Locomotive Works (Indian Railways)</p>
            </div>
          </div>

          {/* Quick Active Portal selectors */}
          <div className="flex flex-wrap items-center bg-slate-950/70 p-1 border border-slate-800 rounded-xl gap-2 text-[11px] font-bold">
            <button 
              onClick={() => {
                setActivePortal('simulator');
                if (!currentSessionUser) quickAuthAs('EMPLOYEE');
              }}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${activePortal === 'simulator' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'}`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>📱 Employee Portal (Simulator)</span>
            </button>

            {/* Admin Login Portal Dropdown menu */}
            <div className="relative inline-block text-left">
              <button
                onClick={() => setAdminDropdownOpen(!adminDropdownOpen)}
                className={`px-3.5 py-1.5 rounded-lg transition-all flex items-center gap-1.5 border border-slate-700 bg-slate-900 ${
                  activePortal !== 'simulator' ? 'bg-rose-600 text-white border-rose-500' : 'text-slate-300 hover:text-white'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Login</span>
                <span className="text-[9px]">▼</span>
              </button>

              {adminDropdownOpen && (
                <>
                  <div 
                    className="fixed inset-0 z-10" 
                    onClick={() => setAdminDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-1 w-48 rounded-lg shadow-xl bg-slate-900 border border-slate-800 text-xs text-slate-200 z-20 overflow-hidden divide-y divide-slate-800">
                    <div className="px-3 py-1.5 text-[10px] text-slate-500 font-mono uppercase tracking-wider">
                      Select Administration Desk
                    </div>
                    
                    <button
                      onClick={() => {
                        setActivePortal('super_admin');
                        quickAuthAs('SUPER_ADMIN');
                        setAdminDropdownOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-slate-800 transition flex items-center gap-2 cursor-pointer text-slate-200"
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 block shrink-0" />
                      <div className="flex flex-col">
                        <span className="font-bold">Super admin</span>
                        <span className="text-[9px] text-slate-400 font-normal">Broad incident management</span>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        setActivePortal('dept_admin');
                        quickAuthAs('DEPT_ADMIN_ELECTRICAL');
                        setAdminDropdownOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-slate-800 transition flex items-center gap-2 cursor-pointer text-slate-200"
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 block shrink-0" />
                      <div className="flex flex-col">
                        <span className="font-bold">Dept. admin</span>
                        <span className="text-[9px] text-slate-400 font-normal">Department tasks delegation</span>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        setActivePortal('dept_admin');
                        quickAuthAs('EXECUTIVE');
                        setAdminDropdownOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-slate-800 transition flex items-center gap-2 cursor-pointer text-slate-200"
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-teal-500 block shrink-0" />
                      <div className="flex flex-col">
                        <span className="font-bold">Executive</span>
                        <span className="text-[9px] text-slate-400 font-normal">Department monitor console</span>
                      </div>
                    </button>

                    <button
                      onClick={() => {
                        setActivePortal('supervisor');
                        quickAuthAs('SUPERVISOR');
                        setAdminDropdownOpen(false);
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-slate-800 transition flex items-center gap-2 cursor-pointer text-slate-200"
                    >
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500 block shrink-0" />
                      <div className="flex flex-col">
                        <span className="font-bold">Supervisor</span>
                        <span className="text-[9px] text-slate-400 font-normal">Ground dispatcher console</span>
                      </div>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* General theme control elements */}
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setPureMobileMode(true)}
              className="px-2.5 py-1.5 bg-sky-600/10 hover:bg-sky-600/20 border border-sky-500/30 text-sky-400 rounded-lg transition flex items-center gap-1.5 cursor-pointer shadow-sm text-[11px] font-bold"
              title="Switch to full screen pure mobile layout"
            >
              <Smartphone className="w-4 h-4 text-sky-450" />
              <span>Pure Mobile View</span>
            </button>

            <button 
              onClick={() => setShowQrModal(true)}
              className="px-2.5 py-1.5 bg-emerald-600/10 hover:bg-emerald-600/20 border border-emerald-500/30 text-emerald-400 rounded-lg transition flex items-center gap-1.5 cursor-pointer shadow-sm"
              title="Scan QR Code to test on physical mobile"
            >
              <QrCode className="w-4 h-4" />
              <span className="text-[11px] font-bold hidden sm:inline">Scan on Mobile</span>
            </button>

            <button 
              onClick={fetchAllData}
              disabled={refreshing}
              className="p-1.5 bg-slate-805 hover:bg-slate-750 border border-slate-800 text-slate-350 rounded-lg hover:text-white transition"
              title="Refresh database records"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            
            <button 
              onClick={() => setTheme(p => p === 'light' ? 'dark' : 'light')}
              className="p-1.5 bg-slate-805 hover:bg-slate-750 border border-slate-800 text-slate-355 rounded-lg hover:text-white transition"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          </div>

        </div>
      </header>

      {/* Quick Session Identity Banner */}
      <div className="bg-slate-900 border-b border-rose-500/10 p-2 text-xs flex justify-between tracking-wide px-6 text-white text-[11.5px]">
        <div className="flex items-center gap-2">
          <span className="text-[10px] bg-sky-500/15 border border-sky-450/40 text-sky-400 px-1 py-0.2 rounded font-bold uppercase font-mono">Sandbox Session:</span>
          <span>Role context: <strong className="text-amber-400">{currentSessionUser?.role || 'Awaiting Sign-In (Anonymous)'}</strong> {currentSessionUser ? `(${currentSessionUser.name})` : ''}</span>
        </div>

        <div className="flex gap-2.5 font-semibold">
          <span>Live GPS Coordinates: <strong className="text-sky-350">{simulateLocation.lat.toFixed(5)}° N, {simulateLocation.lng.toFixed(5)}° E</strong></span>
        </div>
      </div>

      <main className="max-w-7xl mx-auto p-4 md:p-6 lg:p-8">

        {/* CONTROLLER PORTAL 1: UNIFIED COMPLAINANT PORTAL */}
        {activePortal === 'simulator' && (
          <div className="w-full">
            <MobileSimulator 
              currentUser={currentSessionUser}
              onLoginSuccess={(user) => {
                setCurrentSessionUser(user);
                addNotificationGlobal("SIM_LOGIN", `${user.name} secure logged in into CLW EnHM.`, "INFO");
              }}
              onLogout={() => {
                setCurrentSessionUser(null);
              }}
              simulateLocation={simulateLocation}
              onUpdateSimulatedLocation={handleUpdateSimulatedLocation}
              complaints={complaints}
              setComplaints={setComplaints}
              addNotificationGlobal={addNotificationGlobal}
              theme={theme}
              users={users}
              setUsers={setUsers}
              departments={departments}
              setDepartments={setDepartments}
              auditLogs={auditLogs}
              fullscreen={true}
            />
          </div>
        )}

        {/* CONTROLLER PORTAL 2: SUPER ADMIN HUB */}
        {activePortal === 'super_admin' && (
          <div className="h-[685px]">
            {users.length > 0 ? (
              <SuperAdminDashboard 
                currentUser={currentSessionUser || users[0]}
                users={users}
                setUsers={setUsers}
                complaints={complaints}
                setComplaints={setComplaints}
                departments={departments}
                setDepartments={setDepartments}
                auditLogs={auditLogs}
                onAddNotification={addNotificationGlobal}
                simulateLocation={simulateLocation}
              />
            ) : (
              <div className="text-center p-10 font-bold">Querying Admin Data matrix...</div>
            )}
          </div>
        )}

        {/* CONTROLLER PORTAL 3: DEPARTMENT ADMIN HUB */}
        {activePortal === 'dept_admin' && currentSessionUser && (
          <div className="h-[650px]">
            <DeptAdminDashboard 
              currentUser={currentSessionUser}
              users={users}
              setUsers={setUsers}
              complaints={complaints}
              setComplaints={setComplaints}
              supervisors={supervisors}
              setSupervisors={setSupervisors}
              departments={departments}
              onAddNotification={addNotificationGlobal}
            />
          </div>
        )}

        {/* CONTROLLER PORTAL 4: SUPERVISOR HUB */}
        {activePortal === 'supervisor' && currentSessionUser && (
          <div className="h-[650px]">
            <SupervisorDashboard 
              currentUser={currentSessionUser}
              complaints={complaints}
              setComplaints={setComplaints}
              users={users}
              onAddNotification={addNotificationGlobal}
            />
          </div>
        )}

      </main>

      {/* Footer credits bar */}
      <footer className="mt-16 border-t border-slate-900 bg-slate-950 p-6 text-center select-none text-[11px] text-slate-500">
        <p className="font-display tracking-[0.05em] uppercase text-emerald-400">Environment & Housekeeping Management Portal</p>
        <p className="mt-1">Designed for Chittaranjan Locomotive Works (CLW) Campus Jurisdiction Administration. All rights reserved.</p>
        <p className="m-2 text-emerald-800 opacity-20">CHITTARANJAN LOCOMOTIVE WORKS • INDIAN RAILWAYS</p>
      </footer>

      {/* MOBILE SCANNING QR MODAL OVERLAY */}
      {showQrModal && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 z-[100] animate-fade-in">
          <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl w-full max-w-2xl p-6 md:p-8 space-y-6 shadow-2xl relative text-slate-100">
            
            {/* Close Button */}
            <button 
              onClick={() => setShowQrModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-750 p-2 rounded-full transition-all cursor-pointer border border-slate-750"
              aria-label="Close modal"
            >
              ✕
            </button>

            {/* Title / Description */}
            <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
              <div className="p-3 bg-emerald-500/15 rounded-2xl border border-emerald-500/30 text-emerald-400">
                <QrCode className="w-8 h-8" />
              </div>
              <div>
                <h2 className="font-display font-bold text-lg text-slate-100 tracking-tight">Scan to Test on Physical Mobile Phone</h2>
                <p className="text-xs text-slate-400">Open the fully responsive Indian Railways CLW EnHM app directly in your phone browser.</p>
              </div>
            </div>

            {/* QR Codes Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              
              {/* Shareable Preview */}
              <div className="bg-slate-950/65 p-4 rounded-xl border border-slate-800 flex flex-col items-center text-center space-y-3">
                <span className="text-[10px] bg-emerald-500/15 text-emerald-400 font-extrabold px-2.5 py-0.5 rounded uppercase tracking-wider">
                  Shared Public Preview (Recommended)
                </span>
                <div className="p-2.5 bg-white rounded-xl shadow-lg select-none">
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&color=0b0f19&data=${encodeURIComponent("https://ais-pre-jnbuu4tjtboptcgden4yp3-939284275717.asia-southeast1.run.app")}`} 
                    alt="Shared App QR" 
                    referrerPolicy="no-referrer"
                    className="w-36 h-36 border border-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-200">Public URL</p>
                  <p className="text-[10px] font-mono text-slate-405 leading-normal break-all max-w-[220px]">
                    https://ais-pre-jnbuu4tjtboptcgden4yp3-939284275717.asia-southeast1.run.app
                  </p>
                </div>
              </div>

              {/* Development Node */}
              <div className="bg-slate-950/65 p-4 rounded-xl border border-slate-800 flex flex-col items-center text-center space-y-3">
                <span className="text-[10px] bg-sky-500/15 text-sky-400 font-extrabold px-2.5 py-0.5 rounded uppercase tracking-wider">
                  Development Code Live View
                </span>
                <div className="p-2.5 bg-white rounded-xl shadow-lg select-none">
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=180x180&color=0b0f19&data=${encodeURIComponent("https://ais-dev-jnbuu4tjtboptcgden4yp3-939284275717.asia-southeast1.run.app")}`} 
                    alt="Development App QR" 
                    referrerPolicy="no-referrer"
                    className="w-36 h-36 border border-slate-100"
                  />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-200">Dev Mode URL</p>
                  <p className="text-[10px] font-mono text-slate-405 leading-normal break-all max-w-[220px]">
                    https://ais-dev-jnbuu4tjtboptcgden4yp3-939284275717.asia-southeast1.run.app
                  </p>
                </div>
              </div>

            </div>

            {/* PWA instructions */}
            <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800 text-xs text-slate-300 space-y-1.5">
              <p className="font-bold text-slate-250 text-[11px] uppercase tracking-wide">📲 Progressive Web App (PWA) Instructions:</p>
              <ul className="list-decimal pl-4.5 space-y-1 text-slate-400 leading-normal font-normal">
                <li>Scan either QR code using your phone's built-in Camera app.</li>
                <li>Once the browser page opens, select the <strong className="text-white">"Share" (Safari)</strong> or <strong className="text-white">"Options" (Chrome)</strong> button.</li>
                <li>Tap <strong className="text-emerald-400">"Add to Home Screen"</strong> or <strong className="text-emerald-400">"Install PWA"</strong>.</li>
                <li>Launch the app from your phone's homepage to experience full native mobile responsive view!</li>
              </ul>
            </div>

            {/* Actions */}
            <div className="pt-2 flex justify-end">
              <button 
                onClick={() => setShowQrModal(false)}
                className="bg-slate-800 hover:bg-slate-755 hover:text-white border border-slate-700 text-slate-300 font-bold py-2 px-5 rounded-lg text-xs transition cursor-pointer"
              >
                Close Window
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

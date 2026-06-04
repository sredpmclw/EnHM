import React, { useState, useEffect, useRef } from "react";
import { 
  User, 
  Complaint, 
  MaintenanceCategory, 
  ComplaintSeverity, 
  getHaversineDistanceInKM, 
  CLW_CENTRAL_COORDINATES,
  Department,
  AuditLog
} from "../types";
import MapCanvas from "./MapCanvas";
import { 
  Smartphone, 
  Wifi, 
  Battery, 
  Send, 
  Lock, 
  User as UserIcon, 
  MapPin, 
  Camera, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  Menu, 
  ArrowLeft, 
  Home, 
  Plus, 
  ShieldCheck, 
  MessageSquare, 
  UserCheck, 
  RefreshCw, 
  Bell, 
  Compass,
  FileText,
  Navigation,
  Lock as LockIcon,
  HardDrive,
  Users2,
  Trash,
  Settings,
  Terminal,
  Activity,
  UserX,
  UserPlus,
  Edit2,
  Check,
  Power,
  Play,
  Share2,
  PlusCircle,
  FileCheck2,
  UploadCloud,
  Upload,
  Eye,
  EyeOff
} from "lucide-react";

// Interactive Selfie capture widget
const SelfieCapture = ({ value, onChange }: { value: string | null; onChange: (base64: string | null) => void }) => {
  const [stream, setStream] = React.useState<MediaStream | null>(null);
  const [isActive, setIsActive] = React.useState(false);
  const videoRef = React.useRef<HTMLVideoElement>(null);
  const [errorFlag, setErrorFlag] = React.useState(false);

  const startCamera = async () => {
    setErrorFlag(false);
    setIsActive(true);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { width: 300, height: 300, facingMode: "user" }
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.warn("Webcam access failed, fallback to file upload mode:", err);
      setErrorFlag(true);
    }
  };

  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsActive(false);
  };

  const capturePhoto = () => {
    if (videoRef.current) {
      const canvas = document.createElement("canvas");
      canvas.width = 300;
      canvas.height = 300;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, 300, 300);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        onChange(dataUrl);
        stopCamera();
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        onChange(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  React.useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [stream]);

  if (value) {
    return (
      <div className="space-y-2 text-center p-2 bg-slate-50 rounded-xl border border-dashed">
        <div className="relative inline-block mt-1">
          <img src={value} className="w-24 h-24 rounded-full object-cover border-4 border-emerald-500 shadow-md mx-auto" alt="Employee Selfie" />
          <span className="absolute bottom-0 right-0 bg-emerald-500 text-white rounded-full p-1 border border-white">
            <Check className="w-3 h-3" />
          </span>
        </div>
        <div>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-[10px] text-rose-600 font-bold hover:underline"
          >
            ❌ Remove & Retake Selfie
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-slate-50 rounded-xl border border-dashed border-slate-300 p-3 text-center space-y-3">
      <div className="text-slate-500 text-[11px] select-none">
        📸 <strong className="text-slate-700">Identity Selfie (Optional for registration)</strong>
      </div>

      {isActive ? (
        <div className="space-y-2">
          {errorFlag ? (
            <div className="text-[10px] text-red-655 bg-red-50 border border-red-100 p-2 rounded-lg leading-relaxed">
              Webcam is unavailable or blocked in this browser. Please use the "Upload Selfie" method instead.
            </div>
          ) : (
            <div className="relative mx-auto w-40 h-40 rounded-xl bg-black overflow-hidden border border-slate-350 shadow-inner">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover scale-x-[-1]"
              />
            </div>
          )}

          <div className="flex gap-2 justify-center">
            {!errorFlag && (
              <button
                type="button"
                onClick={capturePhoto}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 rounded text-[11px] font-bold flex items-center gap-1 shadow cursor-pointer"
              >
                Capture Frame
              </button>
            )}
            <button
              type="button"
              onClick={stopCamera}
              className="bg-slate-400 text-white px-2.5 py-1 rounded text-[11px] hover:bg-slate-500 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={startCamera}
              className="bg-sky-600 hover:bg-sky-700 text-white px-3 py-1.5 rounded-lg text-[10.5px] font-bold flex items-center gap-1.5 shadow cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" /> Use Webcam
            </button>
            <label className="bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 py-1.5 rounded-lg text-[10.5px] font-bold flex items-center gap-1.5 cursor-pointer border shadow-sm select-none">
              <Upload className="w-3.5 h-3.5" /> Upload Selfie
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>
          <p className="text-[9px] text-slate-400">Capture frame live or upload a pre-saved portrait.</p>
        </div>
      )}
    </div>
  );
};

interface MobileSimulatorProps {
  currentUser: User | null;
  onLoginSuccess: (user: User) => void;
  onLogout: () => void;
  simulateLocation: { lat: number; lng: number };
  onUpdateSimulatedLocation?: (lat: number, lng: number) => void;
  complaints: Complaint[];
  setComplaints: React.Dispatch<React.SetStateAction<Complaint[]>>;
  addNotificationGlobal: (title: string, message: string, type: 'INFO' | 'ALERT' | 'STATUS_CHANGE') => void;
  theme?: 'light' | 'dark';
  users?: User[];
  setUsers?: React.Dispatch<React.SetStateAction<User[]>>;
  departments?: Department[];
  setDepartments?: React.Dispatch<React.SetStateAction<Department[]>>;
  auditLogs?: AuditLog[];
  fullscreen?: boolean;
}

function formatProgressDuration(ms: number): string {
  if (ms < 0) ms = 0;
  const secs = Math.floor(ms / 1000);
  const mins = Math.floor(secs / 60);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) {
    return `${days}d ${hours % 24}h`;
  }
  if (hours > 0) {
    return `${hours}h ${mins % 60}m`;
  }
  if (mins > 0) {
    return `${mins}m`;
  }
  return `${secs}s`;
}

function getTimelineSteps(comp: Complaint) {
  const steps = [];
  const lodgedTime = new Date(comp.timestamp).getTime();

  // 1. Submitted (Lodge)
  steps.push({
    title: "Complaint Lodged",
    status: "Submitted",
    timestamp: comp.timestamp,
    description: "Registered by complainant. Geotags & details verified.",
    durationLabel: null,
    isCompleted: true,
    color: "text-slate-400 bg-slate-800/10 border-slate-700/30",
    iconType: "lodge" as const
  });

  // 2. Assigned
  let assignedTime = 0;
  const assignHist = comp.routingHistory?.find(h => h.assignedSupervisor || h.remarks?.toLowerCase().includes("assign") || h.remarks?.toLowerCase().includes("dispatch"));
  const isAssigned = !!comp.assignedSupervisorId || !!assignHist;
  
  if (isAssigned) {
    assignedTime = assignHist ? new Date(assignHist.timestamp).getTime() : lodgedTime + 18 * 60 * 1000;
    steps.push({
      title: "Assigned & Dispatched",
      status: "Assigned",
      timestamp: new Date(assignedTime).toISOString(),
      description: `Dispatched to supervisor ${comp.assignedSupervisorName || "Staff"}. SLA starts.`,
      durationLabel: `Dispatched in ${formatProgressDuration(assignedTime - lodgedTime)}`,
      isCompleted: true,
      color: "text-sky-400 bg-sky-455/10 border-sky-400/30",
      iconType: "assign" as const
    });
  } else {
    steps.push({
      title: "Pending Assignment",
      status: "Pending",
      timestamp: null,
      description: "Awaiting dispatch allocation from department head.",
      durationLabel: "Awaiting allocation",
      isCompleted: false,
      color: "text-slate-500 bg-slate-900 border-slate-800",
      iconType: "assign" as const
    });
  }

  // 3. Under Review (Inspected)
  const hasReview = ["Under Review", "Action Taken", "Resolved", "Closed by Admin"].includes(comp.status);
  let reviewTime = 0;
  if (isAssigned) {
    const reviewHist = comp.routingHistory?.find(h => h.remarks?.toLowerCase().includes("under review") || h.remarks?.toLowerCase().includes("inspect") || h.remarks?.toLowerCase().includes("initiated"));
    if (hasReview) {
      reviewTime = reviewHist ? new Date(reviewHist.timestamp).getTime() : assignedTime + 22 * 60 * 1000;
      steps.push({
        title: "Under Review / Inspections",
        status: "Under Review",
        timestamp: new Date(reviewTime).toISOString(),
        description: "Field inspection finalized. Logistical materials & tools checked out.",
        durationLabel: `Inspection: ${formatProgressDuration(reviewTime - assignedTime)}`,
        isCompleted: true,
        color: "text-indigo-400 bg-indigo-505/10 border-indigo-505/30",
        iconType: "review" as const
      });
    } else {
      steps.push({
        title: "Awaiting Field Inspection",
        status: "Review Pending",
        timestamp: null,
        description: "Supervisor preparing to initiate yard inspection.",
        durationLabel: "Pending",
        isCompleted: false,
        color: "text-slate-550 bg-slate-905 border-slate-850",
        iconType: "review" as const
      });
    }
  }

  // 4. Action Taken (Ground Work Active)
  const hasAction = ["Action Taken", "Resolved", "Closed by Admin"].includes(comp.status);
  let actionTime = 0;
  if (isAssigned && hasReview) {
    const actionHist = comp.routingHistory?.find(h => h.remarks?.toLowerCase().includes("action taken") || h.remarks?.toLowerCase().includes("ground work") || h.remarks?.toLowerCase().includes("active") || h.remarks?.toLowerCase().includes("remediation"));
    if (hasAction) {
      actionTime = actionHist ? new Date(actionHist.timestamp).getTime() : reviewTime + 75 * 60 * 1000;
      steps.push({
        title: "Active Remediation Work",
        status: "Action Taken",
        timestamp: new Date(actionTime).toISOString(),
        description: "Standard operating procedures & site repair actively in progress by field crew.",
        durationLabel: `Active: ${formatProgressDuration(actionTime - reviewTime)}`,
        isCompleted: true,
        color: "text-pink-400 bg-pink-500/10 border-pink-500/30",
        iconType: "action" as const
      });
    } else if (comp.status === "Under Review") {
      steps.push({
        title: "Scheduled Maintenance Work",
        status: "Action Pending",
        timestamp: null,
        description: "Awaiting physical deployment of personnel to site.",
        durationLabel: "Pending",
        isCompleted: false,
        color: "text-slate-550 bg-slate-905 border-slate-850",
        iconType: "action" as const
      });
    }
  }

  // 5. Resolved
  const hasResolved = ["Resolved", "Closed by Admin"].includes(comp.status);
  let resolvedTime = 0;
  if (isAssigned && hasReview && hasAction) {
    const resolveHist = comp.routingHistory?.find(h => h.remarks?.toLowerCase().includes("resolved") || h.remarks?.toLowerCase().includes("complete") || h.remarks?.toLowerCase().includes("finished"));
    if (hasResolved) {
      resolvedTime = resolveHist ? new Date(resolveHist.timestamp).getTime() : actionTime + 110 * 60 * 1000;
      steps.push({
        title: "Resolution Logged",
        status: "Resolved",
        timestamp: new Date(resolvedTime).toISOString(),
        description: "Work completed successfully. Filed response parameters with geolocation checks.",
        durationLabel: `Time to Safe State: ${formatProgressDuration(resolvedTime - actionTime)}`,
        isCompleted: true,
        color: "text-emerald-400 bg-emerald-500/10 border-emerald-500/30",
        iconType: "resolve" as const
      });
    } else if (comp.status === "Action Taken") {
      steps.push({
        title: "Completing Final Operations",
        status: "Resolution Pending",
        timestamp: null,
        description: "Site cleanup and testing being run before system handover.",
        durationLabel: "In progress",
        isCompleted: false,
        color: "text-slate-550 bg-slate-905 border-slate-850",
        iconType: "resolve" as const
      });
    }
  }

  // 6. Closed
  const isClosed = comp.status === "Closed by Admin";
  if (hasResolved) {
    if (isClosed) {
      const closedTime = comp.closureComment?.timestamp ? new Date(comp.closureComment.timestamp).getTime() : (resolvedTime > 0 ? resolvedTime + 40 * 60 * 1000 : Date.now());
      steps.push({
        title: "Archived & Verified Closed",
        status: "Closed by Admin",
        timestamp: new Date(closedTime).toISOString(),
        description: `Closure validated: "${comp.closureComment?.remarks || 'Resolution confirmed and closed.'}"`,
        durationLabel: `Audit lag: ${formatProgressDuration(closedTime - resolvedTime)}`,
        isCompleted: true,
        color: "text-slate-200 bg-slate-800 border-slate-700",
        iconType: "close" as const
      });
    } else {
      steps.push({
        title: "Auditing & Handover Verification",
        status: "Verification Pending",
        timestamp: null,
        description: "Awaiting complainant affirmation or central admin finalization checklist.",
        durationLabel: "Awaiting action",
        isCompleted: false,
        color: "text-slate-550 bg-slate-905 border-slate-850",
        iconType: "close" as const
      });
    }
  }

  return steps;
}

export default function MobileSimulator({
  currentUser,
  onLoginSuccess,
  onLogout,
  simulateLocation,
  onUpdateSimulatedLocation = () => {},
  complaints,
  setComplaints,
  addNotificationGlobal,
  theme = 'dark',
  users = [],
  setUsers = () => {},
  departments = [],
  setDepartments = () => {},
  auditLogs = [],
  fullscreen = false
}: MobileSimulatorProps) {
  // Mobile UI screens: 'splash' -> 'login' -> 'register' -> 'otp' -> 'forgot' -> 'app' | 'registration-success'
  const [screen, setScreen] = useState<'splash' | 'login' | 'register' | 'otp' | 'forgot' | 'app' | 'registration-success'>('splash');
  const [registrationSuccessData, setRegistrationSuccessData] = useState<{ hrmsId: string; name: string; mobile: string; email: string } | null>(null);
  const [splashDone, setSplashDone] = useState(false);
  const [appTab, setAppTab] = useState<'dashboard' | 'complaints' | 'profile' | 'create_complaint' | 'complaint_details'>('dashboard');

  // Input states
  const [loginId, setLoginId] = useState(() => {
    return localStorage.getItem("clw_saved_hrms_id") || "";
  });
  const [rememberMe, setRememberMe] = useState(() => {
    return localStorage.getItem("clw_remember_me") === "true";
  });
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [registerName, setRegisterName] = useState("");
  const [registerId, setRegisterId] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const [registerConfirmPassword, setRegisterConfirmPassword] = useState("");
  const [registerMobile, setRegisterMobile] = useState("");
  const [registerEmail, setRegisterEmail] = useState("");
  const [registerSelfie, setRegisterSelfie] = useState<string | null>(null);
  
  // HRMS registration details
  const [registerHrmsId, setRegisterHrmsId] = useState("");
  const [registerOfficeShopNumber, setRegisterOfficeShopNumber] = useState("");
  const [registerShopSection, setRegisterShopSection] = useState("");
  const [hrmsVerified, setHrmsVerified] = useState(false);
  const [verifiedHrmsDetails, setVerifiedHrmsDetails] = useState<any | null>(null);
  
  // Google Simulated SSO flow states
  const [googleModalOpen, setGoogleModalOpen] = useState(false);
  const [googleAuthMode, setGoogleAuthMode] = useState<'login' | 'register'>('login');
  const [customGoogleEmail, setCustomGoogleEmail] = useState("");
  const [customGoogleName, setCustomGoogleName] = useState("");
  const [showCustomGoogleForm, setShowCustomGoogleForm] = useState(false);
  
  // OTP simulation states
  const [otpCode, setOtpCode] = useState("");
  const [simulatedOTP, setSimulatedOTP] = useState<string | null>(null);
  const [pendingVerificationMobile, setPendingVerificationMobile] = useState("");
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState("");
  const [otpExpirySeconds, setOtpExpirySeconds] = useState(300); // 5 mins
  
  // Forgot password reset states
  const [forgotId, setForgotId] = useState("");
  const [forgotMobile, setForgotMobile] = useState("");
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotMode, setForgotMode] = useState<'request' | 'reset'>('request');

  // Profile fields editable
  const [profileDesignation, setProfileDesignation] = useState("");
  const [profileDepartment, setProfileDepartment] = useState("");
  const [profileEmail, setProfileEmail] = useState("");
  const [profileShop, setProfileShop] = useState("");

  // Complaint Submission Form state
  const [compTitle, setCompTitle] = useState("");
  const [compDesc, setCompDesc] = useState("");
  const [compCategory, setCompCategory] = useState<MaintenanceCategory>('Environment & Housekeeping');
  const [compSubcat, setCompSubcat] = useState("");
  const [compSeverity, setCompSeverity] = useState<ComplaintSeverity>('Medium');
  const [cameraCaptured, setCameraCaptured] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [activePhotoCategory, setActivePhotoCategory] = useState<string>("Garbage");

  // Selection states
  const [selectedComplaint, setSelectedComplaint] = useState<Complaint | null>(null);
  const [feedbackRemarks, setFeedbackRemarks] = useState("");
  
  // Mobile non-admin views and actions
  const [complaintViewMode, setComplaintViewMode] = useState<'my_issues' | 'all_issues'>('my_issues');
  const [mobSelectedDepartmentFilter, setMobSelectedDepartmentFilter] = useState<string>('ALL');
  const [mobAssignSupervisorId, setMobAssignSupervisorId] = useState("");
  const [mobAssignExpectedTime, setMobAssignExpectedTime] = useState<number>(3);
  const [mobAssignSeverity, setMobAssignSeverity] = useState<ComplaintSeverity>('Medium');
  const [mobRouteTargetDept, setMobRouteTargetDept] = useState("");
  const [mobRouteRemarks, setMobRouteRemarks] = useState("");
  const [mobClosureRemarks, setMobClosureRemarks] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  
  // Captcha
  const [captchaNum1, setCaptchaNum1] = useState(0);
  const [captchaNum2, setCaptchaNum2] = useState(0);
  const [captchaInput, setCaptchaInput] = useState("");

  // Simulated keyboard heights
  const [keyboardActive, setKeyboardActive] = useState(false);

  // Super Admin mobile-optimized states
  const [saTab, setSaTab] = useState<'dashboard' | 'personnel' | 'departments' | 'complaints' | 'audit'>('dashboard');
  const [saSearchQuery, setSaSearchQuery] = useState("");
  const [saStatusFilter, setSaStatusFilter] = useState("ALL");
  const [saDeptFilter, setSaDeptFilter] = useState("ALL");
  const [saSeverityFilter, setSaSeverityFilter] = useState("ALL");
  const [saUserSearchQuery, setSaUserSearchQuery] = useState("");
  const [saUserRoleFilter, setSaUserRoleFilter] = useState("ALL");
  const [saSelectedComp, setSaSelectedComp] = useState<Complaint | null>(null);
  const [saDropRemarks, setSaDropRemarks] = useState("");
  const [saShowDropModal, setSaShowDropModal] = useState(false);
  const [saShowUserModal, setSaShowUserModal] = useState(false);
  const [saShowDeptModal, setSaShowDeptModal] = useState(false);
  const [saSelectedUser, setSaSelectedUser] = useState<User | null>(null);
  const [saSelectedDept, setSaSelectedDept] = useState<Department | null>(null);

  // Form states for adding/editing user on mobile
  const [saUserId, setSaUserId] = useState("");
  const [saUserName, setSaUserName] = useState("");
  const [saUserRole, setSaUserRole] = useState<'SUPER_ADMIN' | 'DEPT_ADMIN' | 'EXECUTIVE' | 'SUPERVISOR' | 'EMPLOYEE'>('EMPLOYEE');
  const [saUserDept, setSaUserDept] = useState("");
  const [saUserDesignation, setSaUserDesignation] = useState("");
  const [saUserEmail, setSaUserEmail] = useState("");
  const [saUserMobile, setSaUserMobile] = useState("");
  const [saUserStatus, setSaUserStatus] = useState("Active");
  const [saUserHrmsId, setSaUserHrmsId] = useState("");
  const [saUserOfficerType, setSaUserOfficerType] = useState("Group C");
  const [saUserGender, setSaUserGender] = useState("Male");
  const [saUserDob, setSaUserDob] = useState("");
  const [saUserShopSection, setSaUserShopSection] = useState("");

  // Form states for editing department node on mobile
  const [saDeptId, setSaDeptId] = useState("");
  const [saDeptName, setSaDeptName] = useState("");
  const [saDeptCode, setSaDeptCode] = useState("");
  const [saDeptHead, setSaDeptHead] = useState("");
  const [saDeptContact, setSaDeptContact] = useState("");

  // CSV text in mobile bulk upload
  const [saCsvText, setSaCsvText] = useState("");
  const [saShowBulk, setSaShowBulk] = useState(false);

  // Mobile history tracking states
  const [navHistory, setNavHistory] = useState<{ screen: string; appTab: string; saTab: string }[]>([]);
  const isBacking = useRef(false);
  const prevNavState = useRef({ screen, appTab, saTab });

  useEffect(() => {
    if (isBacking.current) {
      isBacking.current = false;
      prevNavState.current = { screen, appTab, saTab };
      return;
    }

    // Only push to history if a meaningful screen/tab navigation occurred
    if (
      prevNavState.current.screen !== screen ||
      prevNavState.current.appTab !== appTab ||
      prevNavState.current.saTab !== saTab
    ) {
      if (screen === 'app' && prevNavState.current.screen !== 'app') {
        // Clear history when logging into the application
        setNavHistory([]);
      } else if (screen === 'login' && prevNavState.current.screen === 'app') {
        setNavHistory([]);
      } else {
        // Only keep positive history where screen or tab actually changes
        setNavHistory(prev => [...prev, prevNavState.current]);
      }
    }
    prevNavState.current = { screen, appTab, saTab };
  }, [screen, appTab, saTab]);

  const handleMobileGoBack = () => {
    if (navHistory.length === 0) {
      if (screen === 'app' && appTab !== 'dashboard') {
        isBacking.current = true;
        setAppTab('dashboard');
      }
      return;
    }
    const lastState = navHistory[navHistory.length - 1];

    // Safety: If inside the main app screen ('app'), we must NEVER let back button return to a non-'app' screen (like login, registering, or OTP).
    // Instead, repetitive clicks of the back button will cleanly bring the user back to the dashboard!
    if (screen === 'app' && lastState.screen !== 'app') {
      if (appTab === 'dashboard') {
        setNavHistory([]);
        return;
      } else {
        isBacking.current = true;
        setAppTab('dashboard');
        setNavHistory([]);
        return;
      }
    }

    isBacking.current = true;
    setScreen(lastState.screen as any);
    setAppTab(lastState.appTab as any);
    setSaTab(lastState.saTab as any);
    setNavHistory(prev => prev.slice(0, -1));
  };

  const handleSaDropComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saSelectedComp || !saDropRemarks) {
      showToast("Drop remarks explaining cause are required", false);
      return;
    }
    setLoading(true);
    const res = await fetch(`/api/complaints/${saSelectedComp.id}/close`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        remarks: saDropRemarks,
        closedBy: currentUser?.name || "Super Admin Mobile"
      })
    });
    const data = await res.json();
    setLoading(false);
    if (res.ok) {
      setComplaints(prev => prev.map(c => c.id === saSelectedComp.id ? data.complaint : c));
      setSaSelectedComp(data.complaint);
      setSaShowDropModal(false);
      setSaDropRemarks("");
      addNotificationGlobal("Complaint Dropped", `Complaint ${saSelectedComp.id} was closed administratively from mobile app by Super Admin.`, "ALERT");
      showToast("Incident successfully closed", true);
    } else {
      showToast(data.error || "Drop failed", false);
    }
  };

  const handleMobAssign = async () => {
    if (!selectedComplaint || !mobAssignSupervisorId || !currentUser) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/complaints/${selectedComplaint.id}/assign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supervisorId: mobAssignSupervisorId,
          assignedBy: currentUser.name,
          expectedTime: mobAssignExpectedTime,
          severity: mobAssignSeverity
        })
      });
      const data = await res.json();
      setActionLoading(false);
      if (res.ok) {
        setComplaints(prev => prev.map(c => c.id === selectedComplaint.id ? data.complaint : c));
        setSelectedComplaint(data.complaint);
        addNotificationGlobal(
          "Task Assigned", 
          `Complaint ${selectedComplaint.id} has been assigned to supervisor under mobile operator action.`, 
          "INFO"
        );
        showToast("Supervisor assigned successfully", true);
      } else {
        showToast(data.error || "Failed to assign supervisor", false);
      }
    } catch (err) {
      setActionLoading(false);
      showToast("Network error during assignment", false);
    }
  };

  const handleMobReroute = async () => {
    if (!selectedComplaint || !mobRouteTargetDept || !mobRouteRemarks.trim() || !currentUser) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/complaints/${selectedComplaint.id}/route`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toDepartment: mobRouteTargetDept,
          remarks: mobRouteRemarks.trim(),
          routedBy: currentUser.name
        })
      });
      const data = await res.json();
      setActionLoading(false);
      if (res.ok) {
        setComplaints(prev => prev.map(c => c.id === selectedComplaint.id ? data.complaint : c));
        setSelectedComplaint(null);
        setAppTab('complaints');
        addNotificationGlobal(
          "Complaint Transferred", 
          `Complaint ${selectedComplaint.id} has been rerouted to ${mobRouteTargetDept}.`, 
          "STATUS_CHANGE"
        );
        showToast("Complaint rerouted successfully", true);
      } else {
        showToast(data.error || "Failed to reroute complaint", false);
      }
    } catch (err) {
      setActionLoading(false);
      showToast("Network error during rerouting", false);
    }
  };

  const handleMobClose = async () => {
    if (!selectedComplaint || !mobClosureRemarks.trim() || !currentUser) return;
    setActionLoading(true);
    try {
      const res = await fetch(`/api/complaints/${selectedComplaint.id}/close`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          remarks: mobClosureRemarks.trim(),
          closedBy: currentUser.name
        })
      });
      const data = await res.json();
      setActionLoading(false);
      if (res.ok) {
        setComplaints(prev => prev.map(c => c.id === selectedComplaint.id ? data.complaint : c));
        setSelectedComplaint(data.complaint);
        addNotificationGlobal(
          "Complaint Resolved", 
          `Complaint ${selectedComplaint.id} has been force resolved and closed by administrative role.`, 
          "ALERT"
        );
        showToast("Complaint closed successfully", true);
      } else {
        showToast(data.error || "Failed to close complaint", false);
      }
    } catch (err) {
      setActionLoading(false);
      showToast("Network error during closure", false);
    }
  };

  const handleSaSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saUserId || !saUserName) {
      showToast("Fill in mandatory details", false);
      return;
    }
    setLoading(true);
    const userPayload = {
      id: saUserId,
      name: saUserName,
      role: saUserRole,
      department: saUserDept,
      designation: saUserDesignation,
      email: saUserEmail,
      mobile: saUserMobile,
      status: saUserStatus,
      hrmsId: saUserHrmsId || `HRMS-${saUserId.toUpperCase().trim()}`,
      officerType: saUserOfficerType,
      gender: saUserGender,
      dob: saUserDob,
      shop: saUserShopSection,
      shopSection: saUserShopSection
    };
    const isEditing = !!saSelectedUser;
    const endpoint = isEditing ? `/api/employees/${saUserId}` : "/api/employees";
    const method = isEditing ? "PUT" : "POST";

    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userPayload)
      });
      const data = await res.json();
      setLoading(false);
      if (res.ok) {
        if (isEditing) {
          setUsers(prev => prev.map(u => u.id === saUserId ? (data.user || data.employee) : u));
          showToast("Employee updated successfully", true);
        } else {
          setUsers(prev => [data.user || data.employee, ...prev]);
          showToast("Employee created successfully", true);
        }
        setSaShowUserModal(false);
        setSaSelectedUser(null);
      } else {
        showToast(data.error || "Save record failed", false);
      }
    } catch (err) {
      setLoading(false);
      showToast("Network error during save", false);
    }
  };

  const handleSaToggleUserStatus = async (user: User) => {
    const newStatus = user.status === "Active" ? "Suspended" : "Active";
    setLoading(true);
    try {
      const res = await fetch(`/api/employees/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      setLoading(true); // set briefly to refresh
      setLoading(false);
      if (res.ok) {
        const data = await res.json();
        setUsers(prev => prev.map(u => u.id === user.id ? (data.employee || data.user) : u));
        showToast(`Employee status is now ${newStatus}`, true);
      } else {
        showToast("Failed to switch status", false);
      }
    } catch (err) {
      setLoading(false);
      showToast("Network error changing status", false);
    }
  };

  const handleSaClearAllPersonnel = async () => {
    const confirmClear = window.confirm("⚠️ CLEAR ALL PERSONNEL?\n\nAre you sure you want to delete all employee and supervisor files except the Root Admin (CLW0001)? This cannot be undone.");
    if (!confirmClear) return;
    
    setLoading(true);
    try {
      const res = await fetch("/api/employees/clear-all", { method: "POST" });
      setLoading(false);
      if (res.ok) {
        setUsers(prev => prev.filter(u => u.id === "CLW0001"));
        showToast("Personnel dataset cleared!", true);
        alert("Success: Personnel directory erased successfully.");
      } else {
        showToast("Failed to erase dataset", false);
      }
    } catch (err) {
      setLoading(false);
      showToast("Network error erasing personnel", false);
    }
  };

  const handleSaSaveDept = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saDeptId || !saDeptHead || !saDeptContact) {
      showToast("Nodal contact name/contact required", false);
      return;
    }
    setLoading(true);
    const res = await fetch(`/api/departments/${saDeptId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        headName: saDeptHead,
        contactMobile: saDeptContact
      })
    });
    const data = await res.json();
    setLoading(false);
    if (res.ok) {
      setDepartments(prev => prev.map(d => d.id === saDeptId ? data.department : d));
      showToast("Node config updated", true);
      setSaShowDeptModal(false);
      setSaSelectedDept(null);
    } else {
      showToast(data.error || "Update failed", false);
    }
  };

  const handleSaBulkUpload = async () => {
    if (!saCsvText.trim()) {
      showToast("Enter some CSV data first", false);
      return;
    }
    setLoading(true);
    const lines = saCsvText.split("\n");
    let imported = 0;
    for (const line of lines) {
      const parts = line.split(",");
      if (parts.length >= 7) {
        const [id, name, role, dept, desig, email, mob] = parts.map(p => p.trim());
        if (id && name) {
          const payload = { id, name, role, department: dept, designation: desig, email, mobile: mob, status: "Active" };
          await fetch("/api/employees", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
          });
          imported++;
        }
      }
    }
    // Refresh users from employees endpoint
    const res = await fetch("/api/employees");
    if (res.ok) {
      const uData = await res.json();
      setUsers(uData.employees || []);
    }
    setLoading(false);
    showToast(`Imported ${imported} users successfully!`, true);
    setSaCsvText("");
    setSaShowBulk(false);
  };

  // Status Alerts/Toasts
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSuccessToast, setIsSuccessToast] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const showToast = (msg: string, success: boolean = true) => {
    setToastMessage(msg);
    setIsSuccessToast(success);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Regeneration of security Captcha 
  const generateCaptcha = () => {
    setCaptchaNum1(Math.floor(1 + Math.random() * 9));
    setCaptchaNum2(Math.floor(1 + Math.random() * 9));
    setCaptchaInput("");
  };

  // Tick down timer for OTP simulation
  useEffect(() => {
    if (screen === 'otp' && otpExpirySeconds > 0) {
      const timer = setInterval(() => setOtpExpirySeconds(p => p - 1), 1000);
      return () => clearInterval(timer);
    }
  }, [screen, otpExpirySeconds]);

  // Load profile default options
  useEffect(() => {
    if (currentUser) {
      setProfileDesignation(currentUser.designation || "");
      setProfileDepartment(currentUser.department || "");
      setProfileEmail(currentUser.email || "");
      setProfileShop(currentUser.shop || currentUser.shopSection || "");
      generateCaptcha();
      if (currentUser.department) {
        setMobSelectedDepartmentFilter(currentUser.department);
        setComplaintViewMode('all_issues');
      } else {
        setMobSelectedDepartmentFilter('ALL');
        setComplaintViewMode('all_issues');
      }
    }
  }, [currentUser]);

  // Reset mobile details action inputs on selection change
  useEffect(() => {
    setMobAssignSupervisorId("");
    setMobRouteTargetDept("");
    setMobRouteRemarks("");
    setMobClosureRemarks("");
  }, [selectedComplaint]);

  // Splash timeout
  useEffect(() => {
    const timer = setTimeout(() => {
      setSplashDone(true);
      setScreen('login');
      generateCaptcha();
    }, 2800);
    return () => clearTimeout(timer);
  }, []);

  // Auto switch default selected category to first enabled department
  useEffect(() => {
    if (appTab === 'create_complaint' && departments && departments.length > 0) {
      const firstEnabled = departments.find(d => d.enabled !== false);
      if (firstEnabled) {
        setCompCategory(firstEnabled.name as MaintenanceCategory);
      }
    }
  }, [appTab, departments]);

  // Update photograph capture options based on department select
  useEffect(() => {
    if (compCategory === 'Environment & Housekeeping') {
      setCompSubcat('Garbage');
    } else if (compCategory === 'Electrical Maintenance') {
      setCompSubcat('Wiring');
    } else if (compCategory === 'Civil Maintenance') {
      setCompSubcat('Building maintenance');
    } else if (compCategory === 'Medical Maintenance') {
      setCompSubcat('Hospital cleanliness');
    } else if (compCategory === 'RPF SECURITY') {
      setCompSubcat('Security issues');
    } else if (compCategory) {
      const possible = subcategories[compCategory as MaintenanceCategory] || ["General Cleaning", "Urgent Maintenance", "Other Issue"];
      setCompSubcat(possible[0]);
    }
  }, [compCategory]);

  const subcategories: Record<MaintenanceCategory, string[]> = {
    'Environment & Housekeeping': ['Garbage', 'Scrap', 'Sanitation'],
    'Electrical Maintenance': ['Wiring', 'Fittings', 'Electrical faults'],
    'Civil Maintenance': ['Building maintenance', 'Shop floor maintenance'],
    'Medical Maintenance': ['Hospital cleanliness', 'Biomedical waste'],
    'RPF SECURITY': ['Theft', 'Fire', 'Unauthorized access', 'Security issues']
  };

  // Mock Photograph views based on Category
  const getSubcategoryImages = (sub: string) => {
    switch (sub) {
      case 'Garbage': return "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=300&auto=format&fit=crop&q=60";
      case 'Scrap': return "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=300&auto=format&fit=crop&q=60";
      case 'Wiring': return "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=300&auto=format&fit=crop&q=60";
      case 'Building maintenance': return "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=300&auto=format&fit=crop&q=60";
      default: return "https://images.unsplash.com/photo-1516216628859-9bccecad13ca?w=300&auto=format&fit=crop&q=60";
    }
  };

  const [showGpsModal, setShowGpsModal] = useState(false);
  const [gpsPermissionGranted, setGpsPermissionGranted] = useState(false);
  const [pendingTrigger, setPendingTrigger] = useState<{ type: 'real' | 'sim'; event?: any } | null>(null);

  const completeLivePhotoCapture = () => {
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      const img = getSubcategoryImages(compSubcat);
      setCapturedImage(img);
      setCameraCaptured(true);
      showToast("Live Geo-Tagged Photo captured & locked", true);
    }, 900);
  };

  const completeRealCameraCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLoading(true);
      const reader = new FileReader();
      reader.onloadend = () => {
        setCapturedImage(reader.result as string);
        setCameraCaptured(true);
        setLoading(false);
        showToast("Live Mobile Camera Photo captured successfully!", true);
      };
      reader.onerror = () => {
        setLoading(false);
        showToast("Error processing captured photo.", false);
      };
      reader.readAsDataURL(file);
    }
  };

  // Native trigger photo capture
  const handleLivePhotoCapture = () => {
    if (gpsPermissionGranted) {
      completeLivePhotoCapture();
    } else {
      setPendingTrigger({ type: 'sim' });
      setShowGpsModal(true);
    }
  };

  // Real mobile camera hardware helper
  const handleRealCameraCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.persist();
    if (gpsPermissionGranted) {
      completeRealCameraCapture(e);
    } else {
      setPendingTrigger({ type: 'real', event: e });
      setShowGpsModal(true);
    }
  };

  const handleGrantGpsPermission = () => {
    setShowGpsModal(false);
    setGpsPermissionGranted(true);
    
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          if (onUpdateSimulatedLocation) {
            onUpdateSimulatedLocation(position.coords.latitude, position.coords.longitude);
          }
          showToast("GPS Coordinate Lock updated actively!", true);
          setTimeout(() => {
            if (pendingTrigger) {
              if (pendingTrigger.type === 'sim') {
                completeLivePhotoCapture();
              } else if (pendingTrigger.type === 'real' && pendingTrigger.event) {
                completeRealCameraCapture(pendingTrigger.event);
              }
            }
            setPendingTrigger(null);
          }, 100);
        },
        (error) => {
          showToast("GPS active (using fallback simulated coordinate tags)", true);
          setTimeout(() => {
            if (pendingTrigger) {
              if (pendingTrigger.type === 'sim') {
                completeLivePhotoCapture();
              } else if (pendingTrigger.type === 'real' && pendingTrigger.event) {
                completeRealCameraCapture(pendingTrigger.event);
              }
            }
            setPendingTrigger(null);
          }, 100);
        }
      );
    } else {
      showToast("GPS simulation completed", true);
      setTimeout(() => {
        if (pendingTrigger) {
          if (pendingTrigger.type === 'sim') {
            completeLivePhotoCapture();
          } else if (pendingTrigger.type === 'real' && pendingTrigger.event) {
            completeRealCameraCapture(pendingTrigger.event);
          }
        }
        setPendingTrigger(null);
      }, 100);
    }
  };

  const handleVerifyHrmsId = async () => {
    if (!registerHrmsId.trim()) {
      setErrorMessage("Please enter a valid HRMS ID first.");
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/auth/lookup-hrms?hrmsId=${encodeURIComponent(registerHrmsId.trim())}`);
      const data = await res.json();
      setLoading(false);
      if (res.ok) {
        setHrmsVerified(true);
        setVerifiedHrmsDetails(data.employee);
        setRegisterId(data.employee.id || "");
        setRegisterName(data.employee.name || "");
        showToast("HRMS ID Verified! Please check prefilled details below.", true);
      } else {
        setHrmsVerified(false);
        setVerifiedHrmsDetails(null);
        setErrorMessage(data.error || "HRMS ID not found in database. Check correctness or contact Admin.");
      }
    } catch (e) {
      setLoading(false);
      setErrorMessage("Error connecting with rest master registry service.");
    }
  };

  const handleGoogleAuthenticate = async (email: string, fullName: string) => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const isRegistering = googleAuthMode === 'register';
      const bodyPayload: any = {
        email: email.toLowerCase().trim(),
        name: fullName,
        profilePhotoUrl: registerSelfie || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(fullName)}`
      };

      if (!isRegistering && loginId.trim()) {
        bodyPayload.hrmsId = loginId.trim();
      }

      if (isRegistering) {
        if (!registerHrmsId.trim() || !hrmsVerified) {
          setErrorMessage("You must verify your HRMS ID first before linking a Google account.");
          setGoogleModalOpen(false);
          setLoading(false);
          return;
        }
        if (!registerMobile.trim() || registerMobile.length !== 10) {
          setErrorMessage("Please fill in a valid 10-digit Mobile Number. It is mandatory for registration.");
          setGoogleModalOpen(false);
          setLoading(false);
          return;
        }
        bodyPayload.hrmsId = registerHrmsId.trim();
        bodyPayload.mobile = registerMobile.trim();
        bodyPayload.officeShopNumber = registerOfficeShopNumber.trim();
        bodyPayload.shopSection = registerShopSection.trim();
      }

      const res = await fetch("/api/auth/google-authenticate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyPayload)
      });

      const data = await res.json();
      setLoading(false);
      setGoogleModalOpen(false);

      if (res.ok) {
        showToast(data.message || "Google Authentication successful!", true);
        localStorage.setItem("clw_enhm_token", data.token);
        
        if (isRegistering) {
          // Display registration success details screen
          setRegistrationSuccessData({
            hrmsId: data.user.hrmsId || registerHrmsId.trim(),
            name: data.user.name,
            mobile: data.user.mobile,
            email: data.user.email
          });
          onLoginSuccess(data.user); // update parent React container state
          setScreen('registration-success');
        } else {
          // Normal login langsung masuk dashboard
          if (rememberMe) {
            localStorage.setItem("clw_saved_hrms_id", loginId);
            localStorage.setItem("clw_remember_me", "true");
          } else {
            localStorage.removeItem("clw_saved_hrms_id");
            localStorage.removeItem("clw_remember_me");
          }
          onLoginSuccess(data.user);
          setScreen('app');
          setAppTab('dashboard');
        }

        // Reset registration fields
        setRegisterHrmsId("");
        setHrmsVerified(false);
        setVerifiedHrmsDetails(null);
        setRegisterMobile("");
        setRegisterEmail("");
        setRegisterOfficeShopNumber("");
        setRegisterShopSection("");
        setRegisterSelfie(null);
        setRegisterPassword("");
        setRegisterConfirmPassword("");
      } else {
        setErrorMessage(data.error || "Google authentication failed.");
        showToast(data.error || "Google authentication failed.", false);
      }
    } catch (err) {
      setLoading(false);
      setGoogleModalOpen(false);
      setErrorMessage("Network error connecting to Backend Google services.");
      showToast("Network error connecting to Backend Google services.", false);
    }
  };

  // Handle register submission
  const handleRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Validate fields
    if (!hrmsVerified || !verifiedHrmsDetails) {
      setErrorMessage("HRMS ID verification is mandatory. Please enter and verify your HRMS ID first.");
      return;
    }
    if (!registerMobile || !registerEmail || !registerPassword || !registerConfirmPassword) {
      setErrorMessage("All fields are mandatory");
      return;
    }
    if (registerMobile.length !== 10 || !/^\d+$/.test(registerMobile)) {
      setErrorMessage("Mobile number must be exactly 10 digits");
      return;
    }
    if (!registerEmail.includes("@")) {
      setErrorMessage("A valid Email Address is essential");
      return;
    }
    if (registerPassword !== registerConfirmPassword) {
      setErrorMessage("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: registerId.toUpperCase().trim(),
          name: registerName,
          password: registerPassword,
          email: registerEmail.toLowerCase().trim(),
          whatsappMobile: registerMobile,
          profilePhotoUrl: registerSelfie,
          hrmsId: registerHrmsId.trim(),
          officeShopNumber: registerOfficeShopNumber.trim(),
          shopSection: registerShopSection.trim()
        })
      });
      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        setErrorMessage(data.error || "Registration failed");
      } else {
        setPendingVerificationEmail(registerEmail.toLowerCase().trim());
        setPendingVerificationMobile(registerMobile);
        setSimulatedOTP(data.simulatedOTP);
        setOtpCode("");
        setOtpExpirySeconds(300);
        showToast("Email OTP Sent!", true);
        setScreen('otp');
      }
    } catch (err) {
      setLoading(false);
      setErrorMessage("Network error connecting to Backend rest APIs");
    }
  };

  // Handle verify otp 
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpCode) return;

    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: pendingVerificationEmail,
          otp: otpCode
        })
      });
      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        setErrorMessage(data.error || "Invalid OTP code entered");
      } else {
        showToast("Activation Success! Redirecting...", true);
        setScreen('login');
        generateCaptcha();
      }
    } catch (err) {
      setLoading(false);
      setErrorMessage("Verification server communication fails");
    }
  };

  // Handle Resend OTP Code
  const handleResendOTP = async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: pendingVerificationEmail })
      });
      const data = await res.json();
      setLoading(false);
      if (res.ok) {
        setSimulatedOTP(data.simulatedOTP);
        setOtpExpirySeconds(300);
        showToast("Fresh Code sent successfully over Email sandbox", true);
      }
    } catch (err) {
      setLoading(false);
      setErrorMessage("Failed to trigger API response code");
    }
  };

  // Direct Sandbox login helper
  const handleSandboxDirectLogin = async (id: string, pass: string) => {
    setErrorMessage(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          password: pass,
          captchaAnswer: (captchaNum1 + captchaNum2).toString(),
          captchaToken: captchaNum1 + captchaNum2
        })
      });
      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        setErrorMessage(data.error || "Bypass login failed");
      } else {
        onLoginSuccess(data.user);
        showToast(`Welcome back, ${data.user.name}!`, true);
        setScreen('app');
        setAppTab('dashboard');
      }
    } catch (err) {
      setLoading(false);
      setErrorMessage("Could not contact auth service on port 3000");
    }
  };

  // Dynamic login Handler
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!loginId || !loginPassword) {
      setErrorMessage("HRMS ID and Password are required");
      return;
    }

    if (captchaInput !== (captchaNum1 + captchaNum2).toString()) {
      setErrorMessage("Anti-bot CAPTCHA calculation is incorrect");
      generateCaptcha();
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: loginId.trim(),
          password: loginPassword,
          captchaAnswer: captchaInput,
          captchaToken: captchaNum1 + captchaNum2
        })
      });
      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        setErrorMessage(data.error || "Unauthorized login details");
        generateCaptcha();
      } else {
        // Logged in!
        onLoginSuccess(data.user);
        showToast(`Welcome back, ${data.user.name}!`, true);
        setScreen('app');
        setAppTab('dashboard');
      }
    } catch (err) {
      setLoading(false);
      setErrorMessage("Could not contact auth service on port 3000");
    }
  };

  // Forgot password triggers
  const handleForgotRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!forgotId || !forgotEmail) {
      setErrorMessage("Control Number and Email address are required");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ controlNumber: forgotId.toUpperCase().trim(), email: forgotEmail.toLowerCase().trim() })
      });
      const data = await res.json();
      setLoading(false);
      if (!res.ok) {
        setErrorMessage(data.error || "Reset validation failed");
      } else {
        setSimulatedOTP(data.simulatedOTP);
        setForgotMode('reset');
        showToast("Password Reset OTP sent on registered Email!", true);
      }
    } catch (err) {
      setLoading(false);
      setErrorMessage("Error communicating with reset systems");
    }
  };

  const handleForgotReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!forgotOtp || !forgotNewPassword) {
      setErrorMessage("Verify OTP and New Password cannot be empty");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: forgotEmail.toLowerCase().trim(),
          otp: forgotOtp,
          newPassword: forgotNewPassword
        })
      });
      const data = await res.json();
      setLoading(false);
      if (!res.ok) {
        setErrorMessage(data.error || "Reset failed");
      } else {
        showToast("Password updated successfully! Welcome.", true);
        setScreen('login');
        generateCaptcha();
        setForgotId("");
        setForgotEmail("");
        setForgotOtp("");
        setForgotNewPassword("");
        setForgotMode('request');
      }
    } catch (err) {
      setLoading(false);
      setErrorMessage("Auth failure during reset communication");
    }
  };

  // Profile fields updating
  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/users/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: currentUser.id,
          designation: profileDesignation,
          department: profileDepartment,
          email: profileEmail,
          shop: profileShop
        })
      });
      const data = await res.json();
      setLoading(false);
      if (res.ok) {
        onLoginSuccess(data.user);
        showToast("Profile saved in database!", true);
        setAppTab('profile');
      } else {
        setErrorMessage(data.error || "Could not save profile details");
      }
    } catch (err) {
      setLoading(false);
      setErrorMessage("Network errors while updating details");
    }
  };

  // Registering a new Complaint is geolocated and geofenced 
  const handleComplaintRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Mandatories
    if (!compDesc) {
      const msg = "Complaint description is a mandatory field";
      setErrorMessage(msg);
      alert(`⚠️ COMPLAINT INVALID:\n\n${msg}`);
      return;
    }

    let finalPhoto = capturedImage;
    if (!cameraCaptured || !finalPhoto) {
      // Auto-assign appropriate default category image as a fallback to ensure smooth submission on mobile browsers
      finalPhoto = getSubcategoryImages(compSubcat);
    }

    setLoading(true);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: compSubcat,
          description: compDesc,
          category: compCategory,
          subcategory: compSubcat,
          latitude: simulateLocation.lat,
          longitude: simulateLocation.lng,
          photoUrl: finalPhoto,
          severity: "Medium",
          complainantId: currentUser?.id,
          complainantName: currentUser?.name,
          complainantMobile: currentUser?.mobile
        })
      });
      const data = await res.json();
      setLoading(false);

      if (!res.ok) {
        // Output clean geofencing boundary errors
        const errMsg = data.error || "Unable to register complaint";
        setErrorMessage(errMsg);
        alert(`❌ COMPLAINT SUBMISSION FAILED:\n\n${errMsg}`);
      } else {
        // Success
        showToast("Complaint registered successfully! Locked.", true);
        alert(`🎉 COMPLAINT VALID & SUBMITTED SUCCESSFULLY!\n\nTicket ID: ${data.complaint.id}\nDepartment: ${compCategory}\nCategory: ${compSubcat}\nStatus: Submitted\n\nYour complaint has been successfully verified, geofenced, and locked!`);
        addNotificationGlobal(
          `🔴 New Complaint Lodged`,
          `Your ticket for ${compCategory} (${compSubcat}) has been geofenced inside CLW zone successfully.`,
          'STATUS_CHANGE'
        );
        
        // Trigger reload of user complaints local list
        setComplaints(prev => [data.complaint, ...prev]);

        // Cleanup
        setCompDesc("");
        setCameraCaptured(false);
        setCapturedImage(null);
        setAppTab('complaints');
      }
    } catch (err) {
      setLoading(false);
      setErrorMessage("Error submitting complaint to REST core models");
      alert(`❌ NETWORK ERROR:\n\nFailed to establish connection to the Indian Railways CLW database server.`);
    }
  };

  // Complainant confirmation workflow feedback resolve action
  const handleConfirmResolution = async (confirmed: boolean) => {
    if (!selectedComplaint) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/complaints/${selectedComplaint.id}/user-confirm`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          confirmed,
          remarks: feedbackRemarks || (confirmed ? "User verified resolution" : "User disputed resolution"),
          userName: currentUser?.name
        })
      });
      const data = await res.json();
      setLoading(false);
      if (res.ok) {
        setSelectedComplaint(data.complaint);
        // Refresh local items
        setComplaints(prev => prev.map(c => c.id === selectedComplaint.id ? data.complaint : c));
        showToast(confirmed ? "Work Confirmed and Finalized!" : "Re-opened for Administration review", true);
        setFeedbackRemarks("");
      }
    } catch (err) {
      setLoading(false);
      showToast("Verification failed", false);
    }
  };

  const getSeverityBadge = (sev: string) => {
    switch (sev) {
      case 'Emergency': return 'bg-red-500 text-white animate-pulse';
      case 'High': return 'bg-orange-500 text-white';
      case 'Medium': return 'bg-amber-500 text-white';
      case 'Low': return 'bg-sky-500 text-white';
      default: return 'bg-slate-500 text-white';
    }
  };

  return (
    <div className="w-full min-h-screen bg-slate-950 flex flex-col">
      {/* Container visual layout */}
      <div className="relative w-full flex-grow bg-slate-950 flex flex-col overflow-hidden">
        
        {/* Mobile Main Iframe Simulated Screen content wrapper */}
        <div className="flex-1 bg-slate-50 text-slate-950 flex flex-col relative overflow-y-auto">
          
          {/* Action Toasts alert */}
          {toastMessage && (
            <div className={`absolute top-4 left-4 right-4 z-50 p-2.5 rounded-lg shadow-lg flex items-center gap-2 text-xs font-semibold animate-bounce ${isSuccessToast ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'}`}>
              <CheckCircle className="w-4 h-4 flex-shrink-0" />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* SCREEN 1: SPLASH VIEW */}
          {screen === 'splash' && (
            <div className="flex-grow flex flex-col justify-center items-center bg-gradient-to-b from-emerald-900 to-teal-950 text-white px-6 text-center select-none animate-fade-in">
              <div className="w-24 h-24 rounded-full bg-white p-2 flex items-center justify-center shadow-xl mb-4 border-2 border-emerald-400 animate-float">
                {/* Simulated beautiful Green Jungle Logo */}
                <img 
                  src="https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?w=120&auto=format&fit=crop&q=80" 
                  alt="Green Jungle Logo" 
                  className="rounded-full w-20 h-20 object-cover"
                  referrerPolicy="no-referrer"
                />
              </div>
              <h2 className="text-xl font-display font-extrabold tracking-tight text-white mb-1.5 leading-tight">Environment & Housekeeping Management</h2>
              <div className="h-[3px] w-20 bg-emerald-400 rounded-full mb-3"></div>
              <p className="text-[9.5px] tracking-widest uppercase text-emerald-300 font-extrabold">CLW Green Campus Hub</p>
              <p className="text-[9.5px] text-emerald-250 mt-2 font-mono">Securing Sustainable Eco Loco Shops</p>
              
              <div className="absolute bottom-10 flex flex-col items-center">
                <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin mb-2"></div>
                <span className="text-[9px] text-emerald-350 font-mono">Securing Green Campus Jurisdictions</span>
              </div>
            </div>
          )}

          {/* SCREEN 2: LOGIN VIEW (Moves above keyboard effect configured, styled 100% light theme) */}
          {screen === 'login' && (
            <div className="flex-1 flex flex-col justify-between p-6 relative min-h-[550px] transition-colors duration-305 bg-slate-50 text-slate-900">
              
              {/* Collapsible Header block */}
              <div className={`text-center select-none transition-all duration-300 ${keyboardActive ? 'opacity-0 h-0 overflow-hidden mt-0 mb-0 pointer-events-none scale-95' : 'opacity-100 h-auto mt-2 mb-1'}`}>
                <div className="flex justify-center gap-1.5 items-center font-bold mb-0.5 text-emerald-800">
                  <p className="font-display text-md font-extrabold tracking-tight">Environment & Housekeeping</p>
                </div>
                <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Employee Portal</p>
              </div>

              {/* Form card pushes up standard layout if focused */}
              <div className="mx-auto max-w-[290px] w-full transition-all duration-300 bg-white border-slate-200 text-slate-900 shadow-md p-5 rounded-2xl border">
                <h3 className="font-semibold text-xs mb-3.5 text-center border-b pb-1.5 text-slate-800 border-slate-100">Please sign in</h3>
                
                {errorMessage && (
                  <div className="mb-3 p-2 bg-red-50 border border-red-200 text-red-600 rounded text-[11px] font-medium flex flex-col gap-1.5 animate-fadeIn">
                    <div className="flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-red-550" />
                      <span>{errorMessage}</span>
                    </div>
                    {/* Prompt unregistered users if identity checks fail */}
                    {(errorMessage.toLowerCase().includes("not found") || 
                      errorMessage.toLowerCase().includes("not registered") || 
                      errorMessage.toLowerCase().includes("no registered") || 
                      errorMessage.toLowerCase().includes("unauthorized") ||
                      errorMessage.toLowerCase().includes("mismatch") ||
                      errorMessage.toLowerCase().includes("invalid")) && loginId && (
                      <div className="mt-1.5 pt-1.5 border-t border-red-100 text-slate-850">
                        <p className="text-[10px] font-bold text-red-700 leading-normal">
                          Do you want to register with this HRMS ID: <code className="font-mono bg-red-100/70 px-1 py-0.2 rounded text-red-800 font-extrabold">{loginId}</code>?
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setRegisterHrmsId(loginId);
                            setScreen('register');
                            setErrorMessage(null);
                            // Auto highlight/verify after screen transition
                            setTimeout(async () => {
                              try {
                                await handleVerifyHrmsId();
                              } catch (e) {}
                            }, 350);
                          }}
                          className="mt-1.5 w-full bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-[9.5px] py-1 px-1.5 rounded transition shadow-sm text-center cursor-pointer uppercase tracking-wider"
                        >
                          Yes, Register with {loginId}
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <div className="space-y-3 mb-3.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase mb-1 text-slate-600">HRMS ID</label>
                    <div className="relative">
                       <UserIcon className="absolute left-2.5 top-2.5 w-4 h-4 text-slate-400" />
                      <input 
                        type="text" 
                        onFocus={() => setKeyboardActive(true)}
                        onBlur={() => setKeyboardActive(false)}
                        value={loginId}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "");
                          setLoginId(val);
                          if (rememberMe) {
                            localStorage.setItem("clw_saved_hrms_id", val);
                          }
                        }}
                        placeholder="e.g. HQ0001" 
                        className="w-full rounded-lg py-1.5 pl-9 pr-3 text-xs focus:ring-2 focus:ring-sky-500 outline-none transition-all bg-slate-50 border border-slate-300 text-slate-950 placeholder-slate-400"
                      />
                    </div>
                  </div>

                  {/* Captcha Block - Single Horizontal Row layout */}
                  <div className="p-2 rounded-xl border transition-all bg-slate-50 border-slate-200 text-xs">
                    <div className="flex items-center justify-between gap-1.5">
                      {/* CAPTCHA Text Challenge */}
                      <div className="flex items-center gap-1.5 shrink-0 select-none">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 font-sans">CAPTCHA:</span>
                        <div className="px-2 py-0.5 rounded font-mono font-extrabold tracking-tight text-xs bg-slate-200 text-slate-800 border border-slate-300">
                          {captchaNum1} + {captchaNum2}
                        </div>
                        <span className="text-xs font-bold text-slate-500">=</span>
                      </div>

                      {/* CAPTCHA Input Field (Answer) */}
                      <input 
                        type="number"
                        onFocus={() => setKeyboardActive(true)}
                        onBlur={() => setKeyboardActive(false)}
                        value={captchaInput}
                        onChange={(e) => setCaptchaInput(e.target.value)}
                        placeholder="Answer"
                        className="flex-1 min-w-[50px] rounded py-1 px-1.5 text-xs text-center font-bold outline-none focus:ring-1 focus:ring-sky-500 bg-white border border-slate-300 text-slate-950 placeholder-slate-400"
                      />

                      {/* CAPTCHA Reload Action */}
                      <button 
                        type="button" 
                        onClick={generateCaptcha} 
                        className="p-1.5 rounded transition-all text-sky-600 hover:text-sky-850 hover:bg-slate-200/50"
                        title="Get new captcha"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Save credentials option */}
                <div className="flex items-center gap-2 px-1 mb-3.5 select-none text-[11px]">
                  <input
                    id="save_credentials_cb"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => {
                      const val = e.target.checked;
                      setRememberMe(val);
                      if (val) {
                        localStorage.setItem("clw_remember_me", "true");
                        localStorage.setItem("clw_saved_hrms_id", loginId);
                      } else {
                        localStorage.removeItem("clw_remember_me");
                        localStorage.removeItem("clw_saved_hrms_id");
                      }
                    }}
                    className="w-3.5 h-3.5 accent-sky-600 rounded bg-slate-100 border border-slate-300 transition cursor-pointer"
                  />
                  <label htmlFor="save_credentials_cb" className="font-semibold cursor-pointer text-[10.5px] text-slate-650 hover:text-slate-850">
                    Save credentials for re-login again
                  </label>
                </div>

                {/* Google Authenticate Button - Only sign in option */}
                <button
                  type="button"
                  onClick={() => {
                    if (!loginId.trim()) {
                      setErrorMessage("HRMS ID is required to login.");
                      return;
                    }
                    if (captchaInput !== (captchaNum1 + captchaNum2).toString()) {
                      setErrorMessage("Anti-bot CAPTCHA calculation is incorrect.");
                      generateCaptcha();
                      return;
                    }
                    setErrorMessage(null);
                    setGoogleAuthMode('login');
                    setGoogleModalOpen(true);
                  }}
                  className="w-full py-2.5 rounded-lg text-xs font-semibold shadow transition-all flex items-center justify-center gap-2 border cursor-pointer bg-white hover:bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-300"
                >
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                    <path fill="#EA4335" d="M12.24 10.285V13.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.578-7.859-8s3.53-8 7.859-8c2.46 0 4.105 1.025 5.047 1.926l2.427-2.334C18.155 1.402 15.39 0 12.24 0 5.58 0 0 5.37 0 12s5.58 12 12.24 12c6.96 0 11.57-4.814 11.57-11.79 0-.79-.084-1.39-.188-1.925H12.24z"/>
                  </svg>
                  <span>Sign In with Google</span>
                </button>

                {/* Don't have an activated account id? Register now - Shifted BELOW Sign in with Google option */}
                <div className="text-center mt-3.5 pt-2 mb-0.5 border-t border-slate-100 select-none">
                  <span className="text-[10.5px] text-slate-550">Don't have activated account id? </span>
                  <button 
                    type="button"
                    onClick={() => {
                      setScreen('register');
                      setErrorMessage(null);
                    }} 
                    className="text-[10.5px] font-bold text-sky-800 hover:text-sky-900 hover:underline"
                  >
                    Register now
                  </button>
                </div>
              </div>

              {/* Collapsible Sandbox Logins and Help line (moved out of card) */}
              <div className="text-center p-2 mb-1 select-none">
                {/* Instant Sandbox Logins panel */}
                <div className={`transition-all duration-305 ${keyboardActive ? 'opacity-0 h-0 overflow-hidden mt-0 pointer-events-none' : 'opacity-100 h-auto'}`}>
                  <div className="mt-1 p-2 border border-slate-200 rounded-lg text-[9px] bg-slate-100 text-slate-600 max-w-[290px] mx-auto">
                    <div className="font-bold uppercase mb-1">Sandbox Super-Bypass Logins:</div>
                    <div className="grid grid-cols-2 gap-1 font-mono">
                      <button 
                        onClick={() => handleSandboxDirectLogin("CLW9001", "user123")}
                        className="border rounded px-1.5 py-1 text-left transition-all bg-white border-slate-250 hover:bg-slate-50 text-slate-700"
                        type="button"
                      >
                        👤 Dilip (User)
                      </button>
                      <button 
                        onClick={() => handleSandboxDirectLogin("CLW0001", "admin123")}
                        className="border rounded px-1.5 py-1 text-left transition-all bg-white border-slate-250 hover:bg-slate-50 text-slate-700"
                        type="button"
                      >
                        ⚙️ Rajesh (S.Admin)
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SCREEN 3: REGISTER SCREEN */}
          {screen === 'register' && (
            <div className="flex-1 p-4 flex flex-col justify-between bg-slate-50">
              <div className="flex items-center gap-1.5 mb-2">
                <button onClick={handleMobileGoBack} className="p-1 rounded-full text-slate-600 hover:bg-slate-200 cursor-pointer">
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <span className="font-bold text-xs text-slate-800">New Registration</span>
              </div>

              <div className="bg-white p-4 rounded-xl shadow-sm border overflow-y-auto max-h-[395px] md:max-h-[440px]">
                <p className="text-[9px] text-slate-500 mb-2 leading-tight">Fill up your HRMS details first to activate your ticket-logging profile instantly.</p>
                
                {errorMessage && (
                  <div className="mb-2 p-1.5 bg-red-50 border border-red-200 text-red-655 rounded text-[10px] font-medium leading-none">
                    {errorMessage}
                  </div>
                )}

                <div className="space-y-2 text-left">
                  <div>
                    <label className="block text-[9px] font-bold text-slate-600 uppercase mb-0.5">Enter HRMS ID (Mandatory)</label>
                    <div className="flex gap-1">
                      <input 
                        type="text" 
                        value={registerHrmsId}
                        onChange={(e) => setRegisterHrmsId(e.target.value.toUpperCase().trim())}
                        placeholder="e.g. HR0021A" 
                        className="flex-1 bg-slate-50 border rounded-md py-1 px-2.5 text-xs outline-none focus:ring-1 focus:ring-sky-500 text-slate-900"
                      />
                      <button 
                        type="button"
                        onClick={handleVerifyHrmsId}
                        className="bg-sky-800 hover:bg-sky-950 text-white font-bold text-[10px] px-2.5 rounded-md shrink-0 cursor-pointer active:scale-95 transition-transform"
                      >
                        Verify ID
                      </button>
                    </div>
                  </div>

                  {hrmsVerified && verifiedHrmsDetails ? (
                    <>
                      {/* Verified details printout */}
                      <div className="p-2.5 bg-sky-50 border border-sky-200/60 rounded-xl space-y-1.5 text-[11px] text-slate-700">
                        <p className="font-extrabold text-sky-800 text-xs flex items-center gap-1 mb-1 animate-pulse">
                          ℹ Please verify your details:
                        </p>
                        <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-left">
                          <div><strong className="text-slate-450 uppercase text-[9px] block">Full Name</strong> <span className="text-slate-900 font-semibold">{verifiedHrmsDetails.name}</span></div>
                          <div><strong className="text-slate-450 uppercase text-[9px] block">Control Number</strong> <span className="text-slate-900 font-semibold font-mono">{verifiedHrmsDetails.id}</span></div>
                          <div><strong className="text-slate-450 uppercase text-[9px] block">Gender</strong> <span className="text-slate-800">{verifiedHrmsDetails.gender}</span></div>
                          <div><strong className="text-slate-450 uppercase text-[9px] block">Officer Type</strong> <span className="text-slate-800">{verifiedHrmsDetails.officerType || "N/A"}</span></div>
                          <div><strong className="text-slate-450 uppercase text-[9px] block">Department</strong> <span className="text-slate-800">{verifiedHrmsDetails.department}</span></div>
                          <div><strong className="text-slate-450 uppercase text-[9px] block">Designation</strong> <span className="text-slate-800">{verifiedHrmsDetails.designation}</span></div>
                        </div>
                      </div>

                      {/* Collect custom data inputs above Google Account button */}
                      <div className="space-y-2">
                        <div>
                          <label className="block text-[9px] font-bold text-slate-600 uppercase mb-0.5">Mobile Number (Mandatory)</label>
                          <input 
                            type="text" 
                            maxLength={10}
                            value={registerMobile}
                            onChange={(e) => setRegisterMobile(e.target.value.replace(/\D/g, ""))}
                            placeholder="Type 10-digit mobile" 
                            className="w-full bg-slate-50 border rounded-md py-1 px-2.5 text-xs outline-none focus:ring-1 focus:ring-sky-500 text-slate-900"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 text-left">
                          <div>
                            <label className="block text-[9px] font-bold text-slate-600 uppercase mb-0.5 font-sans">Office Room (Opt)</label>
                            <input 
                              type="text" 
                              value={registerOfficeShopNumber}
                              onChange={(e) => setRegisterOfficeShopNumber(e.target.value)}
                              placeholder="Shop 19" 
                              className="w-full bg-slate-50 border rounded-md py-1 px-2 text-[11px] outline-none focus:ring-1 focus:ring-sky-500 text-slate-900"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-slate-600 uppercase mb-0.5">Section (Opt)</label>
                            <input 
                              type="text" 
                              value={registerShopSection}
                              onChange={(e) => setRegisterShopSection(e.target.value)}
                              placeholder="Welding Spot" 
                              className="w-full bg-slate-50 border rounded-md py-1 px-2 text-[11px] outline-none focus:ring-1 focus:ring-sky-500 text-slate-900"
                            />
                          </div>
                        </div>

                        {/* Optional selfie capture */}
                        <div className="scale-95 origin-top mb-1">
                          <SelfieCapture value={registerSelfie} onChange={setRegisterSelfie} />
                        </div>
                      </div>

                      {/* Instant SSO Google Registration Option placed at bottom */}
                      <div className="p-2.5 bg-gradient-to-br from-sky-50/70 to-indigo-50/70 border border-sky-100 rounded-lg space-y-1.5 text-center mt-1 shadow-xs select-none">
                        <div className="flex items-center justify-center gap-1 text-[10px] font-extrabold text-sky-850 uppercase tracking-wider">
                          <span className="flex h-1.5 w-1.5 relative">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-sky-600"></span>
                          </span>
                          <span>Instant Profile Activation Linking</span>
                        </div>
                        
                        <button
                          type="button"
                          onClick={() => {
                            if (!registerMobile || registerMobile.length !== 10) {
                              setErrorMessage("Entering a valid 10-digit Mobile Number is mandatory.");
                              showToast("A valid 10-digit Mobile Number is required.", false);
                              return;
                            }
                            setGoogleAuthMode('register');
                            setGoogleModalOpen(true);
                          }}
                          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-1.5 px-3 rounded-lg shadow-xs flex justify-center items-center gap-2 transition active:scale-[0.98] cursor-pointer text-[10px]"
                        >
                          <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                            <path fill="#ffffff" d="M12.24 10.285V13.4h6.887c-.275 1.565-1.88 4.604-6.887 4.604-4.33 0-7.859-3.578-7.859-8s3.53-8 7.859-8c2.46 0 4.105 1.025 5.047 1.926l2.427-2.334C18.155 1.402 15.39 0 12.24 0 5.58 0 0 5.37 0 12s5.58 12 12.24 12c6.96 0 11.57-4.814 11.57-11.79 0-.79-.084-1.39-.188-1.925H12.24z"/>
                          </svg>
                          <span>Establish SSO Sign-Up</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="py-4 text-center text-slate-405 select-none space-y-1.5 border border-dashed rounded-lg bg-slate-50">
                      <p className="text-lg">🔒</p>
                      <p className="text-[10px] font-bold text-slate-505">Please verify your HRMS ID above first.</p>
                      <p className="text-[8px] text-slate-400 leading-none">Matching database record unlocks profile activation instantly.</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="text-center p-1 text-[11px] text-slate-505 select-none">
                Already registered? <button onClick={() => setScreen('login')} className="font-bold text-sky-800 hover:underline">Log in</button>
              </div>
            </div>
          )}

          {screen === 'registration-success' && registrationSuccessData && (
            <div className="flex-1 p-6 flex flex-col justify-between bg-slate-50 overflow-y-auto">
              <div className="flex items-center gap-2 mb-3">
                <span className="font-bold text-sm text-slate-800">Registration Success Status</span>
              </div>

              <div className="bg-white p-5 rounded-2xl shadow-xl border text-center my-auto space-y-4">
                <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center mx-auto border-4 border-emerald-50 shadow-sm">
                  <svg className="w-8 h-8 text-emerald-600 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                  </svg>
                </div>

                <div className="space-y-1.5">
                  <h3 className="font-extrabold text-base text-slate-900 tracking-tight">Account Active now!</h3>
                  <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-850 rounded-xl text-xs font-semibold leading-relaxed">
                    🎉 You have successfully registered with HRMS ID, Name, Mobile no.
                  </div>
                </div>

                <div className="border hover:border-slate-300 rounded-xl p-3.5 bg-slate-50/50 space-y-2 text-left text-xs text-slate-700">
                  <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-2 border-b pb-1 select-none">Registration Details:</p>
                  <div>
                    <span className="text-slate-450 text-[10px] uppercase font-semibold block">Verified HRMS ID</span>
                    <strong className="text-slate-900 font-mono font-bold text-sm">{registrationSuccessData.hrmsId}</strong>
                  </div>
                  <div>
                    <span className="text-slate-450 text-[10px] uppercase font-semibold block">Full Name</span>
                    <strong className="text-indigo-955 font-bold">{registrationSuccessData.name}</strong>
                  </div>
                  <div>
                    <span className="text-slate-450 text-[10px] uppercase font-semibold block">Mobile Number</span>
                    <strong className="text-slate-900 font-mono">{registrationSuccessData.mobile}</strong>
                  </div>
                  <div>
                    <span className="text-slate-450 text-[10px] uppercase font-semibold block">Linked SSO Email</span>
                    <span className="text-slate-600 font-mono text-[11px] truncate block">{registrationSuccessData.email}</span>
                  </div>
                </div>

                <div className="space-y-2 select-none">
                  <button
                    type="button"
                    onClick={() => {
                      setScreen('app');
                      setAppTab('dashboard');
                    }}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-bold py-2.5 px-4 rounded-xl text-xs shadow-md transition-all active:scale-[0.98] cursor-pointer"
                  >
                    Go to Portal Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setScreen('login');
                      generateCaptcha();
                    }}
                    className="w-full bg-slate-100 hover:bg-slate-200 active:bg-slate-300 text-slate-700 font-semibold py-2 px-4 rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Back to Secure Sign In
                  </button>
                </div>
              </div>

              <div className="text-[10px] text-slate-400 text-center py-2 select-none">
                🔒 Chittaranjan Locomotive Works - ISO Compliant
              </div>
            </div>
          )}

          {/* SCREEN 4: OTP INPUT */}
          {screen === 'otp' && (
            <div className="flex-1 p-6 flex flex-col justify-between bg-slate-50">
              <div className="flex items-center gap-2 mb-3">
                <button onClick={handleMobileGoBack} className="p-1 rounded-full text-slate-600 hover:bg-slate-200 cursor-pointer">
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <span className="font-bold text-sm text-slate-800">Verification Gateway</span>
              </div>

              <div className="bg-white p-5 rounded-2xl shadow-md border text-center my-auto">
                <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4 border border-amber-300">
                  <MessageSquare className="w-6 h-6 text-amber-600 animate-bounce" />
                </div>
                <h3 className="font-bold text-base text-slate-800 mb-1">Email Verified OTP</h3>
                <p className="text-[11px] text-slate-500 mb-4">OTP code sent safely to registered email <strong className="text-slate-800">{pendingVerificationEmail}</strong>.</p>
                
                {errorMessage && (
                  <div className="mb-3 p-2 bg-red-50 border border-red-200 text-red-600 text-xs rounded">
                    {errorMessage}
                  </div>
                )}

                {/* Simulated Interception Assist */}
                {simulatedOTP && (
                  <div className="bg-amber-50 rounded-lg p-2.5 border border-amber-200 text-left text-xs mb-4">
                    <span className="font-bold text-amber-800 block uppercase text-[10px] tracking-wide mb-0.5">📟 Email Inbox Sandbox Interceptor:</span>
                    <p className="text-[11px] text-slate-700">"Your CLW EnHM Email Verification code is <strong className="text-sky-700 font-mono text-xs">{simulatedOTP}</strong>. Expiry in 5 mins."</p>
                    <button 
                      onClick={() => setOtpCode(simulatedOTP)}
                      className="mt-1.5 px-3 py-1 bg-amber-600 text-white rounded text-[10px] font-bold hover:bg-amber-700 block text-center w-full cursor-pointer"
                      type="button"
                    >
                      Autofill intercepted Email OTP
                    </button>
                  </div>
                )}

                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <input 
                    type="text" 
                    maxLength={5}
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
                    placeholder="Enter 5-digit OTP" 
                    className="w-full bg-slate-50 border-2 rounded-lg py-2.5 px-3 tracking-[0.5em] text-center font-mono font-bold text-lg select-all outline-none border-sky-600 focus:ring-2 focus:ring-sky-500"
                  />

                  <div className="flex justify-between items-center text-xs text-slate-500">
                    <span>Expires in: {Math.floor(otpExpirySeconds / 60)}:{(otpExpirySeconds % 60).toString().padStart(2, '0')}</span>
                    <button 
                      type="button" 
                      onClick={handleResendOTP}
                      className="font-bold text-sky-800 hover:underline"
                    >
                      Resend Code
                    </button>
                  </div>

                  <button 
                    type="submit" 
                    disabled={loading}
                    className="w-full bg-sky-800 hover:bg-sky-950 text-white py-2 rounded-lg text-xs font-semibold flex justify-center items-center gap-1"
                  >
                    {loading && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                    <span>Confirm & Activate Account</span>
                  </button>
                </form>
              </div>

              <div className="h-6"></div>
            </div>
          )}

          {/* SCREEN 5: FORGOT PASSWORD */}
          {screen === 'forgot' && (
            <div className="flex-grow p-6 flex flex-col justify-between bg-slate-50">
              <div className="flex items-center gap-2 mb-3">
                <button onClick={handleMobileGoBack} className="p-1 rounded-full text-slate-600 hover:bg-slate-200 cursor-pointer">
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <span className="font-bold text-sm text-slate-800">Password Reset Area</span>
              </div>

              {forgotMode === 'request' ? (
                <div className="bg-white p-5 rounded-2xl border shadow my-auto space-y-4">
                  <h3 className="font-bold text-xs uppercase text-slate-600 tracking-wider">Step 1: Request Reset</h3>
                  <p className="text-[11px] text-slate-500">Enter details below to trigger an OTP via registered Email address.</p>
                  
                  {errorMessage && (
                    <div className="p-2 bg-red-50 text-red-600 text-xs rounded border">{errorMessage}</div>
                  )}

                  <form onSubmit={handleForgotRequest} className="space-y-3">
                    <div>
                      <label className="block text-[9px] font-bold text-slate-600 uppercase mb-1">Control Number</label>
                      <input 
                        type="text" 
                        value={forgotId}
                        onChange={(e) => setForgotId(e.target.value)}
                        placeholder="CLW9001" 
                        className="w-full bg-slate-50 rounded p-1.5 text-xs outline-none border"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold text-slate-600 uppercase mb-1">Registered Email ID</label>
                      <input 
                        type="email" 
                        value={forgotEmail}
                        onChange={(e) => setForgotEmail(e.target.value)}
                        placeholder="e.g. dilip@clw.rail.gov.in" 
                        className="w-full bg-slate-50 rounded p-1.5 text-xs outline-none border"
                      />
                    </div>
                    <button type="submit" className="w-full bg-sky-800 text-white rounded p-2 text-xs font-semibold cursor-pointer">
                      Trigger Email Reset OTP
                    </button>
                  </form>
                </div>
              ) : (
                <div className="bg-white p-5 rounded-2xl border shadow my-auto space-y-4">
                  <h3 className="font-bold text-xs uppercase text-slate-600 tracking-wider">Step 2: Enter OTP & New Password</h3>
                  
                  {simulatedOTP && (
                    <div className="bg-amber-50 rounded p-2 border border-amber-200 text-xs">
                      <p className="text-[10px] text-amber-800">Interception Code: <strong className="font-mono text-sm">{simulatedOTP}</strong></p>
                      <button 
                        onClick={() => setForgotOtp(simulatedOTP)}
                        className="mt-1 px-2 py-0.5 bg-amber-600 text-white rounded text-[10px] cursor-pointer inline-block"
                        type="button"
                      >
                        Autofill OTP
                      </button>
                    </div>
                  )}

                  {errorMessage && (
                    <div className="p-2 bg-red-50 text-red-600 text-xs rounded border">{errorMessage}</div>
                  )}

                  <form onSubmit={handleForgotReset} className="space-y-3">
                    <div>
                      <label className="block text-[9px] font-bold text-slate-600 uppercase mb-1">Email Verification Code</label>
                      <input 
                        type="text" 
                        value={forgotOtp}
                        onChange={(e) => setForgotOtp(e.target.value)}
                        placeholder="simulated OTP code" 
                        className="w-full bg-slate-50 rounded p-1.5 text-xs outline-none border text-center font-bold tracking-widest font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold text-slate-600 uppercase mb-1">Brand New Secure Password</label>
                      <input 
                        type="password" 
                        value={forgotNewPassword}
                        onChange={(e) => setForgotNewPassword(e.target.value)}
                        placeholder="Enter secure password" 
                        className="w-full bg-slate-50 rounded p-1.5 text-xs outline-none border"
                      />
                    </div>
                    <button type="submit" className="w-full bg-sky-800 text-white rounded p-2 text-xs font-semibold">
                      Save & Update Credentials
                    </button>
                  </form>
                </div>
              )}

              <div className="h-6"></div>
            </div>
          )}

          {/* SCREEN 6: CORE LOGGED IN APPLET LAYOUT */}
          {screen === 'app' && currentUser && (
            currentUser.role === 'SUPER_ADMIN' ? (
              // SUPER ADMIN MOBILE APPLICATION
              <div className="flex-1 flex flex-col justify-between bg-slate-900 text-slate-105">
                
                {/* Header */}
                <div className="bg-rose-950 text-white p-3 shadow-md border-b border-rose-900 flex items-center justify-between select-none">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-5 h-5 text-rose-400" />
                    <div>
                      <h1 className="font-display font-bold text-xs tracking-tight">EnHM Super Admin</h1>
                      <span className="text-[8px] text-rose-300 tracking-wider">Mobile Administrator Console</span>
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      onLogout();
                      setScreen('login');
                    }}
                    className="text-[11px] bg-rose-900 hover:bg-rose-850 px-3 py-1.5 rounded-lg border border-rose-500 font-bold cursor-pointer transition duration-150"
                  >
                    Logout
                  </button>
                </div>

                {/* Body Area */}
                <div className="flex-1 overflow-y-auto p-3 space-y-3.5 text-xs text-slate-300">
                  
                  {/* TAB 1: DASHBOARD OVERVIEW */}
                  {saTab === 'dashboard' && (
                    <div className="space-y-3 select-none">
                      <div className="bg-gradient-to-r from-slate-900 to-slate-950 border border-slate-805 p-3 rounded-xl shadow-md">
                        <span className="text-[8px] uppercase tracking-wider text-rose-400 font-bold">Admin Active</span>
                        <h4 className="font-bold text-sm text-slate-100">{currentUser.name}</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">Control Privileges: Global Admin</p>
                      </div>

                      {/* KPI Grid */}
                      <div className="grid grid-cols-2 gap-2 text-slate-105">
                        <div onClick={() => { setSaTab('complaints'); setSaStatusFilter('ALL'); setSaSeverityFilter('ALL'); }} className="bg-slate-950 border border-slate-805 p-2.5 rounded-xl cursor-pointer hover:bg-slate-850">
                          <span className="text-[9px] text-slate-400 uppercase font-semibold">Lodged</span>
                          <div className="text-xl font-bold font-mono text-rose-400">{complaints.length}</div>
                        </div>
                        <div onClick={() => { setSaTab('complaints'); setSaStatusFilter('Unresolved'); setSaSeverityFilter('ALL'); }} className="bg-slate-950 border border-slate-805 p-2.5 rounded-xl cursor-pointer hover:bg-slate-850">
                          <span className="text-[9px] text-slate-400 uppercase font-semibold">Unresolved</span>
                          <div className="text-xl font-bold font-mono text-amber-500">{complaints.filter(c => c.status !== 'Resolved' && c.status !== 'Closed by Admin').length}</div>
                        </div>
                        <div onClick={() => { setSaTab('complaints'); setSaStatusFilter('ResolvedOnly'); setSaSeverityFilter('ALL'); }} className="bg-slate-950 border border-slate-805 p-2.5 rounded-xl cursor-pointer hover:bg-slate-850">
                          <span className="text-[9px] text-slate-400 uppercase font-semibold">Resolved</span>
                          <div className="text-xl font-bold font-mono text-emerald-400">{complaints.filter(c => c.status === 'Resolved' || c.status === 'Closed by Admin').length}</div>
                        </div>
                        <div onClick={() => { setSaTab('complaints'); setSaStatusFilter('ALL'); setSaSeverityFilter('HighOrEmergency'); }} className="bg-slate-950 border border-slate-805 p-2.5 rounded-xl cursor-pointer hover:bg-slate-850">
                          <span className="text-[9px] text-slate-400 uppercase font-semibold">Emergency</span>
                          <div className="text-xl font-bold font-mono text-rose-500">{complaints.filter(c => c.severity === 'High' || c.severity === 'Emergency').length}</div>
                        </div>
                      </div>

                      {/* Security Trail Audit log trigger placed in dashboard */}
                      <button 
                        onClick={() => setSaTab('audit')}
                        className="w-full bg-gradient-to-r from-slate-950 to-slate-900 border border-slate-800 p-3 rounded-xl flex items-center justify-between hover:bg-slate-850 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <Terminal className="w-5 h-5 text-rose-400 animate-pulse" />
                          <div className="text-left">
                            <span className="text-[10px] text-rose-400 font-semibold uppercase block leading-none">Security Trail</span>
                            <span className="text-xs text-slate-200 font-bold mt-1 block">View System Audit Logs</span>
                          </div>
                        </div>
                        <span className="text-[10px] bg-slate-900 px-2 py-1 border border-slate-800 text-rose-400 rounded-md font-mono font-bold">
                          {auditLogs.length} logs
                        </span>
                      </button>

                      {/* Workloads */}
                      <div className="bg-slate-950 border border-slate-805 rounded-xl p-3 space-y-3">
                        <h4 className="font-bold text-xs text-rose-400">Department Workloads</h4>
                        <div className="space-y-2.5">
                          {departments.map(dept => {
                            const count = complaints.filter(c => c.category.toLowerCase() === dept.name.toLowerCase()).length;
                            const resPct = count > 0 
                              ? (complaints.filter(c => c.category.toLowerCase() === dept.name.toLowerCase() && (c.status === 'Resolved' || c.status === 'Closed by Admin')).length / count) * 100 
                              : 100;
                            return (
                              <div key={dept.id} className="space-y-1">
                                <div className="flex justify-between items-center text-[10px] text-slate-400">
                                  <span className="font-semibold text-slate-200">{dept.name} ({dept.code})</span>
                                  <button 
                                    onClick={() => {
                                      setSaTab('complaints');
                                      setSaDeptFilter(dept.name);
                                      setSaStatusFilter('ALL');
                                      setSaSeverityFilter('ALL');
                                    }}
                                    className="text-[9px] text-rose-450 hover:underline font-bold px-1.5 py-0.2 bg-rose-500/10 rounded border border-rose-500/20 cursor-pointer"
                                  >
                                    View
                                  </button>
                                </div>
                                <div className="flex justify-between text-[9px] text-slate-500 font-mono">
                                  <span>{count} incidents</span>
                                  <span>{resPct.toFixed(0)}% resolved</span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: PERSONNEL MANAGEMENT */}
                  {saTab === 'personnel' && (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center gap-1.5 select-none">
                        <button 
                          onClick={() => {
                            setSaSelectedUser(null);
                            setSaUserId("");
                            setSaUserName("");
                            setSaUserRole('EMPLOYEE');
                            setSaUserDept("");
                            setSaUserDesignation("");
                            setSaUserEmail("");
                            setSaUserMobile("");
                            setSaUserStatus("Active");
                            setSaUserHrmsId("");
                            setSaUserOfficerType("Group C");
                            setSaUserGender("Male");
                            setSaUserDob("");
                            setSaUserShopSection("");
                            setSaShowUserModal(true);
                          }}
                          className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold p-2 rounded-lg flex items-center justify-center gap-1 text-[11px] cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Add User</span>
                        </button>
                        <button 
                          onClick={() => setSaShowBulk(p => !p)}
                          className="px-3 py-2 bg-slate-950 border border-slate-805 text-slate-300 font-semibold rounded-lg flex items-center gap-1 text-[11px] cursor-pointer"
                        >
                          <UploadCloud className="w-3.5 h-3.5 text-rose-400" />
                          <span>CSV Bulk</span>
                        </button>
                        <button 
                          onClick={handleSaClearAllPersonnel}
                          className="px-3 py-2 bg-red-950 border border-red-800 hover:bg-red-950 text-red-200 font-semibold rounded-lg flex items-center gap-1 text-[11px] cursor-pointer"
                          title="Purge all user directories"
                        >
                          <Trash className="w-3.5 h-3.5 text-red-400" />
                          <span>Clear DB</span>
                        </button>
                      </div>

                      {saShowBulk && (
                        <div className="bg-slate-950 border border-slate-805 rounded-xl p-3 space-y-2 animate-fade-in text-slate-300">
                          <label className="text-[9px] font-bold text-slate-405 uppercase">Input CSV records</label>
                          <textarea 
                            rows={3}
                            placeholder="id,name,role,department,designation,email,mobile"
                            value={saCsvText}
                            onChange={(e) => setSaCsvText(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-805 rounded-lg p-2 font-mono text-[9px] text-slate-105 outline-none focus:border-rose-500"
                          />
                          <p className="text-[8px] text-slate-550">e.g. CLW110,Ravi Kant,SUPERVISOR,Civil Maintenance,SSE,ravi@clw.com,9876543210</p>
                          <button 
                            onClick={handleSaBulkUpload}
                            className="bg-rose-600 hover:bg-rose-700 text-white font-bold py-1 px-3 rounded text-[10px] cursor-pointer"
                          >
                            Import & Hydrate Users
                          </button>
                        </div>
                      )}

                      {/* Filter Search */}
                      <div className="space-y-1.5 select-none">
                        <input 
                          type="text" 
                          placeholder="Search User ID or Name..." 
                          value={saUserSearchQuery}
                          onChange={(e) => setSaUserSearchQuery(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-xs text-slate-105 outline-none focus:border-rose-500"
                        />
                        <select 
                          value={saUserRoleFilter}
                          onChange={(e) => setSaUserRoleFilter(e.target.value)}
                          className="w-full bg-slate-950 border border-slate-805 rounded-lg p-2 text-xs text-slate-350 outline-none"
                        >
                          <option value="ALL">All Roles</option>
                          <option value="SUPER_ADMIN">Super Admin</option>
                          <option value="DEPT_ADMIN">Dept Admin</option>
                          <option value="EXECUTIVE">Executives</option>
                          <option value="SUPERVISOR">Supervisor</option>
                          <option value="EMPLOYEE">Employee/Staff</option>
                        </select>
                      </div>

                      {/* Users list as a table listing all field columns */}
                      <div className="w-full overflow-x-auto border border-slate-800 rounded-xl bg-slate-950 text-[10px]">
                        <div className="inline-block min-w-full align-middle">
                          <table className="min-w-full divide-y divide-slate-800">
                            <thead>
                              <tr className="bg-slate-900 text-slate-400 uppercase tracking-wider text-[8px] font-extrabold select-none">
                                <th scope="col" className="px-2.5 py-2 text-left">Action</th>
                                <th scope="col" className="px-2.5 py-2 text-left">Control ID</th>
                                <th scope="col" className="px-2.5 py-2 text-left">HRMS ID</th>
                                <th scope="col" className="px-2.5 py-2 text-left">Name</th>
                                <th scope="col" className="px-2.5 py-2 text-left">Role</th>
                                <th scope="col" className="px-2.5 py-2 text-left">Department</th>
                                <th scope="col" className="px-2.5 py-2 text-left">Designation</th>
                                <th scope="col" className="px-2.5 py-2 text-left">Mobile/WhatsApp</th>
                                <th scope="col" className="px-2.5 py-2 text-left">Email Address</th>
                                <th scope="col" className="px-2.5 py-2 text-left">Status</th>
                                <th scope="col" className="px-2.5 py-2 text-left">Gender</th>
                                <th scope="col" className="px-2.5 py-2 text-left">DOB</th>
                                <th scope="col" className="px-2.5 py-2 text-left">Officer Type</th>
                                <th scope="col" className="px-2.5 py-2 text-left">Shop Section</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800 text-slate-300 font-medium">
                              {users.filter(u => {
                                const nameVal = u.name || "";
                                const idVal = u.id || "";
                                const matchesQ = nameVal.toLowerCase().includes(saUserSearchQuery.toLowerCase()) || idVal.toLowerCase().includes(saUserSearchQuery.toLowerCase());
                                const matchesR = saUserRoleFilter === 'ALL' ? true : u.role === saUserRoleFilter;
                                return matchesQ && matchesR;
                              }).map(user => (
                                <tr key={user.id} className="hover:bg-slate-900/60 transition-colors">
                                  {/* Actions */}
                                  <td className="px-2.5 py-2 whitespace-nowrap">
                                    <div className="flex gap-1">
                                      <button 
                                        onClick={() => {
                                          setSaSelectedUser(user);
                                          setSaUserId(user.id);
                                          setSaUserName(user.name);
                                          setSaUserRole(user.role as any);
                                          setSaUserDept(user.department || "");
                                          setSaUserDesignation(user.designation || "");
                                          setSaUserEmail(user.email || "");
                                          setSaUserMobile(user.mobile || "");
                                          setSaUserStatus(user.status);
                                          setSaUserHrmsId(user.hrmsId || "");
                                          setSaUserOfficerType(user.officerType || "Group C");
                                          setSaUserGender(user.gender || "Male");
                                          setSaUserDob(user.dob || "");
                                          setSaUserShopSection(user.shopSection || user.shop || "");
                                          setSaShowUserModal(true);
                                        }}
                                        className="p-1 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:text-white text-slate-350 rounded cursor-pointer"
                                        title="Edit user"
                                      >
                                        <Edit2 className="w-2.5 h-2.5" />
                                      </button>
                                      <button 
                                        onClick={() => handleSaToggleUserStatus(user)}
                                        className={`p-1 rounded text-white font-bold cursor-pointer ${user.status === 'Active' ? 'bg-rose-950 border border-rose-850 hover:bg-rose-900' : 'bg-emerald-950 border border-emerald-850 hover:bg-emerald-900'}`}
                                        title={user.status === 'Active' ? "Suspend" : "Activate"}
                                      >
                                        <Power className="w-2.5 h-2.5" />
                                      </button>
                                    </div>
                                  </td>
                                  
                                  {/* Control ID */}
                                  <td className="px-2.5 py-2 whitespace-nowrap font-mono text-[9px] text-slate-400 font-bold">{user.id}</td>
                                  
                                  {/* HRMS ID */}
                                  <td className="px-2.5 py-2 whitespace-nowrap font-mono font-bold text-emerald-400">{user.hrmsId || "N/A"}</td>
                                  
                                  {/* Name */}
                                  <td className="px-2.5 py-2 whitespace-nowrap font-bold text-slate-200">{user.name}</td>
                                  
                                  {/* Role */}
                                  <td className="px-2.5 py-2 whitespace-nowrap select-none">
                                    <span className="bg-slate-900 border border-slate-800 px-1.5 py-0.2 rounded text-[8px] font-bold tracking-wide uppercase text-slate-400">{user.role}</span>
                                  </td>
                                  
                                  {/* Department */}
                                  <td className="px-2.5 py-2 whitespace-nowrap text-slate-300 font-semibold">{user.department || "Headquarters"}</td>
                                  
                                  {/* Designation */}
                                  <td className="px-2.5 py-2 whitespace-nowrap font-mono text-[9px] text-amber-300">{user.designation || "Technician"}</td>
                                  
                                  {/* Mobile/WhatsApp */}
                                  <td className="px-2.5 py-2 whitespace-nowrap font-mono text-slate-300">{user.mobile || "N/A"}</td>
                                  
                                  {/* Email Address */}
                                  <td className="px-2.5 py-2 whitespace-nowrap text-slate-405 font-mono text-[9px]">{user.email || "N/A"}</td>
                                  
                                  {/* Status */}
                                  <td className="px-2.5 py-2 whitespace-nowrap select-none">
                                    <span className={`px-1.5 py-0.2 rounded text-[8px] font-bold ${user.status === 'Active' ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-400' : 'bg-rose-500/15 border border-rose-500/30 text-rose-450'}`}>
                                      {user.status}
                                    </span>
                                  </td>

                                  {/* Gender */}
                                  <td className="px-2.5 py-2 whitespace-nowrap font-medium text-slate-350">{user.gender || "Male"}</td>
                                  
                                  {/* DOB */}
                                  <td className="px-2.5 py-2 whitespace-nowrap font-mono font-normal text-slate-450">{user.dob || "N/A"}</td>

                                  {/* Officer Type */}
                                  <td className="px-2.5 py-2 whitespace-nowrap font-semibold text-slate-300">{user.officerType || "Group C"}</td>

                                  {/* Shop Section */}
                                  <td className="px-2.5 py-2 whitespace-nowrap font-bold text-slate-205">{user.shopSection || user.shop || "N/A"}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: DEPARTMENTS NODE Privileges */}
                  {saTab === 'departments' && (
                    <div className="space-y-3">
                      <p className="text-[10px] text-rose-300 font-bold uppercase select-none">Active Department Node Registry</p>
                      <div className="space-y-2">
                        {departments.map((dept) => (
                          <div key={dept.id} className="bg-slate-950 border border-slate-805 rounded-xl p-3 flex flex-col justify-between gap-1">
                            <div className="flex justify-between items-start">
                              <div>
                                <div className="flex items-center gap-1.5">
                                  <h4 className="font-bold text-slate-105">{dept.name}</h4>
                                  {dept.enabled !== false ? (
                                    <span className="bg-emerald-950 text-emerald-400 text-[7px] px-1 py-0.2 rounded font-extrabold uppercase border border-emerald-800/20">Active</span>
                                  ) : (
                                    <span className="bg-red-950 text-red-400 text-[7px] px-1 py-0.2 rounded font-extrabold uppercase border border-red-800/20">Blocked</span>
                                  )}
                                </div>
                                <span className="text-[9px] font-mono text-slate-500">ID: {dept.id} • Code: {dept.code}</span>
                              </div>
                              <div className="flex gap-1.5">
                                <button
                                  onClick={async () => {
                                    const nextState = dept.enabled === false ? true : false;
                                    try {
                                      const res = await fetch(`/api/departments/${dept.id}`, {
                                        method: 'PUT',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ enabled: nextState })
                                      });
                                      if (res.ok) {
                                        showToast(`${dept.code} node is now ${nextState ? 'ENABLED' : 'BLOCKED'}!`, true);
                                        if (setDepartments) {
                                          setDepartments(prev => 
                                            prev.map(d => d.id === dept.id ? { ...d, enabled: nextState } : d)
                                          );
                                        }
                                      }
                                    } catch (err) {
                                      showToast("Failed to modify node status.", false);
                                    }
                                  }}
                                  className={`text-[9px] font-bold px-1.5 py-0.5 rounded cursor-pointer transition ${
                                    dept.enabled !== false 
                                      ? 'bg-rose-950/40 border border-rose-900/60 text-slate-400 hover:text-rose-400' 
                                      : 'bg-emerald-950/45 border border-emerald-900/65 text-emerald-500 hover:bg-emerald-900/75'
                                  }`}
                                >
                                  {dept.enabled !== false ? 'Block' : 'Enable'}
                                </button>
                                <button 
                                  onClick={() => {
                                    setSaSelectedDept(dept);
                                    setSaDeptId(dept.id);
                                    setSaDeptName(dept.name);
                                    setSaDeptCode(dept.code);
                                    setSaDeptHead(dept.headName);
                                    setSaDeptContact(dept.contactMobile);
                                    setSaShowDeptModal(true);
                                  }}
                                  className="text-[9px] bg-sky-950 border border-sky-850 text-sky-400 hover:bg-sky-900/40 font-bold px-1.5 py-0.5 rounded cursor-pointer transition"
                                >
                                  Edit
                                </button>
                              </div>
                            </div>
                            <div className="border-t border-slate-900 pt-1.5 mt-1 flex justify-between text-[10px] text-slate-400">
                              <span>Nodal Contact: <strong>{dept.headName}</strong></span>
                              <span>Mobile: {dept.contactMobile}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* TAB 4: COMPLAINTS MASTER MATRIX */}
                  {saTab === 'complaints' && (
                    <div className="space-y-3">
                      
                      {/* Filtering Header details */}
                      {saSelectedComp ? (
                        /* Mobile Complaint interactive Sheet */
                        <div className="bg-slate-950 border border-slate-805 rounded-xl p-3 space-y-3 animate-fade-in">
                          <div className="flex justify-between items-center">
                            <span className="text-[10px] bg-slate-900 px-1.5 py-0.5 rounded text-rose-450 font-bold font-mono">ID: {saSelectedComp.id}</span>
                            <button 
                              onClick={() => setSaSelectedComp(null)}
                              className="text-[10px] text-slate-405 hover:text-white cursor-pointer hover:underline"
                            >
                              &larr; Back to list
                            </button>
                          </div>

                          <div className="space-y-1">
                            <span className="text-[9px] text-slate-500 uppercase font-bold">{saSelectedComp.category}</span>
                            <h4 className="text-sm font-bold text-slate-105">{saSelectedComp.title}</h4>
                            <p className="text-xs text-slate-400 mt-1">{saSelectedComp.description}</p>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[10px] border-t border-b border-slate-900 py-1.5 font-mono">
                            <div>Complainant: <strong className="text-slate-300">{saSelectedComp.complainantName}</strong></div>
                            <div>Mobile: <span className="text-slate-450">{saSelectedComp.complainantMobile}</span></div>
                            <div>Status: <span className="px-1.5 py-0.2 rounded font-semibold bg-rose-600/10 text-rose-400 border border-rose-500/20">{saSelectedComp.status}</span></div>
                            <div>Severity: <span className="text-slate-450 font-semibold">{saSelectedComp.severity}</span></div>
                          </div>

                          {/* Action Progress & Time Tracking Timeline */}
                          <div className="border-t border-slate-900 pt-3 space-y-2.5 text-left">
                            <span className="text-[9px] block text-rose-400 uppercase font-bold tracking-wider">Complaint Lifecycle & Time Progress</span>
                            <div className="relative pl-5 space-y-4 border-l border-slate-850 ml-1.5 mt-2">
                              {getTimelineSteps(saSelectedComp).map((step, sIdx) => {
                                return (
                                  <div key={sIdx} className="relative">
                                    {/* Timeline dot */}
                                    <div className={`absolute -left-[24.5px] top-0.5 w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                                      step.isCompleted ? 'bg-rose-950 border-rose-450 text-rose-450' : 'bg-slate-900 border-slate-800 text-slate-600'
                                    }`}>
                                      {step.isCompleted ? (
                                        <span className="text-[7.5px] font-bold">✓</span>
                                      ) : (
                                        <div className="w-1 h-1 rounded-full bg-slate-700" />
                                      )}
                                    </div>
                                    <div className="flex flex-col gap-0.5">
                                      <div className="flex items-start gap-1.5 justify-between">
                                        <span className={`text-[10px] font-bold ${step.isCompleted ? 'text-slate-100 font-semibold' : 'text-slate-450'}`}>{step.title}</span>
                                        {step.durationLabel && (
                                          <span className="text-[8.5px] font-mono px-1 py-0.2 bg-slate-900 border border-slate-800 text-indigo-400 rounded shrink-0">
                                            {step.durationLabel}
                                          </span>
                                        )}
                                      </div>
                                      <p className={`text-[9.5px] leading-relaxed ${step.isCompleted ? 'text-slate-350' : 'text-slate-550'}`}>{step.description}</p>
                                      {step.timestamp && (
                                        <span className="text-[8.5px] font-mono text-slate-500 mt-0.5">
                                          {new Date(step.timestamp).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Historical Transfer Routing */}
                          {saSelectedComp.routingHistory && saSelectedComp.routingHistory.length > 0 && (
                            <div className="space-y-1.5 border-t border-slate-900 pt-2.5 text-left">
                              <span className="text-[9px] font-bold text-slate-405 block uppercase tracking-wider">Transfer Routing History</span>
                              <div className="space-y-1.5 max-h-[140px] overflow-y-auto">
                                {saSelectedComp.routingHistory.map((rh, idx) => (
                                  <div key={idx} className="bg-slate-900 border border-slate-805 rounded p-2 text-[9px] text-slate-350 leading-relaxed font-mono">
                                    <strong className="text-amber-400">Rerouted:</strong> From {rh.fromDepartment} &rarr; To {rh.toDepartment} by {rh.routedBy}.
                                    <div className="mt-0.5 text-slate-400">Remarks: "{rh.remarks}"</div>
                                    <span className="block mt-0.5 text-[8.5px] text-slate-500">{new Date(rh.timestamp).toLocaleString()}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Action DROPPING Bypass options */}
                          <div className="space-y-2 pt-1 select-none">
                            {saSelectedComp.status !== 'Resolved' && saSelectedComp.status !== 'Closed by Admin' ? (
                              <div>
                                <button 
                                  onClick={() => setSaShowDropModal(true)}
                                  className="w-full bg-rose-900 hover:bg-rose-800 text-white font-bold py-2 rounded-lg flex items-center justify-center gap-1 cursor-pointer"
                                >
                                  <Power className="w-3.5 h-3.5 text-rose-300 animate-pulse" />
                                  <span>Administratively Drop Complaint</span>
                                </button>
                              </div>
                            ) : (
                              <div className="text-center font-bold text-emerald-500 py-1 flex items-center justify-center gap-1">
                                <CheckCircle className="w-4 h-4 text-emerald-500" /> This incident is archived
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        /* Complaints Search and Filters & Scroll list */
                        <div className="space-y-2.5">
                          {/* Top row filter bar */}
                          <input 
                            type="text" 
                            placeholder="Search Incident keyword, ID..." 
                            value={saSearchQuery}
                            onChange={(e) => setSaSearchQuery(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-805 rounded-lg p-2 text-xs text-slate-105 outline-none focus:border-rose-500"
                          />

                          <div className="grid grid-cols-3 gap-1 select-none">
                            <select 
                              value={saStatusFilter} 
                              onChange={(e) => setSaStatusFilter(e.target.value)} 
                              className="bg-slate-950 border border-slate-805 text-[10px] p-1 rounded text-slate-300"
                            >
                              <option value="ALL">Statuses</option>
                              <option value="Unresolved">Unresolved</option>
                              <option value="ResolvedOnly">Resolved</option>
                              <option value="Submitted">Submitted</option>
                              <option value="Assigned">Assigned</option>
                              <option value="Under Review">Under Review</option>
                              <option value="Action Taken">Action Taken</option>
                            </select>
                            <select 
                              value={saDeptFilter} 
                              onChange={(e) => setSaDeptFilter(e.target.value)} 
                              className="bg-slate-950 border border-slate-805 text-[10px] p-1 rounded text-slate-300"
                            >
                              <option value="ALL">All Depts</option>
                              <option value="Environment & Housekeeping">ENHM</option>
                              <option value="Electrical Maintenance">Electrical</option>
                              <option value="Civil Maintenance">Civil</option>
                              <option value="Medical Maintenance">Medical</option>
                              <option value="RPF SECURITY">RPF Security</option>
                            </select>
                            <select 
                              value={saSeverityFilter} 
                              onChange={(e) => setSaSeverityFilter(e.target.value)} 
                              className="bg-slate-950 border border-slate-805 text-[10px] p-1 rounded text-slate-300"
                            >
                              <option value="ALL">Severities</option>
                              <option value="HighOrEmergency">Emergency</option>
                              <option value="Low">Low</option>
                              <option value="Medium">Medium</option>
                              <option value="High">High</option>
                            </select>
                          </div>

                          {/* Incident List */}
                          <div className="space-y-1.5 max-h-[295px] overflow-y-auto">
                            {complaints.filter(c => {
                              const titleVal = c.title || "";
                              const idVal = c.id || "";
                              const compName = c.complainantName || "";
                              const matchesS = idVal.toLowerCase().includes(saSearchQuery.toLowerCase()) || titleVal.toLowerCase().includes(saSearchQuery.toLowerCase()) || compName.toLowerCase().includes(saSearchQuery.toLowerCase());
                              const matchesSt = saStatusFilter === 'ALL' ? true : saStatusFilter === 'Unresolved' ? (c.status !== 'Resolved' && c.status !== 'Closed by Admin') : saStatusFilter === 'ResolvedOnly' ? (c.status === 'Resolved' || c.status === 'Closed by Admin') : c.status === saStatusFilter;
                              const matchesDept = saDeptFilter === 'ALL' ? true : c.category === saDeptFilter;
                              const matchesSev = saSeverityFilter === 'ALL' ? true : saSeverityFilter === 'HighOrEmergency' ? (c.severity === 'High' || c.severity === 'Emergency') : c.severity === saSeverityFilter;
                              return matchesS && matchesSt && matchesDept && matchesSev;
                            }).map(comp => (
                              <div 
                                key={comp.id} 
                                onClick={() => setSaSelectedComp(comp)}
                                className="bg-slate-950 border border-slate-850 hover:border-slate-705 p-2.5 rounded-xl cursor-pointer space-y-1 transition text-left"
                              >
                                <div className="flex justify-between items-center text-[9px] text-slate-500 font-mono select-none">
                                  <span>{comp.id}</span>
                                  <span>{comp.severity}</span>
                                </div>
                                <h4 className="font-bold text-slate-200 text-xs truncate">{comp.title}</h4>
                                <div className="flex justify-between items-center mt-1 text-[10px]">
                                  <span className="text-slate-450 truncate w-24 block">{comp.complainantName}</span>
                                  <span className="px-1.5 py-0.2 text-[8px] rounded font-bold uppercase tracking-wider bg-rose-500/10 text-rose-400 border border-rose-500/25">{comp.status}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 5: SECURED KERNEL AUDIT TRAIL */}
                  {saTab === 'audit' && (
                    <div className="space-y-2.5 select-none">
                      <p className="text-[10px] text-rose-300 font-bold uppercase">Secured Auditing Log Trail</p>
                      <div className="bg-slate-950 border border-slate-850 rounded-xl max-h-[350px] overflow-y-auto divide-y divide-slate-900">
                        {auditLogs.map((log) => (
                           <div key={log.id} className="p-2 text-[9px] font-mono text-slate-405 space-y-0.5">
                            <div className="flex justify-between">
                              <span className="text-slate-500 font-bold">NODE: {log.id}</span>
                              <span className="text-slate-600">{new Date(log.timestamp).toLocaleTimeString()}</span>
                            </div>
                            <p className="text-slate-200">Action: <strong className="text-rose-450">{log.action}</strong></p>
                            <p className="text-slate-400 leading-normal">{log.details}</p>
                            <div className="text-slate-500 text-[8px]">Actor: {log.userName} • {log.userRole}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>

                {saShowDropModal && saSelectedComp && (
                  <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col justify-end z-[100] p-4 select-none animate-slide-up">
                    <div className="bg-slate-900 border border-rose-950 rounded-2xl p-4 space-y-3 shadow-2xl">
                      <h4 className="font-bold text-xs text-rose-450 flex items-center gap-1">
                        <AlertTriangle className="w-4 h-4 text-rose-400 animate-bounce" /> Mandatory Administrative Dismissal
                      </h4>
                      <p className="text-[10px] text-slate-400">Introduce mandatory remarks explaining the administrative cause to drop complaint {saSelectedComp.id}.</p>
                      
                      <form onSubmit={handleSaDropComplaint} className="space-y-2.5">
                        <textarea 
                          rows={2}
                          required
                          value={saDropRemarks}
                          onChange={(e) => setSaDropRemarks(e.target.value)}
                          placeholder="e.g. Work is already completed by another contractor under civil node."
                          className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-105 outline-none focus:border-rose-500"
                        />
                        <div className="flex gap-2">
                          <button 
                            type="button" 
                            onClick={() => setSaShowDropModal(false)}
                            className="flex-1 bg-slate-950 hover:bg-slate-800 text-slate-350 py-1.5 rounded-lg border border-slate-850 text-xs font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button 
                            type="submit" 
                            className="flex-1 bg-rose-900 hover:bg-rose-800 text-white font-bold py-1.5 rounded-lg text-xs cursor-pointer"
                          >
                            Confirm Drop
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* MODAL 2: USER EDIT/ADD OVERLAY */}
                {saShowUserModal && (
                  <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex flex-col justify-end z-[100] p-4 select-none animate-slide-up">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4 shadow-2xl max-h-[90%] overflow-y-auto employee-modify-panel">
                      <h2 className="font-display font-bold text-sm text-slate-100 flex items-center gap-1.5 border-b border-slate-800 pb-2.5">
                        <span className="text-rose-500 font-bold text-base">+</span> {saSelectedUser ? 'Modify Employee Records' : 'Enrol new Employee Account'}
                      </h2>
                      
                      <form onSubmit={handleSaSaveUser} className="space-y-3 text-left">
                        
                        {/* ROW 1: Control Number & HRMS ID */}
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Control Number (Emp ID)</label>
                            <input 
                              type="text" 
                              disabled={!!saSelectedUser}
                              placeholder="e.g. CLW1000"
                              value={saUserId}
                              onChange={(e) => setSaUserId(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                              className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white outline-none disabled:bg-slate-900 disabled:opacity-50"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">HRMS ID</label>
                            <input 
                              type="text" 
                              placeholder="e.g. HQ0001"
                              value={saUserHrmsId}
                              onChange={(e) => setSaUserHrmsId(e.target.value.toUpperCase())}
                              className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white outline-none"
                            />
                          </div>
                        </div>

                        {/* ROW 2: Full Name & Officer Type */}
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Full Name</label>
                            <input 
                              type="text" 
                              placeholder="Rajesh Kumar"
                              value={saUserName}
                              onChange={(e) => setSaUserName(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white outline-none focus:border-rose-500"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Officer Type</label>
                            <select 
                              value={saUserOfficerType}
                              onChange={(e) => setSaUserOfficerType(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white outline-none"
                            >
                              <option value="Group A">Group A</option>
                              <option value="Group B">Group B</option>
                              <option value="Group C">Group C</option>
                              <option value="Group D">Group D</option>
                            </select>
                          </div>
                        </div>

                        {/* ROW 3: Gender & DOB */}
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Gender</label>
                            <select 
                              value={saUserGender}
                              onChange={(e) => setSaUserGender(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white outline-none"
                            >
                              <option value="Male">Male</option>
                              <option value="Female">Female</option>
                              <option value="Other">Other</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Date of Birth (DOB)</label>
                            <input 
                              type="date" 
                              value={saUserDob}
                              onChange={(e) => setSaUserDob(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white outline-none whitespace-nowrap"
                            />
                          </div>
                        </div>



                        {/* ROW 5: System Role & Selection of Service Dept */}
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">System Role</label>
                            <select 
                              value={saUserRole}
                              onChange={(e) => setSaUserRole(e.target.value as any)}
                              className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white outline-none"
                            >
                              <option value="EMPLOYEE">Standard Employee</option>
                              <option value="SUPERVISOR">Supervisor</option>
                              <option value="EXECUTIVE">Executive</option>
                              <option value="DEPT_ADMIN">Dept Admin</option>
                              <option value="SUPER_ADMIN">Super Admin</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Select Service Dept.</label>
                            <select 
                              value={saUserDept}
                              onChange={(e) => setSaUserDept(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white outline-none"
                            >
                              <option value="">-- Blank Unassigned --</option>
                              <option value="Environment & Housekeeping">ENHM</option>
                              <option value="Electrical Maintenance">Electrical</option>
                              <option value="Civil Maintenance">Civil</option>
                              <option value="Medical Maintenance">Medical</option>
                              <option value="RPF SECURITY">RPF Security</option>
                            </select>
                          </div>
                        </div>

                        {/* ROW 6: Designation & WhatsApp Mobile */}
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Designation</label>
                            <input 
                              type="text" 
                              placeholder="Principal Chief Officer"
                              value={saUserDesignation}
                              onChange={(e) => setSaUserDesignation(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">WhatsApp Mobile</label>
                            <input 
                              type="text" 
                              maxLength={10}
                              placeholder="9472190001"
                              value={saUserMobile}
                              onChange={(e) => setSaUserMobile(e.target.value.replace(/\D/g, ""))}
                              className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white outline-none"
                            />
                          </div>
                        </div>

                        {/* ROW 7: Email ID */}
                        <div>
                          <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Email ID</label>
                          <input 
                            type="email" 
                            placeholder="pcpo@clw.railnet.gov.in"
                            value={saUserEmail}
                            onChange={(e) => setSaUserEmail(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white outline-none"
                          />
                        </div>

                        {/* ROW 8: Account State & Shop Section */}
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Account State</label>
                            <select 
                              value={saUserStatus}
                              onChange={(e) => setSaUserStatus(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white outline-none"
                            >
                              <option value="Active">Authorized Active</option>
                              <option value="Blocked">Suspended Blocked</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[9px] font-bold text-slate-400 uppercase mb-1">Shop Section</label>
                            <input 
                              type="text" 
                              placeholder="e.g. Shop 19, Shop 20"
                              value={saUserShopSection}
                              onChange={(e) => setSaUserShopSection(e.target.value)}
                              className="w-full bg-slate-950 border border-slate-800 rounded p-1.5 text-xs text-white outline-none"
                            />
                          </div>
                        </div>

                        {/* ACTIONS: Cancel & Save */}
                        <div className="flex gap-2.5 pt-3.5 select-none border-t border-slate-800/80">
                          <button 
                            type="button" 
                            onClick={() => { setSaShowUserModal(false); setSaSelectedUser(null); }}
                            className="flex-1 bg-slate-950 hover:bg-slate-800 text-white font-bold py-2.5 rounded-lg border border-slate-850 text-xs cursor-pointer transition duration-150"
                          >
                            Cancel
                          </button>
                          <button 
                            type="submit" 
                            className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 rounded-lg text-xs cursor-pointer transition duration-150"
                          >
                            {loading ? "Saving..." : "Save Account Changes"}
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* MODAL 3: DEPARTMENT NODE CONFIG OVERLAY */}
                {saShowDeptModal && (
                  <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex flex-col justify-start pt-12 z-[100] p-4 select-none animate-fade-in">
                    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3.5 shadow-2xl relative -translate-y-4">
                      <h4 className="font-bold text-xs text-rose-500 uppercase tracking-wider">
                        Edit Department Node: {saDeptCode}
                      </h4>
                      <p className="text-[10px] text-slate-300">Revise Nodal Admin details for <strong>{saDeptName}</strong>.</p>
                      
                      <form onSubmit={handleSaSaveDept} className="space-y-3 text-left">
                        <div>
                          <label className="text-[9px] text-slate-300 font-bold uppercase block mb-1 tracking-wide">Nodal Contact Head Officer Name</label>
                          <input 
                            type="text" 
                            required
                            value={saDeptHead}
                            onChange={(e) => setSaDeptHead(e.target.value)}
                            placeholder="e.g. SSE (Power)"
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white outline-none focus:border-rose-500"
                          />
                        </div>
 
                        <div>
                          <label className="text-[9px] text-slate-300 font-bold uppercase block mb-1 tracking-wide">Mobile Contact Vector</label>
                          <input 
                            type="text" 
                            required
                            value={saDeptContact}
                            onChange={(e) => setSaDeptContact(e.target.value)}
                            placeholder="e.g. 9876500002"
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-white outline-none focus:border-rose-500"
                          />
                        </div>
 
                        <div className="flex gap-2 pt-1 select-none">
                          <button 
                            type="button" 
                            onClick={() => { setSaShowDeptModal(false); setSaSelectedDept(null); }}
                            className="flex-1 bg-slate-950 hover:bg-slate-800 text-slate-300 py-1.5 rounded-lg border border-slate-800 text-xs font-semibold cursor-pointer transition-colors"
                          >
                            Cancel
                          </button>
                          <button 
                            type="submit" 
                            className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-bold py-1.5 rounded-lg text-xs cursor-pointer transition-colors"
                          >
                            Update Config
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* Bottom Navigation */}
                <div className="h-14 bg-slate-950 border-t border-slate-850 grid grid-cols-4 text-slate-500 select-none z-40 shadow-inner">
                  <button 
                    onClick={() => setSaTab('dashboard')}
                    className={`flex flex-col items-center justify-center transition-colors ${saTab === 'dashboard' ? 'text-rose-500 font-bold' : 'hover:text-slate-300'}`}
                  >
                    <Home className={`w-5 h-5 ${saTab === 'dashboard' ? 'stroke-[2.5px]' : 'stroke-[1.5px]'}`} />
                    <span className="mt-0.5 bottom-nav-text">Dashboard</span>
                  </button>

                  <button 
                    onClick={() => setSaTab('personnel')}
                    className={`flex flex-col items-center justify-center transition-colors ${saTab === 'personnel' ? 'text-rose-500 font-bold' : 'hover:text-slate-300'}`}
                  >
                    <Users2 className={`w-5 h-5 ${saTab === 'personnel' ? 'stroke-[2.5px]' : 'stroke-[1.5px]'}`} />
                    <span className="mt-0.5 bottom-nav-text">Personnel</span>
                  </button>

                  <button 
                    onClick={() => setSaTab('departments')}
                    className={`flex flex-col items-center justify-center transition-colors ${saTab === 'departments' ? 'text-rose-500 font-bold' : 'hover:text-slate-300'}`}
                  >
                    <HardDrive className={`w-5 h-5 ${saTab === 'departments' ? 'stroke-[2.5px]' : 'stroke-[1.5px]'}`} />
                    <span className="mt-0.5 bottom-nav-text">Depts</span>
                  </button>

                  <button 
                    onClick={() => setSaTab('complaints')}
                    className={`flex flex-col items-center justify-center transition-colors ${saTab === 'complaints' ? 'text-rose-500 font-bold' : 'hover:text-slate-300'}`}
                  >
                    <FileText className={`w-5 h-5 ${saTab === 'complaints' ? 'stroke-[2.5px]' : 'stroke-[1.5px]'}`} />
                    <span className="mt-0.5 bottom-nav-text">Complaints</span>
                  </button>
                </div>

              </div>
            ) : (
              // STANDARD NON-ADMIN MOBILE APPLICATION (EXISTING BLOCKS)
              <div className="flex-1 flex flex-col justify-between bg-slate-50">
              
              {/* Internal application header bar */}
              <div className="bg-sky-900 text-white p-3 shadow flex items-center justify-between select-none">
                <div className="flex items-center gap-1.5 animate-fade-in">
                  <img 
                    src="https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?w=45&auto=format&fit=crop&q=80" 
                    alt="Logo" 
                    className="w-6.5 h-6.5 rounded-full border border-emerald-500 bg-white"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <h1 className="font-display font-bold text-[12px] tracking-tight">Environment & Housekeeping</h1>
                    <span className="text-[9.5px] font-medium text-sky-200 tracking-wider block leading-tight">
                      {currentUser && (appTab === 'complaints' || appTab === 'profile' || appTab === 'create_complaint' || appTab === 'complaint_details') 
                        ? currentUser.name 
                        : "Indian Railways Hub"}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-sky-200" />
                  <button 
                    onClick={() => {
                      onLogout();
                      setScreen('login');
                    }}
                    className="text-[11px] font-bold bg-red-650 hover:bg-red-700 active:bg-amber-700 px-3 py-1.5 rounded-lg border border-red-500 shadow-sm cursor-pointer transition duration-150"
                  >
                    Logout
                  </button>
                </div>
              </div>

              {/* Tab specific screens */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                
                {/* SUB TAB: DASHBOARD VIEW */}
                {appTab === 'dashboard' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start select-none">
                    
                    {/* Left Column: Location Verification & Coordinates Info */}
                    <div className="lg:col-span-7 flex flex-col gap-4">
                      <div className="bg-white p-5 rounded-xl border shadow-sm">
                        <div className="flex justify-between items-center mb-4">
                          <div>
                            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-800 flex items-center gap-1.5 font-display">
                              <Compass className="w-4 h-4 text-sky-600 animate-spin-slow" />
                              Location and Geotag Info
                            </h4>
                            <p className="text-[10px] text-slate-500">Your current coordinates are automatically geofested against the CLW rail hub boundary.</p>
                          </div>
                        </div>

                        <div className="bg-slate-50 p-6 rounded-xl border border-slate-200 text-center flex flex-col items-center justify-center gap-4">
                          {getHaversineDistanceInKM(CLW_CENTRAL_COORDINATES.latitude, CLW_CENTRAL_COORDINATES.longitude, simulateLocation.lat, simulateLocation.lng) <= CLW_CENTRAL_COORDINATES.radiusKM ? (
                            <div className="flex flex-col items-center gap-2">
                              <div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center border border-emerald-200 text-emerald-600">
                                <CheckCircle className="w-6 h-6" />
                              </div>
                              <span className="text-emerald-850 font-extrabold text-sm uppercase tracking-wide">CLW Campus OK</span>
                              <p className="text-[11px] text-emerald-600 font-medium">Inside Authorized Chittaranjan Locomotive Works Zone</p>
                            </div>
                          ) : (
                            <div className="flex flex-col items-center gap-2">
                              <div className="w-12 h-12 rounded-full bg-rose-100 flex items-center justify-center border border-rose-200 text-rose-600 animate-pulse">
                                <AlertTriangle className="w-6 h-6" />
                              </div>
                              <span className="text-rose-850 font-extrabold text-sm uppercase tracking-wide">Out of bounds</span>
                              <p className="text-[11px] text-rose-600 font-medium">Outside Authorized Zone. Cannot register complaint here.</p>
                            </div>
                          )}

                          <div className="w-full h-px bg-slate-200" />

                          <div className="flex items-center justify-around w-full text-xs font-mono">
                            <div className="flex flex-col items-center gap-0.5">
                              <span className="text-slate-400 font-bold text-[9px] uppercase tracking-wider">Latitude</span>
                              <span className="font-extrabold text-slate-800 text-[13px]">{simulateLocation.lat.toFixed(5)}° N</span>
                            </div>
                            <div className="w-px h-8 bg-slate-200" />
                            <div className="flex flex-col items-center gap-0.5">
                              <span className="text-slate-400 font-bold text-[9px] uppercase tracking-wider">Longitude</span>
                              <span className="font-extrabold text-slate-800 text-[13px]">{simulateLocation.lng.toFixed(5)}° E</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Right Column: User stats and actions */}
                    <div className="lg:col-span-5 space-y-4">
                      {/* Welcome Box - REQ: Display only user name at top */}
                      <div className="bg-gradient-to-r from-sky-800 to-sky-950 text-white p-3.5 rounded-xl shadow-md flex items-center justify-between gap-3">
                        <div>
                          <span className="text-[9px] uppercase tracking-wider text-amber-300 font-bold">Welcome Complainant</span>
                          <h3 className="font-bold text-base leading-none mt-1">{currentUser.name}</h3>
                          <p className="text-[10px] text-sky-200 mt-1.5 flex gap-1 items-center">
                            <Lock className="w-2.5 h-2.5 text-amber-450" /> ID: {currentUser.id} • Designation: {currentUser.designation || "Add via Profile"}
                          </p>
                        </div>
                        {currentUser.profilePhotoUrl ? (
                          <img 
                            src={currentUser.profilePhotoUrl} 
                            className="w-12 h-12 rounded-full object-cover border-2 border-amber-300/60 shadow-md flex-shrink-0"
                            alt="Selfie"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-12 h-12 bg-sky-100/20 text-white rounded-full flex items-center justify-center font-bold text-base select-none border border-white/20 flex-shrink-0">
                            {currentUser.name.charAt(0)}
                          </div>
                        )}
                      </div>

                      {/* Sticky action "Lodge a New Complaint" */}
                      <button 
                        onClick={() => {
                          setAppTab('create_complaint');
                          setErrorMessage(null);
                        }}
                        className="w-full bg-gradient-to-r from-sky-800 to-sky-900 hover:from-sky-900 hover:to-sky-950 text-white rounded-xl py-3 px-4 flex items-center justify-center gap-2 shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98] font-bold text-xs cursor-pointer"
                      >
                        <Plus className="w-5 h-5 bg-white/25 p-0.5 rounded-full animate-pulse" />
                        <span>Lodge a New Complaint</span>
                      </button>

                      {/* Personal Complaints Quick Summary */}
                      <div>
                        <div className="flex justify-between items-center mb-1.5">
                          <h4 className="font-bold text-[11px] uppercase tracking-wider text-slate-500">My Lodged Complaints Dashboard</h4>
                          <span className="font-mono text-[10.5px] text-slate-600 bg-slate-100 border px-2 py-0.5 rounded-full font-bold">Total: {complaints.filter(c => c.complainantId === currentUser?.id).length}</span>
                        </div>

                        {complaints.filter(c => c.complainantId === currentUser?.id).length === 0 ? (
                          <div className="bg-slate-100/50 rounded-xl p-5 border text-center text-xs text-slate-500">
                            <AlertTriangle className="w-5 h-5 text-slate-400 mx-auto mb-1.5" />
                            No complaints submitted currently block.
                          </div>
                        ) : (
                          <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                            {complaints.filter(c => c.complainantId === currentUser?.id).map((comp) => (
                              <div 
                                key={comp.id}
                                onClick={() => {
                                  setSelectedComplaint(comp);
                                  setMobAssignSeverity(comp.severity || 'Medium');
                                  setMobAssignExpectedTime(comp.slaDays || 3);
                                  setAppTab('complaint_details');
                                }}
                                className="bg-white p-3 rounded-xl border border-slate-205 hover:border-sky-500 transition cursor-pointer flex justify-between items-center text-xs shadow-sm hover:shadow"
                              >
                                <div>
                                  <div className="font-bold text-slate-800 text-xs flex items-center gap-1">
                                    <span className="font-mono text-sky-800 font-medium">{comp.id}</span>
                                    <span className="text-slate-400">•</span>
                                    <span className="truncate max-w-[155px]">{comp.title}</span>
                                  </div>
                                  <div className="text-[10px] text-slate-450 mt-0.5 flex gap-1.5 items-center">
                                    <span>{comp.category}</span>
                                  </div>
                                </div>
                                <span className={`px-2 py-0.5 text-[8.5px] font-bold rounded-md ${
                                  comp.status === 'Resolved' ? 'bg-green-100 text-green-800 border border-green-200' :
                                  comp.status === 'Submitted' ? 'bg-yellow-50 text-yellow-800 border border-yellow-200' : 'bg-blue-105 text-blue-805 border border-blue-205'
                                } transition-all`}>
                                  {comp.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                  </div>
                )}

                {/* SUB TAB: COMPLAINTS LISTS SCREEN */}
                {appTab === 'complaints' && (
                  <div className="space-y-4">
                    
                    {/* REQUIREMENT: prominent button "Register a New Complaint" in complaints list */}
                    <div className="sticky top-0 z-10 bg-slate-50/95 pb-1">
                      <button 
                        onClick={() => {
                          setAppTab('create_complaint');
                          setErrorMessage(null);
                        }}
                        className="w-full bg-gradient-to-r from-sky-800 to-sky-900 hover:from-sky-900 hover:to-sky-950 text-white rounded-xl py-2.5 px-4 flex items-center justify-center gap-2 shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98] font-bold text-xs"
                      >
                        <Plus className="w-5 h-5 bg-white/20 p-0.5 rounded-full" />
                        <span>Register a New Complaint</span>
                      </button>
                    </div>

                    {/* View Switch Segmenter */}
                    <div className="grid grid-cols-2 bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[10px] font-bold select-none">
                      <button
                        type="button"
                        onClick={() => setComplaintViewMode('my_issues')}
                        className={`py-1.5 rounded-md transition ${complaintViewMode === 'my_issues' ? 'bg-white text-sky-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                      >
                        🎫 My Filed ({complaints.filter(c => c.complainantId === currentUser?.id).length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setComplaintViewMode('all_issues')}
                        className={`py-1.5 rounded-md transition ${complaintViewMode === 'all_issues' ? 'bg-white text-sky-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                      >
                        🏢 Dept Matrix ({complaints.length})
                      </button>
                    </div>

                    {/* Department Filter scroll-box if in 'all_issues' mode */}
                    {complaintViewMode === 'all_issues' && (
                      <div className="space-y-1">
                        <label className="block text-[8px] font-bold text-slate-400 uppercase select-none">Select Maintenance Board:</label>
                        <div className="flex gap-1 overflow-x-auto pb-1 no-scrollbar select-none text-[9px]">
                          {[
                            { code: 'ALL', name: 'ALL' },
                            { code: 'ENHM', name: 'Environment & Housekeeping' },
                            { code: 'ELEC', name: 'Electrical Maintenance' },
                            { code: 'CIVIL', name: 'Civil Maintenance' },
                            { code: 'MED', name: 'Medical Maintenance' },
                            { code: 'RPF', name: 'RPF SECURITY' }
                          ].map(d => (
                            <button
                              key={d.code}
                              type="button"
                              onClick={() => setMobSelectedDepartmentFilter(d.name)}
                              className={`px-3 py-1 rounded-full font-bold whitespace-nowrap transition border ${
                                mobSelectedDepartmentFilter === d.name 
                                  ? 'bg-sky-800 text-white border-sky-900' 
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                              }`}
                            >
                              {d.code}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-between items-center bg-slate-100 p-2 rounded-lg text-[10px] uppercase font-bold tracking-wider text-slate-500 select-none">
                      <span>Records Overview</span>
                      <span>
                        {
                          complaintViewMode === 'my_issues' 
                            ? complaints.filter(c => c.complainantId === currentUser?.id).length
                            : (mobSelectedDepartmentFilter === 'ALL' ? complaints.length : complaints.filter(c => c.category === mobSelectedDepartmentFilter).length)
                        } Items Listed
                      </span>
                    </div>

                    <div className="space-y-2">
                      {(
                        complaintViewMode === 'my_issues'
                          ? complaints.filter(c => c.complainantId === currentUser?.id)
                          : (mobSelectedDepartmentFilter === 'ALL' ? complaints : complaints.filter(c => c.category === mobSelectedDepartmentFilter))
                      ).map((comp) => (
                        <div 
                          key={comp.id}
                          onClick={() => {
                            setSelectedComplaint(comp);
                            setMobAssignSeverity(comp.severity || 'Medium');
                            setMobAssignExpectedTime(comp.slaDays || 3);
                            setAppTab('complaint_details');
                          }}
                          className="bg-white p-3 rounded-xl border border-slate-200 hover:border-sky-500 transition cursor-pointer flex justify-between items-start text-xs shadow-sm"
                        >
                          <div className="space-y-1 flex-1 min-w-0 pr-2">
                            <div className="font-bold text-slate-800 flex items-center gap-1 text-xs">
                              <span className="font-mono text-sky-800 shrink-0">{comp.id}</span>
                              <span className="truncate">{comp.title}</span>
                            </div>
                            <p className="text-[10px] text-slate-500 line-clamp-1">{comp.description}</p>
                            
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              <span className="bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded text-[7.5px] font-semibold">{comp.category}</span>
                              <span className={`px-1.5 py-0.2 rounded text-[7.5px] font-semibold ${getSeverityBadge(comp.severity)}`}>{comp.severity}</span>
                              {comp.assignedSupervisorName && (
                                <span className="bg-emerald-50 text-emerald-700 border border-emerald-100 px-1.5 py-0.2 rounded text-[7.5px] font-semibold">
                                  SSE: {comp.assignedSupervisorName}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-2 shrink-0">
                            <span className="text-[9px] text-slate-400 font-mono">{new Date(comp.timestamp).toLocaleDateString()}</span>
                            <span className={`px-2 py-0.5 text-[8px] font-bold rounded-md ${
                              comp.status === 'Resolved' ? 'bg-green-100 text-green-800' :
                              comp.status === 'Submitted' ? 'bg-yellow-105 bg-yellow-100 text-yellow-800 border' :
                              comp.status === 'Closed by Admin' ? 'bg-neutral-100 text-neutral-500' : 'bg-sky-100 text-sky-800'
                            }`}>
                              {comp.status}
                            </span>
                          </div>
                        </div>
                      ))}

                      {(
                        complaintViewMode === 'my_issues'
                          ? complaints.filter(c => c.complainantId === currentUser?.id)
                          : (mobSelectedDepartmentFilter === 'ALL' ? complaints : complaints.filter(c => c.category === mobSelectedDepartmentFilter))
                      ).length === 0 && (
                        <div className="bg-white p-6 rounded-xl border text-center text-slate-400 text-xs">
                          {complaintViewMode === 'my_issues' 
                            ? "No personal logged records found. File an issue with the Register button above."
                            : "No department incidents reported under select criteria."
                          }
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* SUB TAB: FORM FILE COMPLAINT W Geolocation Locks */}
                {appTab === 'create_complaint' && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-b pb-1">
                      <button onClick={handleMobileGoBack} className="p-1 rounded hover:bg-slate-200 cursor-pointer">
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <h4 className="font-semibold text-xs text-slate-800 uppercase tracking-widest flex-1">Register Complaint</h4>
                    </div>

                    {errorMessage && (
                      <div className="p-2.5 bg-red-50 border border-red-200 text-red-600 rounded-lg text-[10px] font-mono leading-tight">
                        <p className="font-bold">❌ Submission Rejected:</p>
                        <p className="mt-1">{errorMessage}</p>
                      </div>
                    )}

                    <form onSubmit={handleComplaintRegistration} className="space-y-3.5 pb-8">
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[9px] font-bold text-slate-600 uppercase mb-1">Select Department</label>
                          <select 
                            value={compCategory}
                            onChange={(e) => {
                              const selectedVal = e.target.value as MaintenanceCategory;
                              setCompCategory(selectedVal);
                            }}
                            className="w-full bg-slate-50 border rounded-lg py-1.5 px-2 text-xs outline-none"
                          >
                            {departments
                              .filter(dept => dept.enabled !== false)
                              .map(dept => {
                                return (
                                  <option key={dept.id} value={dept.name}>
                                    {dept.code} Department
                                  </option>
                                );
                              })
                            }
                          </select>
                        </div>

                        <div>
                          <label className="block text-[9px] font-bold text-slate-600 uppercase mb-1">Issue Category</label>
                          <select 
                            value={compSubcat}
                            onChange={(e) => setCompSubcat(e.target.value)}
                            className="w-full bg-slate-50 border rounded-lg py-1.5 px-2 text-xs outline-none"
                          >
                            {(subcategories[compCategory as MaintenanceCategory] || ["General Cleaning", "Urgent Maintenance", "Other Issue"]).map(sc => (
                              <option key={sc} value={sc}>{sc}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[9px] font-bold text-slate-600 uppercase mb-1">Detailed Description</label>
                        <textarea 
                          rows={2.5}
                          value={compDesc}
                          onChange={(e) => setCompDesc(e.target.value)}
                          placeholder="Describe the issue specifically for the supervisor dispatch..."
                          className="w-full bg-slate-50 border rounded-lg py-1.5 px-2.5 text-xs outline-none resize-none"
                        />
                      </div>

                      {/* Coords display full width */}
                      <div className="bg-sky-50 border border-sky-200 rounded-lg p-2.5 text-[9px] font-mono leading-none flex flex-col justify-center">
                        <span className="text-slate-400 uppercase tracking-widest font-extrabold text-[8px]">Verified Locked GPS Coords:</span>
                        <div className="flex gap-4 mt-1.5 font-bold text-sky-900 text-[10px]">
                          <span>Lat: {simulateLocation.lat.toFixed(5)}</span>
                          <span>Lng: {simulateLocation.lng.toFixed(5)}</span>
                        </div>
                      </div>

                      {/* CAMERA LIVE VIEWFINDER CAPTURE ONLY - Normal Upload is blocked */}
                      <div className="border border-dashed border-slate-300 rounded-xl p-3 bg-white space-y-2">
                        <span className="block text-[9px] font-bold text-slate-600 uppercase">📷 Photo Verification (Geo-Tagged Live Camera Only)</span>
                        
                        {cameraCaptured && capturedImage ? (
                          <div className="relative rounded-lg overflow-hidden h-36 bg-slate-900 flex justify-center items-center">
                            <img src={capturedImage} alt="Captured" className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 flex flex-col justify-between p-2 text-white">
                              <span className="bg-emerald-500 text-[8px] font-extrabold py-0.5 px-1.5 rounded self-start tracking-wider uppercase">LOCKED SECURE-TAG</span>
                              <div className="text-[7px] font-mono text-right font-semibold">
                                <div>Lat: {simulateLocation.lat.toFixed(5)}</div>
                                <div>Lng: {simulateLocation.lng.toFixed(5)}</div>
                                <div>TS: {new Date().toLocaleTimeString()}</div>
                              </div>
                            </div>
                            <button 
                              type="button" 
                              onClick={() => { setCameraCaptured(false); setCapturedImage(null); }}
                              className="absolute bottom-2 left-2 bg-red-600 text-white rounded px-2 py-1 text-[9px] font-bold"
                            >
                              Retake Photo
                            </button>
                          </div>
                        ) : (
                          <div className="h-32 bg-slate-100 rounded-lg flex flex-col items-center justify-center border text-slate-500">
                            <Camera className="w-8 h-8 text-slate-400 mb-1.5 animate-bounce" />
                            <p className="text-[10px] text-slate-500 px-4 text-center leading-normal mb-2">Standard file uploads disabled. Device camera verification is mandatory.</p>
                            
                            <div className="flex flex-col sm:flex-row gap-2 w-full px-4 justify-center">
                              {/* Real Mobile Device Camera Hardware Capture button */}
                              <label className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 cursor-pointer text-center select-none shadow-sm transition active:scale-95">
                                <Camera className="w-3.5 h-3.5" />
                                <span>Use Real Mobile Camera</span>
                                <input 
                                  type="file" 
                                  accept="image/*" 
                                  capture="environment" 
                                  onChange={handleRealCameraCapture} 
                                  className="hidden" 
                                />
                              </label>

                              {/* Desktop Sim snapshot backup */}
                              <button 
                                type="button" 
                                onClick={handleLivePhotoCapture}
                                className="bg-sky-800 hover:bg-sky-900 active:bg-sky-950 text-white px-3 py-1.5 rounded-lg text-[10px] font-bold flex items-center justify-center gap-1 transition active:scale-95"
                              >
                                <span>Simulate Camera Shot</span>
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      <button 
                        type="submit" 
                        disabled={loading}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg py-2.5 font-bold text-xs"
                      >
                        {loading ? "Executing Radius Jurisdiction Formulas..." : "Validate and File Complaint"}
                      </button>
                    </form>
                  </div>
                )}

                {/* SUB TAB: COMPLAINT DETAILED PAGE with Maps tab navigation buttons */}
                {appTab === 'complaint_details' && selectedComplaint && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-b pb-1 select-none">
                      <button onClick={handleMobileGoBack} className="p-1 rounded hover:bg-slate-200 cursor-pointer">
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <h4 className="font-semibold text-xs text-slate-800 uppercase tracking-widest flex-1">Issue Details</h4>
                    </div>

                    <div className="bg-white rounded-xl border p-4 space-y-3.5 shadow-sm">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="font-mono text-sky-800 font-bold text-xs">{selectedComplaint.id}</span>
                          <h3 className="font-bold text-sm text-slate-800 mt-0.5">{selectedComplaint.title}</h3>
                        </div>
                        <span className={`px-2 py-0.5 text-[8px] font-bold rounded-md ${
                          selectedComplaint.status === 'Resolved' ? 'bg-green-100 text-green-800' :
                          selectedComplaint.status === 'Closed by Admin' ? 'bg-neutral-100 text-neutral-500' :
                          'bg-yellow-100 text-yellow-850'
                        }`}>
                          {selectedComplaint.status}
                        </span>
                      </div>

                      {/* Display image securely */}
                      {selectedComplaint.photoUrl && (
                        <div className="rounded-lg overflow-hidden h-32 bg-slate-900 relative">
                          <img src={selectedComplaint.photoUrl} alt="Complaint" className="w-full h-full object-cover" />
                          <div className="absolute bottom-1 right-2 bg-black/60 px-1.5 py-0.5 text-[6px] font-mono text-emerald-400 rounded-md">
                            GEO-LOCKED: {selectedComplaint.latitude.toFixed(4)}, {selectedComplaint.longitude.toFixed(4)}
                          </div>
                        </div>
                      )}

                      <div className="text-xs text-slate-600 font-medium">
                        <p className="text-slate-550 block text-[9px] uppercase font-bold tracking-wider mb-0.5">Reported Issue Body:</p>
                        <p className="bg-slate-50 p-2.5 rounded border border-slate-100">{selectedComplaint.description}</p>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[10px] bg-slate-50 p-2 rounded-lg border">
                        <div>
                          <span className="text-slate-400 block font-bold uppercase text-[8px]">Maintenance Pool:</span>
                          <span className="font-semibold text-slate-800">{selectedComplaint.category}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-bold uppercase text-[8px]">Expected Time:</span>
                          <span className="font-semibold text-rose-600 font-mono">{selectedComplaint.slaDays} Days Left</span>
                        </div>
                      </div>

                      {/* REQUIREMENT: Add MAP site reach navigation */}
                      <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-xl space-y-2 select-none">
                        <div className="flex items-center gap-1 text-[10px] font-bold text-indigo-900">
                          <Compass className="w-4 h-4 text-indigo-600" />
                          <span>Incident Navigation Point</span>
                        </div>
                        <p className="text-[9px] text-indigo-700 leading-normal">Reverse geocoding map confirms coordinates locked internally at {selectedComplaint.locationName}.</p>
                        
                        <div className="flex gap-2">
                          <button 
                            onClick={() => {
                              showToast("Site coordinates loaded. Map focused", true);
                            }}
                            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded p-1.5 text-[10px] items-center justify-center font-bold flex gap-1 shadow"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            <span>Navigate Map Hud</span>
                          </button>
                          
                          {/* Reach the site outer navigator link */}
                          <button 
                            onClick={() => {
                              window.open(`https://www.google.com/maps/dir/?api=1&destination=${selectedComplaint.latitude},${selectedComplaint.longitude}`, '_blank');
                              showToast("Routing outer Google navigation map...", true);
                            }}
                            className="flex-1 bg-slate-800 hover:bg-slate-900 text-white rounded p-1.5 text-[10px] items-center justify-center font-bold flex gap-1 shadow"
                          >
                            <Navigation className="w-3.5 h-3.5 text-sky-400" />
                            <span>Reach the Site Link</span>
                          </button>
                        </div>
                      </div>

                      {/* Action Progress & Time Tracking Timeline */}
                      <div className="border-t pt-2.5 space-y-2.5 text-left">
                        <span className="text-[9px] block text-sky-600 uppercase font-bold tracking-wider">Action Lifecycle & Time Progress</span>
                        <div className="relative pl-5 space-y-4 border-l border-slate-200 ml-1.5 mt-2">
                          {getTimelineSteps(selectedComplaint).map((step, sIdx) => {
                            return (
                              <div key={sIdx} className="relative">
                                {/* Timeline dot */}
                                <div className={`absolute -left-[24.5px] top-0.5 w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                                  step.isCompleted ? 'bg-sky-100 border-sky-600 text-sky-600 font-bold' : 'bg-slate-50 border-slate-300 text-slate-400'
                                }`}>
                                  {step.isCompleted ? (
                                    <span className="text-[7.5px]">✓</span>
                                  ) : (
                                    <div className="w-1 h-1 rounded-full bg-slate-300" />
                                  )}
                                </div>
                                <div className="flex flex-col gap-0.5">
                                  <div className="flex items-start gap-1.5 justify-between">
                                    <span className={`text-[10px] font-bold ${step.isCompleted ? 'text-slate-800' : 'text-slate-400'}`}>{step.title}</span>
                                    {step.durationLabel && (
                                      <span className="text-[8.5px] font-mono px-1 py-0.2 bg-indigo-50 border border-indigo-100 text-indigo-605 text-indigo-600 rounded shrink-0">
                                        {step.durationLabel}
                                      </span>
                                    )}
                                  </div>
                                  <p className={`text-[9.5px] leading-relaxed ${step.isCompleted ? 'text-slate-600' : 'text-slate-400'}`}>{step.description}</p>
                                  {step.timestamp && (
                                    <span className="text-[8.5px] font-mono text-slate-400 mt-0.5">
                                      {new Date(step.timestamp).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Routing details & history */}
                      {selectedComplaint.routingHistory && selectedComplaint.routingHistory.length > 0 && (
                        <div className="space-y-1.5 border-t pt-2.5">
                          <span className="text-[9px] font-bold text-slate-405 block uppercase">Transfer Routing History:</span>
                          {selectedComplaint.routingHistory.map((rh, idx) => (
                            <div key={idx} className="bg-amber-50 border border-amber-100 rounded p-1.5 text-[9px] text-slate-700 leading-normal">
                              <strong>Rerouted:</strong> From {rh.fromDepartment} ➔ To {rh.toDepartment} by Admin <i>{rh.routedBy}</i>. Remarks: {rh.remarks} (<em>{new Date(rh.timestamp).toLocaleDateString()}</em>)
                            </div>
                          ))}
                        </div>
                      )}

                      {/* COMPLAINANT WORK CONFIRMATION DISPUTE PROMPT - REQ: Before final complaint closure */}
                      {selectedComplaint.status === 'Resolved' && currentUser && currentUser.id === selectedComplaint.complainantId && (
                        <div className="border border-dashed border-amber-400 bg-amber-50 p-3 rounded-lg text-xs space-y-2 shadow-sm">
                          <span className="text-[10px] font-extrabold text-amber-800 block uppercase tracking-wide">Complainant Action: Confirm Resolution</span>
                          <p className="text-[10px] text-slate-600 leading-normal">The administrator / supervisor reports this ticket resolved. Do you confirm this is fully resolved as requested?</p>
                          
                          <input 
                            type="text"
                            placeholder="Feedback comment / remarks optional"
                            value={feedbackRemarks}
                            onChange={(e) => setFeedbackRemarks(e.target.value)}
                            className="w-full border rounded p-1 text-[10px] bg-white outline-none"
                          />

                          <div className="flex gap-2">
                            <button 
                              onClick={() => handleConfirmResolution(true)}
                              className="flex-1 bg-green-600 text-white hover:bg-green-700 py-1 rounded text-[10px] font-bold"
                            >
                              Yes, Confirm & Close
                            </button>
                            <button 
                              onClick={() => handleConfirmResolution(false)}
                              className="flex-1 bg-rose-600 text-white hover:bg-rose-700 py-1 rounded text-[10px] font-bold"
                            >
                              No, Refuse (Re-open)
                            </button>
                          </div>
                        </div>
                      )}

                      {selectedComplaint.closureComment && (
                        <div className="p-2 bg-slate-100 rounded border text-[10px] leading-snug">
                          <span className="font-bold text-slate-700 uppercase block text-[8px] tracking-wider mb-1">Administrative Closure Statement:</span>
                          <p className="italic text-slate-600">"{selectedComplaint.closureComment.remarks}"</p>
                          <span className="block mt-1 font-mono text-slate-500 text-[8px] text-right">Closed by {selectedComplaint.closureComment.closedBy} ({new Date(selectedComplaint.closureComment.timestamp).toLocaleDateString()})</span>
                        </div>
                      )}

                      {/* ADMINISTRATIVE/SUPERVISORY JURISDICTIONAL PANEL */}
                      {currentUser && ['DEPT_ADMIN', 'SUPERVISOR', 'EXECUTIVE'].includes(currentUser.role) && (
                        (() => {
                          const isAuthorizedToManage = 
                            ((currentUser.role === 'DEPT_ADMIN' || currentUser.role === 'SUPERVISOR' || currentUser.role === 'EXECUTIVE') &&
                             currentUser.department &&
                             selectedComplaint.category.toLowerCase() === currentUser.department.toLowerCase());

                          const deptSupervisors = users.filter(u => 
                            u.role === 'SUPERVISOR' && 
                            u.department &&
                            u.department.toLowerCase() === selectedComplaint.category.toLowerCase()
                          );

                          return isAuthorizedToManage ? (
                            <div className="border border-sky-300 bg-sky-50 shadow-sm rounded-xl p-3 space-y-3 mt-3">
                              <div className="flex items-center gap-1.5 border-b pb-1.5 border-sky-200">
                                <ShieldCheck className="w-4 h-4 text-sky-800" />
                                <span className="text-[10px] uppercase font-extrabold text-sky-900 tracking-wider">
                                  Department Operator HUB
                                </span>
                              </div>
                              
                              <div className="space-y-3 text-[11px]">
                                {/* Action 1: Assign to Supervisor */}
                                <div className="space-y-1 bg-white p-2 rounded-lg border border-slate-200">
                                  <label className="block text-[8px] font-bold text-slate-500 uppercase">Assign Supervisor</label>
                                  {selectedComplaint.assignedSupervisorId ? (
                                    (() => {
                                      const svUser = users.find(u => u.id === selectedComplaint.assignedSupervisorId);
                                      return (
                                        <div className="text-[10px] text-slate-700 font-medium bg-slate-50 p-1.5 rounded border border-slate-100 mb-1.5">
                                          Assigned to: <strong className="text-slate-900">{selectedComplaint.assignedSupervisorName || selectedComplaint.assignedSupervisorId}</strong>
                                          {svUser?.mobile && <p className="text-[9px] text-slate-500 font-mono mt-0.5">Contact: {svUser.mobile}</p>}
                                        </div>
                                      );
                                    })()
                                  ) : (
                                    <div className="text-[9.5px] text-amber-600 font-semibold mb-1.5 flex items-center gap-1">
                                      <AlertTriangle className="w-3.5 h-3.5" />
                                      <span>Not currently assigned to any supervisor</span>
                                    </div>
                                  )}
                                  
                                  <div className="mb-2">
                                    <label className="block text-[8px] font-bold text-slate-500 uppercase mb-0.5">Expected Time limit (Days):</label>
                                    <input 
                                      type="number"
                                      min="1"
                                      max="100"
                                      value={mobAssignExpectedTime}
                                      onChange={(e) => setMobAssignExpectedTime(parseInt(e.target.value) || 1)}
                                      className="w-full bg-slate-50 border border-slate-300 rounded p-1 text-[10.5px] outline-none"
                                    />
                                  </div>

                                  <div className="mb-2">
                                    <label className="block text-[8px] font-bold text-slate-500 uppercase mb-0.5">Assign Severity Priority:</label>
                                    <select
                                      value={mobAssignSeverity}
                                      onChange={(e) => setMobAssignSeverity(e.target.value as ComplaintSeverity)}
                                      className="w-full bg-slate-50 border border-slate-300 rounded p-1 text-[10.5px] outline-none font-semibold text-slate-900"
                                    >
                                      <option value="Low">Low</option>
                                      <option value="Medium">Medium</option>
                                      <option value="High">High</option>
                                      <option value="Emergency">Emergency</option>
                                    </select>
                                  </div>

                                  <div className="flex gap-1.5">
                                    <select
                                      value={mobAssignSupervisorId}
                                      onChange={(e) => setMobAssignSupervisorId(e.target.value)}
                                      className="flex-1 bg-slate-50 border border-slate-300 rounded p-1 text-[10.5px] outline-none"
                                    >
                                      <option value="">-- Choose Supervisor --</option>
                                      {deptSupervisors.map(sv => (
                                        <option key={sv.id} value={sv.id}>{sv.name} ({sv.designation || 'Supervisor'})</option>
                                      ))}
                                    </select>
                                    <button
                                      type="button"
                                      onClick={handleMobAssign}
                                      disabled={!mobAssignSupervisorId || actionLoading}
                                      className="bg-sky-800 hover:bg-sky-900 text-white rounded px-3 py-1 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                                    >
                                      Assign
                                    </button>
                                  </div>
                                </div>

                                {/* Action 2: Reroute/Transfer Department */}
                                <div className="space-y-1 bg-white p-2 rounded-lg border border-slate-200">
                                  <label className="block text-[8px] font-bold text-slate-500 uppercase">Reroute / Transfer Department</label>
                                  <div className="space-y-1.5 mt-1">
                                    <select
                                      value={mobRouteTargetDept}
                                      onChange={(e) => setMobRouteTargetDept(e.target.value)}
                                      className="w-full bg-slate-50 border border-slate-300 rounded p-1 text-[10.5px] outline-none"
                                    >
                                      <option value="">-- Select Target Dept --</option>
                                      {[
                                        'Environment & Housekeeping',
                                        'Electrical Maintenance',
                                        'Civil Maintenance',
                                        'Medical Maintenance',
                                        'RPF SECURITY'
                                      ]
                                        .filter(name => name.toLowerCase() !== selectedComplaint.category.toLowerCase())
                                        .map(name => (
                                          <option key={name} value={name}>{name}</option>
                                        ))
                                      }
                                    </select>
                                    <input
                                      type="text"
                                      placeholder="Transfer remarks (mandatory)"
                                      value={mobRouteRemarks}
                                      onChange={(e) => setMobRouteRemarks(e.target.value)}
                                      className="w-full border border-slate-300 rounded p-1 text-[10px] bg-white outline-none"
                                    />
                                    <button
                                      type="button"
                                      onClick={handleMobReroute}
                                      disabled={!mobRouteTargetDept || !mobRouteRemarks.trim() || actionLoading}
                                      className="w-full bg-slate-800 hover:bg-slate-900 text-white rounded p-1 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                                    >
                                      Route Complaint Out
                                    </button>
                                  </div>
                                </div>

                                {/* Action 3: Resolve & Close */}
                                {selectedComplaint.status !== 'Resolved' && selectedComplaint.status !== 'Closed by Admin' && (
                                  <div className="space-y-1 bg-white p-2 rounded-lg border border-slate-200">
                                    <label className="block text-[8px] font-bold text-slate-500 uppercase">Force Resolve & Close</label>
                                    <div className="space-y-1.5 mt-1">
                                      <input
                                        type="text"
                                        placeholder="Resolution closure comments"
                                        value={mobClosureRemarks}
                                        onChange={(e) => setMobClosureRemarks(e.target.value)}
                                        className="w-full border border-slate-300 rounded p-1 text-[10px] bg-white outline-none"
                                      />
                                      <button
                                        type="button"
                                        onClick={handleMobClose}
                                        disabled={!mobClosureRemarks.trim() || actionLoading}
                                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded p-1 text-[10px] font-bold cursor-pointer disabled:opacity-50"
                                      >
                                        Resolve and Sign-Off
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="bg-slate-100 rounded-lg p-2.5 text-[9.5px] text-slate-500 font-medium italic select-none mt-2 text-center">
                              ℹ️ Viewing for awareness purposes. Only assigned department managers can status-modify this ticket.
                            </div>
                          );
                        })()
                      )}

                    </div>
                  </div>
                )}

                {/* SUB TAB: PROFILE EDIT FORM (User can update anytime, Department remains blank initially) */}
                {appTab === 'profile' && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 border-b pb-1 select-none">
                      <h4 className="font-semibold text-xs text-slate-800 uppercase tracking-widest flex-1">Configure Profile</h4>
                    </div>

                    {/* Read-Only Verified master directory folder details */}
                    <div className="bg-sky-50 text-slate-700 border border-sky-100 rounded-xl p-3 text-xs space-y-1.5 text-left">
                      <span className="font-bold text-[9px] text-sky-800 uppercase tracking-widest block mb-1">
                        ✓ VERIFIED SERVICE MATRIX DIRECTORY RECORD
                      </span>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10px]">
                        <div><strong className="text-slate-400 uppercase text-[8px] block leading-none mb-0.5">HRMS ID</strong> <span className="font-semibold text-sky-900">{currentUser.hrmsId || "Checked Master Registry"}</span></div>
                        <div><strong className="text-slate-400 uppercase text-[8px] block leading-none mb-0.5">Control Number</strong> <span className="font-mono font-semibold text-slate-800">{currentUser.id}</span></div>
                        <div><strong className="text-slate-400 uppercase text-[8px] block leading-none mb-0.5">Full Name</strong> <span className="text-slate-700 font-medium">{currentUser.name}</span></div>
                        <div><strong className="text-slate-400 uppercase text-[8px] block leading-none mb-0.5">Gender</strong> <span className="text-slate-700">{currentUser.gender || "N/A"}</span></div>
                        <div><strong className="text-slate-400 uppercase text-[8px] block leading-none mb-0.5">Officer Type</strong> <span className="text-slate-700">{currentUser.officerType || "N/A"}</span></div>
                        <div><strong className="text-slate-400 uppercase text-[8px] block leading-none mb-0.5">Department</strong> <span className="text-slate-700 font-medium">{currentUser.department || "N/A"}</span></div>
                        <div><strong className="text-slate-400 uppercase text-[8px] block leading-none mb-0.5">Designation</strong> <span className="text-slate-700 font-medium">{currentUser.designation || "N/A"}</span></div>
                        <div><strong className="text-slate-400 uppercase text-[8px] block leading-none mb-0.5">Office/Shop No.</strong> <span className="text-slate-700 font-medium">{currentUser.officeShopNumber || "Not Provided"}</span></div>
                        <div><strong className="text-slate-400 uppercase text-[8px] block leading-none mb-0.5">Shop Section</strong> <span className="text-slate-700 font-medium">{currentUser.shopSection || "Not Provided"}</span></div>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl border p-4 space-y-4 shadow-sm">
                      <div className="flex items-center gap-3 border-b pb-3 border-slate-100 select-none">
                        {currentUser.profilePhotoUrl ? (
                          <img 
                            src={currentUser.profilePhotoUrl} 
                            className="w-14 h-14 rounded-full object-cover border-2 border-sky-600 shadow-md"
                            alt="Selfie"
                          />
                        ) : (
                          <div className="w-14 h-14 bg-sky-100 text-sky-800 rounded-full flex items-center justify-center font-bold text-lg select-none">
                            {currentUser.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <h4 className="font-bold text-sm text-slate-800 leading-none">{currentUser.name}</h4>
                          <span className="text-[9px] bg-sky-100 text-sky-800 px-1.5 py-0.5 rounded font-bold uppercase mt-1 inline-block">CLW Registered Personnel</span>
                        </div>
                      </div>

                      {errorMessage && (
                        <div className="p-2 bg-red-50 text-red-600 text-xs rounded border">{errorMessage}</div>
                      )}

                      <form onSubmit={handleProfileUpdate} className="space-y-3.5 text-xs">
                        <div>
                          <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Department</label>
                          <input 
                            type="text" 
                            value={profileDepartment}
                            onChange={(e) => setProfileDepartment(e.target.value)}
                            placeholder="e.g. Electrical Maintenance"
                            className="w-full bg-slate-50 border rounded-lg py-1.5 px-2.5 text-xs outline-none font-sans"
                          />
                          {(() => {
                            // Find active existing unique departments in the personnel database
                            const uniqueDeptsFromPersonnel = Array.from(new Set(
                              users.map(u => u.department).filter(d => d && d.trim())
                            ));
                            
                            // Also include departments from the departments list passed as prop
                            const deptsFromAppList = departments.map(d => d.name).filter(Boolean);
                            const allKnownDepts = Array.from(new Set([
                              ...uniqueDeptsFromPersonnel, 
                              ...deptsFromAppList, 
                              "Electrical Maintenance", 
                              "Environment & Housekeeping", 
                              "Civil Maintenance", 
                              "Medical Maintenance", 
                              "RPF SECURITY"
                            ]));

                            const query = (profileDepartment || "").toLowerCase().trim();
                            const matches = allKnownDepts.filter(d => d.toLowerCase().includes(query));
                            const exactMatch = allKnownDepts.some(d => d.toLowerCase() === query);

                            if (exactMatch) {
                              return (
                                <div className="text-[10px] text-emerald-600 mt-1 font-sans font-medium flex items-center gap-1">
                                  <span>✓ Verified: Department listed in database</span>
                                </div>
                              );
                            } else if (query && matches.length > 0) {
                              return (
                                <div className="mt-1 bg-slate-50 rounded border p-1 text-[10px] text-slate-500 font-sans">
                                  <span className="font-bold block text-[8px] text-slate-400 uppercase select-none">Suggested in database:</span>
                                  <div className="flex flex-wrap gap-1 mt-0.5">
                                    {matches.slice(0, 3).map((m, idx) => (
                                      <button
                                        key={idx}
                                        type="button"
                                        onClick={() => setProfileDepartment(m)}
                                        className="bg-sky-50 text-sky-800 font-medium px-1.5 py-0.5 rounded border border-sky-100 hover:bg-sky-100 transition text-[9px] cursor-pointer"
                                      >
                                        {m}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              );
                            } else if (query) {
                              return (
                                <div className="text-[10px] text-amber-600 mt-1 font-sans">
                                  <span>ℹ️ Custom department (not in database list)</span>
                                </div>
                              );
                            } else {
                              return (
                                <div className="text-[10px] text-slate-400 mt-1 font-sans">
                                  <span>ℹ️ Available: {allKnownDepts.slice(0, 3).join(", ")}...</span>
                                </div>
                              );
                            }
                          })()}
                        </div>

                        <div>
                          <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Designation</label>
                          <input 
                            type="text" 
                            value={profileDesignation}
                            onChange={(e) => setProfileDesignation(e.target.value)}
                            placeholder="e.g. Senior Section Engineer"
                            className="w-full bg-slate-50 border rounded-lg py-1.5 px-2.5 text-xs outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Shop Section (Optional)</label>
                          <input 
                            type="text" 
                            value={profileShop}
                            onChange={(e) => setProfileShop(e.target.value)}
                            placeholder="e.g. Welding Spot, Shop 19"
                            className="w-full bg-slate-50 border rounded-lg py-1.5 px-2.5 text-xs outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] font-bold text-slate-500 uppercase mb-1">Email address</label>
                          <input 
                            type="email" 
                            value={profileEmail}
                            onChange={(e) => setProfileEmail(e.target.value)}
                            placeholder="dilip@clw.railnet.gov.in"
                            className="w-full bg-slate-50 border rounded-lg py-1.5 px-2.5 text-xs outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[9px] font-bold text-slate-400 uppercase mb-0.5 select-none text-right flex justify-between">
                            <span>Mobile no.</span>
                            <span className="lowercase text-[8px]">Read-Only</span>
                          </label>
                          <input 
                            type="text" 
                            disabled
                            value={currentUser.mobile}
                            className="w-full bg-slate-105 border text-slate-450 rounded-lg py-1.5 px-3 cursor-not-allowed select-none text-[11px]" 
                          />
                        </div>

                        <button 
                          type="submit" 
                          disabled={loading}
                          className="w-full bg-sky-800 hover:bg-sky-950 text-white rounded-lg py-2 font-bold text-xs"
                        >
                          {loading ? "Updating Profile DB..." : "Save Updated Profile"}
                        </button>
                      </form>
                    </div>
                  </div>
                )}

              </div>

              {/* Bottom Operating Navigation Bar - REQ: Display only Dashboard and Profile */}
              <div className="h-14 bg-white border-t border-slate-200 grid grid-cols-2 text-slate-500 select-none z-40 shadow-inner">
                <button 
                  onClick={() => setAppTab('dashboard')}
                  className={`flex flex-col items-center justify-center transition-colors ${appTab === 'dashboard' ? 'text-sky-800 font-bold' : 'hover:text-slate-800'}`}
                >
                  <Home className={`w-5 h-5 ${appTab === 'dashboard' ? 'stroke-[2.5px]' : 'stroke-[1.5px]'}`} />
                  <span className="mt-0.5 bottom-nav-text">Dashboard</span>
                </button>

                <button 
                  onClick={() => setAppTab('profile')}
                  className={`flex flex-col items-center justify-center transition-colors ${appTab === 'profile' ? 'text-sky-800 font-bold' : 'hover:text-slate-800'}`}
                >
                  <UserIcon className={`w-5 h-5 ${appTab === 'profile' ? 'stroke-[2.5px]' : 'stroke-[1.5px]'}`} />
                  <span className="mt-0.5 bottom-nav-text">Profile</span>
                </button>
              </div>

            </div>
          )
        )}

        {/* HIGH-FIDELITY SIMULATED GOOGLE AUTH SSO OVERLAY DIALOG */}
        {googleModalOpen && (
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl w-full max-w-sm border border-slate-200 shadow-2xl p-6 text-slate-800 animate-in fade-in zoom-in-95 duration-205 font-sans text-left">
              
              {/* Google Brand Header */}
              <div className="text-center mb-5 select-none">
                <svg className="w-8 h-8 mx-auto mb-2.5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22c-.62-.63-1.07-1.42-.81-2.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <h3 className="font-semibold text-lg text-slate-900 tracking-tight">Sign in with Google</h3>
                <p className="text-xs text-slate-500 mt-1">to continue to <strong className="text-sky-800 font-bold">CLW EnHM Portal</strong></p>
                <div className="mt-2 text-[10px] uppercase font-mono px-2 py-0.5 inline-block bg-slate-100 text-slate-600 rounded-full border border-slate-200">
                  Secure Google Workspace SSO
                </div>
              </div>

              {errorMessage && (
                <div className="mb-3 p-2 bg-red-50 border border-red-100 text-red-650 rounded text-[11px] font-medium leading-normal">
                  ⚠️ {errorMessage}
                </div>
              )}

              {/* Step 1: Pre-listed logged in sandbox accounts */}
              {!showCustomGoogleForm ? (
                <div className="space-y-2.5">
                  <p className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400 mb-1 select-none">Select an account profile:</p>
                  
                  {/* Account 1: sredpmclw@gmail.com (Environment direct Developer email override) */}
                  <button
                    type="button"
                    onClick={() => handleGoogleAuthenticate("sredpmclw@gmail.com", "Primary User")}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 active:bg-slate-100 border border-slate-250 transition text-left cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center shrink-0">
                      SD
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">Workspace User (Active)</p>
                      <p className="text-[10.5px] text-slate-500 truncate font-mono">sredpmclw@gmail.com</p>
                    </div>
                    <div className="text-[8px] font-bold text-emerald-700 shrink-0 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100 uppercase uppercase">
                      Current Client
                    </div>
                  </button>

                  {/* Account 2: Technician Dilip Kumar */}
                  <button
                    type="button"
                    onClick={() => handleGoogleAuthenticate("dilip.tech@clw.railnet.gov.in", "Dilip Kumar")}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 active:bg-slate-100 border border-slate-150 transition text-left cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-full bg-emerald-500 text-white font-bold flex items-center justify-center shrink-0">
                      DK
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">Dilip Kumar (Senior Technician)</p>
                      <p className="text-[10.5px] text-slate-500 truncate font-mono">dilip.tech@clw.railnet.gov.in</p>
                    </div>
                  </button>

                  {/* Account 3: Madan Gopal */}
                  <button
                    type="button"
                    onClick={() => handleGoogleAuthenticate("gopal.elec@clw.railnet.gov.in", "Madan Gopal")}
                    className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 active:bg-slate-100 border border-slate-150 transition text-left cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-full bg-amber-500 text-white font-bold flex items-center justify-center shrink-0">
                      MG
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-800 truncate">Madan Gopal (Electrical Supervisor)</p>
                      <p className="text-[10.5px] text-slate-500 truncate font-mono">gopal.elec@clw.railnet.gov.in</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowCustomGoogleForm(true)}
                    className="w-full py-2 bg-slate-50 hover:bg-slate-100 border rounded-xl font-bold text-[10px] text-slate-600 transition flex items-center justify-center gap-1 cursor-pointer"
                  >
                    📝 Use another Google Account / Type custom
                  </button>
                </div>
              ) : (
                /* Step 2: Custom Google account input form */
                <form 
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!customGoogleEmail.includes("@")) {
                      alert("Please enter a valid email address.");
                      return;
                    }
                    const parsedName = customGoogleName.trim() || customGoogleEmail.split("@")[0];
                    handleGoogleAuthenticate(customGoogleEmail, parsedName);
                  }}
                  className="space-y-3 font-sans"
                >
                  <p className="text-[10px] uppercase tracking-wider font-extrabold text-slate-400 mb-1 select-none">Enter custom credentials:</p>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Gmail / Workspace Email</label>
                    <input 
                      type="email"
                      required
                      value={customGoogleEmail}
                      onChange={(e) => setCustomGoogleEmail(e.target.value)}
                      placeholder="e.g. sredpmclw@gmail.com" 
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl py-1.5 px-3 text-xs outline-none focus:ring-1 focus:ring-sky-500 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Your Full Name (Optional)</label>
                    <input 
                      type="text"
                      value={customGoogleName}
                      onChange={(e) => setCustomGoogleName(e.target.value)}
                      placeholder="e.g. S. R. Sharma" 
                      className="w-full bg-slate-50 border border-slate-300 rounded-xl py-1.5 px-3 text-xs outline-none focus:ring-1 focus:ring-sky-500 text-slate-900"
                    />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowCustomGoogleForm(false)}
                      className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      className="flex-1 bg-sky-800 hover:bg-sky-950 text-white py-1.5 rounded-xl text-xs font-bold transition cursor-pointer font-sans"
                    >
                      Continue
                    </button>
                  </div>
                </form>
              )}

              {/* Security note footer */}
              <div className="mt-5 border-t pt-3 flex justify-between items-center text-[10px] text-slate-400 select-none">
                <span>🔒 Secure Sandbox Integration</span>
                <button 
                  type="button"
                  onClick={() => {
                    setGoogleModalOpen(false);
                    setShowCustomGoogleForm(false);
                    setErrorMessage(null);
                  }}
                  className="font-bold text-sky-800 hover:underline"
                >
                  Cancel
                </button>
              </div>

            </div>
          </div>
        )}

        {/* GPS Permission Modal Popup overlay */}
        {showGpsModal && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[9999]" id="gps_permission_modal">
            <div className="bg-white rounded-2xl max-w-[280px] w-full p-4 border border-slate-100 shadow-2xl animate-in fade-in zoom-in-95 duration-200 text-left">
              <div className="text-center">
                <div className="w-10 h-10 bg-sky-100 rounded-full flex items-center justify-center mx-auto mb-2 text-sky-850">
                  <span className="text-xl">📍</span>
                </div>
                <h3 className="text-xs font-extrabold text-slate-900 uppercase tracking-wide">Device GPS Permission</h3>
                <p className="text-[10.5px] text-slate-500 mt-1.5 leading-relaxed">
                  CLW EnHM requests permission to turn on device GPS location to capture geo-tagged coordinate tokens for photo verification. Include coordinates on proof of audit?
                </p>
              </div>
              <div className="flex gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowGpsModal(false);
                    setPendingTrigger(null);
                    showToast("GPS permission denied.", false);
                  }}
                  className="flex-1 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] rounded-lg transition cursor-pointer text-center"
                >
                  Deny
                </button>
                <button
                  type="button"
                  onClick={handleGrantGpsPermission}
                  className="flex-1 py-1.5 bg-sky-800 hover:bg-sky-950 text-white font-extrabold text-[10px] rounded-lg transition cursor-pointer text-center shadow-sm font-sans"
                >
                  Turn On GPS
                </button>
              </div>
            </div>
          </div>
        )}

        </div>
      </div>
    </div>
  );
}

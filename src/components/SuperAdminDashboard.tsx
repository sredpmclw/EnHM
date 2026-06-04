import React, { useState, useEffect } from "react";
import { User, Complaint, Department, AuditLog } from "../types";
import { 
  Briefcase, 
  Trash2, 
  Edit, 
  Plus, 
  Search, 
  Filter, 
  Download, 
  Upload, 
  Shield, 
  Layers, 
  FileLock2, 
  Users, 
  AlertOctagon, 
  CheckCircle2, 
  Clock,
  CheckCircle,
  FileSpreadsheet,
  AlertTriangle,
  MapPin,
  Sliders,
  Database
} from "lucide-react";

interface SuperAdminDashboardProps {
  currentUser: User;
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  complaints: Complaint[];
  setComplaints: React.Dispatch<React.SetStateAction<Complaint[]>>;
  departments: Department[];
  setDepartments: React.Dispatch<React.SetStateAction<Department[]>>;
  auditLogs: AuditLog[];
  onAddNotification: (title: string, message: string, type: 'INFO' | 'ALERT' | 'STATUS_CHANGE') => void;
  simulateLocation?: { lat: number; lng: number };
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
      color: "text-sky-400 bg-sky-450/10 border-sky-400/30",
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
        color: "text-indigo-400 bg-indigo-500/10 border-indigo-505/30",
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

export default function SuperAdminDashboard({
  currentUser,
  users,
  setUsers,
  complaints,
  setComplaints,
  departments,
  setDepartments,
  auditLogs,
  onAddNotification,
  simulateLocation
}: SuperAdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'kpi' | 'personnel' | 'departments' | 'audit' | 'complaints'>('kpi');
  const [activePortalTab, setActivePortalTab] = useState<'dashboard' | 'personal' | 'profile'>('dashboard');
  const [isSeeding, setIsSeeding] = useState(false);
  const [pendingRoleChanges, setPendingRoleChanges] = useState<Record<string, string>>({});

  // Custom visual dialogues state to avoid iframe window blocks
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  const [alertState, setAlertState] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
  } | null>(null);

  const runSeeding = async () => {
    setIsSeeding(true);
    try {
      const res = await fetch("/api/seed-test-data", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.success) {
        setAlertState({
          isOpen: true,
          title: "Environment Seeded Successfully",
          message: "The testing environment has been successfully seeded with:\n\n" +
                   "• 5 Department Admins promoted (1 per service department)\n" +
                   "• 15 Team Executives promoted (3 per service department)\n" +
                   "• 50 Field Supervisors promoted (10 per service department)\n" +
                   "• 25 operational incidents registered (5 per service department)\n\n" +
                   'All newly promoted staff accounts are immediately active. Credential password for all accounts is: "staff123". You can sign out and log in with any promoted supervisor or administrator to test their respective service workflows!'
        });
        
        // Update local React states
        setUsers(data.users || []);
        setComplaints(data.complaints || []);
        fetchMasterEmployees();
        onAddNotification(
          "Test Environment Seeded", 
          "Successfully promoted 5 admins, 15 executives, 50 supervisors and registered 25 geo-fenced incidents.", 
          "INFO"
        );
      } else {
        setAlertState({
          isOpen: true,
          title: "Seeding Failure",
          message: data.error || "Failed to seed test data"
        });
      }
    } catch (e: any) {
      setAlertState({
        isOpen: true,
        title: "Error Seeding Data",
        message: "Error seeding test data: " + e.message
      });
    } finally {
      setIsSeeding(false);
    }
  };

  const handleSeedData = () => {
    setConfirmState({
      isOpen: true,
      title: "Seed Demo/Testing Environment",
      message: "Are you sure you want to seed the testing environment? This will assign 1 department admin, 3 executives, and 10 supervisors for each service department, and generate simulated operational complaints across all departments for comprehensive end-to-end testing.",
      onConfirm: () => {
        setConfirmState(null);
        runSeeding();
      }
    });
  };
  
  // Search & Filter state for personnel
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [masterPage, setMasterPage] = useState(1);

  useEffect(() => {
    setMasterPage(1);
  }, [searchQuery, roleFilter, deptFilter]);

  // Complaints Workspace state
  const [compSearchQuery, setCompSearchQuery] = useState("");
  const [compStatusFilter, setCompStatusFilter] = useState("ALL");
  const [compDeptFilter, setCompDeptFilter] = useState("ALL");
  const [compSeverityFilter, setCompSeverityFilter] = useState("ALL");
  const [selectedComp, setSelectedComp] = useState<Complaint | null>(null);

  // Drop Action State
  const [showDropModal, setShowDropModal] = useState(false);
  const [dropRemarks, setDropRemarks] = useState("");

  const handleDropComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComp || !dropRemarks) {
      alert("Dropping a complaint requires introducing mandatory administrative remarks explaining the cause.");
      return;
    }

    const res = await fetch(`/api/complaints/${selectedComp.id}/close`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        remarks: dropRemarks,
        closedBy: currentUser.name
      })
    });
    const data = await res.json();
    if (res.ok) {
      setComplaints(prev => prev.map(c => c.id === selectedComp.id ? data.complaint : c));
      setSelectedComp(data.complaint);
      setShowDropModal(false);
      setDropRemarks("");
      onAddNotification("Complaint Dropped", `Complaint ${selectedComp.id} was dropped & closed administratively by Super Admin.`, "ALERT");
    } else {
      alert(data.error);
    }
  };

  // Form states for adding/editing personnel
  const [showModal, setShowModal] = useState<'add' | 'edit' | null>(null);
  const [targetPersonnel, setTargetPersonnel] = useState<User | null>(null);
  const [formId, setFormId] = useState("");
  const [formName, setFormName] = useState("");
  const [formRole, setFormRole] = useState<'SUPER_ADMIN' | 'DEPT_ADMIN' | 'EXECUTIVE' | 'SUPERVISOR' | 'EMPLOYEE'>('EMPLOYEE');
  const [formDept, setFormDept] = useState("");
  const [formDesignation, setFormDesignation] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formMobile, setFormMobile] = useState("");
  const [formStatus, setFormStatus] = useState<'Active' | 'Blocked'>('Active');
  const [formShop, setFormShop] = useState("");
  const [formHrmsId, setFormHrmsId] = useState("");
  const [formGender, setFormGender] = useState("");
  const [formDob, setFormDob] = useState("");
  const [formOfficerType, setFormOfficerType] = useState("");

  // Register Complaint modal states
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [newCompTitle, setNewCompTitle] = useState("");
  const [newCompDesc, setNewCompDesc] = useState("");
  const [newCompCategory, setNewCompCategory] = useState("Environment & Housekeeping");
  const [newCompSubcat, setNewCompSubcat] = useState("Garbage");
  const [newCompSeverity, setNewCompSeverity] = useState<"Low" | "Medium" | "High" | "Emergency">("Medium");
  const [newCompError, setNewCompError] = useState<string | null>(null);
  const [newCompLoading, setNewCompLoading] = useState(false);

  const subcatOptions: Record<string, string[]> = {
    'Environment & Housekeeping': ['Garbage', 'Scrap', 'Sanitation'],
    'Electrical Maintenance': ['Wiring', 'Fittings', 'Electrical faults'],
    'Civil Maintenance': ['Building maintenance', 'Shop floor maintenance'],
    'Medical Maintenance': ['Hospital cleanliness', 'Biomedical waste'],
    'RPF SECURITY': ['Theft', 'Fire', 'Unauthorized access', 'Security issues']
  };

  const handleLodgeComplaintDesktop = async (e: React.FormEvent) => {
    e.preventDefault();
    setNewCompError(null);

    if (!newCompTitle.trim() || !newCompDesc.trim() || !newCompSeverity) {
      setNewCompError("Complaint title, description, and severity are mandatory fields");
      return;
    }

    const lat = simulateLocation?.lat || 23.8582;
    const lng = simulateLocation?.lng || 86.9044;

    const mockPhotos: Record<string, string> = {
      'Garbage': "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?w=300&auto=format&fit=crop&q=60",
      'Scrap': "https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=300&auto=format&fit=crop&q=60",
      'Wiring': "https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=300&auto=format&fit=crop&q=60",
      'Building maintenance': "https://images.unsplash.com/photo-1541888946425-d81bb19240f5?w=300&auto=format&fit=crop&q=60",
      'default': "https://images.unsplash.com/photo-1516216628859-9bccecad13ca?w=300&auto=format&fit=crop&q=60"
    };

    const photoUrl = mockPhotos[newCompSubcat] || mockPhotos['default'];

    setNewCompLoading(true);
    try {
      const res = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newCompTitle.trim(),
          description: newCompDesc.trim(),
          category: newCompCategory,
          subcategory: newCompSubcat,
          latitude: lat,
          longitude: lng,
          photoUrl: photoUrl,
          severity: newCompSeverity,
          complainantId: currentUser?.id,
          complainantName: currentUser?.name,
          complainantMobile: currentUser?.mobile || "9000000001"
        })
      });

      const data = await res.json();
      setNewCompLoading(false);

      if (!res.ok) {
        setNewCompError(data.error || "Unable to register complaint");
      } else {
        setComplaints(prev => [data.complaint, ...prev]);
        setIsRegisterModalOpen(false);
        // Reset states
        setNewCompTitle("");
        setNewCompDesc("");
        setNewCompCategory("Environment & Housekeeping");
        setNewCompSubcat("Garbage");
        setNewCompSeverity("Medium");
        onAddNotification(
          `🔴 New Complaint Lodged`,
          `Your ticket for ${newCompCategory} (${newCompSubcat}) has been geofenced inside CLW zone successfully.`,
          'STATUS_CHANGE'
        );
      }
    } catch (err) {
      setNewCompLoading(false);
      setNewCompError("Error submitting complaint to REST core models");
    }
  };

  // Bulk CSV simulator state
  const [csvText, setCsvText] = useState("");
  const [masterCsvText, setMasterCsvText] = useState("");
  const [bulkUploadType, setBulkUploadType] = useState<'STANDARD' | 'MASTER'>('MASTER');
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [personnelSubset, setPersonnelSubset] = useState<'REGISTERED' | 'HRMS_MASTER'>('HRMS_MASTER');
  const [masterEmployees, setMasterEmployees] = useState<any[]>([]);

  const fetchMasterEmployees = async () => {
    try {
      const res = await fetch("/api/employees/master");
      const data = await res.json();
      if (res.ok) {
        setMasterEmployees(data.master_employees || []);
      }
    } catch (e) {
      console.error("Failed to fetch Master database list", e);
    }
  };

  useEffect(() => {
    fetchMasterEmployees();
  }, []);

  // Stats calculation
  const stats = {
    total: complaints.length,
    pending: complaints.filter(c => c.status !== 'Resolved' && c.status !== 'Closed by Admin').length,
    resolved: complaints.filter(c => c.status === 'Resolved' || c.status === 'Closed by Admin').length,
    highSeverity: complaints.filter(c => c.severity === 'High' || c.severity === 'Emergency').length
  };

  const handleOpenAddModal = () => {
    setFormId("");
    setFormName("");
    setFormRole("EMPLOYEE");
    setFormDept("");
    setFormDesignation("");
    setFormEmail("");
    setFormMobile("");
    setFormStatus("Active");
    setFormShop("");
    setFormHrmsId("");
    setFormGender("Male");
    setFormDob("1990-01-01");
    setFormOfficerType("Group C");
    setShowModal('add');
  };

  const handleOpenEditModal = (user: User) => {
    setTargetPersonnel(user);
    setFormId(user.id);
    setFormName(user.name);
    setFormRole(user.role as any);
    setFormDept(user.department);
    setFormDesignation(user.designation);
    setFormEmail(user.email);
    setFormMobile(user.mobile);
    setFormStatus(user.status === 'Blocked' ? 'Blocked' : 'Active');
    setFormShop(user.shop || user.shopSection || "");
    setFormHrmsId(user.hrmsId || "");
    setFormGender(user.gender || "Male");
    setFormDob(user.dob || "1990-01-01");
    setFormOfficerType(user.officerType || "Group C");
    setShowModal('edit');
  };

  // Department Node states and handlers
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [deptFormName, setDeptFormName] = useState("");
  const [deptFormCode, setDeptFormCode] = useState("");
  const [deptFormHead, setDeptFormHead] = useState("");
  const [deptFormContact, setDeptFormContact] = useState("");
  const [deptFormZones, setDeptFormZones] = useState(0);
  const [deptFormEnabled, setDeptFormEnabled] = useState(true);

  const handleOpenEditDept = (dept: Department) => {
    setEditingDept(dept);
    setDeptFormName(dept.name);
    setDeptFormCode(dept.code);
    setDeptFormHead(dept.headName);
    setDeptFormContact(dept.contactMobile);
    setDeptFormZones(dept.totalJurisdictions);
    setDeptFormEnabled(dept.enabled !== false);
  };

  const handleSaveDeptNode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDept) return;

    try {
      const res = await fetch(`/api/departments/${editingDept.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: deptFormName,
          code: deptFormCode,
          headName: deptFormHead,
          contactMobile: deptFormContact,
          totalJurisdictions: Number(deptFormZones),
          enabled: deptFormEnabled
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setDepartments(prev => prev.map(d => d.id === editingDept.id ? data.department : d));
        setEditingDept(null);
        onAddNotification("Node Config Updated", `Department ${deptFormCode} node settings were successfully updated under administrative control.`, "INFO");
      } else {
        alert(data.error || "Failed to update department node.");
      }
    } catch (err: any) {
      alert("Error saving department details: " + err.message);
    }
  };

  // Add customized employee row
  const handleUpdateEmployeeRole = async (employeeId: string, newRole: string) => {
    try {
      const res = await fetch(`/api/employees/${employeeId}/change-role`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newRole,
          updaterId: currentUser.id
        })
      });
      const data = await res.json();
      if (res.ok) {
        alert(`Successfully changed employee role to ${newRole}`);
        fetchMasterEmployees();
        if (typeof setUsers === 'function') {
          setUsers(prev => prev.map(u => u.id === employeeId ? { ...u, role: newRole } : u));
        }
      } else {
        alert(data.error || "Failed to update role");
      }
    } catch (err: any) {
      alert("Error updating role: " + err.message);
    }
  };

  const triggerSaveRole = async (employeeId: string) => {
    const pendingRole = pendingRoleChanges[employeeId];
    if (!pendingRole) return;
    
    await handleUpdateEmployeeRole(employeeId, pendingRole);
    
    setPendingRoleChanges(prev => {
      const updated = { ...prev };
      delete updated[employeeId];
      return updated;
    });
  };

  const cancelPendingRole = (employeeId: string) => {
    setPendingRoleChanges(prev => {
      const updated = { ...prev };
      delete updated[employeeId];
      return updated;
    });
  };

  const handleSavePersonnel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formId || !formName) {
      alert("Employee ID and Name are required");
      return;
    }

    if (showModal === 'add') {
      const res = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: formId.toUpperCase(),
          name: formName,
          role: formRole,
          department: formDept,
          designation: formDesignation,
          email: formEmail,
          mobile: formMobile,
          status: formStatus,
          shop: formShop,
          hrmsId: formHrmsId,
          gender: formGender,
          dob: formDob,
          officerType: formOfficerType
        })
      });
      const data = await res.json();
      if (res.ok) {
        setUsers(prev => [...prev, data.employee]);
        fetchMasterEmployees();
        onAddNotification("Personnel Added successfully", `Employee ${formName} (${formId}) was added into CLW system.`, "INFO");
        setShowModal(null);
      } else {
        alert(data.error);
      }
    } else if (showModal === 'edit' && targetPersonnel) {
      const res = await fetch(`/api/employees/${targetPersonnel.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formName,
          role: formRole,
          department: formDept,
          designation: formDesignation,
          email: formEmail,
          mobile: formMobile,
          status: formStatus,
          shop: formShop,
          shopSection: formShop,
          hrmsId: formHrmsId,
          gender: formGender,
          dob: formDob,
          officerType: formOfficerType
        })
      });
      const data = await res.json();
      if (res.ok) {
        setUsers(prev => prev.map(u => u.id === targetPersonnel.id ? data.employee : u));
        fetchMasterEmployees();
        onAddNotification("Personnel Updated", `Employee ${formName} records were modified.`, "INFO");
        setShowModal(null);
      } else {
        alert(data.error);
      }
    }
  };

  // Delete employee row
  const handleDeletePersonnel = async (id: string) => {
    if (id === currentUser.id) {
      setAlertState({
        isOpen: true,
        title: "Action Denied",
        message: "Cannot delete your own active administrator session profile."
      });
      return;
    }

    setConfirmState({
      isOpen: true,
      title: "Remove Employee Record",
      message: `Are you absolutely sure you want to remove Employee ${id}? This will erase their active account and clear their directory registration from the system. This action is irreversible.`,
      onConfirm: async () => {
        setConfirmState(null);
        try {
          const res = await fetch(`/api/employees/${id}`, { method: "DELETE" });
          if (res.ok) {
            setUsers(prev => prev.filter(u => u.id !== id));
            fetchMasterEmployees();
            onAddNotification("Personnel Erased", `Employee ${id} profile has been removed.`, "ALERT");
          } else {
            const data = await res.json();
            setAlertState({
              isOpen: true,
              title: "Deletion Failed",
              message: data.error || "Failed to remove employee record"
            });
          }
        } catch (e: any) {
          setAlertState({
            isOpen: true,
            title: "Error occurred",
            message: "Unable to delete employee record: " + e.message
          });
        }
      }
    });
  };

  const handleClearAllPersonnel = async () => {
    setConfirmState({
      isOpen: true,
      title: "Clear All Personnel Directory",
      message: "Are you absolutely sure you want to CLEAR ALL employees and supervisors? This will wipe out the entire directory registry except the Root Super Administrator. This action is irreversible.",
      onConfirm: async () => {
        setConfirmState(null);
        try {
          const res = await fetch("/api/employees/clear-all", { method: "POST" });
          if (res.ok) {
            setUsers(prev => prev.filter(u => u.id === "CLW0001"));
            fetchMasterEmployees();
            onAddNotification("Personnel Wiped", "Authoritative Master Personnel registry has been completely cleared.", "ALERT");
            alert("Database Cleared: Personnel database wiped successfully.");
          } else {
            const data = await res.json();
            setAlertState({
              isOpen: true,
              title: "Wipe Failed",
              message: data.error || "Failed to clear personnel records"
            });
          }
        } catch (e: any) {
          setAlertState({
            isOpen: true,
            title: "Error occurred",
            message: "Unable to clear personnel records: " + e.message
          });
        }
      }
    });
  };

  // Simulated CSV Row parser
  const handleBulkCSVUpload = async () => {
    if (!csvText.trim()) return;
    const rows = csvText.split("\n");
    const arr: any[] = [];
    
    // Simple header based mapping
    rows.forEach((row, idx) => {
      if (idx === 0) return; // skip headers
      const cols = row.split(",");
      if (cols.length >= 4) {
        arr.push({
          id: cols[0]?.trim(),
          name: cols[1]?.trim(),
          designation: cols[2]?.trim(),
          role: cols[3]?.trim(),
          department: cols[4]?.trim() || "",
          mobile: cols[5]?.trim() || "9999999999",
          email: cols[6]?.trim() || ""
        });
      }
    });

    const res = await fetch("/api/employees/bulk-upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employeesArray: arr })
    });
    const data = await res.json();
    if (res.ok) {
      // Reload personnel
      const fetchNew = await fetch("/api/employees");
      const list = await fetchNew.json();
      setUsers(list.employees);
      setShowBulkUpload(false);
      setCsvText("");
      alert(`Imported successfully: ${data.totalImportedCount} unique records`);
    } else {
      alert(data.error);
    }
  };

  const handleCsvFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      if (text) {
        setMasterCsvText(text);
        alert(`Successfully loaded CSV: "${file.name}" with ${text.split("\n").length - 1} possible rows. Click "Analyze & Save Master Directory" to persist.`);
      }
    };
    reader.readAsText(file);
  };

  const parseCsvLine = (text: string): string[] => {
    const result: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const char = text[i];
      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        result.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    result.push(current.trim());
    return result.map(val => val.trim().replace(/^["']|["']$/g, '').replace(/[\r\n]/g, '').trim());
  };

  const handleMasterBulkCSVUpload = async () => {
    if (!masterCsvText.trim()) {
      alert("Please paste or type CSV data rows of Master database.");
      return;
    }
    
    // Header format: Control no., HRMS ID, Name, Gender, Date of Birth, Superannuation Date, Appointment Date, Officer Type, Department, Designation
    const rows = masterCsvText.split("\n");
    const arr: any[] = [];
    
    rows.forEach((row, idx) => {
      if (idx === 0) return; // skip header
      const cleanedRow = row.trim();
      if (!cleanedRow) return; // skip empty rows
      
      const cols = parseCsvLine(cleanedRow);
      if (cols.length >= 2) {
        arr.push({
          "Control no.": cols[0] || "",
          "HRMS ID": cols[1] || "",
          "Name": cols[2] || "N/A",
          "Gender": cols[3] || "Male",
          "Date of Birth": cols[4] || "N/A",
          "Superannuation Date": cols[5] || "N/A",
          "Appointment Date": cols[6] || "N/A",
          "Officer Type": cols[7] || "N/A",
          "Department": cols[8] || "N/A",
          "Designation": cols[9] || "N/A"
        });
      }
    });

    try {
      const res = await fetch("/api/employees/master-bulk-upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employeesArray: arr })
      });
      const data = await res.json();
      if (res.ok) {
        setShowBulkUpload(false);
        setMasterCsvText("");
        alert(data.message || "Master employee directory bulk upload was successful!");
        fetchMasterEmployees();
      } else {
        alert(data.error || "Failed to process master employee directory.");
      }
    } catch (e) {
      alert("Error reaching internal directory service API.");
    }
  };

  const filteredUsers = users.filter(u => {
    const matchesSearch = u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          u.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          u.mobile.includes(searchQuery);
    const matchesRole = roleFilter === 'ALL' || u.role === roleFilter;
    const matchesDept = deptFilter === 'ALL' || u.department === deptFilter;
    return matchesSearch && matchesRole && matchesDept;
  });

  const filteredMasterEmployees = masterEmployees.filter(m => {
    const matchesSearch = (m.name || "").toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (m.id || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (m.hrmsId || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (m.department || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (m.designation || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                          (m.officerType || "").toLowerCase().includes(searchQuery.toLowerCase());
    const mRole = m.role || "EMPLOYEE";
    const matchesRole = roleFilter === 'ALL' || mRole === roleFilter;
    const matchesDept = deptFilter === 'ALL' || m.department === deptFilter;
    return matchesSearch && matchesRole && matchesDept;
  });

  const sortedMasterEmployees = [...filteredMasterEmployees].sort((a, b) => {
    const nameA = (a.name || "").trim().toLowerCase();
    const nameB = (b.name || "").trim().toLowerCase();
    return nameA.localeCompare(nameB);
  });

  const totalSortedItems = sortedMasterEmployees.length;
  const itemsPerPage = 20;
  const totalPages = Math.ceil(totalSortedItems / itemsPerPage);
  const currentPageResolved = Math.min(Math.max(1, masterPage), totalPages || 1);
  const paginatedMasterEmployees = sortedMasterEmployees.slice(
    (currentPageResolved - 1) * itemsPerPage,
    currentPageResolved * itemsPerPage
  );

  return (
    <div className="flex flex-col h-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl text-slate-100">
      
      {/* Title Bar */}
      <div className="p-5 bg-slate-950 border-b border-slate-800 flex justify-between items-center flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-rose-600/15 rounded-xl border border-rose-500/30 text-rose-500">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display font-semibold text-lg hover:text-rose-400 transition-colors">CLW EnHM • Super Control Center</h1>
            <p className="text-xs text-slate-400">Global Administration privileges: {currentUser.name}</p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-3">
          {/* Seeder Button */}
          <button
            onClick={handleSeedData}
            disabled={isSeeding}
            className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-indigo-800/50 text-white text-xs font-semibold transition flex items-center gap-1.5 shadow-lg shadow-indigo-505/10 border border-indigo-500/30 cursor-pointer disabled:cursor-not-allowed"
          >
            <Database className="w-3.5 h-3.5" />
            <span>{isSeeding ? "Seeding..." : "Seed Test Environment"}</span>
          </button>

          {/* Action tab buttons */}
          <div className="flex bg-slate-900 border border-slate-800 p-1 rounded-lg text-xs gap-1">
            <button 
              onClick={() => {
                setActivePortalTab('dashboard');
                setActiveTab('kpi');
              }}
              className={`px-3 py-1.5 rounded transition ${activePortalTab === 'dashboard' ? 'bg-rose-600 text-white font-semibold shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              Dashboard
            </button>
            <button 
              onClick={() => {
                setActivePortalTab('personal');
                setActiveTab('personnel');
              }}
              className={`px-3 py-1.5 rounded transition ${activePortalTab === 'personal' ? 'bg-rose-600 text-white font-semibold shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              Personal
            </button>
            <button 
              onClick={() => {
                setActivePortalTab('profile');
              }}
              className={`px-3 py-1.5 rounded transition ${activePortalTab === 'profile' ? 'bg-rose-600 text-white font-semibold shadow-sm' : 'text-slate-400 hover:text-white'}`}
            >
              Profile
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 p-6 overflow-y-auto space-y-6">

        {activePortalTab === 'dashboard' && (
          <div className="space-y-6">
            
            {/* Secondary Sub-panel Toolbar inside Dashboard */}
            <div className="flex bg-slate-950 border border-slate-850 p-1 rounded-lg text-xs gap-1 select-none w-max">
              <button 
                onClick={() => setActiveTab('kpi')}
                className={`px-3 py-1.5 rounded transition ${activeTab === 'kpi' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'}`}
              >
                📊 KPIs Overview
              </button>
              <button 
                onClick={() => setActiveTab('departments')}
                className={`px-3 py-1.5 rounded transition ${activeTab === 'departments' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'}`}
              >
                🏬 Departments Workload
              </button>
              <button 
                onClick={() => setActiveTab('complaints')}
                className={`px-3 py-1.5 rounded transition ${activeTab === 'complaints' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'}`}
              >
                📋 Complaints Ledger
              </button>
              <button 
                onClick={() => setActiveTab('audit')}
                className={`px-3 py-1.5 rounded transition ${activeTab === 'audit' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'}`}
              >
                🛡️ Audit Logs Trace
              </button>
            </div>

            {/* TAB 1: INSIGHTS WIDGETS */}
            {activeTab === 'kpi' && (
              <div className="space-y-6">
            
            {/* KPI grid row */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 select-none">
              <div 
                onClick={() => {
                  setActiveTab('complaints');
                  setCompStatusFilter('ALL');
                  setCompSeverityFilter('ALL');
                  setCompDeptFilter('ALL');
                }}
                className="bg-slate-950 p-4 rounded-xl border border-slate-850 flex items-center justify-between cursor-pointer hover:border-sky-500/50 hover:bg-slate-900/60 transition group"
              >
                <div>
                  <span className="text-[10px] text-slate-400 group-hover:text-sky-400 uppercase font-bold tracking-wider transition-colors">Lodged complaints</span>
                  <div className="text-3xl font-bold mt-1 text-slate-105 font-display">{stats.total}</div>
                </div>
                <Users className="w-10 h-10 text-sky-500/25 group-hover:text-sky-500/40 transition-colors" />
              </div>

              <div 
                onClick={() => {
                  setActiveTab('complaints');
                  setCompStatusFilter('Unresolved');
                  setCompSeverityFilter('ALL');
                  setCompDeptFilter('ALL');
                }}
                className="bg-slate-950 p-4 rounded-xl border border-slate-850 flex items-center justify-between cursor-pointer hover:border-amber-500/50 hover:bg-slate-900/60 transition group"
              >
                <div>
                  <span className="text-[10px] text-slate-400 group-hover:text-amber-400 uppercase font-bold tracking-wider transition-colors">Unresolved Work</span>
                  <div className="text-3xl font-bold mt-1 text-amber-500 font-display">{stats.pending}</div>
                </div>
                <Clock className="w-10 h-10 text-amber-500/20 group-hover:text-amber-500/35 transition-colors" />
              </div>

              <div 
                onClick={() => {
                  setActiveTab('complaints');
                  setCompStatusFilter('ResolvedOnly');
                  setCompSeverityFilter('ALL');
                  setCompDeptFilter('ALL');
                }}
                className="bg-slate-950 p-4 rounded-xl border border-slate-850 flex items-center justify-between cursor-pointer hover:border-emerald-500/50 hover:bg-slate-900/60 transition group"
              >
                <div>
                  <span className="text-[10px] text-slate-400 group-hover:text-emerald-400 uppercase font-bold tracking-wider transition-colors">Resolved Tickets</span>
                  <div className="text-3xl font-bold mt-1 text-emerald-500 font-display">{stats.resolved}</div>
                </div>
                <CheckCircle2 className="w-10 h-10 text-emerald-500/20 group-hover:text-emerald-500/35 transition-colors" />
              </div>

              <div 
                onClick={() => {
                  setActiveTab('complaints');
                  setCompStatusFilter('ALL');
                  setCompSeverityFilter('HighOrEmergency');
                  setCompDeptFilter('ALL');
                }}
                className="bg-slate-950 p-4 rounded-xl border border-slate-850 flex items-center justify-between cursor-pointer hover:border-rose-500/50 hover:bg-slate-900/60 transition group"
              >
                <div>
                  <span className="text-[10px] text-slate-400 group-hover:text-rose-400 uppercase font-bold tracking-wider transition-colors">Emergency/High Threats</span>
                  <div className="text-3xl font-bold mt-1 text-rose-500 font-display">{stats.highSeverity}</div>
                </div>
                <AlertOctagon className="w-10 h-10 text-rose-500/25 group-hover:text-rose-500/40 transition-colors" />
              </div>
            </div>

            {/* Department Wise charts summary */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              
              <div className="bg-slate-950 p-5 rounded-xl border border-slate-850 lg:col-span-2">
                <h3 className="font-semibold text-sm mb-4 text-slate-300">Department Workload Distribution Indicators</h3>
                <div className="space-y-4">
                  {departments.filter(dept => dept.enabled !== false).map(dept => {
                    const deptCount = complaints.filter(c => c.category.toLowerCase() === dept.name.toLowerCase()).length;
                    const resolvedPct = deptCount > 0 
                      ? (complaints.filter(c => c.category.toLowerCase() === dept.name.toLowerCase() && (c.status === 'Resolved' || c.status === 'Closed by Admin')).length / deptCount) * 100 
                      : 100;

                    return (
                      <div key={dept.id} className="space-y-1">
                        <div className="flex justify-between items-center text-xs text-slate-400">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-slate-200">{dept.name} ({dept.code})</span>
                            <button
                              onClick={() => {
                                setActiveTab('complaints');
                                setCompDeptFilter(dept.name);
                                setCompStatusFilter('ALL');
                                setCompSeverityFilter('ALL');
                              }}
                              className="text-[10px] text-rose-450 hover:text-rose-400 hover:underline cursor-pointer font-medium"
                            >
                              (View Detailed Complaints)
                            </button>
                          </div>
                          <span>{deptCount} complaints • {resolvedPct.toFixed(0)}% resolved</span>
                        </div>
                        <div className="w-full bg-slate-900 h-2 rounded overflow-hidden flex">
                          <div className="bg-rose-500 h-full" style={{ width: `${Math.min(100, deptCount * 10)}%` }}></div>
                          <div className="bg-emerald-500 h-full" style={{ width: `${resolvedPct}%`, opacity: 0.2 }}></div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-slate-950 p-5 rounded-xl border border-slate-850">
                <h3 className="font-semibold text-sm mb-4 text-slate-300">Quick Reports Exporter</h3>
                <p className="text-xs text-slate-400 mb-4">Export real-time status matrix worksheets directly for railway board board meetings.</p>
                <div className="space-y-2.5">
                  <button 
                    onClick={() => {
                      window.open("/api/reports/export?type=csv", "_blank");
                    }}
                    className="w-full bg-slate-900 hover:bg-slate-850 text-white rounded-lg p-2.5 text-xs font-semibold border border-slate-750 flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4 text-sky-400" />
                    <span>Download complaints register (CSV)</span>
                  </button>

                  <button 
                    onClick={() => {
                      window.open("/api/reports/export?type=pdf", "_blank");
                    }}
                    className="w-full bg-slate-900 hover:bg-slate-850 text-white rounded-lg p-2.5 text-xs font-semibold border border-slate-750 flex items-center justify-center gap-2"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
                    <span>Download GIS Analytics (Excel Format)</span>
                  </button>
                </div>
              </div>

            </div>

          </div>
        )}
        </div>
        )}

        {/* TAB 2: PERSONNEL MANAGER */}
        {activePortalTab === 'personal' && activeTab === 'personnel' && (
          <div className="space-y-4">

            {/* Tab title for personnel view */}
            <div className="flex justify-between items-center bg-slate-950 p-4 border border-slate-850 rounded-xl">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-purple-400">HRMS Master Employee Directory</h2>
                <p className="text-[11px] text-slate-400">Single authoritative directory for all Chittaranjan Locomotive Works HRMS registrations ({masterEmployees.length} profiles loaded)</p>
              </div>
            </div>
            
            {/* Filters toolbar panel */}
            <div className="p-4 bg-slate-950 border border-slate-850 rounded-xl flex flex-col md:flex-row justify-between gap-4 items-center">
              
              <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
                <div className="relative flex-1 md:w-64">
                  <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-slate-500" />
                  <input 
                    type="text" 
                    placeholder="Search name, ID or mobile..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="bg-slate-900 border border-slate-800 rounded-lg py-1.5 pl-9 pr-3 text-xs w-full focus:outline-none focus:border-rose-500"
                  />
                </div>

                <select 
                  value={roleFilter} 
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded-lg py-1.5 px-3 text-xs focus:outline-none"
                >
                  <option value="ALL">All Roles</option>
                  <option value="SUPER_ADMIN">Super Admins</option>
                  <option value="DEPT_ADMIN">Dept Admins</option>
                  <option value="EXECUTIVE">Executives</option>
                  <option value="SUPERVISOR">Supervisors</option>
                  <option value="EMPLOYEE">Employees</option>
                </select>
              </div>

              <div className="flex gap-2 w-full md:w-auto">
                <button 
                  type="button"
                  onClick={handleClearAllPersonnel}
                  className="flex-1 md:flex-none bg-red-950/70 hover:bg-red-900 border border-red-800 text-red-200 py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
                  title="Wipe out all personnel directory registry records"
                >
                  <Trash2 className="w-4 h-4 text-red-400" />
                  <span>Clear Database</span>
                </button>

                <button 
                  onClick={() => setShowBulkUpload(!showBulkUpload)}
                  className="flex-1 md:flex-none bg-slate-900 hover:bg-slate-850 border border-slate-750 text-white py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Upload className="w-4 h-4 text-amber-500" />
                  <span>Bulk Upload</span>
                </button>

                <button 
                  onClick={handleOpenAddModal}
                  className="flex-1 md:flex-none bg-rose-600 hover:bg-rose-700 text-white py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Enrol Employee</span>
                </button>
              </div>

            </div>

            {/* Bulk Upload panel simulation if open */}
            {showBulkUpload && (
              <div className="p-5 bg-slate-950 border border-slate-800 rounded-xl space-y-4 animate-fade-in text-xs shadow-xl">
                <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
                  <FileSpreadsheet className="w-5 h-5 text-purple-400" />
                  <span className="font-bold text-slate-100 uppercase tracking-wider text-[11px]">CSV Master Directory Importer (HRMS DB)</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Left: Drag / File Upload Area */}
                  <div className="space-y-2">
                    <span className="font-bold text-[10px] text-purple-300 uppercase tracking-wide block">Option A: Upload Real CSV File</span>
                    <p className="text-slate-400 text-[11px]">Click or drag a valid comma-separated <code>.csv</code> file containing employee parameters.</p>
                    <div className="border-2 border-dashed border-slate-800 hover:border-purple-500 bg-slate-900/40 hover:bg-slate-950/40 p-5 rounded-xl flex flex-col items-center justify-center transition text-center relative cursor-pointer min-h-[120px]">
                      <Upload className="w-6 h-6 text-purple-400 mb-2 animate-bounce" />
                      <span className="font-bold text-slate-200 block text-xs">Choose Local CSV File</span>
                      <span className="text-slate-500 text-[9px] mt-1 font-mono">Accepts .csv directories</span>
                      <input 
                        type="file"
                        accept=".csv"
                        onChange={handleCsvFileChange}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                      />
                    </div>
                  </div>

                  {/* Right: Manual Textbox fallback */}
                  <div className="space-y-2">
                    <span className="font-bold text-[10px] text-purple-300 uppercase tracking-wide block">Option B: Paste Raw CSV Rows / View Selected Data</span>
                    <p className="text-slate-400 text-[11px]">Review the loaded contents or manually paste plain text values below.</p>
                    <textarea 
                      rows={6}
                      placeholder="Control no.,HRMS ID,Name,Gender,Date of Birth,Superannuation Date,Appointment Date,Officer Type,Department,Designation&#10;CLW9010,HRMS9010,Satyajeet Dev,Male,1992-02-14,2052-02-29,2018-01-20,Group C,Electrical Maintenance,SSE Power"
                      value={masterCsvText}
                      onChange={(e) => setMasterCsvText(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 p-2 text-[10.5px] font-mono rounded text-slate-300 outline-none h-[120px] focus:border-purple-500 transition"
                    />
                  </div>
                </div>

                <div className="p-3 bg-slate-900/80 border border-slate-850 rounded-lg space-y-1 text-[11px] text-slate-400">
                  <div className="font-semibold text-slate-200">ℹ Mandated Header Format:</div>
                  <div className="font-mono text-[10px] select-all bg-slate-950/80 p-1.5 rounded text-pink-400 overflow-x-auto">
                    Control no.,HRMS ID,Name,Gender,Date of Birth,Superannuation Date,Appointment Date,Officer Type,Department,Designation
                  </div>
                  {masterCsvText.trim() && (
                    <div className="font-bold text-purple-400 pt-1">
                      ✓ Ready to process: {masterCsvText.split("\n").filter(line => line.trim()).length - 1} records detected.
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-1">
                  {masterCsvText.trim() && (
                    <button 
                      onClick={() => setMasterCsvText("")}
                      className="bg-slate-900 hover:bg-slate-800 text-slate-350 px-4 py-1.5 rounded-lg text-xs border border-slate-800 transition"
                    >
                      Clear Buffer
                    </button>
                  )}
                  <button 
                    type="button"
                    onClick={handleMasterBulkCSVUpload}
                    className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 shadow"
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Analyze & Save Master Directory</span>
                  </button>
                </div>
              </div>
            )}

                 {/* Personnel Listing table */}
            <div className="bg-slate-950 border border-slate-850 rounded-xl overflow-x-auto shadow-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-900 border-b border-slate-850 text-slate-400 font-semibold select-none">
                    <th className="p-3">Ctrl No. (ID)</th>
                    <th className="p-3">HRMS ID</th>
                    <th className="p-3">Name</th>
                    <th className="p-3 text-center">Selfie / Photo</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Mobile Contact</th>
                    <th className="p-3">Email Address</th>
                    <th className="p-3">Office/Shop No.</th>
                    <th className="p-3">Department</th>
                    <th className="p-3">Shop Section</th>
                    <th className="p-3">Designation</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850">
                  {paginatedMasterEmployees.map((emp, idx) => {
                    const hasUpdaterPermission = ['SUPER_ADMIN', 'DEPT_ADMIN', 'EXECUTIVE'].includes(currentUser.role);
                    return (
                      <tr key={emp.id || idx} className="hover:bg-slate-900/40">
                        <td className="p-3 font-mono font-bold text-purple-400">{emp.id}</td>
                        <td className="p-3 font-mono font-bold text-amber-400">{emp.hrmsId}</td>
                        <td className="p-3 font-medium text-slate-100">{emp.name}</td>
                        <td className="p-3 text-center">
                          {emp.profilePhotoUrl ? (
                            <img 
                              src={emp.profilePhotoUrl} 
                              alt="Selfie" 
                              className="w-10 h-10 rounded-full object-cover border border-purple-500/40 inline-block"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            <span className="text-slate-500 italic text-[10px]">No Photo</span>
                          )}
                        </td>
                        <td className="p-3">
                          <div className="flex items-center gap-1.5">
                            <select
                              value={pendingRoleChanges[emp.id] !== undefined ? pendingRoleChanges[emp.id] : (emp.role || "EMPLOYEE")}
                              onChange={(e) => {
                                const val = e.target.value;
                                setPendingRoleChanges(prev => {
                                  if (val === (emp.role || "EMPLOYEE")) {
                                    const updated = { ...prev };
                                    delete updated[emp.id];
                                    return updated;
                                  }
                                  return { ...prev, [emp.id]: val };
                                });
                              }}
                              disabled={!hasUpdaterPermission}
                              className="bg-slate-900 text-slate-100 border border-slate-800 rounded py-1 px-1.5 focus:outline-none text-[11px] focus:border-purple-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 font-semibold"
                            >
                              <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                              <option value="DEPT_ADMIN">DEPT_ADMIN</option>
                              <option value="EXECUTIVE">EXECUTIVE</option>
                              <option value="SUPERVISOR">SUPERVISOR</option>
                              <option value="EMPLOYEE">EMPLOYEE</option>
                            </select>
                            
                            {pendingRoleChanges[emp.id] !== undefined && (
                              <div className="flex items-center gap-1 animate-pulse">
                                <button
                                  onClick={() => triggerSaveRole(emp.id)}
                                  className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-[10px] font-bold shadow-md transition-all cursor-pointer flex items-center justify-center border border-emerald-500/20"
                                  title="Save Role Change"
                                >
                                  Save
                                </button>
                                <button
                                  onClick={() => cancelPendingRole(emp.id)}
                                  className="w-5 h-5 bg-slate-800 hover:bg-slate-755 text-slate-400 hover:text-rose-400 rounded text-[11px] font-bold transition-all cursor-pointer flex items-center justify-center"
                                  title="Cancel change"
                                >
                                  ×
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="p-3 font-mono">
                          {emp.mobile ? (
                            <span className="text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded text-[10px] font-semibold border border-emerald-500/20">{emp.mobile}</span>
                          ) : (
                            <span className="text-slate-500 italic">Unregistered</span>
                          )}
                        </td>
                        <td className="p-3 font-mono">
                          {emp.email ? (
                            <span className="text-indigo-400">{emp.email}</span>
                          ) : (
                            <span className="text-slate-500 italic">Unregistered</span>
                          )}
                        </td>
                        <td className="p-3 font-mono">
                          {emp.officeShopNumber || emp.shopSection || (
                            <span className="text-slate-500 italic">Unregistered</span>
                          )}
                        </td>
                        <td className="p-3 text-slate-350">{emp.department || "N/A"}</td>
                        <td className="p-3 text-slate-350 font-sans">
                          {emp.status === "Unregistered" || !emp.status || !emp.mobile ? (
                            <span className="text-slate-500 italic">Unregistered</span>
                          ) : (
                            emp.shop || emp.shopSection || "N/A"
                          )}
                        </td>
                        <td className="p-3 text-slate-450">{emp.designation || "N/A"}</td>
                        <td className="p-3 text-right space-x-1">
                          <button 
                            onClick={() => handleOpenEditModal({ ...emp, status: emp.status || 'Active' })}
                            className="p-1 rounded text-sky-400 hover:bg-sky-500/10 inline-block"
                            title="Edit Personnel details"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button 
                            onClick={() => handleDeletePersonnel(emp.id)}
                            className="p-1 rounded text-rose-500 hover:bg-rose-500/10 inline-block"
                            title="Delete Personnel profile"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {paginatedMasterEmployees.length === 0 && (
                <div className="p-11 text-center text-slate-500 text-xs">
                  No matching registered employee details found in the validated HRMS database directory.
                </div>
              )}

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="p-4 bg-slate-900 border-t border-slate-850 flex items-center justify-between text-xs select-none">
                  <div className="text-slate-450">
                    Showing <span className="font-semibold text-slate-200">{(currentPageResolved - 1) * itemsPerPage + 1}</span> to <span className="font-semibold text-slate-200">{Math.min(currentPageResolved * itemsPerPage, totalSortedItems)}</span> of <span className="font-semibold text-slate-200">{totalSortedItems}</span> profiles
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={currentPageResolved === 1}
                      onClick={() => setMasterPage(prev => Math.max(1, prev - 1))}
                      className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold disabled:opacity-40 disabled:hover:bg-slate-800 cursor-pointer disabled:cursor-not-allowed transition"
                    >
                      Previous
                    </button>
                    <span className="px-3 py-1.5 text-slate-350">
                      Page <strong className="text-slate-100">{currentPageResolved}</strong> of {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={currentPageResolved >= totalPages}
                      onClick={() => setMasterPage(prev => Math.min(totalPages, prev + 1))}
                      className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold disabled:opacity-40 disabled:hover:bg-slate-800 cursor-pointer disabled:cursor-not-allowed transition"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>

          </div>
        )}

        {/* TAB 3: DEPARTMENTS JURISDICTIONS */}
        {activePortalTab === 'dashboard' && activeTab === 'departments' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {departments.map((dept) => (
              <div key={dept.id} className="bg-slate-950 p-4 rounded-xl border border-slate-850 space-y-3 shadow">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <div className="bg-rose-500/15 p-2 rounded-lg text-rose-400 font-bold border border-rose-500/20 text-xs">
                      {dept.code}
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        const nextState = !(dept.enabled !== false);
                        try {
                          const res = await fetch(`/api/departments/${dept.id}`, {
                            method: "PUT",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ enabled: nextState })
                          });
                          const data = await res.json();
                          if (res.ok && data.success) {
                            setDepartments(prev => prev.map(d => d.id === dept.id ? data.department : d));
                            onAddNotification(
                              "Node State Changed", 
                              `Departmental node ${dept.code} has been administrative ${nextState ? 'ENABLED' : 'BLOCKED'} via workload controls.`, 
                              "STATUS_CHANGE"
                            );
                          } else {
                            alert(data.error || "Failed to toggle department node state");
                          }
                        } catch (err: any) {
                          alert("Network error updating node status: " + err.message);
                        }
                      }}
                      className={`text-[9px] font-extrabold px-2 py-0.5 rounded-full border transition active:scale-95 cursor-pointer ${
                        dept.enabled !== false 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20' 
                          : 'bg-red-500/10 text-red-500 border-red-500/20 hover:bg-red-500/20'
                      }`}
                      title={dept.enabled !== false ? "Click to block this department" : "Click to unblock this department"}
                    >
                      {dept.enabled !== false ? "Active Node" : "Blocked Node"}
                    </button>
                  </div>
                  <span className="text-[10px] font-mono text-slate-500 font-semibold">Zones count: {dept.totalJurisdictions}</span>
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-slate-100">{dept.name}</h3>
                  <p className="text-[11px] text-slate-450 mt-1">Nodal Contact Officer:</p>
                  <p className="text-xs font-bold text-slate-300">{dept.headName}</p>
                </div>
                <div className="border-t border-slate-850 pt-2 flex justify-between items-center text-[11px] text-slate-400">
                  <span>Contact: {dept.contactMobile}</span>
                  <button 
                    onClick={() => handleOpenEditDept(dept)}
                    className="text-rose-400 hover:underline cursor-pointer font-semibold"
                  >
                    Edit Node
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* TAB 4: AUDIT LOGS SECURITY */}
        {activePortalTab === 'dashboard' && activeTab === 'audit' && (
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-rose-400 flex items-center gap-1.5 select-none">
              <FileLock2 className="w-5 h-5" /> Secured Kernel Audit History Trail
            </h3>
            
            <div className="bg-slate-950 border border-slate-850 rounded-xl max-h-[380px] overflow-y-auto">
              {auditLogs.map((log) => (
                <div key={log.id} className="p-3 border-b border-slate-900 flex justify-between items-start gap-4 text-xs font-mono text-slate-400">
                  <div className="space-y-0.5">
                    <span className="text-[10px] bg-slate-900 border text-slate-500 px-1.5 py-0.2 rounded font-bold">{log.id}</span>
                    <p className="text-xs text-slate-200 mt-1">Action: <strong className="text-rose-300">{log.action}</strong> • Details: {log.details}</p>
                    <span className="text-[10px] block text-slate-500">Actor ID: {log.userId} ({log.userName} • {log.userRole})</span>
                  </div>
                  <div className="text-right text-[10px] text-slate-500 select-none">
                    <div>{new Date(log.timestamp).toLocaleTimeString()}</div>
                    <div>{log.ipAddress}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 5: COMPLAINTS MASTER & DROPPER JURISDICTION */}
        {activePortalTab === 'dashboard' && activeTab === 'complaints' && (
          <div className="space-y-4">
            <h3 className="font-semibold text-sm text-rose-400 flex items-center gap-1.5 select-none">
              <Sliders className="w-5 h-5 animate-pulse" /> Complete Incident Matrix & Administrative Bypass
            </h3>

            {(() => {
              const matchesSearch = (c: Complaint) => {
                const term = compSearchQuery.toLowerCase();
                return (
                  c.id.toLowerCase().includes(term) ||
                  c.title.toLowerCase().includes(term) ||
                  c.description.toLowerCase().includes(term) ||
                  c.complainantName.toLowerCase().includes(term) ||
                  (c.locationName && c.locationName.toLowerCase().includes(term))
                );
              };

              const matchesStatus = (c: Complaint) => {
                if (compStatusFilter === "ALL") return true;
                if (compStatusFilter === "Unresolved") {
                  return c.status !== 'Resolved' && c.status !== 'Closed by Admin';
                }
                if (compStatusFilter === "ResolvedOnly") {
                  return c.status === 'Resolved' || c.status === 'Closed by Admin';
                }
                return c.status === compStatusFilter;
              };

              const matchesSeverity = (c: Complaint) => {
                if (compSeverityFilter === "ALL") return true;
                if (compSeverityFilter === "HighOrEmergency") {
                  return c.severity === 'High' || c.severity === 'Emergency';
                }
                return c.severity === compSeverityFilter;
              };

              const matchesDept = (c: Complaint) => {
                if (compDeptFilter === "ALL") return true;
                return c.category === compDeptFilter;
              };

              const list = complaints.filter(c => matchesSearch(c) && matchesStatus(c) && matchesDept(c) && matchesSeverity(c));

              return (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[480px]">
                  {/* Left panel: Search & list */}
                  <div className="lg:col-span-12 xl:col-span-5 flex flex-col h-[480px] bg-slate-950 border border-slate-850 rounded-xl overflow-hidden p-4 space-y-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between pb-1">
                        <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Lodged Complaints ({list.length})</span>
                        <button
                          type="button"
                          onClick={() => {
                            setIsRegisterModalOpen(true);
                            setNewCompTitle("");
                            setNewCompDesc("");
                            setNewCompCategory("Environment & Housekeeping");
                            setNewCompSubcat("Garbage");
                            setNewCompSeverity("Medium");
                            setNewCompError(null);
                          }}
                          className="bg-rose-650 hover:bg-rose-600 text-white font-bold text-[10px] py-1 px-2.5 rounded-lg flex items-center gap-1 shadow transition cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Lodge Complaint</span>
                        </button>
                      </div>
                      <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-500" />
                        <input 
                          type="text" 
                          placeholder="Search ID, keyword, complainant..." 
                          value={compSearchQuery}
                          onChange={(e) => setCompSearchQuery(e.target.value)}
                          className="bg-slate-900 border border-slate-800 rounded-lg py-1.5 pl-8 pr-3 text-xs w-full focus:outline-none focus:border-rose-500 text-slate-105"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <select 
                          value={compStatusFilter} 
                          onChange={(e) => setCompStatusFilter(e.target.value)}
                          className="bg-slate-900 border border-slate-800 rounded-lg py-1 px-1 text-[10.5px] focus:outline-none text-slate-200"
                        >
                          <option value="ALL">All Status</option>
                          <option value="Unresolved">Unresolved</option>
                          <option value="ResolvedOnly">Resolved/Closed</option>
                          <option value="Submitted">Submitted</option>
                          <option value="Assigned">Assigned</option>
                          <option value="Under Review">Under Review</option>
                          <option value="Action Taken">Action Taken</option>
                          <option value="Resolved">Resolved</option>
                          <option value="Closed by Admin">Closed by Admin</option>
                        </select>
                        
                        <select 
                          value={compDeptFilter} 
                          onChange={(e) => setCompDeptFilter(e.target.value)}
                          className="bg-slate-900 border border-slate-800 rounded-lg py-1 px-1 text-[10.5px] focus:outline-none text-slate-200"
                        >
                          <option value="ALL">All Depts</option>
                          <option value="Environment & Housekeeping">ENHM</option>
                          <option value="Electrical Maintenance">Electrical</option>
                          <option value="Civil Maintenance">Civil</option>
                          <option value="Medical Maintenance">Medical</option>
                          <option value="RPF SECURITY">RPF Security</option>
                        </select>

                        <select 
                          value={compSeverityFilter} 
                          onChange={(e) => setCompSeverityFilter(e.target.value)}
                          className="bg-slate-900 border border-slate-800 rounded-lg py-1 px-1 text-[10.5px] focus:outline-none text-slate-200"
                        >
                          <option value="ALL">All Severity</option>
                          <option value="HighOrEmergency">Emergency/High</option>
                          <option value="Low">Low</option>
                          <option value="Medium">Medium</option>
                          <option value="High">High</option>
                          <option value="Emergency">Emergency</option>
                        </select>
                      </div>
                    </div>

                    {/* Scrollable list */}
                    <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
                      {list.map(comp => {
                        const isSelected = selectedComp?.id === comp.id;
                        return (
                          <div 
                            key={comp.id}
                            onClick={() => setSelectedComp(comp)}
                            className={`p-3 rounded-xl border transition cursor-pointer text-left ${
                              isSelected 
                                ? 'border-rose-600 bg-rose-600/5 shadow-md' 
                                : 'bg-slate-900/40 border-slate-850 hover:border-slate-700'
                            }`}
                          >
                            <div className="flex justify-between items-center">
                              <span className="font-mono text-[10px] text-rose-450 font-bold">{comp.id}</span>
                              <span className={`px-1.5 py-0.2 rounded text-[8px] font-bold ${
                                comp.status === 'Resolved' ? 'bg-green-500/10 text-green-400' :
                                comp.status === 'Submitted' ? 'bg-yellow-500/10 text-yellow-400' :
                                comp.status === 'Closed by Admin' ? 'bg-zinc-500/10 text-zinc-400' :
                                'bg-sky-500/10 text-sky-400'
                              }`}>{comp.status}</span>
                            </div>
                            <h4 className="font-semibold text-xs text-slate-200 mt-1.5 line-clamp-1">{comp.title}</h4>
                            <p className="text-[10px] text-slate-450 mt-1 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                              <span className="truncate">{comp.locationName || `Lat: ${comp.latitude.toFixed(4)}`}</span>
                            </p>
                          </div>
                        );
                      })}

                      {list.length === 0 && (
                        <div className="p-8 text-center text-slate-400 text-xs italic">
                          No matching complaints found under selection parameters.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right panel: Details review & drop complaint action */}
                  <div className="lg:col-span-7 flex flex-col h-[480px] bg-slate-950 border border-slate-850 rounded-xl overflow-hidden p-5">
                    {selectedComp ? (
                      <div className="flex flex-col h-full overflow-hidden justify-between space-y-4">
                        
                        {/* Upper scrollable portion */}
                        <div className="flex-1 overflow-y-auto space-y-4 pr-1 text-left">
                          <div className="flex justify-between items-start border-b border-slate-850 pb-3">
                            <div>
                              <span className="font-mono text-xs text-rose-400 font-bold">{selectedComp.id}</span>
                              <h3 className="font-bold text-sm text-slate-100 mt-0.5">{selectedComp.title}</h3>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                              selectedComp.status === 'Resolved' ? 'bg-green-500/10 text-green-400' :
                              selectedComp.status === 'Submitted' ? 'bg-yellow-500/10 text-yellow-400' :
                              selectedComp.status === 'Closed by Admin' ? 'bg-neutral-500/20 text-neutral-400 border border-neutral-500/30' :
                              'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                            }`}>{selectedComp.status}</span>
                          </div>

                          {/* Category and Severity indicators */}
                          <div className="grid grid-cols-2 gap-3 text-xs bg-slate-900/50 p-3 rounded-lg border border-slate-850">
                            <div>
                              <span className="text-[10px] block text-slate-550 uppercase font-bold">Maintenance Pool</span>
                              <span className="font-medium text-slate-200">{selectedComp.category}</span>
                            </div>
                            <div>
                              <span className="text-[10px] block text-slate-555 uppercase font-bold">Severity Level</span>
                              <span className={`font-bold ${
                                selectedComp.severity === 'Emergency' || selectedComp.severity === 'High' ? 'text-rose-400' : 'text-sky-400'
                              }`}>{selectedComp.severity}</span>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <span className="text-[10px] block text-slate-450 uppercase font-bold">Occurrence Description</span>
                            <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/20 p-2.5 rounded border border-slate-900">{selectedComp.description}</p>
                          </div>

                          {selectedComp.photoUrl && (
                            <div className="rounded-lg overflow-hidden border border-slate-800 relative bg-slate-900">
                              <img src={selectedComp.photoUrl} alt="Secure upload verification" referrerPolicy="no-referrer" className="w-full h-40 object-cover" />
                              <div className="absolute bottom-2 left-2 right-2 bg-slate-950/80 backdrop-blur-sm px-2 py-1.5 rounded flex justify-between text-[9px] font-mono text-slate-400 border border-slate-850">
                                <span>Lat: {selectedComp.latitude.toFixed(6)}</span>
                                <span>Lng: {selectedComp.longitude.toFixed(6)}</span>
                                <span className="text-rose-400 uppercase font-bold animate-pulse">Geotagged Checked</span>
                              </div>
                            </div>
                          )}

                          {/* Complainant Contact info */}
                          <div className="border-t border-slate-850 pt-3 space-y-2">
                            <span className="text-[10px] block text-slate-450 uppercase font-bold">Complainant Integrity Reference</span>
                            {(() => {
                              const complainantUser = users.find(u => u.id === selectedComp.complainantId);
                              return (
                                <div className="bg-slate-900 border border-slate-855 p-2.5 rounded-xl flex items-center gap-3">
                                  {complainantUser?.profilePhotoUrl ? (
                                    <img
                                      src={complainantUser.profilePhotoUrl}
                                      className="w-10 h-10 rounded-full object-cover border-2 border-emerald-500 shadow shrink-0"
                                      alt="Complainant Identity Portrait"
                                    />
                                  ) : (
                                    <div className="w-10 h-10 rounded-full bg-slate-800 text-emerald-450 font-bold text-xs flex items-center justify-center border border-slate-705 shrink-0">
                                      {selectedComp.complainantName.charAt(0)}
                                    </div>
                                  )}
                                  <div className="text-xs space-y-0.5">
                                    <div className="font-bold text-slate-200 flex items-center gap-1.5 leading-none">
                                      <span>{selectedComp.complainantName}</span>
                                      <span className="text-[9px] bg-slate-850 text-slate-400 px-1 py-0.2 rounded font-mono font-normal">ID: {selectedComp.complainantId}</span>
                                    </div>
                                    <div className="text-[10px] text-slate-400">Registered Email: <span className="text-sky-400 select-all font-mono">{complainantUser?.email || "pending verification"}</span></div>
                                    <div className="text-[10px] text-slate-400 font-mono">Mobile Contact: <span className="text-rose-300 select-all">{selectedComp.complainantMobile}</span></div>
                                  </div>
                                </div>
                              );
                            })()}
                          </div>

                          {/* Dispatch & Routing summary */}
                          <div className="border-t border-slate-850 pt-3 space-y-2">
                            <span className="text-[10px] block text-slate-455 uppercase font-bold">Dispatch Status</span>
                            <div className="grid grid-cols-2 gap-3 text-xs text-slate-305">
                              <div>
                                <span className="text-slate-500">Assigned Dispatch Supervisor:</span>
                                <div className="font-semibold text-amber-400">{selectedComp.assignedSupervisorName || "Waiting Allocation"}</div>
                              </div>
                              <div>
                                <span className="text-slate-500">Expected Time Limit:</span>
                                <div className="font-semibold text-slate-205">{selectedComp.slaDays} Days</div>
                              </div>
                            </div>
                          </div>

                          {/* Action Progress & Time Tracking Timeline */}
                          <div className="border-t border-slate-850 pt-3 space-y-3.5 text-left">
                            <span className="text-[10px] block text-sky-400 uppercase font-bold tracking-wider">Complaint Lifecycle & Time Progress</span>
                            <div className="relative pl-6 space-y-4 border-l-2 border-slate-800 ml-2 mt-2">
                              {getTimelineSteps(selectedComp).map((step, sIdx) => {
                                return (
                                  <div key={sIdx} className="relative">
                                    {/* Timeline dot */}
                                    <div className={`absolute -left-[31px] top-0.5 w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center ${
                                      step.isCompleted ? 'bg-sky-950 border-sky-400 text-sky-400' : 'bg-slate-900 border-slate-800 text-slate-600'
                                    }`}>
                                      {step.isCompleted ? (
                                        <span className="text-[9px] font-bold">✓</span>
                                      ) : (
                                        <div className="w-1 h-1 rounded-full bg-slate-700" />
                                      )}
                                    </div>
                                    <div className="flex flex-col gap-0.5">
                                      <div className="flex items-center gap-2 justify-between">
                                        <span className={`text-[12px] font-bold ${step.isCompleted ? 'text-slate-100 font-semibold' : 'text-slate-500'}`}>{step.title}</span>
                                        {step.durationLabel && (
                                          <span className="text-[9.5px] font-mono px-2 py-0.5 bg-slate-900 border border-slate-800 text-indigo-400 rounded shrink-0">
                                            {step.durationLabel}
                                          </span>
                                        )}
                                      </div>
                                      <p className={`text-[11px] leading-relaxed ${step.isCompleted ? 'text-slate-350' : 'text-slate-600'}`}>{step.description}</p>
                                      {step.timestamp && (
                                        <span className="text-[9px] font-mono text-slate-500 mt-0.5">
                                          {new Date(step.timestamp).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Historical Routing Trails details */}
                          {selectedComp.routingHistory && selectedComp.routingHistory.length > 0 && (
                            <div className="border-t border-slate-850 pt-3 space-y-2 text-left">
                              <span className="text-[10px] block text-slate-450 uppercase font-bold">Routing Audit History</span>
                              <div className="space-y-1.5 max-h-24 overflow-y-auto">
                                {selectedComp.routingHistory.map((hist, idx) => (
                                  <div key={idx} className="bg-slate-900/60 p-2 rounded text-[11px] text-slate-400 border border-slate-850/50">
                                    <div className="flex justify-between font-mono text-[9px] text-slate-500">
                                      <span>Routed By: {hist.routedBy}</span>
                                      <span>{new Date(hist.timestamp).toLocaleTimeString()}</span>
                                    </div>
                                    <div className="mt-1">
                                      Transferred from <span className="text-rose-300 font-bold">{hist.fromDepartment}</span> to <span className="text-sky-305 font-bold">{hist.toDepartment}</span>
                                    </div>
                                    {hist.remarks && <p className="italic text-slate-500 mt-0.5">Remarks: "{hist.remarks}"</p>}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Admin Closure details if already closed */}
                          {selectedComp.status === "Closed by Admin" && selectedComp.closureComment && (
                            <div className="bg-rose-500/10 border border-rose-500/25 p-3 rounded-lg mt-3 text-xs text-left">
                              <span className="font-bold text-rose-450 block mb-1 font-display">Administrative Drop Report</span>
                              <div className="grid grid-cols-2 gap-1 text-[10.5px] text-slate-400 mb-1.5 font-mono">
                                <div>Officer: {selectedComp.closureComment.closedBy}</div>
                                <div>Time: {new Date(selectedComp.closureComment.timestamp).toLocaleDateString()}</div>
                              </div>
                              <p className="text-slate-200 leading-normal"><strong>Reason:</strong> "{selectedComp.closureComment.remarks}"</p>
                            </div>
                          )}
                        </div>

                        {/* Interactive Drop / Admin Closure controls if active */}
                        {selectedComp.status !== "Closed by Admin" ? (
                          <div className="border-t border-slate-850 pt-3">
                            <button 
                              onClick={() => {
                                setDropRemarks("");
                                setShowDropModal(true);
                              }}
                              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-colors border border-red-500/30 cursor-pointer"
                            >
                              <AlertOctagon className="w-4 h-4 animate-pulse text-white" />
                              <span>Drop Incident / Custom Reason</span>
                            </button>
                          </div>
                        ) : (
                          <div className="text-center text-[10.5px] text-slate-500 bg-slate-900 py-2.5 rounded border border-slate-850 font-mono">
                            ✕ This Complaint Has Been Dropped Or Administratively Closed
                          </div>
                        )}

                      </div>
                    ) : (
                      <div className="h-full flex flex-col justify-center items-center text-slate-500 text-xs border border-dashed border-slate-850 rounded-xl select-none p-5 text-center">
                        <Sliders className="w-8 h-8 text-slate-700 mb-2 animate-bounce" />
                        <p className="font-semibold text-slate-400">No Complaint Selected</p>
                        <p className="text-[11px] text-slate-500 mt-1 max-w-[280px]">Select an incident from the operational matrix on the left to review telemetry logs and drop/close reports.</p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}

      </div>

      {/* ENROL/EDIT MODAL PROMPT POPUP */}
      {showModal && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6 z-50">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 space-y-4">
            <h2 className="font-display font-bold text-base text-slate-100 flex items-center gap-1.5">
              <Plus className="w-5 h-5 text-rose-500" /> {showModal === 'add' ? 'Enrol new Employee Account' : 'Modify Employee Records'}
            </h2>

            <form onSubmit={handleSavePersonnel} className="space-y-3 px-1 max-h-[75vh] overflow-y-auto text-xs text-slate-350 bg-transparent">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Control Number (Emp ID)</label>
                  <input 
                    type="text" 
                    disabled={showModal === 'edit'}
                    value={formId}
                    onChange={(e) => setFormId(e.target.value)}
                    placeholder="e.g. CLW9005"
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none disabled:bg-slate-900 disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">HRMS ID</label>
                  <input 
                    type="text" 
                    value={formHrmsId}
                    onChange={(e) => setFormHrmsId(e.target.value)}
                    placeholder="e.g. HRMS9005"
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Full Name</label>
                  <input 
                    type="text" 
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Raman Singh"
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Officer Type</label>
                  <select 
                    value={formOfficerType}
                    onChange={(e) => setFormOfficerType(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none"
                  >
                    <option value="Group A">Group A</option>
                    <option value="Group B">Group B</option>
                    <option value="Group C">Group C</option>
                    <option value="Group D">Group D</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Gender</label>
                  <select 
                    value={formGender}
                    onChange={(e) => setFormGender(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Date of Birth (DOB)</label>
                  <input 
                    type="date" 
                    value={formDob}
                    onChange={(e) => setFormDob(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none"
                  />
                </div>
              </div>



              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">System Role</label>
                  <select 
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none"
                  >
                    <option value="EMPLOYEE">Standard Employee</option>
                    <option value="SUPERVISOR">Supervisor</option>
                    <option value="EXECUTIVE">Executive</option>
                    <option value="DEPT_ADMIN">Dept Admin</option>
                    <option value="SUPER_ADMIN">Super Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Select Service Dept.</label>
                  <select 
                    value={formDept}
                    onChange={(e) => setFormDept(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none"
                  >
                    <option value="">-- Blank Unassigned --</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.name}>
                        {d.code} {d.enabled === false ? "(Blocked)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Designation</label>
                  <input 
                    type="text" 
                    value={formDesignation}
                    onChange={(e) => setFormDesignation(e.target.value)}
                    placeholder="Junior Engineer"
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">WhatsApp Mobile</label>
                  <input 
                    type="text" 
                    maxLength={10}
                    value={formMobile}
                    onChange={(e) => setFormMobile(e.target.value.replace(/\D/g, ""))}
                    placeholder="10 digit contact"
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Email ID</label>
                <input 
                  type="email" 
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  placeholder="name@clw.railnet.gov.in"
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Account state</label>
                  <select 
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none"
                  >
                    <option value="Active">Authorized Active</option>
                    <option value="Blocked">Suspended Blocked</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Shop Section</label>
                  <input 
                    type="text" 
                    value={formShop}
                    onChange={(e) => setFormShop(e.target.value)}
                    placeholder="e.g. Shop 19, Shop 20"
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-4">
                <button 
                  type="button" 
                  onClick={() => setShowModal(null)}
                  className="flex-1 bg-slate-850 hover:bg-slate-800 py-2.5 rounded font-bold border border-slate-750"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="flex-1 bg-rose-600 hover:bg-rose-700 text-white py-2.5 rounded font-bold"
                >
                  Save Account Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: SUPER ADMIN DROP/CLOSURE COMMENTS */}
      {showDropModal && selectedComp && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-6 text-left">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm p-5 space-y-4">
            <h3 className="font-display font-bold text-sm text-red-500 flex items-center gap-1.5">
              <AlertTriangle className="w-5 h-5 animate-bounce text-red-500" /> Drop Complaint (Administrative Close)
            </h3>
            <p className="text-[11px] text-slate-400">
              Provide suitable administrative reasons to permanently drop, reject, or close complaint <strong>{selectedComp.id}</strong>.
            </p>

            <form onSubmit={handleDropComplaint} className="space-y-4 text-xs text-slate-300 bg-transparent">
              <div>
                <label className="text-slate-400 block mb-1 uppercase font-bold text-[9px]">Mandatory Reasons for Drop</label>
                <textarea 
                  rows={3}
                  required
                  placeholder="e.g. The lodged ticket is duplicate, malicious false claim, or resolved by an external contractor team."
                  value={dropRemarks}
                  onChange={(e) => setDropRemarks(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none resize-none focus:border-red-500"
                />
              </div>

              <div className="flex gap-2 font-bold">
                <button type="button" onClick={() => setShowDropModal(false)} className="flex-1 bg-slate-800 rounded py-2 text-white border border-slate-700">Cancel</button>
                <button type="submit" className="flex-1 bg-red-650 bg-red-600 hover:bg-red-700 text-white rounded py-2 border border-red-500/25">Drop Complaint</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: EDIT DEPARTMENT NODE */}
      {editingDept && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-6 text-left">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm p-5 space-y-4">
            <h3 className="font-display font-bold text-sm text-rose-500 flex items-center gap-1.5">
              <Sliders className="w-5 h-5 text-rose-500 animate-pulse" /> Edit Department Node: {editingDept.code}
            </h3>
            <p className="text-[11px] text-slate-400">
              Modifying geofencing jurisdictions count, nodal contact, or leader designation profiles for <strong>{editingDept.name}</strong>.
            </p>

            <form onSubmit={handleSaveDeptNode} className="space-y-3 text-xs text-slate-300 bg-transparent">
              <div>
                <label className="text-slate-400 block mb-1 uppercase font-bold text-[9px]">Department Name</label>
                <input 
                  type="text" 
                  required
                  value={deptFormName}
                  onChange={(e) => setDeptFormName(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-850 rounded p-2 text-white outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1 uppercase font-bold text-[9px]">Department Code</label>
                <input 
                  type="text" 
                  required
                  value={deptFormCode}
                  onChange={(e) => setDeptFormCode(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-850 rounded p-2 text-white outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1 uppercase font-bold text-[9px]">Nodal Contact Officer (Leader)</label>
                <input 
                  type="text" 
                  required
                  value={deptFormHead}
                  onChange={(e) => setDeptFormHead(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-850 rounded p-2 text-white outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1 uppercase font-bold text-[9px]">Officer Mobile (WhatsApp)</label>
                <input 
                  type="text" 
                  required
                  maxLength={10}
                  value={deptFormContact}
                  onChange={(e) => setDeptFormContact(e.target.value.replace(/\D/g, ""))}
                  className="w-full bg-slate-900 border border-slate-850 rounded p-2 text-white outline-none focus:border-rose-500"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1 uppercase font-bold text-[9px]">Jurisdictional Zones Count</label>
                <input 
                  type="number" 
                  required
                  min={0}
                  max={25}
                  value={deptFormZones}
                  onChange={(e) => setDeptFormZones(parseInt(e.target.value) || 0)}
                  className="w-full bg-slate-900 border border-slate-850 rounded p-2 text-white outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex items-center gap-2 pt-1 pb-1">
                <input 
                  type="checkbox" 
                  id="dept_form_enabled_cb"
                  checked={deptFormEnabled}
                  onChange={(e) => setDeptFormEnabled(e.target.checked)}
                  className="w-4 h-4 accent-rose-500 rounded bg-slate-950 border-slate-800 transition cursor-pointer"
                />
                <label htmlFor="dept_form_enabled_cb" className="text-slate-350 cursor-pointer text-xs font-bold select-none">
                  Enable Department Node (Visible in dropdown of 'select department')
                </label>
              </div>

              <div className="flex gap-2.5 pt-3 font-bold">
                <button 
                  type="button" 
                  onClick={() => setEditingDept(null)} 
                  className="flex-1 bg-slate-800 rounded py-2 text-white border border-slate-700 cursor-pointer text-center text-xs"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="flex-1 bg-rose-600 hover:bg-rose-700 text-white rounded py-2 border border-rose-500/25 cursor-pointer text-center text-xs"
                >
                  Save Node Config
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: LODGE NEW COMPLAINT BY SUPER ADMIN */}
      {isRegisterModalOpen && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-6 text-left">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl relative">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="font-display font-extrabold text-sm text-rose-400 flex items-center gap-1.5 uppercase tracking-wide">
                <Plus className="w-5 h-5 bg-rose-500/10 p-1 rounded-full text-rose-450 animate-pulse" /> File New Incident (Administrative)
              </h3>
              <button 
                type="button" 
                onClick={() => setIsRegisterModalOpen(false)} 
                className="text-slate-400 hover:text-white text-xs cursor-pointer hover:underline"
              >
                Close Window
              </button>
            </div>

            {newCompError && (
              <div className="p-3 bg-red-950/40 border border-red-500/30 text-red-200 rounded-lg text-xs font-mono leading-tight">
                <p className="font-bold uppercase tracking-wider text-red-400">⚠️ Registration Blocked:</p>
                <p className="mt-0.5">{newCompError}</p>
              </div>
            )}

            <form onSubmit={handleLodgeComplaintDesktop} className="space-y-4 text-xs text-slate-300 bg-transparent">
              <div>
                <label className="text-slate-400 block mb-1 uppercase font-bold text-[9px]">Complaint Title / Headline</label>
                <input 
                  type="text" 
                  required
                  value={newCompTitle}
                  onChange={(e) => setNewCompTitle(e.target.value)}
                  placeholder="e.g. Substation generator oil leakage or Track area debris"
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2.5 text-white outline-none focus:border-rose-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-slate-400 block mb-1 uppercase font-bold text-[9px]">Department Class</label>
                  <select 
                    value={newCompCategory}
                    onChange={(e) => {
                      const newCat = e.target.value;
                      setNewCompCategory(newCat);
                      setNewCompSubcat((subcatOptions[newCat] || [])[0] || "");
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none focus:border-rose-500"
                  >
                    {departments
                      .filter(d => d.enabled !== false)
                      .map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name} {d.code ? `(${d.code})` : ""}
                        </option>
                      ))
                    }
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1 uppercase font-bold text-[9px]">Subcategory Core Issue</label>
                  <select 
                    value={newCompSubcat}
                    onChange={(e) => setNewCompSubcat(e.target.value)}
                    className="w-full bg-slate-955 bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none focus:border-rose-500"
                  >
                    {(subcatOptions[newCompCategory] || []).map(sc => (
                      <option key={sc} value={sc}>{sc}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1 uppercase font-bold text-[9px]">Detailed Description & Evidence Log</label>
                <textarea 
                  rows={3}
                  required
                  placeholder="Describe the incident, specific location indicators, safety risks, or contractor logs..."
                  value={newCompDesc}
                  onChange={(e) => setNewCompDesc(e.target.value)}
                  className="w-full bg-slate-955 bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none resize-none focus:border-rose-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-slate-400 block mb-1 uppercase font-bold text-[9px]">Severity</label>
                  <select 
                    value={newCompSeverity}
                    onChange={(e) => setNewCompSeverity(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none focus:border-rose-500"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Emergency">Emergency</option>
                  </select>
                </div>

                <div className="bg-slate-950/65 border border-slate-800 rounded p-2 text-[10px] font-mono leading-normal flex flex-col justify-center select-none text-slate-400">
                  <span className="text-rose-450 uppercase font-bold text-[8.5px] tracking-wider mb-0.5">Simulated Locked GPS:</span>
                  <div>Latitude: <strong>{simulateLocation?.lat?.toFixed(5) || "23.85820"}</strong></div>
                  <div>Longitude: <strong>{simulateLocation?.lng?.toFixed(5) || "86.90440"}</strong></div>
                  <div className="text-[7.5px] text-slate-500 mt-1">Hint: Move the PIN on the simulator map to update location.</div>
                </div>
              </div>

              <div className="flex gap-3 pt-3 font-bold">
                <button 
                  type="button" 
                  onClick={() => setIsRegisterModalOpen(false)} 
                  className="flex-1 bg-slate-800 rounded-lg py-2.5 text-white border border-slate-700 cursor-pointer text-center text-xs"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={newCompLoading}
                  className="flex-1 bg-rose-650 hover:bg-rose-600 text-white rounded-lg py-2.5 border border-rose-500/25 cursor-pointer text-center text-xs"
                >
                  {newCompLoading ? "SLA Radius Geofencing..." : "Validate & Issue Ticket"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROFILE TAB: STATS, CREDENTIALS AND ROOT PERMISSIONS */}
      {activePortalTab === 'profile' && (
        <div className="bg-slate-900 border border-slate-850 p-6 rounded-2xl max-w-2xl mx-auto space-y-6 text-slate-200 shadow-xl select-none my-6">
          <div className="flex items-center gap-4 border-b border-slate-800 pb-5">
            <div className="w-16 h-16 rounded-full bg-rose-600 flex items-center justify-center text-2xl font-bold border-2 border-rose-450 text-white shadow-lg">
              {currentUser.name ? currentUser.name.charAt(0) : "R"}
            </div>
            <div>
              <h3 className="text-xl font-bold font-display text-white">{currentUser.name || "Rajesh Kumar"}</h3>
              <span className="text-xs bg-rose-550/20 border border-rose-500/40 text-rose-300 font-bold px-2 py-0.5 rounded tracking-widest uppercase">
                SUPER ADMINISTRATOR
              </span>
              <p className="text-xs text-slate-400 mt-1">HRMS CPO Head privileges • Chittaranjan, Indian Railways</p>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">Security Credentials & Node Status</h4>
            
            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-850">
                <span className="text-slate-500 block mb-0.5">HRMS Employee ID</span>
                <span className="font-mono font-bold text-white">998855 (System Root)</span>
              </div>
              <div className="bg-slate-950 p-3 rounded-lg border border-slate-850">
                <span className="text-slate-500 block mb-0.5">Authority Level</span>
                <span className="font-mono font-bold text-white text-[11px]">ADMINISTRATIVE MASTER SEED</span>
              </div>
            </div>

            <div className="bg-slate-950 p-4 rounded-lg border border-slate-850 space-y-3">
              <span className="text-slate-550 text-xs block font-bold uppercase tracking-wider pb-1.5 border-b border-slate-900 flex justify-between items-center select-none">
                <span>Administrative Node Status Controls</span>
                <span className="bg-rose-500/10 text-rose-400 font-mono text-[9.5px] font-extrabold px-1.5 py-0.2 rounded border border-rose-500/25">Nodes count: {departments.length}</span>
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {departments.map((dept) => {
                  const nodeActive = dept.enabled !== false;
                  return (
                    <div key={dept.id} className="bg-slate-900/40 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between gap-1.5">
                      <div className="text-left truncate">
                        <div className="flex items-center gap-1.5">
                          <span className="font-extrabold text-[11px] text-slate-100 font-mono tracking-tight">{dept.code}</span>
                          <span className={`text-[8px] font-extrabold px-1.5 py-0.2 rounded uppercase select-none ${
                            nodeActive ? 'bg-emerald-950/60 text-emerald-400 border border-emerald-900/30' : 'bg-red-950/60 text-red-400 border border-red-900/30'
                          }`}>
                            {nodeActive ? 'Active' : 'Blocked'}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-450 block truncate max-w-[125px] mt-0.5">{dept.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const nextState = !nodeActive;
                          try {
                            const res = await fetch(`/api/departments/${dept.id}`, {
                              method: "PUT",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ enabled: nextState })
                            });
                            const data = await res.json();
                            if (res.ok && data.success) {
                              setDepartments(prev => prev.map(d => d.id === dept.id ? data.department : d));
                              onAddNotification(
                                "Node State Changed", 
                                `Departmental node ${dept.code} has been administrative ${nextState ? 'ENABLED' : 'BLOCKED'} via profile controls.`, 
                                "STATUS_CHANGE"
                              );
                            } else {
                              alert(data.error || "Failed to toggle department node state");
                            }
                          } catch (err: any) {
                            alert("Network error updating node status: " + err.message);
                          }
                        }}
                        className={`text-[9.5px] font-bold py-1 px-2 rounded-lg border transition-all cursor-pointer select-none whitespace-nowrap active:scale-95 ${
                          nodeActive 
                            ? 'bg-rose-955/25 border-rose-900/70 text-rose-455 hover:bg-rose-900 hover:text-white' 
                            : 'bg-emerald-955/30 border-emerald-900/75 text-emerald-455 hover:bg-emerald-900 hover:text-white'
                        }`}
                      >
                        {nodeActive ? 'Block Node' : 'Enable Node'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-slate-950 p-4 rounded-lg border border-slate-850 space-y-2">
              <span className="text-slate-550 text-xs block font-bold uppercase tracking-wider pb-1 border-b border-slate-900">Privileges matrix</span>
              <ul className="text-xs text-slate-350 space-y-2 list-disc pl-4 font-normal">
                <li>Enterprise Admin Master Seed access</li>
                <li>Promote, Demote Operational Team & Supervisor ranks</li>
                <li>Direct intervention on department assignments</li>
                <li>Authorize final closure / archive of resolved complaints</li>
                <li>Comprehensive security and auditing logging views</li>
              </ul>
            </div>

            <div className="bg-teal-500/10 border border-teal-500/20 p-4 rounded-lg text-xs flex justify-between items-center text-teal-300 select-all">
              <div>
                <h4 className="font-bold">Credential Sandbox Testing Password:</h4>
                <p className="mt-0.5 text-teal-400/80">Allows logging into other promoted supervisor/admin workflows:</p>
              </div>
              <div className="font-mono text-sm font-bold bg-slate-950/40 px-2 py-1 rounded border border-teal-500/30">staff123</div>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM DIALOG: CONFIRMATION OVERLAY */}
      {confirmState && confirmState.isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-750 rounded-xl p-6 max-w-md w-full shadow-2xl animate-in fade-in duration-200">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-amber-500/15 border border-amber-500/30 rounded-lg text-amber-500 shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-semibold text-white leading-tight font-display">{confirmState.title}</h3>
                <p className="mt-2 text-sm text-slate-350 leading-relaxed whitespace-pre-line">{confirmState.message}</p>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmState(null)}
                className="px-4 py-2 text-xs font-semibold rounded bg-slate-800 text-slate-300 hover:bg-slate-700 border border-slate-700 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmState.onConfirm}
                className="px-4 py-2 text-xs font-semibold rounded bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer"
              >
                Proceed Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM DIALOG: ALERT OVERLAY */}
      {alertState && alertState.isOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-750 rounded-xl p-6 max-w-lg w-full shadow-2xl animate-in fade-in duration-200">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-indigo-500/15 border border-indigo-500/30 rounded-lg text-indigo-400 shrink-0">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div className="flex-1">
                <h3 className="text-base font-semibold text-white leading-tight font-display">{alertState.title}</h3>
                <div className="mt-3 text-sm text-slate-300 leading-relaxed whitespace-pre-line font-medium overflow-y-auto max-h-[300px] pr-2">
                  {alertState.message}
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setAlertState(null)}
                className="px-5 py-2 text-xs font-semibold rounded bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer"
              >
                Acknowledge & Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

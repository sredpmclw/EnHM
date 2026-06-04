import React, { useState, useEffect } from "react";
import { User, Complaint, Department, Supervisor, ComplaintStatus, ComplaintSeverity } from "../types";
import { 
  Plus, 
  MapPin, 
  ChevronRight, 
  UserCheck, 
  Sliders, 
  Send, 
  CheckCircle, 
  AlertTriangle, 
  TrendingUp, 
  RefreshCw, 
  FileLock, 
  FolderSync,
  Search
} from "lucide-react";

interface DeptAdminDashboardProps {
  currentUser: User;
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  complaints: Complaint[];
  setComplaints: React.Dispatch<React.SetStateAction<Complaint[]>>;
  supervisors: Supervisor[];
  setSupervisors: React.Dispatch<React.SetStateAction<Supervisor[]>>;
  departments: Department[];
  onAddNotification: (title: string, message: string, type: 'INFO' | 'ALERT' | 'STATUS_CHANGE') => void;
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

export default function DeptAdminDashboard({
  currentUser,
  users = [],
  setUsers,
  complaints,
  setComplaints,
  supervisors,
  setSupervisors,
  departments,
  onAddNotification
}: DeptAdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'matrix' | 'employees'>('matrix');
  const [activePortalTab, setActivePortalTab] = useState<'dashboard' | 'personal' | 'profile'>('dashboard');
  const [roleUpdatingUserId, setRoleUpdatingUserId] = useState<string | null>(null);

  const [empSearchQuery, setEmpSearchQuery] = useState("");
  const [empRoleFilter, setEmpRoleFilter] = useState("ALL");
  const [empPage, setEmpPage] = useState(1);

  const handleAssignEmployeeRole = async (targetId: string, newRole: string) => {
    setRoleUpdatingUserId(targetId);
    try {
      const res = await fetch(`/api/employees/${targetId}/change-role`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          newRole,
          updaterId: currentUser.id
        })
      });
      const data = await res.json();
      if (res.ok) {
        setUsers(prev => prev.map(u => u.id === targetId ? { ...u, role: newRole as any } : u));
        setMasterEmployees(prev => prev.map(m => m.id === targetId ? { ...m, role: newRole } : m));
        onAddNotification(
          "Hierarchy Updated", 
          `Employee ${targetId} was assigned the role: ${newRole}`, 
          "STATUS_CHANGE"
        );
        alert(`Successfully updated employee ${targetId} role to ${newRole}`);
      } else {
        alert(data.error || "Failed to update hierarchy permissions");
      }
    } catch (e) {
      alert("Error contacting the directory gateway service.");
    } finally {
      setRoleUpdatingUserId(null);
    }
  };
  const [selectedComp, setSelectedComp] = useState<Complaint | null>(null);

  // Unified list of assignable staff & supervisors in this department
  const assignableUsers = [
    ...supervisors
      .filter(sv => sv.department.toLowerCase() === currentUser.department.toLowerCase())
      .map(sv => ({
        id: sv.id,
        name: sv.name,
        role: "SUPERVISOR",
        detail: sv.jurisdictionZone || "Assigned Sectors"
      })),
    ...users
      .filter(u => 
        u.status === "Active" && 
        u.department?.toLowerCase() === currentUser.department?.toLowerCase() &&
        u.id !== currentUser.id // exclude self
      )
      .map(u => ({
        id: u.id,
        name: u.name,
        role: u.role,
        detail: u.designation || u.role
      }))
  ];

  // De-duplicate by id
  const uniqueAssignableUsers = Array.from(new Map(assignableUsers.map(item => [item.id, item])).values());

  // Transfer routing states
  const [showRouteModal, setShowRouteModal] = useState(false);
  const [routeTargetDept, setRouteTargetDept] = useState("");
  const [routeRemarks, setRouteRemarks] = useState("");

  // Force Admin Closure states
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [closureRemarks, setClosureRemarks] = useState("");

  // Assign Supervisor states
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [assignSupervisorId, setAssignSupervisorId] = useState("");
  const [assignExpectedTime, setAssignExpectedTime] = useState<number>(3);
  const [assignSeverity, setAssignSeverity] = useState<ComplaintSeverity>('Medium');

  // Create new supervisor state
  const [showCreateSupervisor, setShowCreateSupervisor] = useState(false);
  const [svName, setSvName] = useState("");
  const [svMobile, setSvMobile] = useState("");
  const [svZone, setSvZone] = useState("");

  // Master employee lookup for department admin/executive
  const [masterEmployees, setMasterEmployees] = useState<any[]>([]);
  const [svSearchQuery, setSvSearchQuery] = useState("");
  const [selectedMasterEmp, setSelectedMasterEmp] = useState<any | null>(null);

  useEffect(() => {
    const fetchMaster = async () => {
      try {
        const res = await fetch("/api/employees/master");
        const data = await res.json();
        if (res.ok) {
          setMasterEmployees(data.master_employees || []);
        }
      } catch (e) {
        console.error("Failed to load master employees in DeptAdminDashboard", e);
      }
    };
    fetchMaster();
  }, []);

  // Filter master employees who are under the working department
  const departmentEmployees = masterEmployees.filter(emp => {
    const adminDept = (currentUser.department || "").toLowerCase().trim();
    const empDept = (emp.department || "").toLowerCase().trim();
    if (!adminDept || !empDept) return false;
    return empDept.includes(adminDept) || adminDept.includes(empDept) ||
           (adminDept.startsWith("civil") && empDept.startsWith("civil")) ||
           (adminDept.startsWith("elec") && empDept.startsWith("elec")) ||
           (adminDept.startsWith("env") && empDept.startsWith("env"));
  });

  // Filter department employees based on the supervisor search query
  const matchingSearchEmployees = departmentEmployees.filter(emp => {
    const query = svSearchQuery.toLowerCase().trim();
    if (!query) return false;
    return (emp.name || "").toLowerCase().includes(query) ||
           (emp.id || "").toLowerCase().includes(query) ||
           (emp.hrmsId || "").toLowerCase().includes(query) ||
           (emp.designation || "").toLowerCase().includes(query);
  });

  // Filter complaints based on the department admin's assigned category
  const deptComplaints = complaints.filter(
    c => c.category.toLowerCase() === currentUser.department.toLowerCase()
  );

  // Create supervisor account
  const handleCreateSupervisor = () => {
    if (!selectedMasterEmp) {
      alert("Please search and select a specific employee from the master database first.");
      return;
    }
    if (!svZone) {
      alert("Specific Jurisdiction Zone / Area is mandatory");
      return;
    }
    const newSV: Supervisor = {
      id: selectedMasterEmp.id || `CLW-SV-${100 + supervisors.length + 1}`,
      name: selectedMasterEmp.name,
      department: currentUser.department,
      mobile: selectedMasterEmp.mobile || "N/A",
      jurisdictionZone: svZone,
      status: "Active"
    };

    setSupervisors(prev => [...prev, newSV]);
    setShowCreateSupervisor(false);
    setSvName("");
    setSvMobile("");
    setSvZone("");
    setSvSearchQuery("");
    setSelectedMasterEmp(null);
    onAddNotification(
      "Supervisor Recruited", 
      `Supervisor ${newSV.name} enrolled for ${currentUser.department} operations.`, 
      "INFO"
    );
  };

  // Assign supervisor to complaint
  const handleAssignSupervisor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComp || !assignSupervisorId) return;

    const res = await fetch(`/api/complaints/${selectedComp.id}/assign`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        supervisorId: assignSupervisorId,
        assignedBy: currentUser.name,
        expectedTime: assignExpectedTime,
        severity: assignSeverity
      })
    });
    const data = await res.json();
    if (res.ok) {
      setComplaints(prev => prev.map(c => c.id === selectedComp.id ? data.complaint : c));
      setSelectedComp(data.complaint);
      setShowAssignModal(false);
      onAddNotification("Task Assigned", `Complaint ${selectedComp.id} assigned to SSE for response.`, "INFO");
    } else {
      alert(data.error);
    }
  };

  // Re-route complaint
  const handleRouteComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComp || !routeTargetDept || !routeRemarks) {
      alert("Select target department and include routing remarks");
      return;
    }

    const res = await fetch(`/api/complaints/${selectedComp.id}/route`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        toDepartment: routeTargetDept,
        remarks: routeRemarks,
        routedBy: currentUser.name
      })
    });
    const data = await res.json();
    if (res.ok) {
      // Refresh complaints
      setComplaints(prev => prev.map(c => c.id === selectedComp.id ? data.complaint : c));
      setSelectedComp(null); // deselect
      setShowRouteModal(false);
      setRouteRemarks("");
      setRouteTargetDept("");
      onAddNotification("Complaint Transferred", `Successfully routed complaint outside ${currentUser.department} pool.`, "STATUS_CHANGE");
    } else {
      alert(data.error);
    }
  };

  // Force Admin Closure (for false or futile complaints)
  const handleForceClose = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComp || !closureRemarks) {
      alert("Force closing requires mandatory admin remarks explaining why closure was applied");
      return;
    }

    const res = await fetch(`/api/complaints/${selectedComp.id}/close`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        remarks: closureRemarks,
        closedBy: currentUser.name
      })
    });
    const data = await res.json();
    if (res.ok) {
      setComplaints(prev => prev.map(c => c.id === selectedComp.id ? data.complaint : c));
      setSelectedComp(data.complaint);
      setShowCloseModal(false);
      setClosureRemarks("");
      onAddNotification("Complaint Force-Closed", `Complaint ${selectedComp.id} administratively finalized as completed/futile.`, "ALERT");
    } else {
      alert(data.error);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl text-slate-100">
      
      {/* Header element bar */}
      <div className="p-4 bg-slate-950 border-b border-slate-800 flex justify-between items-center select-none">
        <div>
          <span className="text-[10px] bg-sky-505 bg-sky-500/10 text-sky-400 font-bold border border-sky-500/30 px-1.5 py-0.5 rounded">
            DEPT PORTAL
          </span>
          <h2 className="font-display font-semibold text-[16px] text-slate-105 mt-1">{currentUser.department} Control board</h2>
        </div>

        <div className="flex bg-slate-900 border border-slate-850 p-1 rounded-lg text-xs gap-1">
          <button 
            onClick={() => {
              setActivePortalTab('dashboard');
              setActiveTab('matrix');
            }}
            className={`px-3 py-1.5 rounded transition ${activePortalTab === 'dashboard' ? 'bg-sky-600 text-white font-semibold shadow-sm' : 'text-slate-400 hover:text-white'}`}
          >
            Dashboard
          </button>
          <button 
            onClick={() => {
              setActivePortalTab('personal');
              setActiveTab('employees');
              setEmpPage(1);
            }}
            className={`px-3 py-1.5 rounded transition ${activePortalTab === 'personal' ? 'bg-sky-600 text-white font-semibold shadow-sm' : 'text-slate-400 hover:text-white'}`}
          >
            Personal
          </button>
          <button 
            onClick={() => {
              setActivePortalTab('profile');
            }}
            className={`px-3 py-1.5 rounded transition ${activePortalTab === 'profile' ? 'bg-sky-600 text-white font-semibold shadow-sm' : 'text-slate-400 hover:text-white'}`}
          >
            Profile
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex">

        {/* TAB 1 CONTENT: COMPLAINTS WORKFLOW MATRIX */}
        {activePortalTab === 'dashboard' && activeTab === 'matrix' && (
          <div className="flex-grow flex overflow-hidden">
            
            {/* Left list pane */}
            <div className="w-1/2 border-r border-slate-850 overflow-y-auto p-4 space-y-3">
              <span className="text-[10px] text-slate-450 uppercase font-bold tracking-wider select-none block">Segmented Complaints</span>
              
              {deptComplaints.map(comp => (
                <div 
                  key={comp.id}
                  onClick={() => setSelectedComp(comp)}
                  className={`bg-slate-950/70 p-3 rounded-xl border transition cursor-pointer hover:border-slate-700 ${selectedComp?.id === comp.id ? 'border-sky-500 bg-sky-500/5 shadow-md' : 'border-slate-850'}`}
                >
                  <div className="flex justify-between items-start">
                    <span className="font-mono text-[10px] text-sky-400 font-bold">{comp.id}</span>
                    <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold border ${
                      comp.status === 'Resolved' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                      comp.status === 'Submitted' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                      comp.status === 'Assigned' ? 'bg-sky-500/10 text-sky-400 border-sky-500/20' :
                      comp.status === 'Under Review' ? 'bg-purple-500/10 text-purple-400 border-purple-500/20' :
                      comp.status === 'Action Taken' ? 'bg-pink-500/10 text-pink-400 border-pink-500/20' :
                      comp.status === 'Closed by Admin' ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' :
                      'bg-slate-500/10 text-slate-400 border-slate-700'
                    }`}>{comp.status}</span>
                  </div>
                  <h4 className="font-semibold text-xs text-slate-205 mt-1.5 line-clamp-1">{comp.title}</h4>
                  <p className="text-[10.5px] text-slate-500 line-clamp-1 mt-0.5">{comp.description}</p>
                  
                  <div className="flex justify-between items-center text-[10px] text-slate-450 mt-3">
                    <span className="font-medium text-slate-400">{comp.locationName}</span>
                    <span>Expected Time: {comp.slaDays} Days</span>
                  </div>
                </div>
              ))}

              {deptComplaints.length === 0 && (
                <div className="p-10 text-center text-slate-500 text-xs select-none">
                  No active incidents recorded under {currentUser.department} jurisdiction pool.
                </div>
              )}
            </div>

            {/* Right details pane */}
            <div className="w-1/2 p-4 overflow-y-auto space-y-4">
              {selectedComp ? (
                <div className="space-y-4">
                  <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl space-y-3">
                    <span className="font-semibold text-xs text-sky-450 uppercase flex items-center gap-1">
                      <Sliders className="w-4 h-4" /> Operations Panel • {selectedComp.id}
                    </span>

                    <h3 className="font-bold text-sm text-slate-100">{selectedComp.title}</h3>
                    <p className="text-xs text-slate-400">{selectedComp.description}</p>

                    {/* Displays secure geo image */}
                    {selectedComp.photoUrl && (
                      <div className="rounded-lg overflow-hidden h-36 bg-slate-900 border relative">
                        <img src={selectedComp.photoUrl} alt="Jurisdiction" className="w-full h-full object-cover" />
                        <span className="absolute bottom-2 left-2 bg-slate-900/90 text-[8px] font-mono p-1 rounded">Lat: {selectedComp.latitude.toFixed(4)}, Lng: {selectedComp.longitude.toFixed(4)}</span>
                      </div>
                    )}

                    {/* Complainant Portrait Selfie Display */}
                    {(() => {
                      const complainantUser = users.find(u => u.id === selectedComp.complainantId);
                      return (
                        <div className="bg-slate-900 border border-slate-850 p-2.5 rounded-xl flex items-center gap-3">
                          {complainantUser?.profilePhotoUrl ? (
                            <img
                              src={complainantUser.profilePhotoUrl}
                              className="w-10 h-10 rounded-full object-cover border-2 border-emerald-500 shadow-md shrink-0"
                              alt="Complainant Portrait Selfie"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-full bg-slate-800 text-emerald-400 font-bold text-xs flex items-center justify-center border border-slate-705 shrink-0">
                              {selectedComp.complainantName.charAt(0)}
                            </div>
                          )}
                          <div className="text-xs">
                            <span className="text-[9px] text-slate-500 uppercase block font-mono font-bold leading-none mb-1">Complainant Contact Details:</span>
                            <div className="font-bold text-slate-200 flex items-center gap-2">
                              <span>{selectedComp.complainantName}</span>
                              <span className="text-[9px] font-mono text-slate-400 font-normal">ID: {selectedComp.complainantId}</span>
                            </div>
                            <span className="text-[9px] text-slate-450 font-mono block">Mobile Ph: {selectedComp.complainantMobile}</span>
                          </div>
                        </div>
                      );
                    })()}

                    <div className="grid grid-cols-2 gap-2 text-xs border-t border-slate-850 pt-2 text-slate-400">
                      <div>
                        <span>Assigned Supervisor Department Staff:</span>
                        <div className="font-bold text-amber-500 mt-0.5">{selectedComp.assignedSupervisorName || "Waiting Dispatch Allocation"}</div>
                      </div>
                      <div>
                        <span>Expected Time Limit:</span>
                        <div className="font-mono text-rose-450 font-bold mt-0.5">{selectedComp.slaDays} Days</div>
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
                  </div>

                  {/* Actions Bar */}
                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    
                    <button 
                      onClick={() => {
                        setAssignSupervisorId("");
                        setAssignExpectedTime(selectedComp.slaDays || 3);
                        setAssignSeverity(selectedComp.severity || "Medium");
                        setShowAssignModal(true);
                      }}
                      className="bg-sky-600 hover:bg-sky-700 font-bold p-2.5 rounded-lg text-white shadow flex flex-col items-center justify-center gap-1.5"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>{selectedComp.assignedSupervisorId ? "Re-assign Staff/Supervisor" : "Assign Staff/Supervisor"}</span>
                    </button>

                    <button 
                      onClick={() => {
                        setRouteTargetDept("");
                        setShowRouteModal(true);
                      }}
                      className="bg-slate-800 hover:bg-slate-850 font-bold p-2.5 rounded-lg border border-slate-700 flex flex-col items-center justify-center gap-1.5"
                    >
                      <FolderSync className="w-4 h-4 text-sky-400" />
                      <span>Transfer to Other Department</span>
                    </button>

                    <button 
                      onClick={() => setShowCloseModal(true)}
                      className="bg-slate-800 hover:bg-slate-850 font-bold p-2.5 rounded-lg border border-slate-705 flex flex-col items-center justify-center gap-1.5"
                    >
                      <FileLock className="w-4 h-4 text-red-400" />
                      <span>Drop Complaint</span>
                    </button>

                  </div>

                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-500 text-xs border-slate-850 border border-dashed rounded-xl select-none">
                  Select a registered incident ticket on left to authorize dispatch.
                </div>
              )}
            </div>

          </div>
        )}        {/* NEW TAB: ADD MEMBER */}
        {activePortalTab === 'personal' && activeTab === 'employees' && (
          <div className="flex-grow p-5 space-y-4 overflow-y-auto flex flex-col h-full bg-slate-900/40 text-slate-100">
            
            {/* Header / Description */}
            <div className="flex justify-between items-center select-none flex-wrap gap-4 bg-slate-950 p-4 border border-slate-850 rounded-xl">
               <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-sky-400">
                  Add Members in Your Team from following List of Employee
                </h3>
                <p className="text-[11px] text-slate-400 mt-1">
                  Database profile records under your specific department pool. You can search, verify details, and modify authority roles.
                </p>
              </div>
              <div className="text-right text-[11px] font-mono text-slate-500">
                {departmentEmployees.length} profiles loaded
              </div>
            </div>

            {/* Filters Bar */}
            <div className="flex flex-col sm:flex-row gap-3 items-center justify-between text-xs bg-slate-950/80 p-3 border border-slate-800 rounded-lg">
              <div className="relative w-full sm:w-64 max-w-md">
                <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Search by ID, Name, HRMS, Designation..."
                  value={empSearchQuery}
                  onChange={(e) => {
                    setEmpSearchQuery(e.target.value);
                    setEmpPage(1);
                  }}
                  className="w-full bg-slate-900 border border-slate-805 rounded p-1.5 pl-8 text-white focus:outline-none focus:border-sky-500"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto whitespace-nowrap py-1">
                <span className="text-slate-455 font-bold uppercase text-[10px]">Filter by role limit:</span>
                <div className="flex gap-1">
                  {["ALL", "EXECUTIVE", "SUPERVISOR", "EMPLOYEE"].map((roleOpt) => (
                    <button
                      key={roleOpt}
                      onClick={() => {
                        setEmpRoleFilter(roleOpt);
                        setEmpPage(1);
                      }}
                      className={`px-2.5 py-1 rounded text-[10.5px] font-bold uppercase transition ${
                        empRoleFilter === roleOpt
                          ? "bg-sky-600 text-white"
                          : "bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800"
                      }`}
                    >
                      {roleOpt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Table Area */}
            <div className="flex-1 bg-slate-950/40 border border-slate-850 rounded-xl overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-850 bg-slate-950/90 text-slate-405 uppercase text-[9px] tracking-wider select-none">
                    <th className="p-3">ID / HRMS NO</th>
                    <th className="p-3">Employee Name</th>
                    <th className="p-3">Designation</th>
                    <th className="p-3">Sex & DOB</th>
                    <th className="p-3">Contact info</th>
                    <th className="p-3">Office/Shop No.</th>
                    <th className="p-3">Department</th>
                    <th className="p-3">Shop Section</th>
                    <th className="p-3 text-right">Assign Authority Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-850">
                  {(() => {
                    const filtered = departmentEmployees.filter(emp => {
                      const matchesSearch = (emp.name || "").toLowerCase().includes(empSearchQuery.toLowerCase()) || 
                                            (emp.id || "").toLowerCase().includes(empSearchQuery.toLowerCase()) ||
                                            (emp.hrmsId || "").toLowerCase().includes(empSearchQuery.toLowerCase()) ||
                                            (emp.designation || "").toLowerCase().includes(empSearchQuery.toLowerCase());
                      const empRole = emp.role || "EMPLOYEE";
                      const matchesRole = empRoleFilter === 'ALL' || empRole === empRoleFilter;
                      return matchesSearch && matchesRole;
                    });

                    const sorted = [...filtered].sort((a, b) => {
                      const nameA = (a.name || "").trim().toLowerCase();
                      const nameB = (b.name || "").trim().toLowerCase();
                      return nameA.localeCompare(nameB);
                    });

                    const totalItems = sorted.length;
                    const limit = 10;
                    const maxPage = Math.ceil(totalItems / limit);
                    const activePageResolved = Math.min(Math.max(1, empPage), maxPage || 1);
                    const paginated = sorted.slice(
                      (activePageResolved - 1) * limit,
                      activePageResolved * limit
                    );

                    return (
                      <>
                        {paginated.map((emp, idx) => {
                          const isRoleDisabled = roleUpdatingUserId === emp.id || 
                                                 emp.id === currentUser.id || 
                                                 emp.role === 'SUPER_ADMIN' ||
                                                 (currentUser.role === 'EXECUTIVE' && (emp.role === 'DEPT_ADMIN' || emp.role === 'EXECUTIVE'));
                          return (
                            <tr key={emp.id || idx} className="hover:bg-slate-900/30 transition-all">
                              {/* ID / HRMS NO */}
                              <td className="p-3 font-mono">
                                <span className="font-bold text-sky-400 block">{emp.id}</span>
                                {emp.hrmsId && <span className="text-[10px] text-purple-400 font-semibold block mt-0.5">{emp.hrmsId}</span>}
                              </td>

                              {/* Employee Name */}
                              <td className="p-3">
                                <div className="flex items-center gap-2.5">
                                  {emp.profilePhotoUrl ? (
                                    <img 
                                      src={emp.profilePhotoUrl} 
                                      alt="Photo" 
                                      className="w-8 h-8 rounded-full border border-slate-700 object-cover"
                                      referrerPolicy="no-referrer"
                                    />
                                  ) : (
                                    <div className="w-8 h-8 rounded-full bg-slate-800 text-sky-400 border border-slate-700 flex items-center justify-center font-bold text-[11px] uppercase">
                                      {(emp.name || "E").charAt(0)}
                                    </div>
                                  )}
                                  <div>
                                    <span className="font-semibold text-slate-200 block text-xs">{emp.name}</span>
                                    <span className="text-[10px] text-slate-500 uppercase font-mono font-bold leading-none">{emp.role || "EMPLOYEE"}</span>
                                  </div>
                                </div>
                              </td>

                              {/* Designation */}
                              <td className="p-3 text-slate-300 font-semibold text-[11px]">
                                {emp.designation || "N/A"}
                              </td>

                              {/* Sex & DOB */}
                              <td className="p-3 text-[11px] text-slate-400">
                                <span className="block">{emp.gender || "M"}</span>
                                <span className="text-[10px] text-slate-500 font-mono">DOB: {emp.dob || "N/A"}</span>
                              </td>

                              {/* Contact Info */}
                              <td className="p-3 text-[11px]">
                                <span className="block font-mono text-slate-300">{emp.mobile || "N/A"}</span>
                                <span className="block text-slate-500 break-all text-[10px]">{emp.email || "N/A"}</span>
                              </td>

                              {/* Office/Shop No */}
                              <td className="p-3 font-mono text-[11.5px] text-slate-400">
                                {emp.officeShopNumber || "N/A"}
                              </td>

                              {/* Department */}
                              <td className="p-3 text-[11px] text-slate-300 font-medium">
                                {emp.department || "Electrical Maintenance"}
                              </td>

                              {/* Shop */}
                              <td className="p-3 text-[11px] text-slate-300 font-medium font-sans">
                                {emp.status === "Unregistered" || !emp.status || !emp.mobile ? (
                                  <span className="text-slate-500 italic">Unregistered</span>
                                ) : (
                                  emp.shop || emp.shopSection || "N/A"
                                )}
                              </td>

                              {/* Role Droplist Assignment */}
                              <td className="p-3 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <select
                                    value={emp.role || "EMPLOYEE"}
                                    onChange={(e) => handleAssignEmployeeRole(emp.id, e.target.value)}
                                    disabled={isRoleDisabled}
                                    title={emp.id === currentUser.id ? "Cannot modify your own active session authority role" : ""}
                                    className="bg-slate-900 text-slate-100 border border-slate-800 rounded py-1 px-1.5 focus:outline-none text-[11px] focus:border-sky-500 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 font-semibold select-none shadow"
                                  >
                                    <option value="EMPLOYEE">EMPLOYEE</option>
                                    <option value="SUPERVISOR">SUPERVISOR</option>
                                    {currentUser.role === 'DEPT_ADMIN' && (
                                      <option value="EXECUTIVE">EXECUTIVE</option>
                                    )}
                                  </select>
                                </div>
                              </td>
                            </tr>
                          );
                        })}

                        {/* Paginated Empty State */}
                        {paginated.length === 0 && (
                           <tr>
                            <td colSpan={10} className="p-11 text-center text-slate-500 text-xs italic">
                              No matching registered employee details found in the database directory.
                            </td>
                          </tr>
                        )}

                        {/* Pagination Bar */}
                        {maxPage > 1 && (
                          <tr className="bg-slate-950/95 text-xs text-slate-450 select-none">
                            <td colSpan={10} className="p-3 border-t border-slate-850">
                              <div className="flex justify-between items-center w-full">
                                <div>
                                  Showing <span className="text-slate-200 font-semibold">{(activePageResolved - 1) * limit + 1}</span> to <span className="text-slate-200 font-semibold">{Math.min(activePageResolved * limit, totalItems)}</span> of <span className="text-slate-200 font-semibold">{totalItems}</span> employees
                                </div>
                                <div className="flex items-center gap-1.5 font-bold">
                                  <button
                                    onClick={() => setEmpPage(prev => Math.max(1, prev - 1))}
                                    disabled={activePageResolved === 1}
                                    className="px-2.5 py-1 bg-slate-900 border border-slate-800 rounded disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-800 transition"
                                  >
                                    Prev
                                  </button>
                                  <span className="text-slate-300 font-mono">Page {activePageResolved} of {maxPage}</span>
                                  <button
                                    onClick={() => setEmpPage(prev => Math.min(maxPage, prev + 1))}
                                    disabled={activePageResolved === maxPage}
                                    className="px-2.5 py-1 bg-slate-900 border border-slate-800 rounded disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-800 transition"
                                  >
                                    Next
                                  </button>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </>
                    );
                  })()}
                </tbody>
              </table>
            </div>

          </div>
        )}

      </div>

      {/* POPUP MODAL: DISPATCH Lead assignment */}
      {showAssignModal && selectedComp && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm p-5 space-y-4">
            <h3 className="font-display font-bold text-sm text-slate-100 flex items-center gap-1">
              <UserCheck className="w-5 h-5 text-sky-505 text-sky-500 animate-bounce" /> {selectedComp.assignedSupervisorId ? "Re-assign Staff/Supervisor" : "Assign Staff or Supervisor"}
            </h3>

            <form onSubmit={handleAssignSupervisor} className="space-y-4 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">{selectedComp.assignedSupervisorId ? "Select New Staff or Supervisor for Re-assignment" : "Select Staff or Supervisor"}</label>
                <select 
                  value={assignSupervisorId}
                  onChange={(e) => setAssignSupervisorId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none"
                >
                  <option value="">-- Choose Staff or Supervisor --</option>
                  {uniqueAssignableUsers.map(u => (
                    <option key={u.id} value={u.id}>{u.name} (ID: {u.id} - {u.role}) [{u.detail}]</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Set Severity Priority</label>
                <select
                  value={assignSeverity}
                  onChange={(e) => setAssignSeverity(e.target.value as ComplaintSeverity)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none font-bold text-sky-400"
                >
                  <option value="Low">Low Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="High">High Priority</option>
                  <option value="Emergency">Emergency Priority</option>
                </select>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Expected Time (Days)</label>
                <input 
                  type="number" 
                  min="1"
                  max="100"
                  value={assignExpectedTime}
                  onChange={(e) => setAssignExpectedTime(parseInt(e.target.value) || 1)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none"
                  required
                />
              </div>

              <div className="flex gap-2">
                <button type="button" onClick={() => setShowAssignModal(false)} className="flex-1 bg-slate-800 rounded py-2 text-white font-mono">Cancel</button>
                <button type="submit" className="flex-1 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded py-2">Confirm Assignment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: REROUTING ROUTE TRANSFER */}
      {showRouteModal && selectedComp && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-slate-900 border border-slate-850 rounded-2xl w-full max-w-sm p-5 space-y-4">
            <h3 className="font-display font-semibold text-sm text-sky-400 flex items-center gap-1">
              <RefreshCw className="w-5 h-5 animate-spin-slow animate-pulse" /> Transfer Routing Matrix Channel
            </h3>

            <form onSubmit={handleRouteComplaint} className="space-y-4 text-xs text-slate-350">
              <div>
                <label className="text-slate-450 block mb-1">Target Maintenance Department</label>
                <select 
                  value={routeTargetDept}
                  onChange={(e) => setRouteTargetDept(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none font-bold"
                >
                  <option value="">-- Select Target --</option>
                  {departments.filter(d => d.name !== currentUser.department).map(d => (
                    <option key={d.id} value={d.name}>{d.name} ({d.code})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-slate-450 block mb-1">Transfer Routing Remarks (Audit Logged)</label>
                <textarea 
                  rows={2}
                  placeholder="e.g. Issue involves electrical line fittings under traction motor shed instead of housekeeping garbage."
                  value={routeRemarks}
                  onChange={(e) => setRouteRemarks(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none resize-none"
                />
              </div>

              <div className="flex gap-2 font-bold">
                <button type="button" onClick={() => setShowRouteModal(false)} className="flex-1 bg-slate-800 rounded py-2 text-white">Cancel</button>
                <button type="submit" className="flex-1 bg-sky-600 hover:bg-sky-700 text-white rounded py-2">Transfer Ticket</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP MODAL: ADMIN DROP COMPLAINT COMMENTS */}
      {showCloseModal && selectedComp && (
        <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-6 text-left">
          <div className="bg-slate-900 border border-slate-850 rounded-2xl w-full max-w-sm p-5 space-y-4">
            <h3 className="font-display font-bold text-sm text-red-400 flex items-center gap-1.5">
              <AlertTriangle className="w-5 h-5 animate-bounce text-red-500" /> Drop Complaint (Administrative Close)
            </h3>
            <p className="text-[11px] text-slate-400">Apply custom closure / drop remarks for false, identical or futile complaints to permanently park this incident.</p>

            <form onSubmit={handleForceClose} className="space-y-4 text-xs text-slate-350 bg-transparent">
              <div>
                <label className="text-slate-400 block mb-1 uppercase font-bold text-[9px]">Mandatory Drop Reasons / Closure Remarks</label>
                <textarea 
                  rows={3}
                  required
                  placeholder="e.g. Cleared duplicate ticket CLW-1002. Inspection showed the location was resolving under secondary team."
                  value={closureRemarks}
                  onChange={(e) => setClosureRemarks(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded p-2 text-white outline-none resize-none focus:border-red-500"
                />
              </div>

              <div className="flex gap-2 font-bold">
                <button type="button" onClick={() => setShowCloseModal(false)} className="flex-1 bg-slate-800 rounded py-2 text-white border border-slate-700">Cancel</button>
                <button type="submit" className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded py-2 border border-red-505/20">Drop Complaint</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PROFILE TAB SECTION */}
      {activePortalTab === 'profile' && (
        <div className="flex-grow p-6 overflow-y-auto flex items-center justify-center bg-slate-900/10">
          <div className="bg-slate-900 border border-slate-850 p-6 rounded-2xl w-full max-w-xl space-y-6 text-slate-200 shadow-xl select-none">
            <div className="flex items-center gap-4 border-b border-slate-800 pb-5">
              <div className="w-14 h-14 rounded-full bg-sky-600 flex items-center justify-center text-xl font-bold border-2 border-sky-450 text-white">
                {currentUser.name ? currentUser.name.charAt(0) : "D"}
              </div>
              <div>
                <h3 className="text-lg font-bold font-display text-white">{currentUser.name || "Department Admin"}</h3>
                <span className="text-[10px] bg-sky-500/20 border border-sky-500/40 text-sky-300 font-bold px-2 py-0.5 rounded tracking-wider uppercase">
                  {currentUser.department} ADMINISTRATIVE HEAD
                </span>
                <p className="text-xs text-slate-400 mt-1">Nodal Contact • Chittaranjan Locomotive Works</p>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">Security Credentials & Department node</h4>
              
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-850">
                  <span className="text-slate-500 block mb-0.5">HRMS ID No.</span>
                  <span className="font-mono font-bold text-white">400299 (Department level)</span>
                </div>
                <div className="bg-slate-950 p-3 rounded-lg border border-slate-850">
                  <span className="text-slate-500 block mb-0.5">Assigned Department</span>
                  <span className="font-mono font-bold text-white text-[11px] uppercase">{currentUser.department}</span>
                </div>
              </div>

              <div className="bg-slate-950 p-4 rounded-lg border border-slate-850 space-y-2">
                <span className="text-slate-500 text-xs block font-bold uppercase tracking-wider pb-1 border-b border-slate-900">Authority specifications</span>
                <ul className="text-xs text-slate-400 space-y-2 list-disc pl-4 font-normal">
                  <li>Add, remove, and verify supervisory personnel inside {currentUser.department}</li>
                  <li>Direct assign, route, and dispatch incoming complaints</li>
                  <li>Transfer mismatched complaints to other central departments</li>
                  <li>Investigate timeline performance logs</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

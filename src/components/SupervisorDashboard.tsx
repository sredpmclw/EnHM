import React, { useState } from "react";
import { User, Complaint, ComplaintStatus } from "../types";
import { 
  Briefcase, 
  MapPin, 
  Sliders, 
  Send, 
  CheckCircle, 
  AlertTriangle, 
  Clock, 
  Play, 
  Flame, 
  Activity 
} from "lucide-react";

interface SupervisorDashboardProps {
  currentUser: User;
  complaints: Complaint[];
  setComplaints: React.Dispatch<React.SetStateAction<Complaint[]>>;
  users?: User[];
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

export default function SupervisorDashboard({
  currentUser,
  complaints,
  setComplaints,
  users = [],
  onAddNotification
}: SupervisorDashboardProps) {
  const [selectedComp, setSelectedComp] = useState<Complaint | null>(null);
  const [activePortalTab, setActivePortalTab] = useState<'dashboard' | 'personal' | 'profile'>('dashboard');
  const [actionRemarks, setActionRemarks] = useState("");
  const [updatingStatus, setUpdatingStatus] = useState<ComplaintStatus>('Resolved');
  const [loading, setLoading] = useState(false);

  // Filter complaints assigned to this supervisor
  const assigned = complaints.filter(c => c.assignedSupervisorId === currentUser.id);

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComp || !actionRemarks) {
      alert("Resolution remarks must be logged for compiling action report");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`/api/complaints/${selectedComp.id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: updatingStatus,
          remarks: actionRemarks,
          updaterName: currentUser.name,
          updaterId: currentUser.id
        })
      });
      const data = await res.json();
      setLoading(false);

      if (res.ok) {
        setComplaints(prev => prev.map(c => c.id === selectedComp.id ? data.complaint : c));
        setSelectedComp(data.complaint);
        setActionRemarks("");
        onAddNotification(
          `✅ Ticket Status Updated: ${selectedComp.id}`,
          `Status changed to ${updatingStatus} by ${currentUser.name}. Complainant notified.`,
          'STATUS_CHANGE'
        );
        alert(`Status safely logged as ${updatingStatus}`);
      }
    } catch (err) {
      setLoading(false);
      alert("Server failure while reporting supervisor resolution details");
    }
  };

  const getPriorityBadge = (sev: string) => {
    switch (sev) {
      case 'Emergency': return 'bg-red-500/15 text-red-500 border border-red-500/30 animate-pulse';
      case 'High': return 'bg-orange-500/15 text-orange-400 border border-orange-500/30';
      case 'Medium': return 'bg-yellow-500/15 text-yellow-500 border border-yellow-500/30';
      default: return 'bg-zinc-500/15 text-zinc-400';
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl text-slate-105">
      
      {/* Title block */}
      <div className="p-4 bg-slate-950 border-b border-slate-800 flex justify-between items-center select-none">
        <div className="flex items-center gap-2">
          <Briefcase className="w-5 h-5 text-amber-500" />
          <div>
            <h2 className="font-display font-semibold text-sm text-slate-100">CLW EnHM Supervisor Yard</h2>
            <p className="text-[10px] text-slate-450">Active Dispatch Officer: {currentUser.name}</p>
          </div>
        </div>
        <div className="flex bg-slate-900 border border-slate-850 p-1 rounded-lg text-xs gap-1">
          <button 
            onClick={() => setActivePortalTab('dashboard')}
            className={`px-3 py-1.5 rounded transition ${activePortalTab === 'dashboard' ? 'bg-amber-600 text-slate-950 font-bold shadow-sm' : 'text-slate-400 hover:text-white'}`}
          >
            Dashboard
          </button>
          <button 
            onClick={() => setActivePortalTab('personal')}
            className={`px-3 py-1.5 rounded transition ${activePortalTab === 'personal' ? 'bg-amber-600 text-slate-950 font-bold shadow-sm' : 'text-slate-400 hover:text-white'}`}
          >
            Personal
          </button>
          <button 
            onClick={() => setActivePortalTab('profile')}
            className={`px-3 py-1.5 rounded transition ${activePortalTab === 'profile' ? 'bg-amber-600 text-slate-950 font-bold shadow-sm' : 'text-slate-400 hover:text-white'}`}
          >
            Profile
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {activePortalTab === 'dashboard' && (
          <>
            {/* Left Side: Assigned List */}
        <div className="w-1/2 border-r border-slate-850 overflow-y-auto p-4 space-y-3.5">
          <div className="flex justify-between items-center text-[10px] select-none text-slate-450 uppercase font-bold tracking-widest">
            <span>My Task Board</span>
            <span>{assigned.length} assigned</span>
          </div>

          <div className="space-y-2.5">
            {assigned.map(comp => (
              <div 
                key={comp.id}
                onClick={() => setSelectedComp(comp)}
                className={`bg-slate-950/60 p-3 rounded-xl border transition cursor-pointer hover:border-slate-750 ${selectedComp?.id === comp.id ? 'border-amber-500 bg-amber-500/5 shadow-md' : 'border-slate-850'}`}
              >
                <div className="flex justify-between items-start font-mono">
                  <span className="text-xs font-bold text-amber-400">{comp.id}</span>
                  <span className={`px-1.5 py-0.2 rounded text-[8px] font-bold ${
                    comp.status === 'Resolved' ? 'bg-green-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                  }`}>{comp.status}</span>
                </div>
                
                <h4 className="font-semibold text-xs text-slate-205 mt-2 line-clamp-1">{comp.title}</h4>
                <p className="text-[10.5px] text-slate-500 leading-normal line-clamp-1 mt-0.5">{comp.description}</p>
                
                <div className="flex justify-between items-center text-[9px] text-slate-450 mt-3 pt-2 border-t border-slate-900/60 font-mono">
                  <span className={`px-1 rounded ${getPriorityBadge(comp.severity)}`}>{comp.severity}</span>
                  <span>{new Date(comp.timestamp).toLocaleDateString()}</span>
                </div>
              </div>
            ))}

            {assigned.length === 0 && (
              <div className="p-10 border border-slate-850 border-dashed rounded-xl text-center text-slate-500 text-xs select-none">
                No active task orders dispatched under your identifier currently.
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Resolution details and feedback reports editor */}
        <div className="w-1/2 p-4 overflow-y-auto space-y-4">
          {selectedComp ? (
            <div className="space-y-4">
              
              {/* Task Details panel */}
              <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl space-y-3">
                <span className="text-[9px] uppercase font-mono tracking-widest text-slate-500 font-bold block">Assigned Incident Details:</span>
                
                <div className="flex justify-between">
                  <h3 className="font-bold text-sm text-slate-100">{selectedComp.title}</h3>
                  <span className={`px-2 py-0.5 rounded text-[8px] font-mono ${getPriorityBadge(selectedComp.severity)}`}>{selectedComp.severity}</span>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed font-normal bg-slate-900/30 p-2.5 rounded border border-slate-900">{selectedComp.description}</p>
                
                {/* Shows secure geo image */}
                {selectedComp.photoUrl && (
                  <div className="rounded-lg overflow-hidden h-32 bg-slate-900 relative border border-slate-850 shadow-sm font-sans">
                    <img src={selectedComp.photoUrl} alt="Jurisdiction Capture" className="w-full h-full object-cover" />
                    <span className="absolute bottom-1 right-2 bg-slate-950/80 p-0.5 text-[6px] font-mono text-emerald-400 rounded">GPS: {selectedComp.latitude.toFixed(4)}, {selectedComp.longitude.toFixed(4)}</span>
                  </div>
                )}

                {/* Complainant Identity section (Displaying Captured Employee Selfie) */}
                {(() => {
                  const complainantUser = users.find(u => u.id === selectedComp.complainantId);
                  return (
                    <div className="bg-slate-900/60 border border-slate-800 p-2.5 rounded-lg flex items-center gap-3 font-sans">
                      {complainantUser?.profilePhotoUrl ? (
                        <img 
                          src={complainantUser.profilePhotoUrl} 
                          className="w-10 h-10 rounded-full object-cover border border-amber-500 shadow-sm shrink-0" 
                          alt="Complainant Portrait Selfie" 
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-xs text-amber-500 shrink-0">
                          {selectedComp.complainantName.charAt(0)}
                        </div>
                      )}
                      <div>
                        <h5 className="text-[11px] font-bold text-slate-200 leading-tight flex items-center gap-1.5">
                          <span>{selectedComp.complainantName}</span>
                          <span className="text-[8px] bg-slate-800 text-slate-400 px-1 py-0.2 rounded font-mono font-normal">COMPLAINANT</span>
                        </h5>
                        <p className="text-[9px] text-slate-450 mt-1 font-mono">ID: {selectedComp.complainantId} | Ph: {selectedComp.complainantMobile}</p>
                      </div>
                    </div>
                  );
                })()}

                <div className="text-[10px] text-slate-500 flex justify-between">
                  <span>Location block: <strong>{selectedComp.locationName}</strong></span>
                  <span>Lodge: {new Date(selectedComp.timestamp).toLocaleTimeString()}</span>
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

              {/* Status Update Form */}
              {selectedComp.status !== 'Resolved' && selectedComp.status !== 'Closed by Admin' ? (
                <div className="bg-slate-950/80 p-4 border border-slate-850 rounded-xl space-y-3">
                  <span className="font-bold text-xs uppercase text-slate-300 flex items-center gap-1">
                    <Sliders className="w-4 h-4 text-sky-400" /> Dispatch Action log
                  </span>

                  <form onSubmit={handleUpdateStatus} className="space-y-4 text-xs">
                    <div>
                      <label className="block text-slate-450 mb-1">Update Operational Status</label>
                      <select 
                        value={updatingStatus}
                        onChange={(e) => setUpdatingStatus(e.target.value as ComplaintStatus)}
                        className="w-full bg-slate-900 border border-slate-850 rounded p-2 text-white outline-none font-bold"
                      >
                        <option value="Under Review">Under Review (Inspect Area)</option>
                        <option value="Action Taken">Action Taken (Ground Work Active)</option>
                        <option value="Resolved">Resolved (Complete Work)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-450 mb-1">Detailed Action Remarks (Logged for Complainant review)</label>
                      <textarea 
                        rows={3}
                        placeholder="Explain steps taken, materials replaced, personnel dispatched, or work status completed..."
                        value={actionRemarks}
                        onChange={(e) => setActionRemarks(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-850 rounded p-2 text-white outline-none resize-none leading-normal"
                      />
                    </div>

                    <button 
                      type="submit" 
                      disabled={loading}
                      className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold p-2 rounded-lg text-xs flex justify-center items-center gap-1.5"
                    >
                      {loading ? "Filing Incident report..." : "Submit Action Taken Statement"}
                    </button>
                  </form>
                </div>
              ) : (
                <div className="bg-emerald-950/30 border border-emerald-500/20 p-4 rounded-xl text-center text-xs space-y-2 text-emerald-400">
                  <CheckCircle className="w-8 h-8 mx-auto animate-pulse text-emerald-500" />
                  <p className="font-bold">Ticket is awaiting Resolution Confirmation</p>
                  <p className="text-[11px] text-slate-400"> Complainant has been notified to check and finalise closure. If complainant refuses, ticket status will trigger re-open check alert.</p>
                </div>
              )}

            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-slate-500 text-xs border border-slate-850 border-dashed rounded-xl select-none">
              Select an incident task card on left column to file operational logs.
            </div>
          )}
        </div>

          </>
        )}

        {/* PERSONAL SUPERVISOR VIEW */}
        {activePortalTab === 'personal' && (
          <div className="flex-grow p-6 overflow-y-auto bg-slate-900/10 space-y-4 text-slate-100">
            <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl">
              <h3 className="text-sm font-bold uppercase tracking-wider text-amber-500">SSE Yard Teammates</h3>
              <p className="text-[11px] text-slate-400 mt-1">Authorized Chittaranjan Locomotive Works Field Supervisors in your team pool.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {users.filter(u => u.role === 'SUPERVISOR').map(u => (
                <div key={u.id} className="bg-slate-950 p-4 rounded-xl border border-slate-850 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-slate-800 text-slate-200 font-bold flex items-center justify-center border border-slate-700 select-none">
                    {u.name.charAt(0)}
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-slate-100">{u.name}</h4>
                    <span className="text-[9px] bg-red-650/20 text-red-400 font-bold px-1.5 py-0.2 rounded border border-red-500/20">SSE WORKSHOP</span>
                    <p className="text-[10px] text-slate-400 mt-1 font-mono">Mobile: {u.mobile}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PROFILE SUPERVISOR VIEW */}
        {activePortalTab === 'profile' && (
          <div className="flex-grow p-6 overflow-y-auto flex items-center justify-center bg-slate-900/10 text-slate-200">
            <div className="bg-slate-900 border border-slate-850 p-6 rounded-2xl w-full max-w-xl space-y-6 text-slate-200 shadow-xl select-none">
              <div className="flex items-center gap-4 border-b border-slate-800 pb-5">
                <div className="w-14 h-14 rounded-full bg-amber-600 flex items-center justify-center text-xl font-bold border-2 border-amber-450 text-slate-950 shadow-lg">
                  {currentUser.name ? currentUser.name.charAt(0) : "S"}
                </div>
                <div>
                  <h3 className="text-lg font-bold font-display text-white">{currentUser.name || "Senior Section Engineer"}</h3>
                  <span className="text-[10px] bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold px-2 py-0.5 rounded tracking-wider uppercase">
                    FIELD SUPERVISOR (SSE)
                  </span>
                  <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">Chittaranjan Locomotive Works, Indian Railways</p>
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-bold text-xs uppercase tracking-wider text-slate-400">Security Credentials & Section Node</h4>
                
                <div className="grid grid-cols-2 gap-4 text-xs font-medium">
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-850">
                    <span className="text-slate-500 block mb-0.5">HRMS ID No.</span>
                    <span className="font-mono font-bold text-white">551188 (Section SSE)</span>
                  </div>
                  <div className="bg-slate-950 p-3 rounded-lg border border-slate-850">
                    <span className="text-slate-500 block mb-0.5">Assigned Section</span>
                    <span className="font-mono font-bold text-white text-[11px] uppercase">SSE WORKSHOP DEPLOY</span>
                  </div>
                </div>

                <div className="bg-slate-950 p-4 rounded-lg border border-slate-850 space-y-2">
                  <span className="text-slate-500 text-xs block font-bold uppercase tracking-wider pb-1 border-b border-slate-900">Authority specifications</span>
                  <ul className="text-xs text-slate-400 space-y-2 list-disc pl-4 font-normal">
                    <li>Analyze geo-tagged photos and site descriptions for active tickets</li>
                    <li>Update ground operations status logged specifically for Complainant review</li>
                    <li>Verify geofencing boundary parameters at ground zero</li>
                    <li>Direct access to team contact sheets</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

    </div>
  );
}

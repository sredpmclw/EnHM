export type UserRole = 'SUPER_ADMIN' | 'DEPT_ADMIN' | 'EXECUTIVE' | 'SUPERVISOR' | 'EMPLOYEE';

export type ComplaintStatus = 'Submitted' | 'Assigned' | 'Under Review' | 'Action Taken' | 'Resolved' | 'Closed by Admin';

export type ComplaintSeverity = 'Low' | 'Medium' | 'High' | 'Emergency';

export type MaintenanceCategory = 'Environment & Housekeeping' | 'Electrical Maintenance' | 'Civil Maintenance' | 'Medical Maintenance' | 'RPF SECURITY';

export interface User {
  id: string; // control number
  name: string;
  designation: string;
  role: UserRole;
  department: string; // initially blank for employees, filled for Admins/Supervisors or upon Edit Profile
  email: string;
  mobile: string; // WhatsApp number, 10 digits
  reportingSupervisor?: string;
  status: 'Pending Verification' | 'Active' | 'Blocked';
  profilePhotoUrl?: string; // captured employee selfie image base64
  createdAt: string;
  hrmsId?: string;
  gender?: string;
  dob?: string;
  officerType?: string;
  officeShopNumber?: string;
  shopSection?: string;
  shop?: string;
}

export interface OTPVerification {
  email: string;
  otp: string;
  expiresAt: string;
  type: 'REGISTRATION' | 'FORGOT_PASSWORD';
}

export interface Department {
  id: string; // e.g., 'ENHM', 'ELECTRICAL', 'CIVIL', 'MEDICAL', 'SECURITY'
  name: string; // Environment & Housekeeping, Electrical Maintenance, etc.
  code: string;
  headName: string;
  contactMobile: string;
  totalJurisdictions: number;
  enabled?: boolean;
}

export interface Supervisor {
  id: string;
  name: string;
  department: string; // associated maintenance category ID
  mobile: string;
  jurisdictionZone: string; // e.g. "Shop 19 Depot", "Shop 20", "Area-3 Corridor"
  status: 'Active' | 'Inactive';
}

export interface ComplaintRoutingHistory {
  id: string;
  complaintId: string;
  fromDepartment: string;
  toDepartment: string;
  assignedSupervisor?: string;
  routedBy: string; // name / id of admin
  remarks: string;
  timestamp: string;
}

export interface ComplaintClosureComment {
  complaintId: string;
  closedBy: string; // admin/user name
  remarks: string;
  timestamp: string;
  resolvedConfirmedByUser?: boolean;
}

export interface Complaint {
  id: string; // e.g. CLW-CMP-1001
  title: string;
  description: string;
  category: MaintenanceCategory;
  subcategory: string; // e.g. Garbage, Scrap, Wiring, Fittings, Theft, Fire, etc.
  latitude: number;
  longitude: number;
  locationName: string; // reverse geocoded neighborhood/shop floor
  timestamp: string;
  severity: ComplaintSeverity;
  status: ComplaintStatus;
  complainantId: string;
  complainantName: string;
  complainantMobile: string;
  photoUrl: string; // geo-tagged photograph base64 or placeholder url
  assignedSupervisorId?: string;
  assignedSupervisorName?: string;
  slaDays: number;
  slaDeadline: string;
  routingHistory: ComplaintRoutingHistory[];
  closureComment?: ComplaintClosureComment;
  userResolutionConfirmed?: boolean | 'Pending'; // Complainant's confirm
}

export interface AppNotification {
  id: string;
  userId: string; // target user
  title: string;
  message: string;
  type: 'INFO' | 'ALERT' | 'ESCALATION' | 'STATUS_CHANGE' | 'OTP';
  read: boolean;
  timestamp: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  action: string;
  details: string;
  ipAddress: string;
  timestamp: string;
}

// Haversine geometry check helper
export function getHaversineDistanceInKM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c; // Distance in km
  return d;
}

export const CLW_CENTRAL_COORDINATES = {
  latitude: 23.8567,
  longitude: 86.9039,
  radiusKM: 15,
};

// Standard Shop Boundaries/Zones within CLW Chittaranjan
export const CLW_ZONES = [
  { name: "Loco Assembly Shop (Shop 19)", lat: 23.8580, lng: 86.9045, radius: 0.3 },
  { name: "Heavy Machine Shop (Shop 20)", lat: 23.8552, lng: 86.9021, radius: 0.4 },
  { name: "Wheel Shop (Shop 09)", lat: 23.8595, lng: 86.9070, radius: 0.25 },
  { name: "Traction Motor Shop (Shop 26)", lat: 23.8530, lng: 86.8998, radius: 0.35 },
  { name: "CLW Main Hospital (Kasturba)", lat: 23.8490, lng: 86.9120, radius: 0.5 },
  { name: "CLW Administrative Office", lat: 23.8515, lng: 86.9065, radius: 0.4 },
  { name: "RPF Barracks & Central Yard", lat: 23.8610, lng: 86.8985, radius: 0.5 },
];

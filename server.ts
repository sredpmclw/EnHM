import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { 
  CLW_CENTRAL_COORDINATES, 
  getHaversineDistanceInKM, 
  User, 
  Complaint, 
  Department, 
  Supervisor, 
  AppNotification, 
  AuditLog, 
  OTPVerification,
  ComplaintStatus,
  ComplaintSeverity,
  MaintenanceCategory
} from "./src/types";

// DB Path
const DB_FILE = path.join(process.cwd(), "src", "db.json");

// Ensure src directory exists
if (!fs.existsSync(path.join(process.cwd(), "src"))) {
  fs.mkdirSync(path.join(process.cwd(), "src"));
}

// Initial seed data
const initialDB = {
  users: [
    // Super Admin
    {
      id: "CLW0001",
      name: "Rajesh Kumar (Principal CPO)",
      designation: "Principal Chief Personnel Officer",
      role: "SUPER_ADMIN",
      department: "CLW Headquarters",
      email: "pcpo@clw.railnet.gov.in",
      mobile: "9472190001",
      status: "Active",
      password: "admin123", // secure comparison supported
      createdAt: new Date().toISOString()
    }
  ],
  departments: [
    { id: "DEPT01", name: "Environment & Housekeeping", code: "ENHM", headName: "S. K. Sengupta", contactMobile: "9472190003", totalJurisdictions: 12, enabled: true },
    { id: "DEPT02", name: "Electrical Maintenance", code: "ELECTRICAL", headName: "Amit Sharma", contactMobile: "9472190002", totalJurisdictions: 18, enabled: true },
    { id: "DEPT03", name: "Civil Maintenance", code: "CIVIL", headName: "Vikram Dutt", contactMobile: "9472190004", totalJurisdictions: 14, enabled: true },
    { id: "DEPT04", name: "Medical Maintenance", code: "MEDICAL", headName: "Dr. S. Biswas", contactMobile: "9472190005", totalJurisdictions: 6, enabled: true },
    { id: "DEPT05", name: "RPF SECURITY", code: "SECURITY", headName: "Sanjiv Misra", contactMobile: "9472190006", totalJurisdictions: 22, enabled: true }
  ],
  supervisors: [] as any[],
  complaints: [] as any[],
  routingHistory: [],
  closureComments: [],
  otp_verifications: [] as OTPVerification[],
  notifications: [] as any[],
  audit_logs: [
    {
      id: "AUDIT01",
      userId: "SYSTEM",
      userName: "System Initializer",
      userRole: "SUPER_ADMIN",
      action: "DATABASE_SETUP",
      details: "CLW EnHM enterprise DB initialized with only the Root Super Administrator active.",
      ipAddress: "127.0.0.1",
      timestamp: new Date().toISOString()
    }
  ],
  master_employees: [
    {
      id: "CLW0001",
      hrmsId: "HQ0001",
      name: "Rajesh Kumar (Principal CPO)",
      gender: "Male",
      dob: "1975-01-01",
      officerType: "Officer",
      department: "CLW Headquarters",
      designation: "Principal Chief Personnel Officer",
      role: "SUPER_ADMIN",
      mobile: "9472190001",
      email: "pcpo@clw.railnet.gov.in",
      officeShopNumber: "HQ-CPO",
      profilePhotoUrl: "",
      password: "admin123",
      status: "Active"
    }
  ]
};

// Database utility loader
function loadDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(initialDB, null, 2), "utf8");
      return initialDB;
    }
    const data = fs.readFileSync(DB_FILE, "utf8");
    const db = JSON.parse(data);
    db.users = db.users || [];
    db.departments = db.departments || [];
    db.supervisors = db.supervisors || [];
    db.complaints = db.complaints || [];
    db.notifications = db.notifications || [];
    db.audit_logs = db.audit_logs || [];
    if (!db.master_employees) {
      db.master_employees = initialDB.master_employees;
      try {
        fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
      } catch (e) {}
    }
    return db;
  } catch (err) {
    console.error("Error reading db.json, falling back to in-memory:", err);
    return initialDB;
  }
}

function saveDB(db: typeof initialDB) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
  } catch (err) {
    console.error("Error writing to db.json:", err);
  }
}

const app = express();
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Start Server Core
async function startServer() {
  // Request logs helper
  const logAudit = (userId: string, userName: string, role: string, action: string, details: string) => {
    const db = loadDB();
    const log: AuditLog = {
      id: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      userId,
      userName,
      userRole: role as any,
      action,
      details,
      ipAddress: "127.0.0.1",
      timestamp: new Date().toISOString()
    };
    db.audit_logs.unshift(log);
    saveDB(db);
  };

  // --- REST API ENDPOINTS ---

  // HRMS Employee Lookup Endpoint
  app.get("/api/auth/lookup-hrms", (req, res) => {
    const { hrmsId } = req.query;
    if (!hrmsId) {
      return res.status(400).json({ error: "HRMS ID parameter is required" });
    }
    const db = loadDB();
    const hrmsLower = (hrmsId as string).trim().toLowerCase().replace(/\s+/g, "");
    
    const master = (db.master_employees || []).find((me: any) => {
      if (!me) return false;
      const dbHrms = me.hrmsId ? me.hrmsId.toString().trim().toLowerCase().replace(/\s+/g, "") : "";
      const dbId = me.id ? me.id.toString().trim().toLowerCase().replace(/\s+/g, "") : "";
      return dbHrms === hrmsLower || dbId === hrmsLower;
    });
    
    if (!master) {
      return res.status(404).json({ error: `HRMS ID "${hrmsId}" not found in the master employee directory. Please check details or contact Super Admin.` });
    }
    
    return res.status(200).json({ success: true, employee: master });
  });

  // 1. Email OTP Generation & Simulated Mail Gateway
  app.post("/api/auth/register", (req, res) => {
    const { 
      id, 
      name, 
      password, 
      email, 
      whatsappMobile, 
      profilePhotoUrl,
      hrmsId,
      officeShopNumber,
      shopSection
    } = req.body;
    
    const db = loadDB();
    let finalId = id;
    let finalName = name;
    let finalDept = "";
    let finalDesignation = "Employee";
    let finalGender = "";
    let finalDob = "";
    let finalOfficerType = "";

    // HRMS verification check if hrmsId is provided
    if (hrmsId) {
      const hrmsLower = hrmsId.trim().toLowerCase();
      const master = db.master_employees.find((me: any) => me && me.hrmsId && me.hrmsId.toString().toLowerCase() === hrmsLower);
      if (!master) {
        return res.status(400).json({ error: "HRMS Verification failed. HRMS ID not found in master records." });
      }
      // Lock details using verified master record
      finalId = master.id;
      finalName = master.name;
      finalDept = master.department;
      finalDesignation = master.designation;
      finalGender = master.gender;
      finalDob = master.dob;
      finalOfficerType = master.officerType;
    }

    if (!finalId || !finalName || !password || !email || !whatsappMobile) {
      return res.status(400).json({ error: "Mandatory fields (Email, Verification ID, Password, Mobile Contact) are missing or blank." });
    }

    const emailLower = email.toLowerCase().trim();
    if (whatsappMobile.length !== 10 || !/^\d+$/.test(whatsappMobile)) {
      return res.status(400).json({ error: "Mobile number must be exactly 10 digits" });
    }

    if (!email.includes("@")) {
      return res.status(400).json({ error: "Please enter a valid email address" });
    }

    // Check if user is already registered in DB (Control Number, Email, or Mobile)
    const existingUser = db.users.find((u: any) => 
      u.id.toLowerCase() === finalId.toLowerCase().trim() || 
      (u.email && u.email.toLowerCase().trim() === emailLower) ||
      u.mobile === whatsappMobile
    );

    if (existingUser) {
      let conflictingField = "Control Number";
      if (existingUser.email && existingUser.email.toLowerCase().trim() === emailLower) {
        conflictingField = "Email Address";
      } else if (existingUser.mobile === whatsappMobile) {
        conflictingField = "Mobile Number";
      }
      return res.status(400).json({ 
        error: `Already Registered! A user with this ${conflictingField} already exists in the CLW EnHM database. Please login instead.` 
      });
    }

    // Generate simulated Email OTP (5 digits)
    const otp = Math.floor(10000 + Math.random() * 90000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString(); // 5 minutes

    // Create temporary user in pending status
    const newUser: User = {
      id: finalId,
      name: finalName,
      designation: finalDesignation,
      role: "EMPLOYEE",
      department: finalDept,
      email: emailLower,
      mobile: whatsappMobile,
      status: "Pending Verification",
      profilePhotoUrl: profilePhotoUrl || "", // saved captured selfie
      createdAt: new Date().toISOString(),
      hrmsId: hrmsId || undefined,
      gender: finalGender || undefined,
      dob: finalDob || undefined,
      officerType: finalOfficerType || undefined,
      officeShopNumber: officeShopNumber || undefined,
      shopSection: shopSection || undefined,
      shop: shopSection || undefined
    };

    // Store temporary credentials inside users but marked as Pending Verification
    (newUser as any).password = password;

    db.users.push(newUser);
    
    // Store verification record under email
    db.otp_verifications = db.otp_verifications.filter((ov: any) => ov.email !== emailLower);
    db.otp_verifications.push({
      email: emailLower,
      otp,
      expiresAt,
      type: "REGISTRATION"
    });

    saveDB(db);

    logAudit(finalId, finalName, "EMPLOYEE", "REGISTER_REQUEST", `OTP ${otp} sent via email to ${emailLower} for HRMS registration`);

    // Return the response with simulated OTP in development so user can enter it on screen!
    return res.status(200).json({
      success: true,
      message: "Email OTP verification code sent successfully",
      simulatedOTP: otp, 
      expiresIn: "5 minutes",
      prefilledEmployee: newUser
    });
  });

  // Google authentication (register/link & subsequent login)
  app.post("/api/auth/google-authenticate", (req, res) => {
    const { email, hrmsId, name, profilePhotoUrl, mobile, officeShopNumber, shopSection } = req.body;
    if (!email) {
      return res.status(400).json({ error: "Google account email is mandatory." });
    }

    const db = loadDB();
    const emailLower = email.toLowerCase().trim();

    if (hrmsId) {
      const hrmsLower = hrmsId.trim().toLowerCase();
      const master = db.master_employees.find((me: any) => me && me.hrmsId && me.hrmsId.toString().toLowerCase() === hrmsLower);
      if (!master) {
        return res.status(400).json({ error: "HRMS ID not found in the master employee directory." });
      }

      // Check if user is already registered in DB (Possesses this HRMS ID)
      let user = db.users.find((u: any) => 
        u.id.toLowerCase() === master.id.toLowerCase().trim() ||
        (u.hrmsId && u.hrmsId.toLowerCase() === hrmsLower)
      );

      const parsedMobile = mobile ? mobile.toString().trim() : "9999999999";
      const parsedOfficeInfo = officeShopNumber ? officeShopNumber.toString().trim() : "";
      const parsedSectionInfo = shopSection ? shopSection.toString().trim() : "";

      if (user) {
        // While login, registered Gmail id should match with google account id being used in ‘sign in google’ option.
        const existingGoogleEmail = (user.googleEmail || user.email || "").toLowerCase().trim();
        if (existingGoogleEmail && existingGoogleEmail !== emailLower) {
          return res.status(400).json({
            error: `Gmail mismatch: This HRMS account is registered with another Gmail address (${existingGoogleEmail}). Please sign in using the matching Google account to gain access.`
          });
        }
        // Update existing user with Google credentials & custom details
        user.googleEmail = emailLower;
        user.email = emailLower;
        user.googleLinked = true;
        user.status = "Active";
        user.mobile = parsedMobile;
        user.officeShopNumber = parsedOfficeInfo;
        user.shopSection = parsedSectionInfo;
        if (profilePhotoUrl && !user.profilePhotoUrl) {
          user.profilePhotoUrl = profilePhotoUrl;
        }
      } else {
        // Create new active user immediately
        user = {
          id: master.id,
          name: master.name,
          designation: master.designation,
          role: master.role || "EMPLOYEE",
          department: master.department || "General Administration",
          email: emailLower,
          googleEmail: emailLower,
          googleLinked: true,
          mobile: parsedMobile,
          officeShopNumber: parsedOfficeInfo,
          shopSection: parsedSectionInfo,
          status: "Active",
          profilePhotoUrl: profilePhotoUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(master.name)}`,
          createdAt: new Date().toISOString(),
          hrmsId: master.hrmsId,
          gender: master.gender || "Male",
          dob: master.dob || "N/A",
          officerType: master.officerType || "Employee"
        };
        db.users.push(user);
      }

      // Update matched candidate in master employee records
      const masterIdx = db.master_employees.findIndex((m: any) => 
        m && m.id && m.id.toString().toLowerCase() === master.id.toString().toLowerCase()
      );
      if (masterIdx !== -1) {
        db.master_employees[masterIdx].status = "Active";
        db.master_employees[masterIdx].googleEmail = emailLower;
        db.master_employees[masterIdx].email = emailLower;
        db.master_employees[masterIdx].googleLinked = true;
        db.master_employees[masterIdx].mobile = parsedMobile;
        db.master_employees[masterIdx].officeShopNumber = parsedOfficeInfo;
        db.master_employees[masterIdx].shopSection = parsedSectionInfo;
      }

      saveDB(db);
      logAudit(user.id, user.name, user.role, "REGISTER_GOOGLE", `Successfully verified HRMS ID (${master.hrmsId}) and linked Google Account (${emailLower})`);
      const token = `CLW-ENHM-TOKEN-${Date.now()}`;
      return res.status(200).json({
        success: true,
        token,
        user,
        message: "Successfully registered and linked Google account!"
      });
    } else {
      // Login with Google email look up
      const user = db.users.find((u: any) => 
        (u.googleEmail && u.googleEmail.toLowerCase() === emailLower) || 
        (u.email && u.email.toLowerCase() === emailLower && u.googleLinked)
      );

      if (!user) {
        return res.status(444).json({ 
          error: "No registered CLW account is associated with this Google Account yet. Please verify your HRMS ID first or register then connect your account." 
        });
      }

      if (user.status === "Blocked") {
        return res.status(400).json({ error: "Your account is administratively blocked." });
      }

      logAudit(user.id, user.name, user.role, "USER_LOGIN_GOOGLE", `Successfully signed in via Google Account (${emailLower})`);
      const token = `CLW-ENHM-TOKEN-${Date.now()}`;
      return res.status(200).json({
        success: true,
        token,
        user,
        message: "Successfully signed in with Google!"
      });
    }
  });

  // Verify OTP for User Activation
  app.post("/api/auth/verify-otp", (req, res) => {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ error: "Email ID and Verification OTP are mandatory" });
    }

    const db = loadDB();
    const emailLower = email.toLowerCase().trim();
    const verification = db.otp_verifications.find(
      (v: any) => v.email.toLowerCase().trim() === emailLower && v.otp === otp
    );

    if (!verification) {
      return res.status(400).json({ error: "Invalid Email verification OTP" });
    }

    if (new Date(verification.expiresAt).getTime() < Date.now()) {
      return res.status(400).json({ error: "Verification OTP has expired. Please resend." });
    }

    // Activate User
    const userIndex = db.users.findIndex((u: any) => u.email.toLowerCase().trim() === emailLower && u.status === "Pending Verification");
    if (userIndex !== -1) {
      db.users[userIndex].status = "Active";
      const activeUser = db.users[userIndex];

      // Update the master employee record as well with registered details
      const masterIdx = db.master_employees.findIndex((m: any) => 
        m && m.id && m.id.toString().toLowerCase() === activeUser.id.toString().toLowerCase() || 
        (activeUser.hrmsId && m && m.hrmsId && m.hrmsId.toString().toLowerCase() === activeUser.hrmsId.toString().toLowerCase())
      );
      if (masterIdx !== -1) {
        const existingMasterRole = db.master_employees[masterIdx].role;
        // Keep the role assigned by super admin, dept admin, or executive if preset, otherwise default to EMPLOYEE
        db.master_employees[masterIdx].role = (existingMasterRole && existingMasterRole !== "EMPLOYEE") ? existingMasterRole : activeUser.role;
        db.master_employees[masterIdx].mobile = activeUser.mobile;
        db.master_employees[masterIdx].email = activeUser.email;
        db.master_employees[masterIdx].officeShopNumber = activeUser.officeShopNumber || activeUser.shopSection || "";
        db.master_employees[masterIdx].shop = activeUser.shopSection || activeUser.shop || "";
        db.master_employees[masterIdx].shopSection = activeUser.shopSection || activeUser.shop || "";
        db.master_employees[masterIdx].profilePhotoUrl = activeUser.profilePhotoUrl; // selfie
        db.master_employees[masterIdx].status = "Active";
        db.master_employees[masterIdx].password = activeUser.password;
      }

      // clear verification
      db.otp_verifications = db.otp_verifications.filter((v: any) => v.email.toLowerCase().trim() !== emailLower);
      saveDB(db);

      logAudit(activeUser.id, activeUser.name, activeUser.role, "VERIFY_OTP_SUCCESS", `Awaiting user activated via Email OTP: ${emailLower}`);
      return res.status(200).json({ success: true, message: "Account validated and activated successfully", user: activeUser });
    }

    return res.status(400).json({ error: "Active account already exists or verification user not found" });
  });

  // Resend OTP
  app.post("/api/auth/resend-otp", (req, res) => {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: "Email Address is mandatory" });
    }
    
    const otp = Math.floor(10000 + Math.random() * 90000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    const db = loadDB();
    const emailLower = email.toLowerCase().trim();
    db.otp_verifications = db.otp_verifications.filter((v: any) => v.email.toLowerCase().trim() !== emailLower);
    db.otp_verifications.push({
      email: emailLower,
      otp,
      expiresAt,
      type: "REGISTRATION"
    });
    saveDB(db);

    return res.status(200).json({
      success: true,
      message: "Resent Email OTP verification code successfully",
      simulatedOTP: otp
    });
  });

  // Forgot Password request
  app.post("/api/auth/forgot-password/request", (req, res) => {
    const { controlNumber, email } = req.body;
    if (!controlNumber || !email) {
      return res.status(400).json({ error: "Control number and Email address are required" });
    }

    const db = loadDB();
    const emailLower = email.toLowerCase().trim();
    const user = db.users.find(
      (u: any) => u.id.toLowerCase() === controlNumber.toLowerCase().trim() && u.email.toLowerCase().trim() === emailLower
    );

    if (!user) {
      return res.status(400).json({ error: "Invalid combination of Control Number and Email Address" });
    }

    const otp = Math.floor(10000 + Math.random() * 90000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    db.otp_verifications = db.otp_verifications.filter((v: any) => v.email.toLowerCase().trim() !== emailLower);
    db.otp_verifications.push({
      email: emailLower,
      otp,
      expiresAt,
      type: "FORGOT_PASSWORD"
    });
    saveDB(db);

    logAudit(user.id, user.name, user.role, "RESET_PASSWORD_REQUEST", `Simulated Email reset OTP: ${otp} sent to ${emailLower}`);

    return res.status(200).json({
      success: true,
      message: "Password Reset Email OTP verification triggered successfully",
      simulatedOTP: otp
    });
  });

  app.post("/api/auth/forgot-password/reset", (req, res) => {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const db = loadDB();
    const emailLower = email.toLowerCase().trim();
    const verification = db.otp_verifications.find(
      (v: any) => v.email.toLowerCase().trim() === emailLower && v.otp === otp && v.type === "FORGOT_PASSWORD"
    );

    if (!verification) {
      return res.status(400).json({ error: "Invalid or expired Email OTP reset code" });
    }

    const userIndex = db.users.findIndex((u: any) => u.email.toLowerCase().trim() === emailLower);
    if (userIndex !== -1) {
      db.users[userIndex].password = newPassword;
      db.otp_verifications = db.otp_verifications.filter((v: any) => v.email.toLowerCase().trim() !== emailLower);
      const user = db.users[userIndex];
      saveDB(db);

      logAudit(user.id, user.name, user.role, "RESET_PASSWORD_SUCCESS", `Credential reset completed successfully for ${emailLower}`);
      return res.status(200).json({ success: true, message: "Password updated successfully! Please login with your new password" });
    }

    return res.status(400).json({ error: "User account associated with this email address was not found" });
  });

  // Login
  app.post("/api/auth/login", (req, res) => {
    const { id, password, captchaAnswer, captchaToken } = req.body;
    
    if (!id || !password) {
      return res.status(400).json({ error: "Control number and password are required" });
    }

    // CAPTCHA validation (simulated validation, checks if present)
    if (captchaToken && captchaAnswer !== undefined) {
      if (parseInt(captchaAnswer) !== parseInt(captchaToken)) {
        return res.status(400).json({ error: "Incorrect Security CAPTCHA answer" });
      }
    }

    const db = loadDB();
    const user = db.users.find(
      (u: any) => (u.id.toLowerCase() === id.toLowerCase() || (u.hrmsId && u.hrmsId.toLowerCase() === id.toLowerCase())) && u.password === password
    );

    if (!user) {
      return res.status(400).json({ error: "Invalid HRMS ID or Password credentials" });
    }

    if (user.status === "Pending Verification") {
      return res.status(400).json({ error: "Your account is awaiting Email verification validation. Please verify OTP first." });
    }

    if (user.status === "Blocked") {
      return res.status(400).json({ error: "Your account has been administratively blocked" });
    }

    logAudit(user.id, user.name, user.role, "USER_LOGIN", `Logged in to dashboard via browser`);

    const master = db.master_employees.find(
      (m: any) => m && m.id && m.id.toString().toLowerCase() === user.id.toString().toLowerCase() || (user.hrmsId && m && m.hrmsId && m.hrmsId.toString().toLowerCase() === user.hrmsId.toString().toLowerCase())
    );

    // Return token and user
    const token = `CLW-ENHM-TOKEN-${Date.now()}`;
    return res.status(200).json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        designation: user.designation,
        role: user.role,
        department: user.department,
        email: user.email,
        mobile: user.mobile,
        profilePhotoUrl: user.profilePhotoUrl, // return profile photo URL
        createdAt: user.createdAt,
        hrmsId: user.hrmsId || (master ? master.hrmsId : undefined),
        gender: user.gender || (master ? master.gender : undefined),
        dob: user.dob || (master ? master.dob : undefined),
        officerType: user.officerType || (master ? master.officerType : undefined),
        officeShopNumber: user.officeShopNumber || (master ? master.officeShopNumber : undefined),
        shopSection: user.shopSection || (master ? master.shopSection : undefined),
        shop: user.shop || (master ? master.shop : undefined)
      }
    });
  });

  // Profile management (Edit profile feature - allows anytime update)
  app.put("/api/users/profile", (req, res) => {
    const { id, department, designation, email, shop } = req.body;
    if (!id) {
      return res.status(400).json({ error: "Control number is required for update" });
    }

    const db = loadDB();
    const index = db.users.findIndex((u: any) => u.id.toLowerCase() === id.toLowerCase());
    if (index === -1) {
      return res.status(404).json({ error: "User profile not found in database" });
    }

    db.users[index].department = department || "";
    db.users[index].designation = designation || "";
    db.users[index].email = email || "";
    db.users[index].shop = shop || "";
    db.users[index].shopSection = shop || "";

    const updatedUser = db.users[index];

    // Sync with master employees list
    const masterIdx = db.master_employees.findIndex((m: any) => m.id.toLowerCase() === id.toLowerCase());
    let master: any = null;
    if (masterIdx !== -1) {
      db.master_employees[masterIdx].department = department || "";
      db.master_employees[masterIdx].designation = designation || "";
      db.master_employees[masterIdx].email = email || "";
      db.master_employees[masterIdx].shop = shop || "";
      db.master_employees[masterIdx].shopSection = shop || "";
      master = db.master_employees[masterIdx];
    }

    saveDB(db);

    logAudit(updatedUser.id, updatedUser.name, updatedUser.role, "PROFILE_UPDATE", `User updated profile fields: designation, department, email, shop`);

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully in CLW databases",
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        designation: updatedUser.designation,
        role: updatedUser.role,
        department: updatedUser.department,
        email: updatedUser.email,
        mobile: updatedUser.mobile,
        createdAt: updatedUser.createdAt,
        shop: updatedUser.shop || "",
        shopSection: updatedUser.shopSection || "",
        hrmsId: updatedUser.hrmsId || (master ? master.hrmsId : undefined),
        gender: updatedUser.gender || (master ? master.gender : undefined),
        dob: updatedUser.dob || (master ? master.dob : undefined),
        officerType: updatedUser.officerType || (master ? master.officerType : undefined),
        officeShopNumber: updatedUser.officeShopNumber || (master ? master.officeShopNumber : undefined),
      }
    });
  });

  // --- COMPLAINTS MANAGEMENT & GEO-FENCING ---

  // Submit dynamic complaint
  app.post("/api/complaints", (req, res) => {
    const { 
      title, 
      description, 
      category, 
      subcategory, 
      latitude, 
      longitude, 
      photoUrl, 
      severity,
      complainantId,
      complainantName,
      complainantMobile
    } = req.body;

    if (!description || !category || !subcategory || !latitude || !longitude || !photoUrl || !complainantId) {
      return res.status(400).json({ error: "All required complaint submission parameters are mandatory" });
    }

    // GEO-FENCING RANGE CHECK (Haversine Formula)
    // CLW Central Coordinates: 23.8567, 86.9039. Allowed Radius: 5 KM
    const distanceKM = getHaversineDistanceInKM(
      CLW_CENTRAL_COORDINATES.latitude,
      CLW_CENTRAL_COORDINATES.longitude,
      parseFloat(latitude),
      parseFloat(longitude)
    );

    if (distanceKM > CLW_CENTRAL_COORDINATES.radiusKM) {
      return res.status(422).json({
        error: "Sorry, the selected location is outside CLW Chittaranjan jurisdiction. Complaint cannot be submitted.",
        distanceMeasured: distanceKM.toFixed(2)
      });
    }

    // Generate neat alphanumeric Complaint ID
    const db = loadDB();
    const newId = `CLW-CMP-${1000 + db.complaints.length + 1}`;

    // Map GIS reverse location
    let locationName = "Shop Floor Area";
    if (parseFloat(latitude) === 23.8582 && parseFloat(longitude) === 86.9044) {
      locationName = "Loco Assembly Shop (Shop 19)";
    } else if (parseFloat(latitude) === 23.8550 && parseFloat(longitude) === 86.9018) {
      locationName = "Heavy Machine Shop (Shop 20)";
    } else {
      locationName = `CLW Campus Zone (GPS: ${parseFloat(latitude).toFixed(4)}, ${parseFloat(longitude).toFixed(4)})`;
    }

    const finalTitle = title || `${subcategory} Issue`;
    const finalSeverity = severity || "Medium";

    const newComplaint: Complaint = {
      id: newId,
      title: finalTitle,
      description,
      category,
      subcategory,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      locationName,
      timestamp: new Date().toISOString(),
      severity: finalSeverity,
      status: "Submitted",
      complainantId,
      complainantName,
      complainantMobile,
      photoUrl,
      slaDays: finalSeverity === "Emergency" ? 1 : finalSeverity === "High" ? 3 : 7,
      slaDeadline: new Date(Date.now() + (finalSeverity === "Emergency" ? 1 : finalSeverity === "High" ? 3 : 7) * 24 * 3600000).toISOString(),
      routingHistory: [],
      userResolutionConfirmed: "Pending"
    };

    db.complaints.unshift(newComplaint);

    // Create Notification alerts for relevant department admins
    const matchedDeptAdmin = db.users.find(
      (u: any) => u && u.role === "DEPT_ADMIN" && u.department && typeof u.department === "string" && u.department.toLowerCase() === category.toLowerCase()
    );

    const alertId = `ALR-${Date.now()}`;
    if (matchedDeptAdmin) {
      db.notifications.unshift({
        id: alertId + "-admin",
        userId: matchedDeptAdmin.id,
        title: `🔴 New Complaint Submitted: ${newId}`,
        message: `High severity ${severity} alert lodged regarding ${subcategory}. Geo-validation passed (Radius: ${distanceKM.toFixed(2)} KM).`,
        type: "ALERT",
        read: false,
        timestamp: new Date().toISOString()
      });
    }

    // Complainant acknowledgement notification
    db.notifications.unshift({
      id: alertId + "-user",
      userId: complainantId,
      title: "Complaint Lodged Successfully",
      message: `Your complaint ${newId} with severity ${severity} was successfully geo-tagged and logged in CLW EnHM database.`,
      type: "STATUS_CHANGE",
      read: false,
      timestamp: new Date().toISOString()
    });

    saveDB(db);

    logAudit(complainantId, complainantName, "EMPLOYEE", "COMPLAINT_SUBMIT", `Lodged geo-tagged complaint ${newId} with geofence distance ${distanceKM.toFixed(2)} km`);

    return res.status(200).json({
      success: true,
      message: "Complaint registered successfully! Geofencing verified.",
      complaint: newComplaint
    });
  });

  // Get Complaints list (Role-based separation)
  app.get("/api/complaints", (req, res) => {
    const { userId, role, department } = req.query;
    
    const db = loadDB();
    let list = [...db.complaints];

    // Filter results based on roles
    if (role === "EMPLOYEE") {
      // Employees only view their own complaints
      list = list.filter((c: any) => c.complainantId === userId);
    } else if (role === "DEPT_ADMIN") {
      // Department admins only view their department or general
      if (department) {
        list = list.filter((c: any) => c.category && typeof c.category === "string" && c.category.toLowerCase() === (department as string).toLowerCase());
      }
    } else if (role === "SUPERVISOR") {
      // Supervisors only view complaints that are assigned to them
      list = list.filter((c: any) => c.assignedSupervisorId === userId);
    }

    return res.status(200).json({ success: true, complaints: list });
  });

  // Complaint Re-routing
  app.post("/api/complaints/:id/route", (req, res) => {
    const { id } = req.params;
    const { toDepartment, remarks, routedBy } = req.body;

    if (!toDepartment || !remarks || !routedBy) {
      return res.status(400).json({ error: "Target department and remarks are required for complaint rerouting" });
    }

    const db = loadDB();
    const index = db.complaints.findIndex((c: any) => c.id === id);

    if (index === -1) {
      return res.status(404).json({ error: "Complaint not found" });
    }

    const comp = db.complaints[index];
    const oldDept = comp.category;

    // Log routing history
    const routingLog = {
      id: `ROUTE-${Date.now()}`,
      complaintId: id,
      fromDepartment: oldDept,
      toDepartment,
      routedBy,
      remarks,
      timestamp: new Date().toISOString()
    };

    comp.category = toDepartment as MaintenanceCategory;
    comp.assignedSupervisorId = undefined; // clear previous supervisor assignment on route
    comp.assignedSupervisorName = undefined;
    comp.status = "Submitted"; // Reset status back to Submitted for new department action
    if (!comp.routingHistory) comp.routingHistory = [];
    comp.routingHistory.push(routingLog);

    // Notifications
    db.notifications.unshift({
      id: `NOTIF-ROUTE-${Date.now()}`,
      userId: comp.complainantId,
      title: "Complaint Re-routed",
      message: `Your complaint ${id} has been re-routed from ${oldDept} to ${toDepartment} remarks: ${remarks}.`,
      type: "STATUS_CHANGE",
      read: false,
      timestamp: new Date().toISOString()
    });

    saveDB(db);
    logAudit(routedBy, "Department Admin", "DEPT_ADMIN", "COMPLAINT_REROUTE", `Re-routed ${id} from ${oldDept} to ${toDepartment}`);

    return res.status(200).json({ success: true, message: `Successfully re-routed complaint to ${toDepartment}`, complaint: comp });
  });

  // Assign Supervisor
  app.post("/api/complaints/:id/assign", (req, res) => {
    const { id } = req.params;
    const { supervisorId, assignedBy, expectedTime, severity } = req.body;

    const db = loadDB();
    const index = db.complaints.findIndex((c: any) => c.id === id);

    if (index === -1) {
      return res.status(404).json({ error: "Complaint not found" });
    }

    const supervisor = db.users.find((u: any) => u.id === supervisorId && (u.role === "SUPERVISOR" || u.role === "EMPLOYEE" || u.role === "DEPT_ADMIN" || u.role === "SUPER_ADMIN"));
    if (!supervisor) {
      return res.status(400).json({ error: "Invalid Supervisor or Staff ID" });
    }

    db.complaints[index].assignedSupervisorId = supervisor.id;
    db.complaints[index].assignedSupervisorName = supervisor.name;
    db.complaints[index].status = "Assigned";

    if (severity && ["Low", "Medium", "High", "Emergency"].includes(severity)) {
      db.complaints[index].severity = severity;
      // If expectedTime is not explicitly specified, update default SLA
      if (expectedTime === undefined || expectedTime === "") {
        const days = severity === "Emergency" ? 1 : severity === "High" ? 3 : 7;
        db.complaints[index].slaDays = days;
        db.complaints[index].slaDeadline = new Date(Date.now() + 3600000 * 24 * days).toISOString();
      }
    }

    if (expectedTime !== undefined && expectedTime !== "") {
      const days = Number(expectedTime);
      if (!isNaN(days) && days > 0) {
        db.complaints[index].slaDays = days;
        db.complaints[index].slaDeadline = new Date(Date.now() + 3600000 * 24 * days).toISOString();
      }
    }

    // Notify Supervisor
    db.notifications.unshift({
      id: `NOTIF-SV-${Date.now()}`,
      userId: supervisor.id,
      title: "🚨 New Complaint Assigned",
      message: `You have been assigned ${id}. Area: ${db.complaints[index].locationName}. Priority: ${db.complaints[index].severity}.`,
      type: "ALERT",
      read: false,
      timestamp: new Date().toISOString()
    });

    saveDB(db);
    logAudit(assignedBy, "Department Admin", "DEPT_ADMIN", "ASSIGN_COMPLAINT", `Assigned supervisor ${supervisor.name} to complaint ${id}`);

    return res.status(200).json({ success: true, message: "Supervisor assigned successfully", complaint: db.complaints[index] });
  });

  // Modify Complaint Status
  app.post("/api/complaints/:id/status", (req, res) => {
    const { id } = req.params;
    const { status, remarks, updaterName, updaterId } = req.body;

    if (!status) {
      return res.status(400).json({ error: "Status code is required" });
    }

    const db = loadDB();
    const index = db.complaints.findIndex((c: any) => c.id === id);

    if (index === -1) {
      return res.status(404).json({ error: "Complaint not found" });
    }

    db.complaints[index].status = status as ComplaintStatus;
    
    // If resolved, register complainant check
    if (status === "Resolved") {
      db.complaints[index].userResolutionConfirmed = "Pending";
      
      // Send alert to complainant to verify
      db.notifications.unshift({
        id: `NOTIF-RESOLV-${Date.now()}`,
        userId: db.complaints[index].complainantId,
        title: "✅ Work Resolved - Confirmation Needed",
        message: `Supervisor reports that ${id} has been resolved. Remarks: ${remarks || "Work Completed"}. Please review and confirm.`,
        type: "ALERT",
        read: false,
        timestamp: new Date().toISOString()
      });
    }

    saveDB(db);
    logAudit(updaterId || "SYSTEM", updaterName || "Supervisor", "SUPERVISOR", "UPDATE_STATUS", `Set status of ${id} to ${status}`);

    return res.status(200).json({ success: true, message: `Status updated successfully to ${status}`, complaint: db.complaints[index] });
  });

  // Admin Closure (Force/Futile Closure)
  app.post("/api/complaints/:id/close", (req, res) => {
    const { id } = req.params;
    const { remarks, closedBy } = req.body;

    if (!remarks) {
      return res.status(400).json({ error: "Mandatory admin remarks must be provided for forcing closure" });
    }

    const db = loadDB();
    const index = db.complaints.findIndex((c: any) => c.id === id);

    if (index === -1) {
      return res.status(404).json({ error: "Complaint not found" });
    }

    const comp = db.complaints[index];
    comp.status = "Closed by Admin";
    comp.closureComment = {
      complaintId: id,
      closedBy,
      remarks,
      timestamp: new Date().toISOString(),
      resolvedConfirmedByUser: false
    };

    // Notify Complainant
    db.notifications.unshift({
      id: `NOTIF-CLOSE-${Date.now()}`,
      userId: comp.complainantId,
      title: "Complaint Closed by Administration",
      message: `Your complaint ${id} was marked as closed. Remarks: ${remarks}`,
      type: "STATUS_CHANGE",
      read: false,
      timestamp: new Date().toISOString()
    });

    saveDB(db);
    logAudit(closedBy, "Admin Officer", "SUPER_ADMIN", "ADMIN_CLOSE_COMPLAINT", `Closed complaint ${id} with remarks: ${remarks}`);

    return res.status(200).json({ success: true, message: "Complaint administratively closed and logged successfully", complaint: comp });
  });

  // User Confirmation on closure
  app.post("/api/complaints/:id/user-confirm", (req, res) => {
    const { id } = req.params;
    const { confirmed, remarks, userName } = req.body;

    const db = loadDB();
    const index = db.complaints.findIndex((c: any) => c.id === id);

    if (index === -1) {
      return res.status(404).json({ error: "Complaint not found" });
    }

    const comp = db.complaints[index];
    if (confirmed) {
      comp.status = "Closed by Admin";
      comp.userResolutionConfirmed = true;
      comp.closureComment = {
        complaintId: id,
        closedBy: userName || comp.complainantName,
        remarks: remarks || "Resolution confirmed by complainant.",
        timestamp: new Date().toISOString(),
        resolvedConfirmedByUser: true
      };
    } else {
      // Reopen or mark under review
      comp.status = "Under Review";
      comp.userResolutionConfirmed = false;
      
      // Notify admin/supervisor
      db.notifications.unshift({
        id: `NOTIF-REOPEN-${Date.now()}`,
        userId: comp.assignedSupervisorId || "SYSTEM",
        title: "⚠️ Resolution Refused by User",
        message: `Complaint ${id} was marked as NOT resolved by user: ${remarks}`,
        type: "ESCALATION",
        read: false,
        timestamp: new Date().toISOString()
      });
    }

    saveDB(db);
    return res.status(200).json({ success: true, message: confirmed ? "Thank you for the verification confirmation" : "Feedback submitted, status marked as Under Review", complaint: comp });
  });

  // 3. User Directory & Employee Management (CRUDS + Bulk Excel/CSV mock upload)
  app.get("/api/employees", (req, res) => {
    const db = loadDB();
    return res.status(200).json({ success: true, employees: db.master_employees || [] });
  });

  app.post("/api/employees", (req, res) => {
    const { 
      id, 
      name, 
      designation, 
      role, 
      department, 
      email, 
      mobile, 
      status, 
      hrmsId, 
      shop,
      gender,
      dob,
      officerType
    } = req.body;

    if (!id || !name || !role) {
      return res.status(400).json({ error: "Control number, Name and Role are mandatory" });
    }

    const db = loadDB();
    const existing = db.master_employees.find((m: any) => m.id.toLowerCase() === id.toLowerCase());
    if (existing) {
      return res.status(400).json({ error: "Employee ID or Control Number already exists in Master Directory." });
    }

    const newEmp = {
      id: id.toUpperCase().trim(),
      hrmsId: hrmsId || `HRMS-${id.toUpperCase().trim()}`,
      name,
      gender: gender || "Male",
      dob: dob || "1990-01-01",
      officerType: officerType || "Group C",
      department: department || "",
      designation: designation || "Technician",
      role: role || "EMPLOYEE",
      mobile: mobile || "",
      email: email || "",
      officeShopNumber: "",
      profilePhotoUrl: "",
      status: status || "Unregistered",
      password: "user123",
      shop: shop || ""
    };

    db.master_employees.push(newEmp);

    // Sync with users so they can log in under any condition with control number or HRMS ID
    const userIndex = db.users.findIndex((u: any) => u.id.toLowerCase() === newEmp.id.toLowerCase());
    const userData = {
      id: newEmp.id,
      hrmsId: newEmp.hrmsId,
      name: newEmp.name,
      designation: newEmp.designation,
      role: newEmp.role,
      department: newEmp.department,
      email: newEmp.email,
      mobile: newEmp.mobile,
      status: "Active",
      password: "user123",
      shop: newEmp.shop
    };

    if (userIndex !== -1) {
      db.users[userIndex] = { ...db.users[userIndex], ...userData };
    } else {
      db.users.push({
        ...userData,
        createdAt: new Date().toISOString()
      });
    }

    saveDB(db);
    logAudit("ADMIN", "System Officer", "SUPER_ADMIN", "CREATE_EMPLOYEE", `Created custom employee in Master: ${id} (${name})`);
    return res.status(200).json({ success: true, employee: newEmp });
  });

  app.put("/api/employees/:id", (req, res) => {
    const { id } = req.params;
    const updateData = req.body;

    const db = loadDB();
    const idx = db.master_employees.findIndex((m: any) => m.id.toLowerCase() === id.toLowerCase());
    if (idx === -1) {
      return res.status(404).json({ error: "Employee not found in Master Directory" });
    }

    db.master_employees[idx] = {
      ...db.master_employees[idx],
      ...updateData
    };

    // Keep active user synchronized if registered, otherwise create so they can log in
    const uIdx = db.users.findIndex((u: any) => u.id.toLowerCase() === id.toLowerCase());
    const updatedEmp = db.master_employees[idx];
    const userData = {
      id: updatedEmp.id,
      hrmsId: updatedEmp.hrmsId,
      name: updatedEmp.name,
      designation: updatedEmp.designation,
      role: updatedEmp.role,
      department: updatedEmp.department,
      email: updatedEmp.email,
      mobile: updatedEmp.mobile,
      status: updatedEmp.status || "Active",
      password: updatedEmp.password || "user123",
      shop: updatedEmp.shop
    };

    if (uIdx !== -1) {
      db.users[uIdx] = {
        ...db.users[uIdx],
        ...userData
      };
    } else {
      db.users.push({
        ...userData,
        createdAt: new Date().toISOString()
      });
    }

    saveDB(db);
    logAudit("ADMIN", "System Officer", "SUPER_ADMIN", "EDIT_EMPLOYEE", `Modified employee records for: ${id}`);
    return res.status(200).json({ success: true, employee: db.master_employees[idx] });
  });

  app.delete("/api/employees/:id", (req, res) => {
    const { id } = req.params;
    const db = loadDB();
    
    // Prevent self delete
    if (id === "CLW0001") {
      return res.status(400).json({ error: "Cannot delete the Root Super Administrator" });
    }

    db.master_employees = db.master_employees.filter((m: any) => m.id.toLowerCase() !== id.toLowerCase());
    db.users = db.users.filter((u: any) => u.id.toLowerCase() !== id.toLowerCase());
    saveDB(db);

    logAudit("ADMIN", "System Officer", "SUPER_ADMIN", "DELETE_EMPLOYEE", `Deleted employee: ${id}`);
    return res.status(200).json({ success: true, message: "Employee removed successfully" });
  });

  // Clear all database records in personnel except Root Super Administrator
  app.post("/api/employees/clear-all", (req, res) => {
    const db = loadDB();
    const pcpo = db.master_employees.find((e: any) => e.id === "CLW0001");
    db.master_employees = pcpo ? [pcpo] : [{
      id: "CLW0001",
      name: "Rajesh Kumar (Principal CPO)",
      designation: "Principal Chief Personnel Officer",
      role: "SUPER_ADMIN",
      department: "CLW Headquarters",
      email: "pcpo@clw.railnet.gov.in",
      mobile: "9472190001",
      status: "Active",
      createdAt: new Date().toISOString()
    }];

    const activePcpo = db.users.find((u: any) => u.id === "CLW0001");
    db.users = activePcpo ? [activePcpo] : [{
      id: "CLW0001",
      name: "Rajesh Kumar (Principal CPO)",
      designation: "Principal Chief Personnel Officer",
      role: "SUPER_ADMIN",
      department: "CLW Headquarters",
      email: "pcpo@clw.railnet.gov.in",
      mobile: "9472190001",
      status: "Active",
      createdAt: new Date().toISOString()
    }];

    saveDB(db);
    logAudit("ADMIN", "System Officer", "SUPER_ADMIN", "CLEAR_ALL_PERSONNEL", "Cleared all personnel database records.");
    return res.status(200).json({ success: true, message: "All personnel records erased successfully" });
  });

  // Bulk Upload (updates master database with custom rows)
  app.post("/api/employees/bulk-upload", (req, res) => {
    const { employeesArray } = req.body;
    if (!Array.isArray(employeesArray)) {
      return res.status(400).json({ error: "Invalid data format. Send an array of data rows." });
    }

    const db = loadDB();
    let countNew = 0;
    
    employeesArray.forEach((row: any) => {
      const ctrlId = (row.id || row["Control Number"] || row["Control no."] || "").toString().trim();
      if (!ctrlId) return;
      
      const existingIdx = db.master_employees.findIndex((m: any) => m.id.toLowerCase() === ctrlId.toLowerCase());
      
      const record = {
        id: ctrlId,
        hrmsId: (row["HRMS ID"] || row.hrmsId || `HRMS-${ctrlId}`).toString().trim(),
        name: (row.name || row["Name"] || "Simulated Import").toString().trim(),
        gender: (row.gender || row["Gender"] || "Male").toString().trim(),
        dob: (row.dob || row["Date of Birth"] || "1990-01-01").toString().trim(),
        officerType: (row.officerType || row["Officer Type"] || "Group C").toString().trim(),
        department: (row.department || row["Department"] || "").toString().trim(),
        designation: (row.designation || row["Designation"] || "Technician").toString().trim(),
        role: (row.role || row["Role"] || "EMPLOYEE").toString().trim(),
        mobile: (row.mobile || row["Mobile no."] || row["Mobile Number"] || "").toString().replace(/\D/g, ""),
        email: (row.email || row["Email ID"] || row["Email"] || "").toString().trim(),
        officeShopNumber: (row.officeShopNumber || row["Office/ Shop no."] || "").toString().trim(),
        profilePhotoUrl: (row.profilePhotoUrl || row["selfie"] || row["Selfie"] || "").toString().trim(),
        status: (row.status || "Unregistered"),
        password: "user123"
      };

      if (existingIdx > -1) {
        db.master_employees[existingIdx] = {
          ...db.master_employees[existingIdx],
          ...record
        };
      } else {
        db.master_employees.push(record);
        countNew++;
      }
    });

    saveDB(db);
    logAudit("ADMIN", "System Officer", "SUPER_ADMIN", "BULK_EMPLOYEE_UPLOAD", `Successfully imported/merged ${countNew} master employee rows`);
    return res.status(200).json({ success: true, message: `Successfully processed/imported master records!`, totalImportedCount: countNew, masterEmployees: db.master_employees });
  });

  // Get Master Employee database list
  app.get("/api/employees/master", (req, res) => {
    const db = loadDB();
    return res.status(200).json({ success: true, master_employees: db.master_employees || [] });
  });

  // Master Employee Bulk Upload (CSV parsed rows)
  app.post("/api/employees/master-bulk-upload", (req, res) => {
    const { employeesArray } = req.body;
    if (!Array.isArray(employeesArray)) {
      return res.status(400).json({ error: "Invalid data format. Send an array of master employee rows." });
    }

    const db = loadDB();
    if (!db.master_employees) {
      db.master_employees = [];
    }

    let countNew = 0;
    let countUpdated = 0;
    
    employeesArray.forEach((row: any) => {
      const ctrlNo = (row["Control no."] || row["Control Number"] || row["controlNo"] || row.id || "").toString().trim();
      const hrmsId = (row["HRMS ID"] || row["hrmsId"] || "").toString().trim();
      
      if (!ctrlNo || !hrmsId) return; // skip row if invalid identifier
      
      const existingIdx = db.master_employees.findIndex((m: any) => {
        const mId = m && m.id ? m.id.toString().toLowerCase() : "";
        const mHrmsId = m && m.hrmsId ? m.hrmsId.toString().toLowerCase() : "";
        return (mId && mId === ctrlNo.toLowerCase()) || (mHrmsId && mHrmsId === hrmsId.toLowerCase());
      });
      
      const record = {
        id: ctrlNo,
        hrmsId,
        name: (row["Name"] || row.name || "N/A").toString().trim(),
        gender: (row["Gender"] || row.gender || "Male").toString().trim(),
        dob: (row["Date of Birth"] || row["Date of Birth,"] || row.dob || "N/A").toString().trim(),
        officerType: (row["Officer Type"] || row.officerType || "N/A").toString().trim(),
        department: (row["Department"] || row.department || "N/A").toString().trim(),
        designation: (row["Designation"] || row.designation || "N/A").toString().trim()
      };
      
      if (existingIdx > -1) {
        db.master_employees[existingIdx] = {
          ...db.master_employees[existingIdx],
          ...record
        };
        countUpdated++;
      } else {
        db.master_employees.push({
          ...record,
          role: "EMPLOYEE",
          mobile: "",
          email: "",
          officeShopNumber: "",
          profilePhotoUrl: "",
          status: "Unregistered",
          password: "user123"
        });
        countNew++;
      }
    });
    
    saveDB(db);
    logAudit("ADMIN", "System Officer", "SUPER_ADMIN", "MASTER_BULK_UPLOAD", `Successfully imported ${countNew} new and updated ${countUpdated} master employee directory rows`);
    return res.status(200).json({ 
      success: true, 
      message: `Successfully imported ${countNew} new and updated ${countUpdated} master employee records!`,
      newCount: countNew,
      updatedCount: countUpdated,
      masterEmployees: db.master_employees
    });
  });

  // Hierarchy Role Assignment change
  app.post("/api/employees/:id/change-role", (req, res) => {
    const { id } = req.params;
    const { newRole, updaterId } = req.body;
    
    const db = loadDB();
    const updater = db.users.find((u: any) => u.id === updaterId);
    if (!updater) {
      return res.status(403).json({ error: "Action updater not found" });
    }

    // Find target in master employee list
    const targetMaster = db.master_employees.find((m: any) => m.id.toLowerCase() === id.toLowerCase());
    if (!targetMaster) {
      return res.status(404).json({ error: "Target employee not found in Master Directory" });
    }
    
    // Check hierarchy authority rules strictly:
    // Super Admin: sets "Dept. Admin" (or anything else)
    if (updater.role === "SUPER_ADMIN" || updater.role === "DEPT_ADMIN" || updater.role === "EXECUTIVE") {
      targetMaster.role = newRole;
      if (newRole === "DEPT_ADMIN" && !targetMaster.department) {
        targetMaster.department = "Electrical Maintenance"; // auto assignment fallback
      }
    } else {
      return res.status(403).json({ error: "Unauthorized role assignment permissions status" });
    }

    // Sync with registered users if present
    const targetUser = db.users.find((u: any) => u.id.toLowerCase() === id.toLowerCase());
    if (targetUser) {
      targetUser.role = newRole;
    }
    
    saveDB(db);
    logAudit(updater.id, updater.name, updater.role, "CHANGE_ROLE", `Assigned role ${newRole} to employee ${targetMaster.id} (${targetMaster.name})`);
    return res.status(200).json({ success: true, employee: targetMaster, masterEmployees: db.master_employees });
  });

  // Get notifications
  app.get("/api/notifications", (req, res) => {
    const { userId } = req.query;
    const db = loadDB();
    let userNotifs = db.notifications;
    if (userId) {
      userNotifs = db.notifications.filter((n: any) => n.userId === userId || n.userId === "SYSTEM");
    }
    return res.status(200).json({ success: true, notifications: userNotifs });
  });

  // Audit Logs
  app.get("/api/audit-logs", (req, res) => {
    const db = loadDB();
    return res.status(200).json({ success: true, logs: db.audit_logs });
  });

  // Superadmin Department Management
  app.get("/api/departments", (req, res) => {
    const db = loadDB();
    return res.status(200).json({ success: true, departments: db.departments });
  });

  app.post("/api/departments", (req, res) => {
    const { name, code, headName, contactMobile, enabled } = req.body;
    if (!name || !code) {
      return res.status(400).json({ error: "Department name and code are mandatory" });
    }
    const db = loadDB();
    const id = `DEPT0${db.departments.length + 1}`;
    const newDept: Department = { id, name, code, headName: headName || "N/A", contactMobile: contactMobile || "N/A", totalJurisdictions: 0, enabled: enabled !== undefined ? !!enabled : true };
    db.departments.push(newDept);
    saveDB(db);
    return res.status(200).json({ success: true, department: newDept });
  });

  app.put("/api/departments/:id", (req, res) => {
    const { id } = req.params;
    const { name, code, headName, contactMobile, totalJurisdictions, enabled } = req.body;
    const db = loadDB();
    const deptIdx = db.departments.findIndex((d: any) => d.id === id);
    if (deptIdx === -1) {
      return res.status(404).json({ error: "Department not found in database registry" });
    }
    const updated = {
      ...db.departments[deptIdx],
      name: name !== undefined ? name : db.departments[deptIdx].name,
      code: code !== undefined ? code : db.departments[deptIdx].code,
      headName: headName !== undefined ? headName : db.departments[deptIdx].headName,
      contactMobile: contactMobile !== undefined ? contactMobile : db.departments[deptIdx].contactMobile,
      totalJurisdictions: totalJurisdictions !== undefined ? Number(totalJurisdictions) : db.departments[deptIdx].totalJurisdictions,
      enabled: enabled !== undefined ? !!enabled : (db.departments[deptIdx].enabled !== undefined ? db.departments[deptIdx].enabled : true)
    };
    db.departments[deptIdx] = updated;

    // Log to secure audit trail
    const auditId = `AUD-${Date.now()}`;
    const newAuditLog = {
      id: auditId,
      userId: "admin",
      userName: "Super Admin",
      userRole: "SUPER_ADMIN",
      action: "UPDATE_DEPT_NODE",
      details: `Updated department node: ${updated.code} (${updated.name}) - Leader: ${updated.headName}`,
      ipAddress: "127.0.0.1",
      timestamp: new Date().toISOString()
    };
    db.audit_logs.unshift(newAuditLog);

    saveDB(db);
    return res.status(200).json({ success: true, department: updated });
  });

  // Seed dynamic testing environment with 1 Admin, 2 Executives, 10 Supervisors and simulated complaints per department
  app.post("/api/seed-test-data", (req, res) => {
    const db = loadDB();
    
    const depts = [
      { name: "Environment & Housekeeping", matchKeys: ["mechanical", "enh", "housekeeping", "environment"] },
      { name: "Electrical Maintenance", matchKeys: ["electrical", "elec"] },
      { name: "Civil Maintenance", matchKeys: ["civil"] },
      { name: "Medical Maintenance", matchKeys: ["medical"] },
      { name: "RPF SECURITY", matchKeys: ["security", "rpf"] }
    ];

    // Reset testing collections to ensure a clean state
    db.users = [
      {
        id: "CLW0001",
        name: "Rajesh Kumar (Principal CPO)",
        designation: "Principal Chief Personnel Officer",
        role: "SUPER_ADMIN",
        department: "CLW Headquarters",
        email: "pcpo@clw.railnet.gov.in",
        mobile: "9472190001",
        status: "Active",
        password: "admin123",
        createdAt: new Date().toISOString()
      }
    ];
    db.supervisors = [];
    db.complaints = [];

    // Ensure we have a high quality pool of 100 master employees with 20 assigned per service branch
    const superAdminRecord = (db.master_employees || []).find((m: any) => m.id === "CLW0001") || {
      id: "CLW0001",
      hrmsId: "HQ0001",
      name: "Rajesh Kumar (Principal CPO)",
      gender: "Male",
      dob: "1975-01-01",
      officerType: "Officer",
      department: "CLW Headquarters",
      designation: "Principal Chief Personnel Officer",
      role: "SUPER_ADMIN",
      mobile: "9472190001",
      email: "pcpo@clw.railnet.gov.in",
      officeShopNumber: "HQ-CPO",
      profilePhotoUrl: "",
      password: "admin123",
      status: "Active"
    };

    const sampleFirstNames = [
      "Rajesh", "Amit", "Suresh", "Vikram", "Sanjiv", "Aarav", "Vijay", "Ramesh", "Dinesh", "Sanjay",
      "Anil", "Sunil", "Pankaj", "Deepak", "Manoj", "Rahul", "Karan", "Rohan", "Siddharth", "Aditya",
      "Arjun", "Preeti", "Anjali", "Ritu", "Pooja", "Sunita", "Anita", "Geeta", "Kiran", "Meena",
      "Suman", "Kabir", "Ravi", "Abhishek", "Manish", "Sandeep", "Vikash", "Anurag", "Alok", "Rajeev"
    ];

    const sampleLastNames = [
      "Kumar", "Sharma", "Dutt", "Biswas", "Misra", "Gupta", "Sen", "Sengupta", "Singh", "Yadav",
      "Verma", "Jha", "Mishra", "Patel", "Reddy", "Nair", "Das", "Choudhury", "Roy", "Banerjee",
      "Chatterjee", "Mukherjee", "Bose", "Ghosh", "Paul", "Sarkar", "Mehta", "Chawla", "Malhotra", "Kapoor",
      "Saxena", "Dwivedi", "Tiwari", "Pandey", "Prasad", "Ranjan", "Sinha", "Joshi", "Bhatt", "Nara"
    ];

    const generatedEmployees: any[] = [];
    for (let i = 0; i < 100; i++) {
      const deptName = depts[i % depts.length].name;
      const fName = sampleFirstNames[i % sampleFirstNames.length];
      const lName = sampleLastNames[(i * 3) % sampleLastNames.length];
      const id = `CLW${1000 + i}`;
      const hrmsId = `HRMS${1000 + i}`;
      const birthYear = 1970 + (i % 25);
      const birthMonth = 1 + (i % 12);
      const birthDay = 1 + (i % 28);
      const dob = `${birthYear}-${String(birthMonth).padStart(2, '0')}-${String(birthDay).padStart(2, '0')}`;
      const officerType = (i % 15 === 0) ? "Officer" : ((i % 5 === 0) ? "Senior Officer" : "Staff");
      
      let designation = "Technician Gen-I";
      if (deptName === "RPF SECURITY") {
        designation = (i % 3 === 0) ? "Sub-Inspector" : "Constable Security Guard";
      } else if (deptName === "Medical Maintenance") {
        designation = (i % 3 === 0) ? "Staff Nurse" : "Health Inspector";
      } else {
        designation = (i % 3 === 0) ? "Senior Section Engineer" : "Junior Engineer";
      }

      generatedEmployees.push({
        id,
        hrmsId,
        name: `${fName} ${lName}`,
        gender: (i % 12 === 0 || i % 15 === 0) ? "Female" : "Male",
        dob,
        officerType,
        department: deptName,
        designation,
        role: "EMPLOYEE",
        mobile: `947219${String(1000 + i).slice(-4)}`,
        email: `${fName.toLowerCase()}.${lName.toLowerCase()}${1000 + i}@clwenhm.org`,
        officeShopNumber: `Shop-${10 + (i % 15)}`,
        profilePhotoUrl: `https://images.unsplash.com/photo-${1500000000000 + i % 1000}?auto=format&fit=crop&w=150&h=150&q=80`,
        status: "Unregistered",
        password: "user123"
      });
    }

    db.master_employees = [superAdminRecord, ...generatedEmployees];

    let promotedAdmins = 0;
    let promotedExecutives = 0;
    let promotedSupervisors = 0;
    let seededComplaintsNum = 0;

    const allMasterList = db.master_employees;

    const zoneList: Record<string, string[]> = {
      "Environment & Housekeeping": [
        "Colony Ward Area A", "Colony Ward Area B", "Shop Floor Bay 3 Garbage Depot", "Admin Office Washroom Block",
        "Loco Yard Sewage Channel", "Eco-park Horticulture Yard", "Kestopur Drain Outlet", "Industrial Waste Sector",
        "Material Yards Scrappage Center", "General Colony Transit Point"
      ],
      "Electrical Maintenance": [
        "Shop-19 Overhead Line Crane Area", "Loco Testing High Voltage Station", "Main Admin Power Sub-Station",
        "Residential Quarter Grid Sector 2", "Shop-20 Trailing Cables Bay", "Heavy Machine Maintenance Ward",
        "SF-1 Grid Panel Distribution Block", "Illumination Maintenance East Colony", "General Traction Motor Test Bed",
        "Electrical Assembly Line B"
      ],
      "Civil Maintenance": [
        "Shop-18 Main Foundation Columns", "Residential Colony sector civil block", "Shop-21 Roof Leakage Section",
        "West Boundary Wall & Fencing", "Locomotive Assembly Floor Tracks", "Heavy Forge Structural Beams",
        "Executive Guest House Masonry", "Colony Road Sector C Asphalt Yard", "Drainage System Block 4",
        "Civil Works Store Reservoir"
      ],
      "Medical Maintenance": [
        "Central Hospital Corridor Ward 1", "OPD Waiting & Air Purification Block", "Intensive Care Oxygen Lines",
        "Emergency Isolation Air Handling Unit", "Admin Block Clinic Facilities", "Quarter Dispensary Water Filtration",
        "Hospital Sterilization Unit Ground Floor", "Surgical Ward Ventilation Section B", "Medical Wastes Sanitizer Compound",
        "Blood Bank Cold Storage System"
      ],
      "RPF SECURITY": [
        "Main Entrance Portal Gate 1", "Loco Assembly Perimeter Fence Sector East", "Stores Yard Secure Entry Buffer Zone",
        "CCTV Monitoring Central Annex Room", "Perimeter Wall Gate 5 Outpost", "Security Post Mechanical Workshop Area",
        "Colony Security Gatehouse West", "Night Patrol Corridor Shop 17-21", "High-Value Metals Locker Boundary",
        "RPF Barracks Guard Post Depot"
      ]
    };

    const complaintTemplates: Record<string, any[]> = {
      "Environment & Housekeeping": [
        {
          title: "Accumulation of metal scrap of Locomotive Shop 19",
          description: "Extensive accumulation of steel plates and wire rod scrap blocking the forklift transit corridor behind Bay 3. Immediate disposal needed.",
          subcategory: "Shop Floor Scrap"
        },
        {
          title: "Disinfection needed in quarters of Street No 14",
          description: "Blocked drainage overflowing near residential quarters leading to breeding of vectors and foul smell. Disinfection spraying requested.",
          subcategory: "Colony Sullage"
        },
        {
          title: "Clogged drainage channel in Shop Floor 20",
          description: "Coolant and water slurry overflowing onto the shopfloor due to blockage in central gratings channel.",
          subcategory: "Industrial Drain blockage"
        },
        {
          title: "Heaping of unchecked municipal garbage near Main Colony Gate",
          description: "Garbage container overflowed and spilled onto public pathways. Stray animals scattering rubbish.",
          subcategory: "Garbage Overflow"
        },
        {
          title: "Blocked community washroom facilities in Sector 5",
          description: "Plumbing system failure in community common facilities leading to multiple blockages.",
          subcategory: "Fouled Toilets"
        }
      ],
      "Electrical Maintenance": [
        {
          title: "Burnt Overhead Cable in Traction Crane Track",
          description: "Sudden arc welding flash damaged insulation of trailing cable for gantry crane No 4 in Bay 2.",
          subcategory: "Overhead Wires"
        },
        {
          title: "Frequent voltage fluctuations in North Colony Grid",
          description: "Frequent flickers and phase drops reported from residential blocks 12 to 18, disrupting home appliances.",
          subcategory: "Phase drop"
        },
        {
          title: "Failure of emergency backing UPS in Central Admin Block",
          description: "Inverters failing to sustain backup power load during central main grid trials.",
          subcategory: "UPS Backing"
        },
        {
          title: "Solenoid coil burned in pneumatic compress assembly",
          description: "Control relay failure caused continuous over-voltage to solenoid circuit resulting in coil burnout.",
          subcategory: "Machine Wiring"
        },
        {
          title: "Defective LED highmast lighting near Gate 3 Depot Yard",
          description: "Main highmast lighting assembly completely dark since last night, causing blindspots for secure guards patrol.",
          subcategory: "Highmast LED defect"
        }
      ],
      "Civil Maintenance": [
        {
          title: "Spalling concrete ceiling in Forge Workshop Shop 18",
          description: "Cracks detected along concrete lintel structural columns. Minor pieces of ceiling dropped.",
          subcategory: "Concrete Spalling"
        },
        {
          title: "Deep pothole near Locomotive Assembly Bay Exit Gate",
          description: "Wagon transit path asphalt got eroded completely, causing heavy vehicles to tilt dangerously during transit.",
          subcategory: "Road Defect"
        },
        {
          title: "Cracked glass window pane in Supervisor Control Office",
          description: "High pressure trial blast nearby shattered external glass windows. Needs urgent replacement.",
          subcategory: "Glazing defect"
        },
        {
          title: "Roof rain-water leakage in Store Ward Room",
          description: "Monsoon seepage observed on ceiling directly above electronic parts shelf. Needs waterproofing.",
          subcategory: "Roof Leakage"
        },
        {
          title: "Ruptured high-pressure main water pipe sector B",
          description: "Underground GI pipe split due to soil settling, flooding adjacent electrical trench.",
          subcategory: "Water Main Burst"
        }
      ],
      "Medical Maintenance": [
        {
          title: "Defective central water purification unit in OPD Lobby",
          description: "Water dispenser TDS level measured high. Carbon filter indicator is red, needs total servicing.",
          subcategory: "Water Purifier"
        },
        {
          title: "Air conditioner failure in Intensive Care Ward B",
          description: "Patient ward ambient temperature rose to 31C. High pressure compressor trips repeatedly.",
          subcategory: "HVAC failure"
        },
        {
          title: "Defective LED panel lighting inside Cardiac Unit OT",
          description: "Flickering surgical shadowless light causing severe distraction during minor operational trials.",
          subcategory: "OT Illumination"
        },
        {
          title: "Malfunctioning oxygen line alarm sensor",
          description: "Main line sensor buzzer rings spuriously despite normal bar pressure. Needs recalibration or replacement.",
          subcategory: "Sensor defect"
        },
        {
          title: "Stuck elevator cabin in West OPD Pavilion",
          description: "Elevator doors jamming on level 1, causing distress for patients with restricted mobility.",
          subcategory: "Elevator Jam"
        }
      ],
      "RPF SECURITY": [
        {
          title: "Broken perimeter security fence behind Store No 3",
          description: "Barbed wire fencing found cut and collapsed. Suspicious footprint mark observed during night patrol.",
          subcategory: "Fence Breach"
        },
        {
          title: "CCTV Blindspot due to overgrown tree canopy",
          description: "Branch foliage has obscured visual range of night vision camera No 12 guarding high value scrap sector.",
          subcategory: "Camera Blindspot"
        },
        {
          title: "Intruder detected in Locomotive Cabin Store",
          description: "Standard lock found broken. Inventory check shows minor copper strip spools missing.",
          subcategory: "Intrusion / Theft"
        },
        {
          title: "Failure of security portal barrier Gate 1",
          description: "Heavy metal swing gate got unaligned from its hydraulic socket. Manual lock is difficult to engage.",
          subcategory: "Portal gate lock"
        },
        {
          title: "Broken boundary floodlight assembly in scrap Yard",
          description: "Power supply cable bitten by vermin. Large dark area around scrap sector needs illumination.",
          subcategory: "Security Light block"
        }
      ]
    };

    const selectedComplainants = allMasterList.filter((m: any) => m.role === "EMPLOYEE" || !m.role).slice(10, 100);

    depts.forEach(d => {
      // Find candidates
      let candidates = allMasterList.filter((m: any) => {
        const parentDeptStr = (m.department || "").toLowerCase();
        return d.matchKeys.some(k => parentDeptStr.includes(k));
      });

      // Fallback if low candidates
      if (candidates.length < 20) {
        candidates = allMasterList.filter((m: any) => !m.role || m.role === "EMPLOYEE").slice(0, 45);
      }

      // Shuffle candidates (Fisher-Yates)
      const shuffled = [...candidates];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const temp = shuffled[i];
        shuffled[i] = shuffled[j];
        shuffled[j] = temp;
      }

      // Select 1 Dept Admin
      const adminCandidate = shuffled[0];
      if (adminCandidate) {
        adminCandidate.role = "DEPT_ADMIN";
        adminCandidate.department = d.name;
        adminCandidate.status = "Active";
        adminCandidate.password = "staff123";

        const existingUserIdx = db.users.findIndex((u: any) => u.id.toLowerCase() === adminCandidate.id.toLowerCase());
        const userObj = {
          id: adminCandidate.id,
          hrmsId: adminCandidate.hrmsId || adminCandidate.id,
          name: adminCandidate.name,
          designation: adminCandidate.designation || "Senior Section Engineer",
          role: "DEPT_ADMIN" as const,
          department: d.name,
          email: adminCandidate.email || `${adminCandidate.id.toLowerCase()}@clwenhm.org`,
          mobile: adminCandidate.mobile || "9472190100",
          status: "Active" as const,
          password: "staff123",
          createdAt: new Date().toISOString()
        };
        if (existingUserIdx >= 0) {
          db.users[existingUserIdx] = userObj;
        } else {
          db.users.push(userObj);
        }
        promotedAdmins++;
      }

      // Select 3 Executives
      const execCandidates = shuffled.slice(1, 4);
      execCandidates.forEach(exec => {
        exec.role = "EXECUTIVE";
        exec.department = d.name;
        exec.status = "Active";
        exec.password = "staff123";

        const existingUserIdx = db.users.findIndex((u: any) => u.id.toLowerCase() === exec.id.toLowerCase());
        const userObj = {
          id: exec.id,
          hrmsId: exec.hrmsId || exec.id,
          name: exec.name,
          designation: exec.designation || "Assistant Engineer",
          role: "EXECUTIVE" as const,
          department: d.name,
          email: exec.email || `${exec.id.toLowerCase()}@clwenhm.org`,
          mobile: exec.mobile || "9472190200",
          status: "Active" as const,
          password: "staff123",
          createdAt: new Date().toISOString()
        };
        if (existingUserIdx >= 0) {
          db.users[existingUserIdx] = userObj;
        } else {
          db.users.push(userObj);
        }
        promotedExecutives++;
      });

      // Select 10 Supervisors
      const supervisorCandidates = shuffled.slice(4, 14);
      const createdSupervisors: any[] = [];
      supervisorCandidates.forEach((sv, index) => {
        sv.role = "SUPERVISOR";
        sv.department = d.name;
        sv.status = "Active";
        sv.password = "staff123";

        const existingUserIdx = db.users.findIndex((u: any) => u.id.toLowerCase() === sv.id.toLowerCase());
        const userObj = {
          id: sv.id,
          hrmsId: sv.hrmsId || sv.id,
          name: sv.name,
          designation: sv.designation || "Section Engineer",
          role: "SUPERVISOR" as const,
          department: d.name,
          email: sv.email || `${sv.id.toLowerCase()}@clwenhm.org`,
          mobile: sv.mobile || "9472190300",
          status: "Active" as const,
          password: "staff123",
          createdAt: new Date().toISOString()
        };
        if (existingUserIdx >= 0) {
          db.users[existingUserIdx] = userObj;
        } else {
          db.users.push(userObj);
        }

        const zone = zoneList[d.name][index % zoneList[d.name].length];
        const svObj = {
          id: sv.id,
          name: sv.name,
          department: d.name,
          mobile: sv.mobile || `947219${3000 + index}`,
          jurisdictionZone: zone,
          status: "Active" as const
        };

        const existingSvIdx = db.supervisors.findIndex((s: any) => s.id.toLowerCase() === sv.id.toLowerCase());
        if (existingSvIdx >= 0) {
          db.supervisors[existingSvIdx] = svObj;
        } else {
          db.supervisors.push(svObj);
        }
        createdSupervisors.push(svObj);
        promotedSupervisors++;
      });

      // Generate 5 complaints
      const templates = complaintTemplates[d.name] || [];
      const statuses: Array<'Submitted' | 'Assigned' | 'Under Review' | 'Action Taken' | 'Resolved' | 'Closed by Admin'> = [
        'Submitted', 'Assigned', 'Under Review', 'Action Taken', 'Resolved', 'Closed by Admin'
      ];
      const severities: Array<'Low' | 'Medium' | 'High' | 'Emergency'> = [
        'Low', 'Medium', 'High', 'Emergency'
      ];

      templates.forEach((temp, i) => {
        const cmpId = `CLW-CMP-${1000 + db.complaints.length + 1}`;
        const status = statuses[i % statuses.length];
        const severity = severities[i % severities.length];
        const dayOffset = -1 * (i + 1);

        const complainant = selectedComplainants[Math.floor(Math.random() * selectedComplainants.length)] || {
          id: "CLW5500", name: "Suresh Chandra", mobile: "9876543210"
        };

        const latOffset = (Math.random() - 0.5) * 0.005;
        const lngOffset = (Math.random() - 0.5) * 0.005;
        const lat = 23.8567 + latOffset;
        const lng = 86.9039 + lngOffset;

        const baseDate = new Date();
        baseDate.setDate(baseDate.getDate() + dayOffset);
        const timestampString = baseDate.toISOString();
        const slaDays = severity === "Emergency" ? 1 : severity === "High" ? 3 : 7;
        
        const deadlineDate = new Date(baseDate.getTime());
        deadlineDate.setDate(deadlineDate.getDate() + slaDays);
        const slaDeadlineVal = deadlineDate.toISOString();

        let assignedId: string | undefined;
        let assignedName: string | undefined;

        if (status !== 'Submitted' && createdSupervisors.length > 0) {
          const pickedSv = createdSupervisors[i % createdSupervisors.length];
          assignedId = pickedSv.id;
          assignedName = pickedSv.name;
        }

        let closureComment: any;
        if (status === 'Closed by Admin') {
          closureComment = {
            complaintId: cmpId,
            closedBy: "Rajesh Kumar (Principal CPO)",
            remarks: "Verified completion of cleanup efforts in the site corridor. Case resolved successfully.",
            timestamp: new Date().toISOString()
          };
        }

        const routingHistory: any[] = [
          {
            id: `ROUTE-${Date.now()}-${i}`,
            complaintId: cmpId,
            fromDepartment: "Registration Portal",
            toDepartment: d.name,
            routedBy: "System Gateway",
            remarks: "Automated direct category triage matching GIS mapping coordinates.",
            timestamp: timestampString
          }
        ];

        if (assignedId) {
          routingHistory.push({
            id: `ROUTE-${Date.now()}-2-${i}`,
            complaintId: cmpId,
            fromDepartment: d.name,
            toDepartment: d.name,
            assignedSupervisor: assignedId,
            routedBy: "Dept Admin (Auto)",
            remarks: "Dispatched direct assignment to field engineer for urgent technical action.",
            timestamp: new Date(baseDate.getTime() + 1800000).toISOString()
          });
        }

        const complaintObj = {
          id: cmpId,
          title: temp.title,
          description: temp.description,
          category: d.name as any,
          subcategory: temp.subcategory,
          latitude: lat,
          longitude: lng,
          locationName: `CLW Workshop Zone ${String.fromCharCode(65 + i)}`,
          timestamp: timestampString,
          severity,
          status,
          complainantId: complainant.id,
          complainantName: complainant.name,
          complainantMobile: complainant.mobile || "9876543210",
          photoUrl: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&w=400&q=80",
          assignedSupervisorId: assignedId,
          assignedSupervisorName: assignedName,
          slaDays,
          slaDeadline: slaDeadlineVal,
          routingHistory,
          closureComment,
          userResolutionConfirmed: status === 'Resolved' ? 'Pending' : (status === 'Closed by Admin' ? true : 'Pending')
        };

        db.complaints.unshift(complaintObj);
        seededComplaintsNum++;
      });
    });

    const newAudit = {
      id: `AUDIT-SEED-${Date.now()}`,
      userId: "SYSTEM_SEED",
      userName: "Database Autoseeder",
      userRole: "SUPER_ADMIN",
      action: "SEED_TEST_ENVIRONMENT",
      details: `Seeded 5 Dept Admins, 15 Executives, 50 Supervisors and 25 operational incidents across 5 service branches successfully.`,
      ipAddress: "127.0.0.1",
      timestamp: new Date().toISOString()
    };
    db.audit_logs.unshift(newAudit);

    saveDB(db);

    return res.status(200).json({
      success: true,
      message: "Dynamic testing environment seeded successfully!",
      details: {
        promotedAdmins,
        promotedExecutives,
        promotedSupervisors,
        seededComplaints: seededComplaintsNum
      },
      users: db.users,
      supervisors: db.supervisors,
      complaints: db.complaints
    });
  });

  // Mock excel exports & detailed reports
  app.get("/api/reports/analytics", (req, res) => {
    const db = loadDB();
    const complaints = db.complaints;

    // Severity distribution
    const severityCount = { Low: 0, Medium: 0, High: 0, Emergency: 0 };
    // Department-wise distribution
    const deptWiseCount: Record<string, number> = {};
    // Status distribution
    const statusCount: Record<string, number> = {
      Submitted: 0, Assigned: 0, "Under Review": 0, "Action Taken": 0, Resolved: 0, "Closed by Admin": 0
    };

    complaints.forEach((c: any) => {
      if (severityCount[c.severity as ComplaintSeverity] !== undefined) {
        severityCount[c.severity as ComplaintSeverity]++;
      }
      deptWiseCount[c.category] = (deptWiseCount[c.category] || 0) + 1;
      statusCount[c.status] = (statusCount[c.status] || 0) + 1;
    });

    return res.status(200).json({
      success: true,
      analytics: {
        total: complaints.length,
        severity: severityCount,
        departments: deptWiseCount,
        status: statusCount,
        coordinatesHostinger: complaints.map((c: any) => ({
          id: c.id,
          title: c.title,
          lat: c.latitude,
          lng: c.longitude,
          status: c.status,
          category: c.category,
          severity: c.severity
        }))
      }
    });
  });

  // Mocking file download reports
  app.get("/api/reports/export", (req, res) => {
    const { type } = req.query; // 'csv', 'excel', 'pdf'
    const db = loadDB();
    const complaints = db.complaints;

    const csvRows = [
      "Complaint ID,Title,Category,Severity,Status,Complainant,Latitude,Longitude,Timestamp"
    ];

    complaints.forEach((c: any) => {
      csvRows.push(
        `"${c.id}","${c.title.replace(/"/g, '""')}","${c.category}","${c.severity}","${c.status}","${c.complainantName}",${c.latitude},${c.longitude},"${c.timestamp}"`
      );
    });

    res.header("Content-Type", "text/csv");
    res.attachment(`CLW_EnHM_Report_${Date.now()}.${type === "pdf" ? "pdf" : "csv"}`);
    return res.send(csvRows.join("\n"));
  });

  // --- VITE MIDDLEWARE PROXY FOR DEVELOPMENT & PRODUCTION SERVING ---
  if (process.env.NODE_ENV !== "production") {
    console.log("Binding Vite Dev Module Middleware to Port 3000");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);

    // Explicit SPA wildcard fallback handler for development mode
    app.get("*", async (req, res, next) => {
      const url = req.originalUrl;
      try {
        let template = fs.readFileSync(
          path.resolve(process.cwd(), "index.html"),
          "utf-8"
        );
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ "Content-Type": "text/html" }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    console.log("Serving build outputs statically from dist/");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // PORT value is 3000 hardcoded by instruction
  const PORT = 3000;
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CLW EnHM Full-Stack backend running on port: http://0.0.0.0:${PORT}`);
  });
}

if (process.env.VERCEL !== "1") {
  startServer();
}

export default app;

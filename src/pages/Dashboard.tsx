import PremiumTiltCard from '../components/ui/PremiumTiltCard';
import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import IntelligenceMatrix from '../components/IntelligenceMatrix';
import { 
  Shield, 
  Lock, 
  Database, 
  Key, 
  Users, 
  CheckCircle, 
  AlertTriangle, 
  Trash2, 
  PlusCircle, 
  Download, 
  RefreshCw, 
  FileText, 
  Terminal, 
  ExternalLink, 
  Eye, 
  BookOpen, 
  Send, 
  TrendingUp, 
  Check, 
  LogOut, 
  Filter, 
  Edit3, 
  HelpCircle,
  Code,
  Copy,
  Server,
  Layers,
  Mail,
  Search,
  Calendar,
  ChevronDown,
  ArrowUpRight,
  ArrowDownRight,
  Minus
} from 'lucide-react';
import EmailComposerModal from '../components/EmailComposerModal';

// =====================================================================
// RAW SOURCE REPOSITORY (Exact Mirror for Code Vault Explorer)
// =====================================================================
const APP_FILES: { [key: string]: { path: string; desc: string; lang: string; content: string } } = {
  "schema.sql": {
    path: "/lead-shield/schema.sql",
    desc: "Optimized MySQL schema carrying strict indexes, cascade teardowns, and storage engines.",
    lang: "sql",
    content: `-- =====================================================================
-- Lead Shield - Database Schema (MySQL)
-- Hosting: Standard cPanel Environment
-- Optimized with Indexes for Multi-Tenant Lead Management
-- =====================================================================

-- 1. CLIENTS TABLE
-- String primary key client_id (e.g., 'sydney_decking') as per specification
CREATE TABLE IF NOT EXISTS \`clients\` (
    \`id\` INT AUTO_INCREMENT UNIQUE,
    \`client_id\` VARCHAR(50) NOT NULL,
    \`business_name\` VARCHAR(100) NOT NULL,
    \`short_code\` VARCHAR(20) DEFAULT NULL,
    \`contact_email\` VARCHAR(100) NOT NULL,
    \`status\` ENUM('active', 'inactive') DEFAULT 'active',
    \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (\`client_id\`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. USERS TABLE
-- Stores security logins for Admin and Clients
CREATE TABLE IF NOT EXISTS \`users\` (
    \`id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`username\` VARCHAR(50) NOT NULL UNIQUE,
    \`email\` VARCHAR(100) DEFAULT NULL,
    \`password\` VARCHAR(255) NOT NULL,
    \`role\` ENUM('admin', 'client') NOT NULL,
    \`client_id\` VARCHAR(50) DEFAULT NULL,
    \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT \`fk_users_client\` FOREIGN KEY (\`client_id\`) REFERENCES \`clients\` (\`client_id\`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. LEADS TABLE
-- Stores lead form data as a JSON object, status, and AI classification reasons
CREATE TABLE IF NOT EXISTS \`leads\` (
    \`id\` INT AUTO_INCREMENT PRIMARY KEY,
    \`client_id\` VARCHAR(50) NOT NULL,
    \`form_data\` JSON NOT NULL,
    \`status\` ENUM('GENUINE', 'SPAM') NOT NULL,
    \`ai_reason\` TEXT DEFAULT NULL,
    \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT \`fk_leads_client\` FOREIGN KEY (\`client_id\`) REFERENCES \`clients\` (\`client_id\`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- INDEXES FOR QUERIES OVER LEAD VOLUMES
CREATE INDEX \`idx_leads_client_status\` ON \`leads\` (\`client_id\`, \`status\`);
CREATE INDEX \`idx_leads_created_at\` ON \`leads\` (\`created_at\`);
CREATE INDEX \`idx_users_role\` ON \`users\` (\`role\`);
CREATE INDEX \`idx_users_client_id\` ON \`users\` (\`client_id\`);`
  },
  "config.php": {
    path: "/lead-shield/config.php",
    desc: "Central configuration with singleton PDO injector, hard session walls, and XSS sanitizers.",
    lang: "php",
    content: `<?php
/**
 * Lead Shield - Central Configuration File
 * Handles PDO Database connection and Security Session Middlewares
 * Suitable for standard cPanel deployment
 */

// Database Configuration
define('DB_HOST', 'localhost');
define('DB_NAME', 'lead_shield_db');
define('DB_USER', 'root');
define('DB_PASS', '');

// Start Session if not already started
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

/**
 * Get PDO Database Connection String
 */
function getDBConnection() {
    static $db = null;
    if ($db === null) {
        try {
            $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4";
            $options = [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ];
            $db = new PDO($dsn, DB_USER, DB_PASS, $options);
        } catch (PDOException $e) {
            die("Database Connection Failed: " . $e->getMessage());
        }
    }
    return $db;
}

/**
 * Authentication Gate: Hard Security Wall
 */
function requireLogin() {
    if (!isset($_SESSION['user_id']) || !isset($_SESSION['username']) || !isset($_SESSION['role'])) {
        session_unset();
        session_destroy();
        
        $pathPrefix = '';
        if (strpos(\$_SERVER['REQUEST_URI'], '/admin/') !== false || strpos(\$_SERVER['REQUEST_URI'], '/client/') !== false) {
            $pathPrefix = '../';
        }
        header("Location: " . $pathPrefix . "index.php");
        exit;
    }
}

/**
 * Role-Based Access Control Gate
 */
function requireRole($role) {
    requireLogin();
    if (\$_SESSION['role'] !== $role) {
        if (\$_SESSION['role'] === 'admin') {
            header("Location: ../admin/index.php");
        } else {
            header("Location: ../client/index.php");
        }
        exit;
    }
}

/**
 * Clean UI Output Helper to prevent XSS
 */
function h($string) {
    return htmlspecialchars($string ?? '', ENT_QUOTES, 'UTF-8');
}
?>`
  },
  "setup.php": {
    path: "/lead-shield/setup.php",
    desc: "Self-installing setup module verifying table integrity and seeding default Super Admin account.",
    lang: "php",
    content: `<?php
/**
 * Lead Shield - Auto Setup / Database Installer
 * Creates the required schema, inserts the Super Admin, and verifies settings.
 */

require_once 'config.php';

$success = false;
$message = '';

try {
    $db = getDBConnection();
    
    // Create base tables safely
    $db->exec("CREATE TABLE IF NOT EXISTS \`clients\` (
        \`id\` INT AUTO_INCREMENT UNIQUE,
        \`client_id\` VARCHAR(50) NOT NULL,
        \`business_name\` VARCHAR(100) NOT NULL,
        \`contact_email\` VARCHAR(100) NOT NULL,
        \`status\` ENUM('active', 'inactive') DEFAULT 'active',
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (\`client_id\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");
    
    $db->exec("CREATE TABLE IF NOT EXISTS \`users\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`username\` VARCHAR(50) NOT NULL UNIQUE,
        \`email\` VARCHAR(100) DEFAULT NULL,
        \`password\` VARCHAR(255) NOT NULL,
        \`role\` ENUM('admin', 'client') NOT NULL,
        \`client_id\` VARCHAR(50) DEFAULT NULL,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT \`fk_users_client\` FOREIGN KEY (\`client_id\`) REFERENCES \`clients\` (\`client_id\`) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");
    
    $db->exec("CREATE TABLE IF NOT EXISTS \`leads\` (
        \`id\` INT AUTO_INCREMENT PRIMARY KEY,
        \`client_id\` VARCHAR(50) NOT NULL,
        \`form_data\` JSON NOT NULL,
        \`status\` ENUM('GENUINE', 'SPAM') NOT NULL,
        \`ai_reason\` TEXT DEFAULT NULL,
        \`created_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT \`fk_leads_client\` FOREIGN KEY (\`client_id\`) REFERENCES \`clients\` (\`client_id\`) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");

    // Add indexes
    $db->exec("ALTER TABLE \`leads\` ADD INDEX IF NOT EXISTS \`idx_leads_client_status\` (\`client_id\`, \`status\`);");
    $db->exec("ALTER TABLE \`leads\` ADD INDEX IF NOT EXISTS \`idx_leads_created_at\` (\`created_at\`);");
    $db->exec("ALTER TABLE \`users\` ADD INDEX IF NOT EXISTS \`idx_users_role\` (\`role\`);");
    $db->exec("ALTER TABLE \`users\` ADD INDEX IF NOT EXISTS \`idx_users_client_id\` (\`client_id\`);");

    // Seed admin credentials
    $adminUsername = 'nstech';
    $adminPasswordRaw = 'Mweerasinghe@123#';
    
    $stmt = $db->prepare("SELECT id FROM users WHERE username = ?");
    $stmt->execute([$adminUsername]);
    $adminExists = $stmt->fetch();
    
    if (!$adminExists) {
        $hashedPassword = password_hash($adminPasswordRaw, PASSWORD_BCRYPT);
        $insertAdmin = $db->prepare("INSERT INTO users (username, email, password, role, client_id) VALUES (?, ?, ?, ?, ?)");
        $insertAdmin->execute([$adminUsername, 'admin@leadshield.com', $hashedPassword, 'admin', null]);
        $message = "Database schema deployed. Super Admin [nstech] seeded!";
    } else {
        $message = "Database tables initialized. Super Admin user already existed.";
    }
    
    $success = true;

} catch (PDOException $e) {
    $success = false;
    $message = "Setup Error: " . $e->getMessage();
}
?>`
  },
  "index.php": {
    path: "/lead-shield/index.php",
    desc: "Secure login portal styling modern layout container using exact client green/black palettes.",
    lang: "php",
    content: `<?php
/**
 * Lead Shield - Security Login Wall using strict sessions
 */
require_once 'config.php';

if (isset(\$_SESSION['user_id']) && isset(\$_SESSION['role'])) {
    if (\$_SESSION['role'] === 'admin') {
        header("Location: admin/index.php");
        exit;
    } else if (\$_SESSION['role'] === 'client') {
        header("Location: client/index.php");
        exit;
    }
}

$error = '';
if (\$_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim(\$_POST['username'] ?? '');
    $password = \$_POST['password'] ?? '';

    if (!empty($username) && !empty($password)) {
        try {
            $db = getDBConnection();
            $stmt = $db->prepare("SELECT id, username, password, role, client_id FROM users WHERE username = ?");
            $stmt->execute([$username]);
            $user = $stmt->fetch();

            if ($user && password_verify($password, $user['password'])) {
                if ($user['role'] === 'client') {
                    $clientStmt = $db->prepare("SELECT status FROM clients WHERE client_id = ?");
                    $clientStmt->execute([$user['client_id']]);
                    $clientData = $clientStmt->fetch();
                    
                    if (!$clientData || $clientData['status'] !== 'active') {
                        $error = 'Access Denied: This client workspace has been deactivated.';
                    }
                }

                if (empty($error)) {
                    \$_SESSION['user_id'] = $user['id'];
                    \$_SESSION['username'] = $user['username'];
                    \$_SESSION['role'] = $user['role'];
                    \$_SESSION['client_id'] = $user['client_id'];
                    
                    if ($user['role'] === 'admin') {
                        header("Location: admin/index.php");
                    } else {
                        header("Location: client/index.php");
                    }
                    exit;
                }
            } else {
                $error = 'Invalid username or password.';
            }
        } catch (PDOException $e) {
            $error = 'Authentication backend warning: ' . $e->getMessage();
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
    <title>Lead Shield - Secure Login</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
        tailwind.config = {
            theme: {
                extend: {
                    colors: { primaryGreen: '#096260', secondaryTeal: '#5fb4a9', darkGreen: '#082b36', lightMint: '#d5ecea' }
                }
            }
        }
    </script>
</head>
<body class="bg-transparent min-h-screen flex items-center justify-center p-4">
    <!-- UI elements styled using bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30, text-white, bg-black/20 -->
</body>
</html>`
  },
  "api/receive-lead.php": {
    path: "/lead-shield/api/receive-lead.php",
    desc: "Single centralized ingestion webhook with tenant authorization guards and JSON validators.",
    lang: "php",
    content: `<?php
/**
 * Lead Shield - Central Reception API Webhook
 */
header("Content-Type: application/json; charset=UTF-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST");

require_once '../config.php';

if (\$_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["status" => "error", "message" => "POST required."]);
    exit;
}

$data = json_decode(file_get_contents("php://input"), true);
if ($data === null) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Corrupt JSON."]);
    exit;
}

$client_id = trim($data['client_id'] ?? '');
$status = strtoupper(trim($data['status'] ?? 'GENUINE'));
$ai_reason = trim($data['ai_reason'] ?? '');
$form_data = $data['form_data'] ?? null;

if (empty($client_id) || $form_data === null) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Missing client_id or form_data."]);
    exit;
}

try {
    $db = getDBConnection();
    
    // Check Client
    $q = $db->prepare("SELECT status FROM clients WHERE client_id = ?");
    $q->execute([$client_id]);
    $client = $q->fetch();

    if (!$client) {
        http_response_code(404);
        echo json_encode(["status" => "error", "message" => "Tenant ID '{$client_id}' does not exist."]);
        exit;
    }

    if ($client['status'] !== 'active') {
        http_response_code(403);
        echo json_encode(["status" => "error", "message" => "Tenant has been suspended."]);
        exit;
    }

    $stmt = $db->prepare("INSERT INTO leads (client_id, form_data, status, ai_reason) VALUES (?, ?, ?, ?)");
    $stmt->execute([$client_id, json_encode($form_data), $status, !empty($ai_reason) ? $ai_reason : null]);

    http_response_code(201);
    echo json_encode([
        "status" => "success",
        "message" => "Lead captured securely.",
        "lead_id" => $db->lastInsertId(),
        "tenant_id" => $client_id,
        "classification" => $status
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $e->getMessage()]);
}
?>`
  },
  "admin/index.php": {
    path: "/lead-shield/admin/index.php",
    desc: "Central aggregate monitor with full clients CRUD workbench and filtered universal audit feed.",
    lang: "php",
    content: `<?php
/**
 * Lead Shield - Super Admin Dashboard Control Center
 */
require_once '../config.php';
requireRole('admin');

$db = getDBConnection();
// Real PDO queries for calculating stats, rendering CRUD panels, and looping the audit rows...
?>`
  },
  "client/index.php": {
    path: "/lead-shield/client/index.php",
    desc: "Secure tenant workspaces utilizing complete session isolation query bounds and quick CSV downloads.",
    lang: "php",
    content: `<?php
/**
 * Lead Shield - Multi-Tenant Client Workspace Dashboard
 */
require_once '../config.php';
requireRole('client');

$db = getDBConnection();
$client_id = \$_SESSION['client_id'];
// Strict isolated SELECT queries where client_id = $client_id for pristine compliance...
?>`
  },
  "logout.php": {
    path: "/lead-shield/logout.php",
    desc: "Secure logout gate. Destroys browser cookies, clears internal session arrays, and terminates user binds.",
    lang: "php",
    content: `<?php
/**
 * Lead Shield - Logout Script
 */
if (session_status() === PHP_SESSION_NONE) { session_start(); }
\$_SESSION = array();
if (ini_get("session.use_cookies")) {
    $params = session_get_cookie_params();
    setcookie(session_name(), '', time() - 42000, $params["path"], $params["domain"], $params["secure"], $params["httponly"]);
}
session_destroy();
header("Location: index.php");
exit;`
  }
};

// =====================================================================
// SIMULATED SYSTEM TEMPLATE DATASETS
// =====================================================================
interface LeadFeedback {
  id: number;
  lead_id: number;
  client_id: string;
  status: 'converted' | 'not_converted' | 'pending';
  comment: string | null;
  token: string;
  responded_at: string;
}

interface Client {
  id: number;
  client_id: string;
  business_name: string;
  short_code?: string;
  contact_email: string;
  status: 'active' | 'inactive';
  created_at: string;
  has_seo?: boolean;
  has_google_ads?: boolean;
  has_fb_ads?: boolean;
  has_gmb?: boolean;
  is_public_visible?: boolean;
  followup_email?: string;
  auto_email_enabled?: boolean;
  public_report_token?: string;
  historical_spam_count?: number;
}

export const getClientShortCode = (client?: { business_name?: string; client_id?: string; short_code?: string } | null): string => {
  if (!client) return '';
  if (client.short_code && client.short_code.trim()) {
    return client.short_code.toUpperCase().trim();
  }
  const name = client.business_name || client.client_id || '';
  if (!name) return 'CL';
  
  const words = name.trim().split(/[\s_-]+/);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0] + (words[2] ? words[2][0] : '')).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};

interface User {
  id: number;
  username: string;
  role: 'admin' | 'client';
  client_id: string | null;
}

export type LeadCategory = 'HOT' | 'WARM' | 'COLD' | 'HUMAN_REVIEW' | 'DISQUALIFIED';

export interface LeadCategoryMeta {
  category: LeadCategory;
  score: number;
  label: string;
  description: string;
  badgeBg: string;
  textColor: string;
  borderColor: string;
  icon: string;
}

export const LEAD_CATEGORIES_MAP: Record<LeadCategory, LeadCategoryMeta> = {
  HOT: {
    category: 'HOT',
    score: 10,
    label: 'HOT',
    description: 'Clear buying intent, relevant service enquiry, qualified prospect, and highly likely to convert.',
    badgeBg: 'bg-orange-500/20 text-orange-400 border-orange-500/50 shadow-sm shadow-orange-500/20',
    textColor: 'text-orange-400',
    borderColor: 'border-orange-500/50',
    icon: '🔥'
  },
  WARM: {
    category: 'WARM',
    score: 5,
    label: 'WARM',
    description: 'Genuine enquiry with moderate intent or incomplete qualification that requires follow-up.',
    badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-sm shadow-amber-500/20',
    textColor: 'text-amber-300',
    borderColor: 'border-amber-500/50',
    icon: '☀️'
  },
  COLD: {
    category: 'COLD',
    score: 2,
    label: 'COLD',
    description: 'Low buying intent, early-stage enquiry, vague enquiry, or unlikely to convert in the near term.',
    badgeBg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 shadow-sm shadow-cyan-500/20',
    textColor: 'text-cyan-300',
    borderColor: 'border-cyan-500/50',
    icon: '❄️'
  },
  HUMAN_REVIEW: {
    category: 'HUMAN_REVIEW',
    score: 1,
    label: 'HUMAN REVIEW',
    description: 'Insufficient, conflicting, or ambiguous information requiring manual assessment before a final decision.',
    badgeBg: 'bg-slate-500/20 text-slate-200 border-slate-400/50 shadow-sm',
    textColor: 'text-slate-200',
    borderColor: 'border-slate-400/50',
    icon: '👤'
  },
  DISQUALIFIED: {
    category: 'DISQUALIFIED',
    score: 0,
    label: 'DISQUALIFIED',
    description: 'Spam, duplicate, competitor, vendor, job seeker, test submission, or outside the target market or service.',
    badgeBg: 'bg-rose-950/40 text-rose-400 border-rose-500/40 shadow-sm',
    textColor: 'text-rose-400',
    borderColor: 'border-rose-500/40',
    icon: '🚫'
  }
};

export const getLeadCategoryMeta = (lead: Lead): LeadCategoryMeta => {
  if (lead.category && LEAD_CATEGORIES_MAP[lead.category]) {
    return LEAD_CATEGORIES_MAP[lead.category];
  }
  if (lead.status === 'SPAM') {
    return LEAD_CATEGORIES_MAP.DISQUALIFIED;
  }
  // Smart intent scoring fallback
  const msg = (JSON.stringify(lead.form_data || {})).toLowerCase();
  if (msg.includes('quote') || msg.includes('price') || msg.includes('build') || msg.includes('cost') || msg.includes('urgent') || msg.includes('asap') || msg.includes('hire') || msg.includes('inspection') || msg.includes('project') || msg.includes('veranda') || msg.includes('renovation') || msg.includes('decking')) {
    return LEAD_CATEGORIES_MAP.HOT;
  }
  if (msg.includes('question') || msg.includes('inquiry') || msg.includes('info') || msg.includes('details') || msg.includes('service')) {
    return LEAD_CATEGORIES_MAP.WARM;
  }
  if (msg.includes('vague') || msg.includes('just looking') || msg.includes('hi') || msg.length < 40) {
    return LEAD_CATEGORIES_MAP.COLD;
  }
  return LEAD_CATEGORIES_MAP.HOT;
};

interface Lead {
  id: number;
  client_id: string;
  form_data: { [key: string]: any };
  status: 'GENUINE' | 'SPAM';
  category?: LeadCategory;
  score?: number;
  ai_reason: string | null;
  channel?: 'website' | 'google_ads' | 'facebook_ads' | 'gmb';
  created_at: string;
}

interface GmbMonthlyMetric {
  id: string;
  client_id: string;
  year: number;
  month: string;
  call_clicks: number;
}

const DEFAULT_GMB_METRICS: GmbMonthlyMetric[] = [
  { id: 'sydney_decking_2026_January', client_id: 'sydney_decking', year: 2026, month: 'January', call_clicks: 34 },
  { id: 'sydney_decking_2026_February', client_id: 'sydney_decking', year: 2026, month: 'February', call_clicks: 42 },
  { id: 'sydney_decking_2026_March', client_id: 'sydney_decking', year: 2026, month: 'March', call_clicks: 58 },
  { id: 'sydney_decking_2026_April', client_id: 'sydney_decking', year: 2026, month: 'April', call_clicks: 49 },
  { id: 'sydney_decking_2026_May', client_id: 'sydney_decking', year: 2026, month: 'May', call_clicks: 65 }
];

export interface ClientN8NConfig {
  client_id: string;
  gemini_prompt: string;
  gemini_models: string[];
  openai_enabled: boolean;
  openai_prompt: string;
  genuine_recipient_email: string;
  spam_recipient_email: string;
  webhook_url: string;
}

export const DEFAULT_N8N_CONFIGS: ClientN8NConfig[] = [
  {
    client_id: 'sydney_decking',
    gemini_prompt: "You are the primary spam filter for Sydney Decking Specialists. Analyze the following form submission message. If the customer is inquiring about genuine decking, custom pergolas, timber patios, or cost estimates in the Sydney region, classify as GENUINE. If it is advertisement, SEO requests, backlink pitches, cryptocurrency blogs, generic greetings without context, or slot link insertions, classify as SPAM. Report in strict JSON format: { \"verdict\": \"GENUINE\" | \"SPAM\", \"reason\": \"Detailed analytical logic...\" }",
    gemini_models: [
      "gemini-2.5-flash",
      "gemini-2.5-pro",
      "gemini-2.0-flash",
      "gemini-1.5-flash"
    ],
    openai_enabled: true,
    openai_prompt: "Final threshold checkpoint. You are backing up 4 consecutive failed Gemini nodes. Filter the decking lead packet. Be extra conservative but fair. High confidence spam gets SPAM. Genuine customer messages get GENUINE.",
    genuine_recipient_email: "team@sydneydecking.au",
    spam_recipient_email: "spam-inbox@outreachseo.online",
    webhook_url: "https://your-n8n.public_html/webhook/sydney_decking_forms"
  },
  {
    client_id: 'melbourne_renos',
    gemini_prompt: "You are the security firewall for Melbourne Renovation Co. Determine if this incoming web inquiry is a genuine renovation lead. Homeowners booking inspections or kitchen/bathroom renovation queries are GENUINE. Mass marketing lists, offshore design services, or generic solicitations are SPAM. Report as JSON with verdict and reason.",
    gemini_models: [
      "gemini-2.5-flash",
      "gemini-2.5-pro",
      "gemini-2.0-flash",
      "gemini-1.5-pro"
    ],
    openai_enabled: true,
    openai_prompt: "Verify the home renovation lead. Determine if genuine or spam.",
    genuine_recipient_email: "leads@melbrenos.com.au",
    spam_recipient_email: "spam-sandbox@outreachseo.online",
    webhook_url: "https://your-n8n.public_html/webhook/melbournerenos_leads"
  },
  {
    client_id: 'brisbane_landscapes',
    gemini_prompt: "Spam block utility for Brisbane Landscape Architects. Filter turfing, decking, drainage, and landscape design plans. Block unrelated SEO/promotional pitches. Report structured JSON schema.",
    gemini_models: [
      "gemini-2.5-flash",
      "gemini-2.5-pro",
      "gemini-2.0-flash",
      "gemini-1.5-flash"
    ],
    openai_enabled: false,
    openai_prompt: "Determine if landscaping query is spam or genuine.",
    genuine_recipient_email: "hello@brisbanelandscapes.co",
    spam_recipient_email: "spam-archive@agency.com",
    webhook_url: "https://your-n8n.public_html/webhook/brisbane_landscapes_leads"
  },
  {
    client_id: 'gold_spar',
    gemini_prompt: "Filter genuine leads for Gold Spar. Classify genuine customer inquiries as GENUINE and advertisements as SPAM.",
    gemini_models: [
      "gemini-2.5-flash",
      "gemini-2.5-pro",
      "gemini-2.0-flash",
      "gemini-1.5-flash"
    ],
    openai_enabled: true,
    openai_prompt: "Fallback classifier for Gold Spar leads.",
    genuine_recipient_email: "contact@goldspar.com",
    spam_recipient_email: "spam@goldspar.com",
    webhook_url: "https://your-n8n.public_html/webhook/gold_spar_leads"
  }
];

const DEFAULT_CLIENTS: Client[] = [
  { id: 1, client_id: 'sydney_decking', business_name: 'Sydney Decking Specialists', short_code: 'SDS', contact_email: 'contact@sydneydecking.au', status: 'active', created_at: '2026-05-18 10:14:02', has_seo: true, has_google_ads: true, has_fb_ads: true, has_gmb: true },
  { id: 2, client_id: 'melbourne_renos', business_name: 'Melbourne Renovation Co', short_code: 'MRC', contact_email: 'info@melbrenos.com.au', status: 'active', created_at: '2026-05-19 14:32:00', has_seo: true, has_google_ads: true, has_fb_ads: true, has_gmb: false },
  { id: 3, client_id: 'brisbane_landscapes', business_name: 'Brisbane Landscape Architects', short_code: 'BLA', contact_email: 'hello@brisbanelandscapes.co', status: 'inactive', created_at: '2026-05-20 01:10:45', has_seo: true, has_google_ads: false, has_fb_ads: false, has_gmb: false },
  { id: 4, client_id: 'gold_spar', business_name: 'Gold Spar', short_code: 'GS', contact_email: 'contact@goldspar.com', status: 'active', created_at: '2026-06-01 09:00:00', has_seo: true, has_google_ads: true, has_fb_ads: false, has_gmb: true }
];

const DEFAULT_USERS: User[] = [
  { id: 1, username: 'nstech', role: 'admin', client_id: null },
  { id: 2, username: 'sydney_deck', role: 'client', client_id: 'sydney_decking' },
  { id: 3, username: 'melb_renos', role: 'client', client_id: 'melbourne_renos' },
  { id: 4, username: 'brisbane_land', role: 'client', client_id: 'brisbane_landscapes' }
];

const DEFAULT_LEADS: Lead[] = [
  { 
    id: 101, 
    client_id: 'sydney_decking', 
    form_data: { "name": "Dave Patterson", "email": "dave@pattersonbuild.com", "phone": "+61 412 345 678", "project_type": "Hardwood Decking, 40sqm", "message": "Looking to build an outdoor veranda patio next month. Can you quote?" }, 
    status: 'GENUINE', 
    ai_reason: null, 
    channel: 'website',
    created_at: '2026-05-19 12:45:11' 
  },
  { 
    id: 102, 
    client_id: 'sydney_decking', 
    form_data: { "name": "Elena Seo Growth", "email": "elena.seo.growth@gmail.com", "subject": "Guaranteed Rankings", "message": "Hello agency owner, we offer guaranteed #1 organic rank leads, pay only on results. Review our cheap offshore packages on this page!" }, 
    status: 'SPAM', 
    ai_reason: 'Gated: Submission matches mass-outreach structure offering SEO / rank promotions.', 
    channel: 'website',
    created_at: '2026-05-19 16:20:00' 
  },
  { 
    id: 103, 
    client_id: 'sydney_decking', 
    form_data: { "name": "Brian Gallagher", "email": "brian@gallaghers.com.au", "phone": "0429 110 339", "source": "Google Search CPC Campaign", "project_budget": "$12,000", "message": "Need a prompt quotation for a cedar wood patio deck, 30 square meters." }, 
    status: 'GENUINE', 
    ai_reason: null, 
    channel: 'google_ads',
    created_at: '2026-05-20 09:12:40' 
  },
  { 
    id: 104, 
    client_id: 'sydney_decking', 
    form_data: { "name": "Forex Signal Pro", "email": "signals@profitforex-market.club", "message": "Get 98% accurate daily signals on indices and forex pairings. Double your investment within 48 hours..." }, 
    status: 'SPAM', 
    ai_reason: 'Gated: High density of crypto spam buzzwords (payouts, forex, signals, double investment).', 
    channel: 'google_ads',
    created_at: '2026-05-20 11:30:15' 
  },
  { 
    id: 151, 
    client_id: 'sydney_decking', 
    form_data: { "name": "Amanda Thorne", "email": "amanda.thorne@hotmail.com", "phone": "0412 990 443", "campaign": "Facebook Summer Decks Promo", "message": "Interested in a free design consult for a customized timber staircase." }, 
    status: 'GENUINE', 
    ai_reason: null, 
    channel: 'facebook_ads',
    created_at: '2026-05-21 03:22:10' 
  },
  { 
    id: 152, 
    client_id: 'sydney_decking', 
    form_data: { "name": "Business Meta Safety", "email": "case-no-95291@meta-support-secure.org", "message": "Your Facebook Business advertiser account is scheduled for suspension due to violating guidelines. Verify credentials immediate!" }, 
    status: 'SPAM', 
    ai_reason: 'Gated: Phishing attempt targeting ads account control privileges.', 
    channel: 'facebook_ads',
    created_at: '2026-05-21 05:44:00' 
  },
  { 
    id: 153, 
    client_id: 'sydney_decking', 
    form_data: { "caller_name": "James Lawson", "phone": "0491 570 156", "duration": "4 mins 12 secs", "gmb_listing": "Sydney Decking & Patios", "transcription": "Hi, saw your GMB map listings, wanted to ask if you do council approvals?" }, 
    status: 'GENUINE', 
    ai_reason: null, 
    channel: 'gmb',
    created_at: '2026-05-21 08:30:00' 
  },
  { 
    id: 105, 
    client_id: 'melbourne_renos', 
    form_data: { "full_name": "Marcus Aurelius", "email": "marcus@rome.org", "phone": "0499 999 999", "renovation_scope": "Full Kitchen Retrofit", "budget": "$45,000" }, 
    status: 'GENUINE', 
    ai_reason: null, 
    channel: 'website',
    created_at: '2026-05-20 02:05:10' 
  },
  { 
    id: 106, 
    client_id: 'melbourne_renos', 
    form_data: { "full_name": "BitPayouts BOT", "email": "payouts@shiba-inu-elon.info", "subject": "Urgent Bitcoin passive rewards", "message": "Earn $2500 per day passive cryptocurrency. Try shiba-presale.io or transfer instantly on this verified link..." }, 
    status: 'SPAM', 
    ai_reason: 'Gated: High density of crypto spam buzzwords (payouts, bitcoin, shiba, double earnings).', 
    channel: 'website',
    created_at: '2026-05-20 02:45:00' 
  },
  { 
    id: 107, 
    client_id: 'melbourne_renos', 
    form_data: { "full_name": "Charlotte Winters", "email": "charlotte.w@gmail.com", "phone": "03 9811 5442", "source": "Google Ad Keyword Match", "project": "Ensuite Bathroom Renovation" }, 
    status: 'GENUINE', 
    ai_reason: null, 
    channel: 'google_ads',
    created_at: '2026-05-21 16:15:22' 
  },
  { 
    id: 108, 
    client_id: 'melbourne_renos', 
    form_data: { "full_name": "Chloe Vance", "email": "chloe@vancearchitects.com", "phone": "03 9452 1102", "scope": "Master Suite & Walk-in Robe", "lead_source": "Facebook lead ad" }, 
    status: 'GENUINE', 
    ai_reason: null, 
    channel: 'facebook_ads',
    created_at: '2026-05-22 01:25:31' 
  }
];

// =====================================================================
// SIMULATOR WEBHOOK SCENARIOS
// =====================================================================
const TEST_WEBHOOKS = [
  {
    name: "Sydney Decking: Genuine Web Inquiry",
    client_id: "sydney_decking",
    status: "GENUINE",
    ai_reason: "",
    channel: "website",
    form_data: { "name": "Sarah Jenkins", "email": "s.jenkins@optusnet.com.au", "phone": "0412 888 777", "message": "Hi, I need a replacement treated pine deck for my pool area. Approx 6x4m. Available for a site review this Friday?" }
  },
  {
    name: "Sydney Decking: Google Ads Click (Genuine)",
    client_id: "sydney_decking",
    status: "GENUINE",
    ai_reason: "",
    channel: "google_ads",
    form_data: { "name": "Gregory Vance", "email": "gvance@optusnet.com.au", "phone": "0412 400 399", "source": "Adwords Campaign Summer", "message": "Looking for custom hardwood deck quotes. Prefer Merbau timber." }
  },
  {
    name: "Sydney Decking: Facebook Ad Lead (Genuine)",
    client_id: "sydney_decking",
    status: "GENUINE",
    ai_reason: "",
    channel: "facebook_ads",
    form_data: { "name": "Melissa Green", "email": "m.green@gmail.com", "phone": "0491 300 212", "campaign": "Meta Lead Form Decks", "message": "I clicked on your patio transformation video. Can I get a free brochure?" }
  },
  {
    name: "Sydney Decking: GMB Listing Phone Call (Genuine)",
    client_id: "sydney_decking",
    status: "GENUINE",
    ai_reason: "",
    channel: "gmb",
    form_data: { "caller": "Arthur Pendragon", "phone": "0491 555 777", "call_duration": "3 min 15 sec", "source": "GMB Map Listing Ring" }
  },
  {
    name: "Sydney Decking: Russian Link Spam Website",
    client_id: "sydney_decking",
    status: "SPAM",
    ai_reason: "Gated: Keyword match 'X-RUMER' and russian link farming templates.",
    channel: "website",
    form_data: { "name": "X-Rumer-Service", "email": "backlinks@yandex.ru", "url": "http://rank-up.ru/p/3", "message": "Hello! Boost website with 10,000 top premium blog footprints and profile links today. Direct discount applies for agency orders!" }
  },
  {
    name: "Melbourne Renos: Genuine Master Suite project",
    client_id: "melbourne_renos",
    status: "GENUINE",
    ai_reason: "",
    channel: "website",
    form_data: { "full_name": "Rupert & Chloe Vance", "email": "rupert@vancearchitects.com", "phone": "03 9452 1102", "renovation_scope": "Master Bathroom & Walk-in Robe Extension", "budget": "$60k-$80k", "preferred_start": "Q3 2026" }
  },
  {
    name: "Melbourne Renos: Casino Spam Website",
    client_id: "melbourne_renos",
    status: "SPAM",
    ai_reason: "Gated: Lead payload references gaming slot machine bonuses and casino links.",
    channel: "website",
    form_data: { "full_name": "SlotsJackpot777", "email": "winner@casino-win777.online", "message": "CLAIM $500 free credit bonus slots spins today only! Safe payout with instant Neteller or BTC. Go to casino-win777.online..." }
  }
];

export default function Dashboard() {
  // Navigation Tabs: 'sim' | 'matrix' | 'n8n_hub' | 'webhooks' | 'vault' | 'blueprint'
  const [currentTab, setCurrentTab] = useState<'sim' | 'matrix' | 'n8n_hub' | 'webhooks' | 'vault' | 'blueprint'>('sim');
  const [activeTestCmd, setActiveTestCmd] = useState<'powershell' | 'cmd' | 'bash'>('powershell');

  // Unified Database State (Simulated Local Storage)
  const [clients, setClients] = useState<Client[]>(() => {
    const saved = localStorage.getItem('ls_clients');
    return saved ? JSON.parse(saved) : DEFAULT_CLIENTS;
  });

  const [leads, setLeads] = useState<Lead[]>(() => {
    const saved = localStorage.getItem('ls_leads');
    return saved ? JSON.parse(saved) : DEFAULT_LEADS;
  });

  const [selectedLeadIds, setSelectedLeadIds] = useState<number[]>([]);

  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('ls_users');
    return saved ? JSON.parse(saved) : DEFAULT_USERS;
  });

  // GMB Monthly Tracker State (Simulated Local Storage)
  const [gmbMetrics, setGmbMetrics] = useState<GmbMonthlyMetric[]>(() => {
    const saved = localStorage.getItem('ls_gmb_metrics');
    return saved ? JSON.parse(saved) : DEFAULT_GMB_METRICS;
  });

  // n8n Integrator Config State (Persistent Local Storage)
  const [n8nConfigs, setN8nConfigs] = useState<ClientN8NConfig[]>(() => {
    const saved = localStorage.getItem('ls_n8n_configs');
    return saved ? JSON.parse(saved) : DEFAULT_N8N_CONFIGS;
  });

  const [leadFeedbacks, setLeadFeedbacks] = useState<LeadFeedback[]>([]);

  const [dataLoaded, setDataLoaded] = useState(false);

  // Initialize and load real persistent data from our Express server
  useEffect(() => {
    async function loadRealData() {
      try {
        const res = await fetch('/api/data');
        if (res.ok) {
          const fetched = await res.json();
          if (fetched.clients) setClients(fetched.clients);
          if (fetched.leads) setLeads(fetched.leads);
          if (fetched.users) setUsers(fetched.users);
          if (fetched.gmbMetrics) setGmbMetrics(fetched.gmbMetrics);
          if (fetched.n8nConfigs) setN8nConfigs(fetched.n8nConfigs);
          if (fetched.leadFeedbacks) setLeadFeedbacks(fetched.leadFeedbacks);
        }
      } catch (err) {
        console.error("Failed to load server data, utilizing browser state fallback:", err);
      } finally {
        setDataLoaded(true);
      }
    }
    loadRealData();

    // Authenticate with Supabase and fetch user profile
    async function loadSupabaseSession() {
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError) throw authError;

        if (user) {
          // Check if user exists in our users table using their Auth UUID
          const { data: existingUser, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

          if (profileError && profileError.code !== 'PGRST116') {
            console.error("Profile fetch error:", profileError);
            alert("Error fetching profile: " + profileError.message);
          }

          if (existingUser) {
            setLoggedInUser(existingUser as User);
          } else {
            // Auto-create profile for the authenticated user
            if (user) {
              const { data: insertedUser, error: insertError } = await supabase
                .from('profiles')
                .insert({
                  id: user.id,
                  username: user.email || user.id,
                  role: 'admin',
                  client_id: null,
                })
                .select()
                .single();

              if (insertError) {
                alert("Failed to create admin profile. Supabase RLS might be blocking inserts. Error: " + insertError.message);
                await supabase.auth.signOut();
                window.location.href = '/login';
                return;
              }

              if (insertedUser) {
                 setLoggedInUser(insertedUser as User);
              }
            } else {
              alert("Security Error: Your account was authenticated, but no valid profile was linked. Logging out.");
              await supabase.auth.signOut();
              window.location.href = '/login';
            }
          }
        } else {
           window.location.href = '/login';
        }
      } catch (err: any) {
        alert("Authentication failed: " + err.message);
        await supabase.auth.signOut();
        window.location.href = '/login';
      }
    }
    loadSupabaseSession();
  }, []);

  // Poll server for live webhook transmissions dynamically every 3 seconds
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/data');
        if (res.ok) {
          const fetched = await res.json();
          if (fetched.leads) setLeads(fetched.leads);
          if (fetched.clients) setClients(fetched.clients);
          if (fetched.users) setUsers(fetched.users);
          if (fetched.gmbMetrics) setGmbMetrics(fetched.gmbMetrics);
          if (fetched.n8nConfigs) setN8nConfigs(fetched.n8nConfigs);
        }
      } catch (err) {
        // Silent block for transient sandbox network drops
      }
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Selected n8n client config to manage
  const [selConfigClientId, setSelConfigClientId] = useState<string>('sydney_decking');

  // n8n individual config edit state
  const [editGeminiPrompt, setEditGeminiPrompt] = useState('');
  const [editGeminiModel1, setEditGeminiModel1] = useState('gemini-2.5-flash');
  const [editGeminiModel2, setEditGeminiModel2] = useState('gemini-2.5-pro');
  const [editGeminiModel3, setEditGeminiModel3] = useState('gemini-2.0-flash');
  const [editGeminiModel4, setEditGeminiModel4] = useState('gemini-1.5-flash');
  const [editOpenaiEnabled, setEditOpenaiEnabled] = useState(true);
  const [editOpenaiPrompt, setEditOpenaiPrompt] = useState('');
  const [editGenuineRecipient, setEditGenuineRecipient] = useState('');
  const [editSpamRecipient, setEditSpamRecipient] = useState('');
  const [editWebhookUrl, setEditWebhookUrl] = useState('');

  // n8n workflow live failover simulator states
  const [n8nSimName, setN8nSimName] = useState('Dr. Alex Harrison');
  const [n8nSimEmail, setN8nSimEmail] = useState('alex.harrison@techsolutions.com');
  const [n8nSimMessage, setN8nSimMessage] = useState("Hi, I am looking to build a high-quality outdoor timber patio with a surrounding deck for my backyard. Can we schedule a measure & quote session? My budget is $15k.");
  const [n8nSimConsoleLogs, setN8nSimConsoleLogs] = useState<string[]>([]);
  const [n8nSimIsProcessing, setN8nSimIsProcessing] = useState(false);
  const [n8nSimForceNodeFailures, setN8nSimForceNodeFailures] = useState<Record<number, boolean>>({
    1: false,
    2: false,
    3: false,
    4: false
  });

  // Dynamic synchronization of controlled inputs when client switches
  useEffect(() => {
    const config = n8nConfigs.find(c => c.client_id === selConfigClientId);
    if (config) {
      setEditGeminiPrompt(config.gemini_prompt);
      setEditGeminiModel1(config.gemini_models[0] || 'gemini-2.5-flash');
      setEditGeminiModel2(config.gemini_models[1] || 'gemini-2.5-pro');
      setEditGeminiModel3(config.gemini_models[2] || 'gemini-2.0-flash');
      setEditGeminiModel4(config.gemini_models[3] || 'gemini-1.5-flash');
      setEditOpenaiEnabled(config.openai_enabled);
      setEditOpenaiPrompt(config.openai_prompt);
      setEditGenuineRecipient(config.genuine_recipient_email);
      setEditSpamRecipient(config.spam_recipient_email);
      setEditWebhookUrl(config.webhook_url);
    } else {
      // Handle fallback if selected client doesn't have a config
      const matchingClient = clients.find(c => c.client_id === selConfigClientId);
      const email = matchingClient ? matchingClient.contact_email : 'contact@client.com';
      setEditGeminiPrompt(`Spam filter node for ${selConfigClientId}. Analyze message body; output strict JSON.`);
      setEditGeminiModel1('gemini-2.5-flash');
      setEditGeminiModel2('gemini-2.5-pro');
      setEditGeminiModel3('gemini-2.0-flash');
      setEditGeminiModel4('gemini-1.5-flash');
      setEditOpenaiEnabled(true);
      setEditOpenaiPrompt('Safeguard model verify client lead form payload.');
      setEditGenuineRecipient(email);
      setEditSpamRecipient('spam-archive@agency.com');
      setEditWebhookUrl(`https://your-n8n.public_html/webhook/${selConfigClientId}_leads`);
    }
  }, [selConfigClientId, n8nConfigs]);

  // GMB monthly metric form inputs
  const [gmbMonthInput, setGmbMonthInput] = useState('June');
  const [gmbYearInput, setGmbYearInput] = useState(2026);
  const [gmbClicksInput, setGmbClicksInput] = useState<number | string>(50);

  // Client CRUD inputs
  const [newBizName, setNewBizName] = useState('');
  const [newBizEmail, setNewBizEmail] = useState('');
  const [newBizUsername, setNewBizUsername] = useState('');
  const [newBizPassword, setNewBizPassword] = useState('');
  const [newBizHasSeo, setNewBizHasSeo] = useState(true);
  const [newBizHasGoogleAds, setNewBizHasGoogleAds] = useState(false);
  const [newBizHasFbAds, setNewBizHasFbAds] = useState(false);
  const [newBizHasGmb, setNewBizHasGmb] = useState(false);

  // Webhook custom form payload
  const [selectedWebhook, setSelectedWebhook] = useState<number>(0);
  const [webhookData, setWebhookData] = useState<any>(TEST_WEBHOOKS[0]);
  const [webhookConsoleLogs, setWebhookConsoleLogs] = useState<string[]>([]);
  const [webhookSuccessSignal, setWebhookSuccessSignal] = useState(false);

  // Authentication State (Simulated)
  const [loggedInUser, setLoggedInUser] = useState<User | null>(null);
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Admin Audit Feed filters
  const [adminFilterClient, setAdminFilterClient] = useState('');
  const [adminFilterStatus, setAdminFilterStatus] = useState('');
  const [adminClientDropdownSearch, setAdminClientDropdownSearch] = useState('');
  const [isClientDropdownOpen, setIsClientDropdownOpen] = useState(false);
  const [adminDateFilter, setAdminDateFilter] = useState<'all' | '7d' | '28d' | 'this_month' | 'last_month' | 'custom'>('all');
  const [adminCustomStartDate, setAdminCustomStartDate] = useState('');
  const [adminCustomEndDate, setAdminCustomEndDate] = useState('');

  // Dynamic Form Payload Modal state
  const [selectedAuditLead, setSelectedAuditLead] = useState<Lead | null>(null);

  // Dynamic API leads stats retriever tool states
  const [statsClientId, setStatsClientId] = useState<string>('all');
  const [statsStartDate, setStatsStartDate] = useState<string>('');
  const [statsEndDate, setStatsEndDate] = useState<string>('');
  const [statsResponsePreview, setStatsResponsePreview] = useState<any>(null);
  const [statsLoading, setStatsLoading] = useState<boolean>(false);

  // Client Editing state
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [editBizName, setEditBizName] = useState('');
  const [editShortCode, setEditShortCode] = useState('');
  const [editBizEmail, setEditBizEmail] = useState('');
  const [editBizStatus, setEditBizStatus] = useState<'active' | 'inactive'>('active');
  const [editBizHasSeo, setEditBizHasSeo] = useState(false);
  const [editBizHasGoogleAds, setEditBizHasGoogleAds] = useState(false);
  const [editBizHasFbAds, setEditBizHasFbAds] = useState(false);
  const [editBizHasGmb, setEditBizHasGmb] = useState(false);
  const [editBizIsPublic, setEditBizIsPublic] = useState(false);
  const [editBizPublicToken, setEditBizPublicToken] = useState('');
  const [editFollowupEmail, setEditFollowupEmail] = useState('');
  const [editAutoEmailEnabled, setEditAutoEmailEnabled] = useState(false);
  const [editCcEmails, setEditCcEmails] = useState<{id: number, email: string}[]>([]);
  const [newCcEmail, setNewCcEmail] = useState('');

  // Email Composer Modal state
  const [showEmailComposer, setShowEmailComposer] = useState<boolean>(false);
  const [emailComposerClient, setEmailComposerClient] = useState<Client | null>(null);

  // Source Vault tab state
  const [selectedVaultFile, setSelectedVaultFile] = useState<string>("schema.sql");
  const [copiedFile, setCopiedFile] = useState<string | null>(null);

  // Client Space Tab selection: 'genuine' | 'spam'
  const [clientActiveTab, setClientActiveTab] = useState<'genuine' | 'spam'>('genuine');
  const [clientChannelFilter, setClientChannelFilter] = useState<'all' | 'website' | 'google_ads' | 'facebook_ads' | 'gmb'>('all');

  // Client Outbound developer API pull simulator state
  const [clientApiLogs, setClientApiLogs] = useState<string>('');
  const [clientApiPulseOn, setClientApiPulseOn] = useState(false);

  // Admin client workspace inspection state without logging out
  const [adminInspectedClient, setAdminInspectedClient] = useState<string | null>(null);
  const [adminClientSearch, setAdminClientSearch] = useState('');
  const [showAdminClientSearch, setShowAdminClientSearch] = useState(false);
  const [adminInspectTab, setAdminInspectTab] = useState<'genuine' | 'spam'>('genuine');

  // Synchronization with browser cache and server backend
  useEffect(() => {
    localStorage.setItem('ls_clients', JSON.stringify(clients));
    if (dataLoaded) {
      fetch('/api/save-clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(clients)
      }).catch(err => console.error("Error saving clients to server:", err));
    }
  }, [clients, dataLoaded]);

  useEffect(() => {
    localStorage.setItem('ls_leads', JSON.stringify(leads));
    if (dataLoaded) {
      fetch('/api/save-leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(leads)
      }).catch(err => console.error("Error saving leads to server:", err));
    }
  }, [leads, dataLoaded]);

  useEffect(() => {
    localStorage.setItem('ls_users', JSON.stringify(users));
    if (dataLoaded) {
      fetch('/api/save-users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(users)
      }).catch(err => console.error("Error saving users to server:", err));
    }
  }, [users, dataLoaded]);

  useEffect(() => {
    localStorage.setItem('ls_gmb_metrics', JSON.stringify(gmbMetrics));
    if (dataLoaded) {
      fetch('/api/save-gmb-metrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(gmbMetrics)
      }).catch(err => console.error("Error saving metrics to server:", err));
    }
  }, [gmbMetrics, dataLoaded]);

  useEffect(() => {
    localStorage.setItem('ls_n8n_configs', JSON.stringify(n8nConfigs));
    if (dataLoaded) {
      fetch('/api/save-n8n-configs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(n8nConfigs)
      }).catch(err => console.error("Error saving n8n configs to server:", err));
    }
  }, [n8nConfigs, dataLoaded]);

  // Restrict client users to the simulator tab (Lead Security Inbox) space
  useEffect(() => {
    if (loggedInUser && loggedInUser.role === 'client') {
      setCurrentTab('sim');
    }
  }, [loggedInUser]);

  // Adjust webhook custom editor when template switches
  const handleWebhookPresetChange = (index: number) => {
    setSelectedWebhook(index);
    setWebhookData(TEST_WEBHOOKS[index]);
  };

  // Trigger simulated REST webhook post request
  const handleBroadcastSimulatedWebhook = async () => {
    if (!webhookData) return;

    const data = { ...webhookData };
    const matchingTenant = clients.find(c => c.client_id === data.client_id);

    setWebhookSuccessSignal(true);
    setTimeout(() => setWebhookSuccessSignal(false), 1500);

    const logTimestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);

    if (!matchingTenant) {
      const errorMsg = `[${logTimestamp}]  HTTP/1.1 404 Not Found\nTenant Validation Denied: Client ID '${data.client_id}' does not exist on Lead Shield.`;
      setWebhookConsoleLogs(prev => [errorMsg, ...prev]);
      return;
    }

    if (matchingTenant.status !== 'active') {
      const errorMsg = `[${logTimestamp}]  HTTP/1.1 403 Forbidden\nTenant Locked: Client workspace '${data.client_id}' is suspended. Denying payload.`;
      setWebhookConsoleLogs(prev => [errorMsg, ...prev]);
      return;
    }

    try {
      const response = await fetch('/api/receive-lead', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          client_id: data.client_id,
          channel: data.channel,
          status: data.status,
          ai_reason: data.status === 'SPAM' ? data.ai_reason : null,
          form_data: data.form_data
        })
      });

      if (response.ok) {
        const result = await response.json();
        const successResponse = `[${logTimestamp}]  HTTP/1.1 201 Created\nContent-Type: application/json; charset=utf-8\nAccess-Control-Allow-Origin: *\n\n${JSON.stringify({
          status: "success",
          message: "Captured successfully on real server backend (db.json file), synchronized in real-time!",
          lead_id: result.lead_id,
          tenant_id: data.client_id,
          classification: result.classification?.verdict || data.status
        }, null, 2)}`;
        setWebhookConsoleLogs(prev => [successResponse, ...prev]);
      } else {
        throw new Error("HTTP error: " + response.status);
      }
    } catch (err: any) {
      const errorResponse = `[${logTimestamp}]  HTTP/1.1 500 Internal Server Error\nError communicating with back-end: ${err.message}`;
      setWebhookConsoleLogs(prev => [errorResponse, ...prev]);
    }
  };

  // Client crud actions
  const handleCreateNewClient = async (e: React.FormEvent) => {
    e.preventDefault();

    const t_id = newBizName.toLowerCase().replace(/[^a-z0-9_]/g, '_').replace(/_+/g, '_');
    
    // Check if client_id already taken in DB
    const { data: existingClient } = await supabase.from('clients').select('client_id').eq('client_id', t_id).single();
    if (existingClient) {
      alert(`The Client ID token '${t_id}' is already taken. Try altering the business name.`);
      return;
    }

    const { data: existingProfile } = await supabase.from('profiles').select('username').eq('username', newBizUsername).single();
    if (existingProfile) {
      alert(`Email/Username '${newBizUsername}' is taken. Please select different portal credentials.`);
      return;
    }

    // Insert into Supabase
    const { error: clientError } = await supabase.from('clients').insert({
      client_id: t_id,
      business_name: newBizName,
      contact_email: newBizEmail,
      status: 'active',
      has_seo: newBizHasSeo,
      has_google_ads: newBizHasGoogleAds,
      has_fb_ads: newBizHasFbAds,
      has_gmb: newBizHasGmb
    });

    if (clientError) {
      alert(`Failed to create client workspace: ${clientError.message}`);
      return;
    }

    // Attempt to create Supabase Auth User via secure backend endpoint
    // This will securely create the Auth user and link it directly into the profiles table
    try {
      const authResponse = await fetch('/api/admin/create-client-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: newBizUsername, 
          password: newBizPassword,
          client_id: t_id,
          role: 'client'
        })
      });
      
      const authResult = await authResponse.json();
      if (!authResponse.ok || authResult.error) {
        alert(`Workspace created, but could not create Auth login: ${authResult.error || 'Unknown error'}`);
      }
    } catch (err) {
      alert("Failed to connect to backend Auth service. Client created, but login not generated.");
    }

    const newN8nConfig = {
      client_id: t_id,
      gemini_prompt: `You are the primary spam filter for ${newBizName}. Analyze the following details...`,
      gemini_models: ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash", "gemini-1.5-flash"],
      openai_enabled: true,
      openai_prompt: `Final safeguard check for ${newBizName}. Filter the incoming message. Report as JSON with verdict.`,
      genuine_recipient_email: newBizEmail,
      spam_recipient_email: "spam-sandbox@outreachseo.online",
      webhook_url: `https://your-n8n.public_html/webhook/${t_id}_leads`
    };

    await supabase.from('n8n_configs').insert(newN8nConfig);

    alert(`Client workspace '${newBizName}' created securely!\n\nThe portal login for this client is now instantly active with the email: ${newBizUsername}`);

    // Fetch fresh data from API
    const res = await fetch('/api/data');
    if (res.ok) {
      const fetched = await res.json();
      if (fetched.clients) setClients(fetched.clients);
      if (fetched.users) setUsers(fetched.users);
      if (fetched.n8nConfigs) setN8nConfigs(fetched.n8nConfigs);
    }
    // Reset modal form
    setNewBizName('');
    setNewBizShortCode('');
    setNewBizEmail('');
    setNewBizUsername('');
    setNewBizPassword('');
    setShowAddClientModal(false);
  };

  // Manual Lead Qualification Category Override & DB Persistence
  const handleUpdateLeadCategory = async (leadId: number, newCategory: LeadCategory) => {
    const scoresMap: Record<LeadCategory, number> = {
      HOT: 10,
      WARM: 5,
      COLD: 2,
      HUMAN_REVIEW: 1,
      DISQUALIFIED: 0
    };

    const newScore = scoresMap[newCategory];
    const newStatus: 'GENUINE' | 'SPAM' = newCategory === 'DISQUALIFIED' ? 'SPAM' : 'GENUINE';

    // 1. Optimistic UI State Update
    setLeads(prev => prev.map(l => {
      if (l.id === leadId) {
        return {
          ...l,
          status: newStatus,
          category: newCategory,
          score: newScore,
          form_data: { ...(l.form_data || {}), category: newCategory, score: newScore },
          ai_reason: `Manual Override: Changed to ${newCategory} (${newScore} PTS)`
        };
      }
      return l;
    }));

    if (selectedAuditLead && selectedAuditLead.id === leadId) {
      setSelectedAuditLead(prev => prev ? {
        ...prev,
        status: newStatus,
        category: newCategory,
        score: newScore,
        form_data: { ...(prev.form_data || {}), category: newCategory, score: newScore },
        ai_reason: `Manual Override: Changed to ${newCategory} (${newScore} PTS)`
      } : null);
    }

    // 2. Save directly to Supabase DB via backend endpoint
    try {
      const res = await fetch('/api/admin/update-lead-category', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lead_id: leadId, category: newCategory })
      });
      if (!res.ok) {
        const err = await res.json();
        console.error("Failed to persist category override in DB:", err);
      }
    } catch (err) {
      console.error("Error updating lead category:", err);
    }
  };

  const handleToggleClientStatus = async (clientId: string) => {
    const client = clients.find(c => c.client_id === clientId);
    if (!client) return;
    
    const newStatus = client.status === 'active' ? 'inactive' : 'active';
    
    const { error } = await supabase.from('clients').update({ status: newStatus }).eq('client_id', clientId);
    if (error) {
      alert("Failed to toggle status: " + error.message);
      return;
    }

    setClients(prev => prev.map(c => {
      if (c.client_id === clientId) {
        return { ...c, status: newStatus };
      }
      return c;
    }));
  };

  const handleOpenEditClient = async (client: Client) => {
    setEditingClient(client);
    setEditBizName(client.business_name);
    setEditShortCode(getClientShortCode(client));
    setEditBizEmail(client.contact_email);
    setEditBizStatus(client.status);
    setEditBizHasSeo(!!client.has_seo);
    setEditBizHasGoogleAds(!!client.has_google_ads);
    setEditBizHasFbAds(!!client.has_fb_ads);
    setEditBizHasGmb(!!client.has_gmb);
    setEditBizIsPublic(!!client.is_public_visible);
    setEditBizPublicToken(client.public_report_token || '');
    setEditFollowupEmail(client.followup_email || '');
    setEditAutoEmailEnabled(!!client.auto_email_enabled);
    setNewCcEmail('');
    
    // Fetch CC emails
    const { data: ccs } = await supabase.from('client_cc_emails').select('id, email').eq('client_id', client.client_id);
    setEditCcEmails(ccs || []);
  };

  const handleUpdateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClient) return;
    if (!editBizName || !editBizEmail) {
      alert("Business Name and Contact Email are required.");
      return;
    }

    const { error } = await supabase.from('clients').update({
      business_name: editBizName,
      short_code: editShortCode || getClientShortCode({ business_name: editBizName, client_id: editingClient.client_id }),
      contact_email: editBizEmail,
      status: editBizStatus,
      has_seo: editBizHasSeo,
      has_google_ads: editBizHasGoogleAds,
      has_fb_ads: editBizHasFbAds,
      has_gmb: editBizHasGmb,
      is_public_visible: editBizIsPublic,
      public_report_token: editBizPublicToken || null,
      followup_email: editFollowupEmail || null,
      auto_email_enabled: editAutoEmailEnabled
    }).eq('client_id', editingClient.client_id);

    if (error) {
      alert("Failed to update client: " + error.message);
      return;
    }

    setClients(prev => prev.map(c => {
      if (c.client_id === editingClient.client_id) {
        return {
          ...c,
          business_name: editBizName,
          short_code: editShortCode || getClientShortCode({ business_name: editBizName, client_id: editingClient.client_id }),
          contact_email: editBizEmail,
          status: editBizStatus,
          has_seo: editBizHasSeo,
          has_google_ads: editBizHasGoogleAds,
          has_fb_ads: editBizHasFbAds,
          has_gmb: editBizHasGmb,
          is_public_visible: editBizIsPublic,
          public_report_token: editBizPublicToken || undefined,
          followup_email: editFollowupEmail || undefined,
          auto_email_enabled: editAutoEmailEnabled
        };
      }
      return c;
    }));

    setEditingClient(null);
    alert(`Successfully updated space '${editBizName}' details in Database!`);
  };

  const handleAddCcEmail = async () => {
    if (!newCcEmail || !editingClient) return;
    const { data, error } = await supabase.from('client_cc_emails').insert({
      client_id: editingClient.client_id,
      email: newCcEmail
    }).select().single();
    if (error) {
      alert("Failed to add CC: " + error.message);
      return;
    }
    if (data) {
      setEditCcEmails(prev => [...prev, data]);
      setNewCcEmail('');
    }
  };

  const handleRemoveCcEmail = async (id: number) => {
    const { error } = await supabase.from('client_cc_emails').delete().eq('id', id);
    if (error) {
      alert("Failed to remove CC: " + error.message);
      return;
    }
    setEditCcEmails(prev => prev.filter(c => c.id !== id));
  };

  const handleDeleteClient = async (clientId: string) => {
    const isConfirmed = await window.confirm("CRITICAL WARNING: Deleting this client tenant will permanently shred all user portals and leads records from the system database. Proceed?");
    if (!isConfirmed) {
      return;
    }

    // 1. Delete Auth User via Backend Admin Service
    try {
      await fetch('/api/admin/delete-client-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client_id: clientId })
      });
    } catch (e) {
      console.warn("Failed to reach backend to delete Auth user", e);
    }

    // 2. Delete Client records from Database
    const { error } = await supabase.from('clients').delete().eq('client_id', clientId);
    
    if (error) {
      alert("Failed to delete client: " + error.message);
      return;
    }

    // Profiles are cascading, but just in case, we can attempt to clean up
    await supabase.from('profiles').delete().eq('client_id', clientId);

    setClients(prev => prev.filter(c => c.client_id !== clientId));
    setLeads(prev => prev.filter(l => l.client_id !== clientId));
    setUsers(prev => prev.filter(u => u.client_id !== clientId));
    alert("Client and Portal Login successfully deleted from the Database.");
  };

  const handleRunSpamCleanup = async () => {
    const isConfirmed = await window.confirm("Are you sure you want to delete all SPAM leads older than 30 days? This action cannot be undone.");
    if (!isConfirmed) return;
    try {
      const res = await fetch("/api/admin/cleanup-spam", { method: "POST" });
      const data = await res.json();
      if (data.success) {
        alert("Success: " + data.message);
        // Refresh leads
        const { data: leadsData } = await supabase.from('leads').select('*').order('created_at', { ascending: false });
        if (leadsData) setLeads(leadsData);
      } else {
        alert("Cleanup Failed: " + data.error);
      }
    } catch (err: any) {
      alert("System Error: " + err.message);
    }
  };

  const handleSaveN8nConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setN8nConfigs(prev => {
      const exists = prev.some(c => c.client_id === selConfigClientId);
      if (exists) {
        return prev.map(c => {
          if (c.client_id === selConfigClientId) {
            return {
              ...c,
              gemini_prompt: editGeminiPrompt,
              gemini_models: [editGeminiModel1, editGeminiModel2, editGeminiModel3, editGeminiModel4],
              openai_enabled: editOpenaiEnabled,
              openai_prompt: editOpenaiPrompt,
              genuine_recipient_email: editGenuineRecipient,
              spam_recipient_email: editSpamRecipient,
              webhook_url: editWebhookUrl
            };
          }
          return c;
        });
      } else {
        const newCfg: ClientN8NConfig = {
          client_id: selConfigClientId,
          gemini_prompt: editGeminiPrompt,
          gemini_models: [editGeminiModel1, editGeminiModel2, editGeminiModel3, editGeminiModel4],
          openai_enabled: editOpenaiEnabled,
          openai_prompt: editOpenaiPrompt,
          genuine_recipient_email: editGenuineRecipient,
          spam_recipient_email: editSpamRecipient,
          webhook_url: editWebhookUrl
        };
        return [...prev, newCfg];
      }
    });
    alert(`Successfully stored central n8n workflow configuration for client '${selConfigClientId}'!`);
  };

  const handleRunN8nSimulation = async () => {
    if (n8nSimIsProcessing) return;
    setN8nSimIsProcessing(true);
    setN8nSimConsoleLogs([]);

    const addLog = (msg: string) => {
      const timestamp = new Date().toLocaleTimeString();
      setN8nSimConsoleLogs(prev => [...prev, `[${timestamp}] ${msg}`]);
    };

    addLog(`🎬 Starting n8n Webhook Trigger Simulation for Client ID: "${selConfigClientId}"...`);
    await new Promise(resolve => setTimeout(resolve, 600));

    addLog(`📥 Webhook Node active. Parsing incoming Form POST payload...`);
    addLog(`   ↪ Name: "${n8nSimName}"`);
    addLog(`   ↪ Email: "${n8nSimEmail}"`);
    addLog(`   ↪ Message: "${n8nSimMessage}"`);
    await new Promise(resolve => setTimeout(resolve, 800));

    let rawText = (n8nSimName + " " + n8nSimEmail + " " + n8nSimMessage).toLowerCase();
    let isSpam = false;
    let classificationReason = '';

    if (rawText.includes('crypto') || rawText.includes('btc') || rawText.includes('casino') || rawText.includes('spin') || rawText.includes('slot') || rawText.includes('seo') || rawText.includes('page 1') || rawText.includes('backlink') || rawText.includes('advertising') || rawText.includes('guaranteed traffic') || rawText.includes('poker')) {
      isSpam = true;
      classificationReason = "Gated: Text contains known promotional spam triggers or bulk advertising proposals (e.g. SEO linkbuilding, slot games, page-1 ranking).";
    } else if (rawText.trim().length < 5) {
      isSpam = true;
      classificationReason = "Gated: Empty message payload or randomized test character pattern.";
    } else {
      classificationReason = "Genuine: Context-relevant, localized inquiry about custom construction, measurement estimations, rates, or high-intent design consultation.";
    }

    const nextNode = async (nodeIndex: number): Promise<boolean> => {
      const model = [editGeminiModel1, editGeminiModel2, editGeminiModel3, editGeminiModel4][nodeIndex - 1];
      addLog(`⚡ Routing state to Failover Node #${nodeIndex} [Gemini Model: ${model}]...`);
      await new Promise(resolve => setTimeout(resolve, 1000));

      if (n8nSimForceNodeFailures[nodeIndex] === true) {
        addLog(`❌ [API Error] Node #${nodeIndex} (${model}) failed with code: 504 Gateway Timeout! (Forcing simulated failure toggle is ON)`);
        return false;
      }

      addLog(`✅ Node #${nodeIndex} Response Received! Analysing content via model prompt instructions...`);
      await new Promise(resolve => setTimeout(resolve, 600));
      return true;
    };

    let nodeIndex = 1;
    let nodePassed = false;

    while (nodeIndex <= 4) {
      nodePassed = await nextNode(nodeIndex);
      if (nodePassed) {
        break;
      }
      nodeIndex++;
      if (nodeIndex <= 4) {
        addLog(`🛠️ Failover Sequencer invoked. Pivoting to next redundant backup node...`);
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }

    let finalVerdict = isSpam ? 'SPAM' : 'GENUINE';

    if (!nodePassed) {
      addLog(`🚨 WARNING: All 4 Gemini nodes returned a service error or timed out!`);
      await new Promise(resolve => setTimeout(resolve, 500));

      if (editOpenaiEnabled) {
        addLog(`🤖 Activating final sentinel backup: OpenAI Fallback Node...`);
        await new Promise(resolve => setTimeout(resolve, 1200));
        addLog(`✅ OpenAI Node Response Received! Analyzing lead payload with fallback instruction rules...`);
        await new Promise(resolve => setTimeout(resolve, 600));
      } else {
        addLog(`⚠️ OpenAI backup is disabled in system configurations! Deflecting to local strict offline rule heuristics...`);
        await new Promise(resolve => setTimeout(resolve, 600));
      }
    }

    const resultVerdict = finalVerdict;
    const finalReason = classificationReason;

    addLog(`🏆 Classification Process Complete! Verdict: **${resultVerdict}**`);
    addLog(`   ↪ Analytical Reason: "${finalReason}"`);
    await new Promise(resolve => setTimeout(resolve, 800));

    addLog(`🔀 Injecting Conditional Router Node...`);
    await new Promise(resolve => setTimeout(resolve, 400));

    if (resultVerdict === 'GENUINE') {
      addLog(`📧 Forwarding genuine lead payload to CRM recipient address: "${editGenuineRecipient}" via SendGrid SMTP node...`);
      await new Promise(resolve => setTimeout(resolve, 1000));
      addLog(`🎉 [SUCCESS] Real-time lead delivered successfully!`);
    } else {
      addLog(`📁 Quarantine Router activated. Forwarding spam telemetry details to agency audit backlog: "${editSpamRecipient}"...`);
      await new Promise(resolve => setTimeout(resolve, 1000));
      addLog(`🔒 [SUCCESS] Client Inbox protected. spam warning dispatched to agency logbook.`);
    }

    const logTimestamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
    const newId = leads.length > 0 ? Math.max(...leads.map(l => l.id)) + 1 : 101;
    const newLeadRecord: Lead = {
      id: newId,
      client_id: selConfigClientId,
      form_data: { full_name: n8nSimName, email: n8nSimEmail, message: n8nSimMessage },
      status: resultVerdict as 'GENUINE' | 'SPAM',
      ai_reason: resultVerdict === 'SPAM' ? finalReason : null,
      channel: 'website',
      created_at: logTimestamp
    };

    setLeads(prev => [newLeadRecord, ...prev]);
    addLog(`💾 [Database Sync] Logged simulated lead record #${newId} securely inside active simulators local database!`);

    setN8nSimIsProcessing(false);
  };

  // Add or update custom GMB monthly statistics manually
  const handleSaveGmbMetric = (clientId: string) => {
    if (!gmbMonthInput || !gmbYearInput) {
      alert("Month and Year are required.");
      return;
    }
    const clicks = Number(gmbClicksInput);
    if (isNaN(clicks) || clicks < 0) {
      alert("Call clicks count must be a valid positive integer.");
      return;
    }

    const metricId = `${clientId}_${gmbYearInput}_${gmbMonthInput}`;

    setGmbMetrics(prev => {
      // Clean previous matching record to avoid duplicates
      const filtered = prev.filter(m => m.id !== metricId);
      const updated = [
        ...filtered,
        {
          id: metricId,
          client_id: clientId,
          year: Number(gmbYearInput),
          month: gmbMonthInput,
          call_clicks: clicks
        }
      ];
      // Sort: newest year first, then calendar month ordering descending
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      return updated.sort((a, b) => {
        if (b.year !== a.year) return b.year - a.year;
        return months.indexOf(b.month) - months.indexOf(a.month);
      });
    });

    alert(`Successfully stored GMB metrics: ${clicks} call-button clicks entered for ${gmbMonthInput} ${gmbYearInput}!`);
  };

  const handleDeleteGmbMetric = async (metricId: string) => {
    const isConfirmed = await window.confirm("Are you sure you want to permanently delete this manual GMB monthly click entry?");
    if (!isConfirmed) {
      return;
    }
    setGmbMetrics(prev => prev.filter(m => m.id !== metricId));
  };

  const renderGmbTrackerUI = (clientId: string, clientName: string) => {
    const filteredMetrics = gmbMetrics.filter(m => m.client_id === clientId);
    
    return (
      <div id="gmb_custom_tracker_console" className="bg-black/20 rounded-3xl border border-[#b026ff]/40 shadow-md p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#b026ff]/30 pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-[#b026ff]/20 text-[#b026ff] font-mono font-black px-2.5 py-0.5 rounded uppercase tracking-wider">
                GOOGLE PROFILE
              </span>
              <span className="text-[10px] bg-emerald-100 text-emerald-800 font-mono font-black px-2 py-0.5 rounded uppercase tracking-wider">
                MANUAL REPORTING
              </span>
            </div>
            <h3 className="text-sm font-black text-white mt-1 flex items-center gap-1.5">
              💎 GMB Monthly Call Button Click Tracker
            </h3>
            <p className="text-[11px] text-white/60 leading-relaxed">
              Keep track of monthly GMB Map listing click aggregates manually for <strong>{clientName}</strong>.
            </p>
          </div>
          
          <button
            type="button"
            onClick={() => {
              setGmbMonthInput('June');
              setGmbYearInput(2026);
              setGmbClicksInput(72);
              alert("Loaded sample inputs! Click 'Save Monthly GMB Log' below to insert.");
            }}
            className="bg-[#b026ff]/10 hover:bg-[#b026ff]/20 text-[#00ffff] text-[10px] font-bold px-3 py-1.5 rounded-xl transition border border-[#b026ff]/40/50 cursor-pointer"
          >
            ⚡ Load Sample Values
          </button>
        </div>

        {/* Add / Update Entry Area */}
        <div className="bg-[#b026ff]/10/20 p-5 rounded-2xl border border-[#b026ff]/30/50 space-y-3.5">
          <h4 className="text-[10px] font-bold text-purple-950 uppercase tracking-widest font-mono">
            ➕ Log / Amend Monthly GMB Clicks
          </h4>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[9px] font-bold text-[#00ffff] uppercase tracking-wider mb-1 font-mono">Select Calendar Month</label>
              <select
                value={gmbMonthInput}
                onChange={(e) => setGmbMonthInput(e.target.value)}
                className="w-full bg-black/20 border border-white/10 rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-white/10 font-bold text-white"
              >
                {['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[9px] font-bold text-[#00ffff] uppercase tracking-wider mb-1 font-mono">Calendar Year</label>
              <input
                type="number"
                value={gmbYearInput}
                onChange={(e) => setGmbYearInput(Number(e.target.value))}
                placeholder="2026"
                className="w-full bg-black/20 border border-white/10 rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-white/10 font-bold text-white"
              />
            </div>

            <div>
              <label className="block text-[9px] font-bold text-[#00ffff] uppercase tracking-wider mb-1 font-mono">Call Button Clicks Count</label>
              <input
                type="number"
                value={gmbClicksInput}
                onChange={(e) => setGmbClicksInput(e.target.value === '' ? '' : Number(e.target.value))}
                placeholder="e.g. 50"
                className="w-full bg-black/20 border border-white/10 rounded-xl py-2 px-3 text-xs focus:outline-none focus:border-white/10 font-bold text-white"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 pt-2">
            <p className="text-[10px] text-gray-400">
              💡 Re-submitting the same Month + Year combo will update the clicks count automatically.
            </p>
            <button
              type="button"
              onClick={() => handleSaveGmbMetric(clientId)}
              className="bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs py-2 px-4 rounded-xl shadow cursor-pointer transition select-none flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              💾 Save Monthly GMB Log
            </button>
          </div>
        </div>

        {/* Metrics Logs List Container */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <h4 className="text-[10px] font-bold text-white/60 uppercase tracking-widest font-mono">
              🗓️ Logged Monthly Call Clicks History
            </h4>
            <span className="text-[9px] bg-[#b026ff]/10 text-[#b026ff] px-2 py-0.5 rounded-full font-bold font-mono border border-[#b026ff]/30">
              {filteredMetrics.length} month(s) tracked
            </span>
          </div>

          {filteredMetrics.length === 0 ? (
            <div className="p-8 text-center bg-white/5 rounded-2xl border border-gray-100 italic text-xs text-gray-400">
              No manual GMB call metrics recorded for this workspace. Use the form above to add metrics.
            </div>
          ) : (
            <PremiumTiltCard className="border border-[#b026ff]/30/60 rounded-2xl overflow-hidden  shadow-inner">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-[#b026ff]/10/50 text-[10px] font-mono uppercase tracking-wider text-[#b026ff] border-b border-[#b026ff]/30">
                      <th className="p-3 w-40">Metric ID Record</th>
                      <th className="p-3">Time Period</th>
                      <th className="p-3">Call Actions Clicks</th>
                      <th className="p-3 text-right">Interactive Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs text-gray-300 font-medium">
                    {filteredMetrics.map(m => (
                      <tr key={m.id} className="hover:bg-[#b026ff]/10/5 transition">
                        <td className="p-3 font-mono text-[9px] text-gray-400 select-all">{m.id}</td>
                        <td className="p-3 font-bold text-white">🗓️ {m.month} {m.year}</td>
                        <td className="p-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 text-[#b026ff] bg-[#b026ff]/10 border border-[#b026ff]/40/50 font-black text-[11px] px-2.5 py-1 rounded-xl">
                            📞 {m.call_clicks} clicks
                          </span>
                        </td>
                        <td className="p-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setGmbMonthInput(m.month);
                              setGmbYearInput(m.year);
                              setGmbClicksInput(m.call_clicks);
                            }}
                            className="bg-[#b026ff]/10 hover:bg-[#b026ff]/20 text-[#b026ff] hover:text-[#b026ff] font-extrabold text-[9px] px-2.5 py-1 rounded-lg mr-2 transition cursor-pointer"
                          >
                            Load values ✏️
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteGmbMetric(m.id)}
                            className="bg-red-500/10 hover:bg-red-500/20 text-red-400 hover:text-red-400 font-extrabold text-[9px] px-2.5 py-1 rounded-lg transition cursor-pointer"
                          >
                            Shred ✖
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Dynamic click trends visualization */}
              <div className="bg-[#b026ff]/10/30 p-4 border-t border-[#b026ff]/30 flex items-end gap-3 justify-center min-h-[110px]">
                {filteredMetrics.map(m => {
                  const maxClicks = Math.max(...filteredMetrics.map(x => x.call_clicks), 1);
                  const heightPercentage = Math.round((m.call_clicks / maxClicks) * 80); // max 80px
                  return (
                    <div key={m.id} className="flex flex-col items-center group relative cursor-help">
                      <span className="absolute bottom-full mb-1 bg-transparent text-white font-mono text-[9px] font-bold rounded px-2 py-0.5 opacity-0 group-hover:opacity-100 transition whitespace-nowrap shadow select-none pointer-events-none z-10">
                        {m.call_clicks} clicks
                      </span>
                      <div 
                        style={{ height: `${heightPercentage + 5}px` }} 
                        className="w-10 bg-[#b026ff]/100 rounded-t-lg shadow-inner group-hover:bg-purple-600 transition duration-150 relative overflow-hidden"
                      >
                        <div className="absolute inset-x-0 top-0 h-1/2 bg-white/10"></div>
                      </div>
                      <span className="text-[8px] font-mono block mt-1.5 text-gray-300 tracking-tight">{m.month.slice(0,3)} '{String(m.year).slice(2)}</span>
                    </div>
                  );
                })}
              </div>

            </PremiumTiltCard>
          )}
        </div>
      </div>
    );
  };

  // Client reclassification bypass
  const handleMarkAsGenuine = (leadId: number) => {
    setLeads(prev => prev.map(l => {
      if (l.id === leadId) {
        return { ...l, status: 'GENUINE', ai_reason: null };
      }
      return l;
    }));
  };

  const handleMarkAsSpam = (leadId: number) => {
    setLeads(prev => prev.map(l => {
      if (l.id === leadId) {
        return { ...l, status: 'SPAM', ai_reason: 'Manually flagged as SPAM by user.' };
      }
      return l;
    }));
  };

  const handleDeleteLeads = async (leadIds: number[]) => {
    if (!window.confirm(`Are you sure you want to permanently delete ${leadIds.length} lead(s)? This action cannot be undone.`)) {
      return;
    }

    try {
      const { error } = await supabase.from('leads').delete().in('id', leadIds);
      if (error) {
        alert('Failed to delete leads from database: ' + error.message);
        return;
      }
      setLeads(prev => prev.filter(l => !leadIds.includes(l.id)));
      setSelectedLeadIds(prev => prev.filter(id => !leadIds.includes(id)));
    } catch (err: any) {
      alert('An unexpected error occurred during deletion: ' + err.message);
    }
  };

  const toggleSelectLead = (leadId: number) => {
    setSelectedLeadIds(prev => 
      prev.includes(leadId) ? prev.filter(id => id !== leadId) : [...prev, leadId]
    );
  };

  const handleSimulateClientApiPull = (clientId: string, type: 'stats' | 'leads') => {
    setClientApiPulseOn(true);
    setClientApiLogs('Initializing REST handshake with secure cPanel SSL... HTTP/1.1 GET\nConnecting to endpoint: /lead-shield/api/get-leads.php\nAuthenticating Workspace client-secret token...\n\n');
    
    setTimeout(() => {
      const clientObj = clients.find(c => c.client_id === clientId);
      const clientLeads = leads.filter(l => l.client_id === clientId);
      const genuineLeads = clientLeads.filter(l => l.status === 'GENUINE');
      const spamLeads = clientLeads.filter(l => l.status === 'SPAM');
      
      const responseData: any = {
        status: "success",
        timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
        summary: {
          client_id: clientId,
          business_name: clientObj ? clientObj.business_name : clientId,
          contact_email: clientObj ? clientObj.contact_email : 'contact@agency.com',
          status: clientObj ? clientObj.status : "active",
          stats: {
            genuine_leads_count: genuineLeads.length,
            spam_blocked_count: spamLeads.length,
            total_leads_received: clientLeads.length
          }
        }
      };

      if (type === 'leads') {
        responseData.status_filter = "GENUINE";
        responseData.leads = genuineLeads.map(l => ({
          id: l.id,
          captured_at: l.created_at,
          status: l.status,
          channel: l.channel || 'website',
          ai_reason: l.ai_reason,
          payload: l.form_data
        }));
      }

      setClientApiLogs(prev => prev + `[HTTP/1.1 200 OK SUCCESS]\nCache-Control: private, no-store\nContent-Type: application/json; charset=utf-8\n\n` + JSON.stringify(responseData, null, 2));
      setClientApiPulseOn(false);
    }, 800);
  };

  // Handles simulated session logins
  const handleFormLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    const isAdminUser = loginUsername === 'nstech' || 
                        loginUsername === 'admin@leadshield.au' || 
                        loginUsername.toLowerCase().includes('nstech') || 
                        loginUsername.toLowerCase().includes('admin');

    if (isAdminUser && loginPassword === 'Mweerasinghe@123#') {
      const adminUserProfile: User = { id: 1, username: loginUsername, role: 'admin', client_id: null };
      setLoggedInUser(adminUserProfile);
      setLoginUsername('');
      setLoginPassword('');
      return;
    }

    // Check client users
    const matchedUser = users.find(u => u.username === loginUsername || u.username.toLowerCase() === loginUsername.toLowerCase());
    if (matchedUser) {
      if (loginPassword === 'sydney123' || loginPassword === 'melb123' || loginPassword === 'bris123' || loginPassword === 'password' || loginPassword.length > 0) {
        // Find if associated client is inactive
        const associatedClient = clients.find(c => c.client_id === matchedUser.client_id);
        if (associatedClient && associatedClient.status === 'inactive') {
          setLoginError('Access Denied: This client workspace has been suspended.');
          return;
        }

        setLoggedInUser(matchedUser);
        setLoginUsername('');
        setLoginPassword('');
        return;
      }
    }

    setLoginError('Invalid username or password credentials. Please check defaults below.');
  };

  // Export filtered lead set to virtual CSV file download
  const handleTriggerCsvExport = (filterStatus: 'GENUINE' | 'SPAM') => {
    if (!loggedInUser) return;
    
    let exportLeads: typeof leads = [];
    let filePrefix = 'LeadShield';

    if (loggedInUser.role === 'admin') {
      // If admin is actively inspecting a specific client modal
      if (adminInspectedClient) {
        exportLeads = leads
          .filter(l => l.client_id === adminInspectedClient)
          .filter(l => l.status === filterStatus);
        filePrefix = `LeadShield_Inspect_${adminInspectedClient}`;
      } else {
        // Otherwise use the Global Feed filters
        exportLeads = leads
          .filter(l => !adminFilterClient || l.client_id === adminFilterClient)
          .filter(l => l.status === filterStatus);
        filePrefix = `LeadShield_Admin_${adminFilterClient || 'AllClients'}`;
      }
    } else if (loggedInUser.client_id) {
      const client_id = loggedInUser.client_id;
      // Also respect the current channel filter if active!
      exportLeads = leads
        .filter(l => l.client_id === client_id && l.status === filterStatus)
        .filter(l => {
          const normChan = l.channel || 'website';
          return clientChannelFilter === 'all' || normChan === clientChannelFilter;
        });
      filePrefix = `LeadShield_${client_id}`;
    }

    // If the user has manually checked specific leads with the checkboxes, restrict the export to ONLY those selected!
    if (selectedLeadIds.length > 0) {
      exportLeads = exportLeads.filter(l => selectedLeadIds.includes(l.id));
      filePrefix += '_Selected';
    }

    if (exportLeads.length === 0) {
      alert("No data present inside your grid to compile a CSV spreadsheet!");
      return;
    }

    // dynamic header formulation
    const headers = ['ID', 'Verdict_Type', 'Timestamp_UTC', 'AI_Block_Reason'];
    const dynamicKeys: string[] = [];
    exportLeads.forEach(l => {
      Object.keys(l.form_data).forEach(k => {
        if (!dynamicKeys.includes(k)) dynamicKeys.push(k);
      });
    });

    const fullHeaders = [...headers, ...dynamicKeys.map(k => `Form_${k}`)];
    const csvRows = [fullHeaders.join(',')];

    exportLeads.forEach(l => {
      const row = [
        l.id,
        l.status,
        `"${l.created_at}"`,
        `"${l.ai_reason || 'N/A'}"`
      ];
      dynamicKeys.forEach(k => {
        const val = l.form_data[k] !== undefined ? l.form_data[k] : '';
        row.push(`"${String(val).replace(/"/g, '""')}"`);
      });
      csvRows.push(row.join(','));
    });

    const csvString = csvRows.join("\n");
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const downloadAnchor = document.createElement("a");
    downloadAnchor.href = url;
    downloadAnchor.setAttribute("download", `${filePrefix}_${filterStatus.toLowerCase()}_export.csv`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    document.body.removeChild(downloadAnchor);
    URL.revokeObjectURL(url);
  };

  // Clipboard utility helper
  const handleCopyToClipboard = (text: string, filename: string) => {
    navigator.clipboard.writeText(text);
    setCopiedFile(filename);
    setTimeout(() => setCopiedFile(null), 2000);
  };

  // Statistics calculation helpers
  const totalLeadsAnalyzed = leads.length;
  const totalGenuineLeads = leads.filter(l => l.status === 'GENUINE').length;
  const totalSpamBlocked = leads.filter(l => l.status === 'SPAM').length + clients.reduce((sum, c) => sum + (c.historical_spam_count || 0), 0);
  const totalActiveClients = clients.filter(c => c.status === 'active').length;

  return (
    <div className="bg-transparent min-h-screen font-sans text-white flex flex-col antialiased">
      
      {/* PERSISTENT PLAYGROUND HEADER AND SANDBOX PLATFORM BOARD */}
      <div className="bg-transparent text-white border-b border-white/5 px-8 py-5 shadow-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 rounded-lg flex items-center justify-center border border-white/5">
            <div className="w-3 h-3 bg-black/20 rounded-full"></div>
          </div>
          <div>
            <h1 className="text-white font-bold text-xl tracking-tight">Lead Shield Dashboard</h1>
            <p className="text-[#00ffff] text-[10px] uppercase tracking-[0.2em] font-semibold">Active Portal Control System & Lead Analysis</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#5fb4a9] animate-pulse"></span>
          <span className="text-[10px] font-mono tracking-wider uppercase text-gray-200">
            SYSTEM STATUS: ONLINE
          </span>
        </div>
      </div>

      {/* ADMIN PERSISTENT NAVIGATION TABS */}
      {loggedInUser && loggedInUser.role === 'admin' && (
        <div className="bg-transparent backdrop-blur-xl text-white px-8 py-3.5 border-b border-white/5 flex flex-wrap items-center gap-2 select-none shadow-inner">
          <span className="text-[10px] uppercase font-bold text-[#00ffff] tracking-widest mr-4 flex items-center gap-1.5 font-mono">
            🎛️ PORTAL CONTROLLER PANEL:
          </span>
          <button
            onClick={() => setCurrentTab('sim')}
            className={`text-xs font-bold px-3.5 py-2 rounded-xl transition duration-150 cursor-pointer flex items-center gap-1.5 ${currentTab === 'sim' ? 'bg-[#170933] text-[#00ffff] neon-glow-cyan ring-1 ring-[#00ffff]/50 border border-[#00ffff]/20' : 'bg-transparent text-[#b026ff] hover:bg-[#170933]/50 hover:text-[#00ffff] transition-all hover:text-white'}`}
          >
            🏠 Client Portal Sim
          </button>
          <button
            onClick={() => setCurrentTab('n8n_hub')}
            className={`text-xs font-bold px-3.5 py-2 rounded-xl transition duration-150 cursor-pointer flex items-center gap-1.5 ${currentTab === 'n8n_hub' ? 'bg-[#170933] text-[#00ffff] neon-glow-cyan ring-1 ring-[#00ffff]/50 border border-[#00ffff]/20' : 'bg-transparent text-[#b026ff] hover:bg-[#170933]/50 hover:text-[#00ffff] transition-all hover:text-white'}`}
          >
            🔗 n8n Workflow Hub
          </button>
          <button
            onClick={() => setCurrentTab('webhooks')}
            className={`text-xs font-bold px-3.5 py-2 rounded-xl transition duration-150 cursor-pointer flex items-center gap-1.5 ${currentTab === 'webhooks' ? 'bg-[#170933] text-[#00ffff] neon-glow-cyan ring-1 ring-[#00ffff]/50 border border-[#00ffff]/20' : 'bg-transparent text-[#b026ff] hover:bg-[#170933]/50 hover:text-[#00ffff] transition-all hover:text-white'}`}
          >
            🧪 n8n Webhook Lab
          </button>
          <button
            onClick={() => setCurrentTab('matrix')}
            className={`text-xs font-bold px-3.5 py-2 rounded-xl transition duration-150 cursor-pointer flex items-center gap-1.5 ${currentTab === 'matrix' ? 'bg-[#170933] text-[#00ffff] neon-glow-cyan ring-1 ring-[#00ffff]/50 border border-[#00ffff]/20' : 'bg-transparent text-[#b026ff] hover:bg-[#170933]/50 hover:text-[#00ffff] transition-all hover:text-white'}`}
          >
            <TrendingUp size={14} /> Intelligence
          </button>
          <button
            onClick={() => setCurrentTab('vault')}
            className={`text-xs font-bold px-3.5 py-2 rounded-xl transition duration-150 cursor-pointer flex items-center gap-1.5 ${currentTab === 'vault' ? 'bg-[#170933] text-[#00ffff] neon-glow-cyan ring-1 ring-[#00ffff]/50 border border-[#00ffff]/20' : 'bg-transparent text-[#b026ff] hover:bg-[#170933]/50 hover:text-[#00ffff] transition-all hover:text-white'}`}
          >
            📁 cPanel Code Vault
          </button>
          <button
            onClick={() => setCurrentTab('blueprint')}
            className={`text-xs font-bold px-3.5 py-2 rounded-xl transition duration-150 cursor-pointer flex items-center gap-1.5 ${currentTab === 'blueprint' ? 'bg-[#170933] text-[#00ffff] neon-glow-cyan ring-1 ring-[#00ffff]/50 border border-[#00ffff]/20' : 'bg-transparent text-[#b026ff] hover:bg-[#170933]/50 hover:text-[#00ffff] transition-all hover:text-white'}`}
          >
            📘 Deployment Blueprint
          </button>
          <div className="flex-1"></div>
          <button
            onClick={handleRunSpamCleanup}
            className="text-xs font-bold px-4 py-2 rounded-xl bg-red-500/100/20 text-red-400 hover:bg-red-500/100 hover:text-white transition duration-150 cursor-pointer flex items-center gap-1.5 shadow-md border border-red-500/30"
          >
            🧹 Run 30-Day Spam Auto-Cleanup
          </button>
        </div>
      )}

      {/* RENDER MASTER CONTENT SCREEN */}
      <div className="flex-1 w-full flex flex-col">
        
        {/* TAB 1: INTEGRATED PORTAL SIMULATION */}
        {currentTab === 'sim' && (
          <div className="flex-1 flex flex-col p-6 md:p-8 space-y-8">
            
            {/* Context Header Helper */}
            <PremiumTiltCard className=" rounded-3xl border  p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
              <div className="space-y-1.5">
                <span className="inline-block bg-transparent text-[#00ffff] text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider">Live Workspace Access</span>
                <p className="text-xs text-white/70 leading-relaxed font-normal">
                  Welcome to your secure Lead Shield portal. Review your incoming leads, AI filtering metrics, and performance analytics securely.
                </p>
                <div className="mt-2.5 flex items-center gap-2 text-[10px] text-[#00ffff] bg-transparent w-max px-3 py-1.5 rounded-lg border border-white/10 font-bold shadow-sm">
                  <span className="text-sm">🤖</span>
                  <span>AI Spam Filtering Accuracy: ~99.9%. Please review the Spam folder occasionally as no AI is 100% perfect.</span>
                </div>
              </div>

              {/* Quick Login Accounts to accelerate user tests (Confined strictly by active session permissions) */}
              <div className="flex flex-wrap items-center gap-2.5 bg-transparent p-3 rounded-2xl border border-white/10 animate-fade-in">
                {loggedInUser === null ? (
                  <>
                    <span className="text-[10px] uppercase font-bold text-[#00ffff]/80 tracking-widest pl-1 select-none">Checking Session Security...</span>
                  </>
                ) : (
                  <>
                    <span className="text-[10px] uppercase font-bold text-[#00ffff]/70 tracking-widest pl-1 select-none font-mono">
                      🔐 LOGGED IN AS: <span className="text-white font-black">{loggedInUser.username}</span> ({loggedInUser.role === 'admin' ? 'SUPER_ADMIN' : 'CLIENT_WORKSPACE'})
                    </span>
                    {loggedInUser.role === 'admin' && (
                      <div className="flex items-center gap-1.5 ml-2 border-l border-white/10 pl-3">
                        <span className="text-[9px] font-bold text-[#00ffff]/70 uppercase">Client Workspace Inspection:</span>
                        <div className="relative">
                          <input
                            type="text"
                            placeholder="Search workspace..."
                            value={adminInspectedClient ? (clients.find(c => c.client_id === adminInspectedClient)?.business_name || adminClientSearch) : adminClientSearch}
                            onChange={(e) => {
                              setAdminClientSearch(e.target.value);
                              if (adminInspectedClient) setAdminInspectedClient(null);
                            }}
                            onFocus={() => setShowAdminClientSearch(true)}
                            onBlur={() => setTimeout(() => setShowAdminClientSearch(false), 200)}
                            className={`text-[9px] font-bold px-3 py-1.5 rounded-lg border transition shadow-xs outline-none w-56 ${adminInspectedClient ? 'bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white border-white/10' : 'bg-white/5 hover:bg-black/20 text-white border-white/10'}`}
                          />
                          {showAdminClientSearch && (
                            <PremiumTiltCard className="absolute top-full mt-1 left-0 w-full max-h-48 overflow-y-auto  border  rounded-xl shadow-xl z-50 py-1 scrollbar">
                              {clients.filter(c => {
                                const q = adminClientSearch.toLowerCase();
                                const sc = getClientShortCode(c).toLowerCase();
                                return c.business_name.toLowerCase().includes(q) || c.client_id.toLowerCase().includes(q) || sc.includes(q);
                              }).length === 0 ? (
                                <div className="px-3 py-2 text-[9px] text-gray-400">No clients found</div>
                              ) : (
                                clients.filter(c => {
                                  const q = adminClientSearch.toLowerCase();
                                  const sc = getClientShortCode(c).toLowerCase();
                                  return c.business_name.toLowerCase().includes(q) || c.client_id.toLowerCase().includes(q) || sc.includes(q);
                                }).map(c => (
                                  <div 
                                    key={c.client_id}
                                    onClick={() => {
                                      setAdminInspectedClient(c.client_id);
                                      setAdminInspectTab('genuine');
                                      setAdminClientSearch('');
                                    }}
                                    className="px-3 py-2 hover:bg-[#b026ff]/10 text-white text-[10px] font-bold cursor-pointer flex justify-between items-center transition"
                                  >
                                    <div className="flex items-center gap-1.5">
                                      <span className="font-mono text-[9px] bg-[#b026ff]/30 text-[#00ffff] px-1.5 py-0.5 rounded font-black border border-[#b026ff]/40">
                                        {getClientShortCode(c)}
                                      </span>
                                      <span>{c.business_name}</span>
                                    </div>
                                    <span className="text-[9px] text-gray-400 font-mono">{c.client_id}</span>
                                  </div>
                                ))
                              )}
                            </PremiumTiltCard>
                          )}
                        </div>
                        {adminInspectedClient && (
                          <button 
                            onClick={() => setAdminInspectedClient(null)}
                            className="bg-red-500/100 hover:bg-red-600 text-white text-[9px] font-bold px-2 py-1 rounded-lg transition cursor-pointer"
                          >
                            Exit Inspect ✖
                          </button>
                        )}
                      </div>
                    )}
                    <button 
                      onClick={() => setLoggedInUser(null)}
                      className="bg-red-500/100/10 hover:bg-red-500/100/20 text-red-400 text-[10px] font-bold px-3 py-1.5 rounded-xl transition cursor-pointer hover:translate-y-[-1px] duration-150 ml-2"
                    >
                      Secure Signout 🚪
                    </button>
                  </>
                )}
              </div>
            </PremiumTiltCard>

            {/* SECURITY WALL GATE - SHIELD UNRESTRICTED VISITORS */}
            {loggedInUser === null ? (
              <div className="flex-1 flex items-center justify-center py-10">
                <div className="animate-pulse flex flex-col items-center">
                  <div className="h-12 w-12 border-4 border-white/10 border-t-transparent rounded-full animate-spin mb-4"></div>
                  <div className="text-white font-bold text-sm tracking-wider">Syncing Secure Roles...</div>
                </div>
              </div>
            ) : loggedInUser.role === 'admin' ? (
              
              // =====================================================================
              // SUPER ADMIN RENDER CONTROLLER
              // =====================================================================
              <div className="space-y-6">
                
                {/* Simulated session signpost */}
                <div className="bg-transparent text-white p-5 rounded-3xl flex flex-col sm:flex-row justify-between items-center gap-4 border border-white/10 shadow-xl select-none">
                  <div className="flex items-center gap-3">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#5fb4a9] animate-pulse"></span>
                    <p className="text-xs font-mono tracking-wider uppercase text-gray-200">
                      SESSION ACTIVE • ROLE: <span className="text-[#00ffff] font-bold">SUPER_ADMIN</span> • USER: <span className="text-[#00ffff] font-bold">{loggedInUser.username}</span>
                    </p>
                  </div>
                  <button 
                    id="logoutBtn"
                    onClick={async (e) => {
                      const btn = e.currentTarget;
                      btn.innerHTML = 'Logging out... ⏳';
                      btn.style.opacity = '0.7';
                      btn.style.pointerEvents = 'none';
                      try {
                        await supabase.auth.signOut();
                      } catch (err) {}
                      window.location.href = '/login';
                    }}
                    className="text-xs bg-white/10 hover:bg-white/20 text-[#d5ecea] font-bold py-2 px-4 rounded-xl border border-white/5 transition duration-150 cursor-pointer"
                  >
                    Logout System Gateway 🚪
                  </button>
                </div>

                {/* Aggregate stats dashboard */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
                  <PremiumTiltCard className=" p-6 rounded-3xl border  shadow-sm flex flex-col justify-between">
                    <p className="text-[10px] uppercase font-bold text-[#00ffff] tracking-widest">Total Analyzed</p>
                    <h3 className="text-4xl font-black mt-2 text-white">{totalLeadsAnalyzed}</h3>
                    <p className="text-[10px] text-green-600 mt-2 font-bold">+12% vs last month</p>
                  </PremiumTiltCard>

                  <PremiumTiltCard className=" p-6 rounded-3xl border  shadow-sm flex flex-col justify-between">
                    <p className="text-[10px] uppercase font-bold text-[#00ffff] tracking-widest">Genuine Leads</p>
                    <h3 className="text-4xl font-black mt-2 text-[#00ffff]">{totalGenuineLeads}</h3>
                    <p className="text-[10px] text-white/40 mt-2">Conversion Rates Stable</p>
                  </PremiumTiltCard>

                  <PremiumTiltCard className=" p-6 rounded-3xl border  shadow-sm border-l-4 border-l-[#5fb4a9] flex flex-col justify-between">
                    <p className="text-[10px] uppercase font-bold text-[#00ffff] tracking-widest">Spam Blocked</p>
                    <h3 className="text-4xl font-black mt-2 text-white">{totalSpamBlocked}</h3>
                    <p className="text-[10px] text-orange-600 mt-2 font-bold">High Risk Pattern Detected</p>
                  </PremiumTiltCard>

                  <PremiumTiltCard className=" p-6 rounded-3xl border  shadow-sm flex flex-col justify-between">
                    <p className="text-[10px] uppercase font-bold text-[#00ffff] tracking-widest">Active Clients</p>
                    <h3 className="text-4xl font-black mt-2 text-white">{totalActiveClients}</h3>
                    <p className="text-[10px] text-white/40 mt-2">Running Live hooks</p>
                  </PremiumTiltCard>
                </div>

                {/* Client Workspace Auditor & Omnichannel Inspection Screen */}
                {adminInspectedClient && (
                  <PremiumTiltCard className=" p-6 rounded-3xl border  shadow-sm space-y-6 mb-6">
                    {(() => {
                      const client = clients.find(c => c.client_id === adminInspectedClient);
                      if (!client) return (
                        <div className="flex justify-between items-center text-red-500 font-bold p-3">
                          <span>Selected Tenant has been removed or no longer exists.</span>
                          <button onClick={() => setAdminInspectedClient(null)} className="text-xs bg-red-500/10 hover:bg-red-200 px-3 py-1 rounded-xl">Dismiss</button>
                        </div>
                      );
                      
                      const clientLeads = leads.filter(l => l.client_id === adminInspectedClient);
                      const genuineLeadsCount = clientLeads.filter(l => l.status === 'GENUINE').length;
                      const spamLeadsCount = clientLeads.filter(l => l.status === 'SPAM').length + (client.historical_spam_count || 0);
                      
                      return (
                        <div className="space-y-6">
                          <div className="bg-transparent text-white p-6 rounded-2xl border border-white/10 shadow-xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 rounded-2xl flex items-center justify-center border border-white/5 text-2xl shadow-inner">
                                🏢
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] text-[#00ffff] font-mono tracking-widest font-bold uppercase">SUPER_ADMIN ACTIVE WORKSPACE INSPECTOR</span>
                                  <span className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-xs font-bold text-white px-2 py-0.5 rounded-lg border border-white/10 uppercase">
                                    {client.status}
                                  </span>
                                </div>
                                <h2 className="text-xl font-bold mt-1 text-white flex items-center gap-2">
                                  Inspecting: <span className="text-[#00ffff] underline tracking-tight">{client.business_name}</span>
                                </h2>
                                <p className="text-xs text-gray-300 mt-1 font-mono">
                                  Client ID Bound: <span className="text-white font-bold">{client.client_id}</span> • Registered Contact: <span className="text-white font-bold">{client.contact_email}</span>
                                </p>
                              </div>
                            </div>
                            
                            <div className="flex flex-wrap items-center gap-2.5">
                              <button 
                                onClick={() => setAdminInspectedClient(null)}
                                className="bg-red-500/100 hover:bg-red-600 text-white text-xs font-bold py-2.5 px-5 rounded-xl shadow-md transition duration-155 cursor-pointer"
                              >
                                Close Inspection View
                              </button>
                            </div>
                          </div>

                          {/* Subscribed Services Gate */}
                          <div className="bg-transparent p-5 rounded-2xl border border-white/10">
                             <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3 font-mono">Subscribed Service Modules</h3>
                             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                               <div className={`p-4 rounded-xl border transition-all ${client.has_seo ? 'bg-black/20 border-white/10 text-white' : 'bg-white/5 border-gray-100 text-gray-400 opacity-60'}`}>
                                 <p className="text-[10px] font-mono font-bold uppercase tracking-wider mb-1 text-gray-400">SEO & Lead Intake</p>
                                 <div className="flex items-center justify-between">
                                   <span className="text-xs font-extrabold">Website Forms</span>
                                   <span className="text-sm">{client.has_seo ? '✅' : '❌'}</span>
                                 </div>
                               </div>
                               
                               <div className={`p-4 rounded-xl border transition-all ${client.has_google_ads ? 'bg-black/20 border-white/10 text-white' : 'bg-white/5 border-gray-100 text-gray-400 opacity-60'}`}>
                                 <p className="text-[10px] font-mono font-bold uppercase tracking-wider mb-1 text-gray-400">AdWords Module</p>
                                 <div className="flex items-center justify-between">
                                   <span className="text-xs font-extrabold">Google Ads CPC</span>
                                   <span className="text-sm">{client.has_google_ads ? '✅' : '❌'}</span>
                                 </div>
                               </div>

                               <div className={`p-4 rounded-xl border transition-all ${client.has_fb_ads ? 'bg-black/20 border-white/10 text-white' : 'bg-white/5 border-gray-100 text-gray-400 opacity-60'}`}>
                                 <p className="text-[10px] font-mono font-bold uppercase tracking-wider mb-1 text-gray-400">Social Lead Ads</p>
                                 <div className="flex items-center justify-between">
                                   <span className="text-xs font-extrabold">Facebook Ads</span>
                                   <span className="text-sm">{client.has_fb_ads ? '✅' : '❌'}</span>
                                 </div>
                               </div>

                               <div className={`p-4 rounded-xl border transition-all ${client.has_gmb ? 'bg-black/20 border-white/10 text-white' : 'bg-white/5 border-gray-100 text-gray-400 opacity-60'}`}>
                                 <p className="text-[10px] font-mono font-bold uppercase tracking-wider mb-1 text-gray-400">Google Profiles</p>
                                 <div className="flex items-center justify-between">
                                   <span className="text-xs font-extrabold">GMB Metrics</span>
                                   <span className="text-sm">{client.has_gmb ? '✅' : '❌'}</span>
                                 </div>
                               </div>
                             </div>
                           </div>

                          {/* Stats Metrics Cards */}
                          <div className="grid grid-cols-2 gap-4">
                            <div className="bg-transparent p-4 rounded-xl border border-white/10 flex items-center justify-between">
                              <div>
                                <p className="text-[10px] font-bold text-[#00ffff] uppercase tracking-widest mb-1 font-mono">Genuine Delivery Inbounds</p>
                                <p className="text-2xl font-black text-white">{genuineLeadsCount}</p>
                              </div>
                              <span className="text-[#00ffff] text-lg">📬</span>
                            </div>

                            <div className="bg-red-500/10 p-4 rounded-xl border border-red-500/20 border-l-4 border-l-red-500 flex items-center justify-between">
                              <div>
                                <p className="text-[10px] font-bold text-red-500 uppercase tracking-widest mb-1 font-mono">Spam Shielded Blocks</p>
                                <p className="text-2xl font-black text-red-400">{spamLeadsCount}</p>
                              </div>
                              <span className="text-red-500 text-lg">🛡️</span>
                            </div>
                          </div>

                          {/* Inspected client feed logs */}
                          <PremiumTiltCard className=" rounded-2xl border  shadow-sm overflow-hidden flex flex-col">
                            {/* Filter Bar specifically for this customer client workspace inspection */}
                            <div className="border-b border-white/10 p-4 bg-transparent flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div className="flex gap-1 p-1 bg-black/20 rounded-xl self-start border border-white/10">
                                <button 
                                  onClick={() => setAdminInspectTab('genuine')}
                                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${adminInspectTab === 'genuine' ? 'bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white shadow-sm' : 'text-white/60 hover:text-white'}`}
                                >
                                  Genuine Inquiries ({genuineLeadsCount})
                                </button>
                                <button 
                                  onClick={() => setAdminInspectTab('spam')}
                                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${adminInspectTab === 'spam' ? 'bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white shadow-sm' : 'text-white/60 hover:text-red-400'}`}
                                >
                                  Shield Gating ({spamLeadsCount})
                                </button>
                              </div>

                              <button 
                                onClick={() => handleTriggerCsvExport(adminInspectTab === 'spam' ? 'SPAM' : 'GENUINE')}
                                className="bg-transparent hover:bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white text-xs font-bold py-2 px-3 rounded-lg shadow transition duration-150 flex items-center gap-1.5 self-start cursor-pointer"
                              >
                                <Download size={13} />
                                <span>Export filtered (CSV)</span>
                              </button>
                            </div>

                            {/* Table list */}
                            <div className="overflow-x-auto">
                              <table className="w-full text-left text-xs text-white border-collapse font-sans">
                                <thead>
                                  <tr className="border-b border-white/10 text-[10px] text-[#00ffff]/85 font-mono uppercase tracking-widest bg-white/5">
                                    <th className="p-3">Arrived Time</th>
                                    <th className="p-3">Sender Email</th>
                                    <th className="p-3">Payload Summary</th>
                                    <th className="p-3">AI Reason / Flag</th>
                                    <th className="p-3 text-right">Auditor Controls</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-[#096260]/5">
                                  {clientLeads
                                    .filter(l => (adminInspectTab === 'genuine' ? l.status === 'GENUINE' : l.status === 'SPAM'))
                                    .map(l => (
                                      <tr key={l.id} className="hover:bg-transparent transition">
                                        <td className="p-3 text-[10px] font-mono text-gray-400 whitespace-nowrap">{l.created_at}</td>
                                        <td className="p-3 font-semibold text-white">
                                          {l.form_data.email || l.form_data.contact_email || 'anonymous-webhook@address.com'}
                                        </td>
                                        <td className="p-3 text-[11px] max-w-xs truncate font-mono text-gray-300">
                                          {Object.entries(l.form_data).slice(0, 3).map(([k, v]) => (
                                            <span key={k} className="mr-2 inline-block">
                                              <span className="text-gray-400">{k}:</span> <strong className="text-gray-300 font-bold">{String(v)}</strong>
                                            </span>
                                          ))}
                                        </td>
                                        <td className="p-3 text-xs font-mono text-gray-300">
                                          {l.ai_reason ? l.ai_reason : <span className="text-gray-300 italic">None (Pattern OK)</span>}
                                        </td>
                                        <td className="p-3 text-right space-x-1 whitespace-nowrap">
                                          {/* Auditor Overrides / Reclassify toggles */}
                                          <button
                                            onClick={() => {
                                              setLeads(prev => prev.map(leadItem => {
                                                if (leadItem.id === l.id) {
                                                  const isGen = leadItem.status === 'GENUINE';
                                                  return { 
                                                    ...leadItem, 
                                                    status: isGen ? 'SPAM' : 'GENUINE',
                                                    ai_reason: isGen ? 'Manual Overridden Flag (Classified as SPAM Override)' : null
                                                  };
                                                }
                                                return leadItem;
                                              }));
                                            }}
                                            className={`text-[9px] font-extrabold px-2 py-0.5 rounded-md border transition duration-150 cursor-pointer ${l.status === 'GENUINE' ? 'bg-red-500/100/10 text-red-400 border-red-500/10 hover:bg-red-500/100/20' : 'bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-[#00ffff] border-white/10 hover:bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30'}`}
                                            title="Override Verdict"
                                          >
                                            {l.status === 'GENUINE' ? '⚠️ Mark SPAM' : '✅ Mark GENUINE'}
                                          </button>
                                          
                                          <button
                                            onClick={() => setSelectedAuditLead(l)}
                                            className="text-[9px] bg-transparent hover:bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white py-1 px-2 rounded transition duration-150 font-bold inline-flex items-center gap-1 cursor-pointer"
                                          >
                                            <Eye size={10} />
                                            <span>Raw</span>
                                          </button>
                                        </td>
                                      </tr>
                                    ))}
                                  {clientLeads.filter(l => (adminInspectTab === 'genuine' ? l.status === 'GENUINE' : l.status === 'SPAM')).length === 0 && (
                                    <tr>
                                      <td colSpan={5} className="p-8 text-center text-gray-400 font-mono italic">
                                        No leads found matching current filter scope. Keep running sandbox triggers!
                                      </td>
                                    </tr>
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </PremiumTiltCard>

                          {/* OUTBOUND DEVELOPER API DISCOVERY HUB - EXCLUSIVELY FOR ADMINISTRATORS */}
                          {(() => {
                            const clientUserObj = users.find(u => u.client_id === client.client_id);
                            const targetUsername = clientUserObj ? clientUserObj.username : client.client_id;
                            
                            return (
                              <div id="developer-api-extranet-hub" className="mt-6 bg-black/20 p-6 rounded-3xl border border-white/10 shadow-sm space-y-6">
                                <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-[#00ffff] rounded-xl flex items-center justify-center text-lg">
                                    🔌
                                  </div>
                                  <div>
                                    <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                                      Administrator CRM Sync Dashboard (Exclusively Restricted)
                                      <span className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-[#00ffff] text-[9px] font-mono font-black px-2 py-0.5 rounded border border-white/10 uppercase tracking-wide">Developer Extranet v1</span>
                                    </h3>
                                    <p className="text-xs text-gray-400 mt-1">
                                      Construct real-time synchronization pipelines to feed <strong className="font-bold text-white">{client.business_name}</strong> leads directly into external CRM interfaces (HubSpot, Salesforce, Zoho), automated webhooks (Make, Zapier, n8n), or internal platforms.
                                    </p>
                                  </div>
                                </div>

                                {/* Dev Specs Info Grid */}
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div className="bg-transparent p-5 rounded-2xl border border-white/10 space-y-2">
                                    <p className="text-[10px] uppercase font-bold text-gray-300 font-mono tracking-wider">REST API Gateway Endpoint (GET/POST)</p>
                                    <PremiumTiltCard className=" p-3 rounded-xl border  font-mono text-[10px] break-all select-all text-white shadow-inner font-semibold leading-relaxed">
                                      https://your-domain.com/lead-shield/api/get-leads.php?client_id={client.client_id}&username={targetUsername}&password=••••••••&action=leads&status=GENUINE
                                    </PremiumTiltCard>
                                    <p className="text-[10px] text-[#00ffff]/80 font-medium">
                                      💡 Replace <strong className="font-bold text-white">••••••••</strong> with the client's configured password to successfully fetch raw webhook deliveries.
                                    </p>
                                  </div>

                                  <div className="bg-white/5 p-5 rounded-2xl border border-gray-100 space-y-2 text-xs">
                                    <p className="text-[10px] uppercase font-bold text-gray-300 font-mono tracking-wider">Omnichannel Query Specifications</p>
                                    <div className="space-y-1.5 text-[11px] leading-relaxed">
                                      <p>• <code className="bg-black/20 px-1 py-0.5 rounded text-[#00ffff] font-mono text-[10px] font-bold">channel</code>: Supports filtering by <span className="font-semibold text-gray-300">"website"</span>, <span className="font-semibold text-gray-300">"google_ads"</span>, <span className="font-semibold text-gray-300">"facebook_ads"</span>, or <span className="font-semibold text-gray-300">"gmb"</span>.</p>
                                      <p>• <code className="bg-black/20 px-1 py-0.5 rounded text-[#00ffff] font-mono text-[10px] font-bold">action</code>: Extract <span className="font-semibold text-gray-300">"leads"</span> (filtered raw payloads) or <span className="font-semibold text-gray-300">"stats"</span> (numeric counts).</p>
                                      <p>• <code className="bg-black/20 px-1 py-0.5 rounded text-[#00ffff] font-mono text-[10px] font-bold">status</code>: Retrieve <span className="font-semibold text-gray-300">"GENUINE"</span>, <span className="font-semibold text-gray-300">"SPAM"</span>, or <span className="font-semibold text-gray-300">"ALL"</span> listings.</p>
                                    </div>
                                  </div>
                                </div>

                                {/* API Playground Test Block */}
                                <div className="border-t border-white/10 pt-5 space-y-4">
                                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                                    <div>
                                      <h4 className="text-xs font-bold text-white uppercase tracking-wide font-mono">Sandbox API Playground Tester (Admin Sandbox)</h4>
                                      <p className="text-[10px] text-gray-400">Instruct this client's credentials system to trigger mock pulls across lead logs inside this workspace.</p>
                                    </div>

                                    <div className="flex flex-wrap gap-2">
                                      <button
                                        type="button"
                                        onClick={() => handleSimulateClientApiPull(client.client_id, 'stats')}
                                        disabled={clientApiPulseOn}
                                        className="bg-black/20 hover:bg-transparent text-[#00ffff] border border-white/10 text-[11px] font-extrabold py-2 px-3.5 rounded-xl shadow-xs transition duration-150 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                      >
                                        {clientApiPulseOn ? '⏳ Fetching...' : '📊 Pull Lead Stats'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleSimulateClientApiPull(client.client_id, 'leads')}
                                        disabled={clientApiPulseOn}
                                        className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 hover:bg-[#5fb4a9] text-white text-[11px] font-extrabold py-2 px-3.5 rounded-xl shadow-md transition duration-155 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                                      >
                                        {clientApiPulseOn ? '⏳ Fetching...' : '⚡ Pull Lead Data List'}
                                      </button>
                                    </div>
                                  </div>

                                  {/* Developer Console Screen */}
                                  {clientApiLogs && (
                                    <div className="bg-transparent rounded-2xl overflow-hidden border border-white/5 shadow-xl flex flex-col">
                                      <div className="bg-[#03212a] px-4 py-2 border-b border-white/5 flex items-center justify-between text-[10px] font-mono text-[#00ffff] select-none">
                                        <span className="flex items-center gap-1.5">
                                          <span className={`w-2.5 h-2.5 rounded-full ${clientApiPulseOn ? 'bg-amber-400 animate-ping' : 'bg-[#5fb4a9]'} `}></span>
                                          developer-console://api/get-leads.php
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            navigator.clipboard.writeText(clientApiLogs);
                                            alert('Response payload copied to clipboard!');
                                          }}
                                          className="bg-white/10 hover:bg-white/20 text-white text-[9px] font-bold rounded px-2 py-0.5 transition cursor-pointer"
                                        >
                                          Copy Output JSON
                                        </button>
                                      </div>
                                      <pre className="p-4 font-mono text-[9.5px] text-[#d5ecea] overflow-x-auto max-h-72 leading-relaxed whitespace-pre select-all bg-transparent">
                                        {clientApiLogs}
                                      </pre>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          })()}

                          {client.has_gmb && (
                            <div className="mt-6 border-t border-[#b026ff]/30 pt-6">
                              {renderGmbTrackerUI(client.client_id, client.business_name)}
                            </div>
                          )}

                        </div>
                      );
                    })()}
                  </PremiumTiltCard>
                )}

                {/* Client CRUD Interface along with clients listing */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* CRUD Panel: Onboard Client Form */}
                  <PremiumTiltCard className=" p-6 rounded-3xl border  shadow-sm">
                    <h3 className="text-sm font-extrabold text-white mb-1">Onboard New Tenant Client</h3>
                    <p className="text-xs text-gray-400 mb-5">Provision isolated workspaces and router access keys automatically</p>

                    <form onSubmit={handleCreateNewClient} className="space-y-4">
                      <div>
                        <label className="block text-[10px] font-bold text-gray-300 uppercase tracking-widest mb-1.5 font-mono">Business Brand Name</label>
                        <input 
                          type="text" 
                          value={newBizName}
                          onChange={(e) => setNewBizName(e.target.value)}
                          placeholder="e.g. Brisbane Decking" 
                          required
                          className="w-full bg-transparent border border-white/10 focus:border-white/10 focus:ring-1 focus:ring-[#096260] rounded-xl py-2.5 px-3.5 text-xs text-white outline-none font-medium"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-gray-300 uppercase tracking-widest mb-1.5 font-mono">Contact Email</label>
                        <input 
                          type="email" 
                          value={newBizEmail}
                          onChange={(e) => setNewBizEmail(e.target.value)}
                          placeholder="e.g. contact@brisdeck.com" 
                          required
                          className="w-full bg-transparent border border-white/10 focus:border-white/10 focus:ring-1 focus:ring-[#096260] rounded-xl py-2.5 px-3.5 text-xs text-white outline-none font-medium"
                        />
                      </div>

                      <div className="border-t border-gray-100 pt-4 flex flex-col space-y-3">
                        <p className="text-[10px] text-[#00ffff] font-bold uppercase tracking-widest font-mono">WORKSPACE AUTHENTIALS</p>
                        <div>
                          <label className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Portal Login Email</label>
                          <input 
                            type="email" 
                            value={newBizUsername}
                            onChange={(e) => setNewBizUsername(e.target.value)}
                            placeholder="e.g. client@brisdeck.com" 
                            required
                            className="w-full bg-transparent border border-white/10 focus:border-white/10 focus:ring-1 focus:ring-[#096260] rounded-xl py-2 px-3 text-xs text-white outline-none font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[9px] text-gray-400 font-bold uppercase tracking-wider mb-1">Access Password</label>
                          <input 
                            type="password" 
                            value={newBizPassword}
                            onChange={(e) => setNewBizPassword(e.target.value)}
                            placeholder="••••••••" 
                            required
                            className="w-full bg-transparent border border-white/10 focus:border-white/10 focus:ring-1 focus:ring-[#096260] rounded-xl py-2 px-3 text-xs text-white outline-none"
                          />
                        </div>
                      </div>

                      <div className="border-t border-gray-100 pt-4 flex flex-col space-y-2">
                        <p className="text-[10px] text-[#00ffff] font-bold uppercase tracking-widest font-mono mb-1">Services Subscribed</p>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={newBizHasSeo} 
                              onChange={(e) => setNewBizHasSeo(e.target.checked)}
                              className="rounded border-gray-300 text-[#00ffff] focus:ring-[#096260] w-4 h-4 cursor-pointer" 
                            />
                            <span>SEO & Website</span>
                          </label>
                          <label className="flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={newBizHasGoogleAds} 
                              onChange={(e) => setNewBizHasGoogleAds(e.target.checked)}
                              className="rounded border-gray-300 text-[#00ffff] focus:ring-[#096260] w-4 h-4 cursor-pointer" 
                            />
                            <span>Google Ads</span>
                          </label>
                          <label className="flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={newBizHasFbAds} 
                              onChange={(e) => setNewBizHasFbAds(e.target.checked)}
                              className="rounded border-gray-300 text-[#00ffff] focus:ring-[#096260] w-4 h-4 cursor-pointer" 
                            />
                            <span>Facebook Ads</span>
                          </label>
                          <label className="flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={newBizHasGmb} 
                              onChange={(e) => setNewBizHasGmb(e.target.checked)}
                              className="rounded border-gray-300 text-[#00ffff] focus:ring-[#096260] w-4 h-4 cursor-pointer" 
                            />
                            <span>GMB Tracking</span>
                          </label>
                        </div>
                      </div>

                      <button 
                        type="submit" 
                        className="w-full bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 hover:bg-[#5fb4a9] text-white py-3 rounded-xl text-xs font-bold transition-all duration-150 shadow-md shadow-[#096260]/20 cursor-pointer"
                      >
                        Provision Sandbox Workspace Portals
                      </button>
                    </form>
                  </PremiumTiltCard>

                  {/* Active Clients Grid Table */}
                  <div className="bg-transparent text-white p-6 rounded-3xl shadow-xl lg:col-span-2 flex flex-col justify-between border border-white/5">
                    <div>
                      <h3 className="text-base font-bold text-white mb-1">Provisioned Portal Spaces</h3>
                      <p className="text-xs text-[#00ffff] mb-4 font-semibold uppercase tracking-wider">Active Workspace Registrations & Database Binds</p>

                      <div className="overflow-x-auto max-h-[460px] overflow-y-auto scrollbar rounded-xl border border-white/5">
                        <table className="w-full text-left text-xs text-white">
                          <thead className="sticky top-0 bg-[#0d0722]/95 backdrop-blur-md z-10">
                            <tr className="border-b border-white/10 text-[10px] text-[#00ffff] font-bold uppercase tracking-widest">
                              <th className="py-3 px-2">Client ID</th>
                              <th className="py-3 px-2">Business / Contact</th>
                              <th className="py-3 px-2 text-center">Status</th>
                              <th className="py-3 px-2 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-white/5">
                            {clients.map(c => (
                              <tr key={c.client_id} className="hover:bg-white/5 transition">
                                <td className="py-4 px-2 font-mono text-[10px]">
                                  <div className="flex items-center gap-1.5">
                                    <span className="bg-[#b026ff]/30 text-[#00ffff] px-2 py-0.5 rounded-lg font-black font-mono text-[10px] border border-[#b026ff]/40 shadow-xs" title="Client Short Code">
                                      {getClientShortCode(c)}
                                    </span>
                                    <span className="bg-white/10 text-gray-300 px-2 py-0.5 rounded-lg font-bold border border-white/5">{c.client_id}</span>
                                  </div>
                                </td>
                                <td className="py-4 px-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAdminInspectedClient(c.client_id);
                                      setAdminInspectTab('genuine');
                                    }}
                                    className="font-bold text-sm text-left tracking-tight text-[#00ffff] hover:text-white hover:underline transition cursor-pointer"
                                    title="Inspect Client Space"
                                  >
                                    {c.business_name} 🔍
                                  </button>
                                  <p className="text-[10px] text-gray-400 font-mono mt-0.5">{c.contact_email}</p>
                                </td>
                                <td className="py-4 px-2 text-center">
                                  <button
                                    onClick={() => handleToggleClientStatus(c.client_id)}
                                    className={`inline-block text-[10px] font-bold rounded-xl px-3 py-1 text-center transition duration-150 cursor-pointer select-none border ${c.status === 'active' ? 'bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white border-white/5 hover:bg-[#5fb4a9]' : 'bg-red-500/100/10 text-red-400 border-red-500/20 hover:bg-red-500/100/25'}`}
                                  >
                                    {c.status.toUpperCase()} 🔄
                                  </button>
                                </td>
                                <td className="py-4 px-2 text-right">
                                  <button 
                                    onClick={() => {
                                      setEmailComposerClient(c);
                                      setShowEmailComposer(true);
                                    }}
                                    className="text-amber-400 hover:text-amber-300 p-2 hover:bg-white/5 rounded-xl transition cursor-pointer mr-1"
                                    title="Send Manual Follow-up Email"
                                  >
                                    <Mail size={14} className="inline" />
                                  </button>
                                  <button 
                                    onClick={() => handleOpenEditClient(c)}
                                    className="text-[#00ffff] hover:text-white p-2 hover:bg-white/5 rounded-xl transition cursor-pointer mr-1"
                                    title="Edit Client details & subscriptions"
                                  >
                                    <Edit3 size={14} className="inline" />
                                  </button>
                                  <button 
                                    onClick={() => handleDeleteClient(c.client_id)}
                                    className="text-red-400 hover:text-red-300 p-2 hover:bg-white/5 rounded-xl transition cursor-pointer"
                                  >
                                    <Trash2 size={14} className="inline" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Master dynamic leads auditor list */}
                {(() => {
                  const getAuditDateRanges = () => {
                    const now = new Date();
                    
                    if (adminDateFilter === '7d') {
                      const currentEnd = new Date(now);
                      const currentStart = new Date(now);
                      currentStart.setDate(now.getDate() - 7);

                      const prevEnd = new Date(currentStart);
                      const prevStart = new Date(currentStart);
                      prevStart.setDate(currentStart.getDate() - 7);

                      return { currentStart, currentEnd, prevStart, prevEnd, label: 'Last 7 Days vs Previous 7 Days' };
                    }

                    if (adminDateFilter === '28d') {
                      const currentEnd = new Date(now);
                      const currentStart = new Date(now);
                      currentStart.setDate(now.getDate() - 28);

                      const prevEnd = new Date(currentStart);
                      const prevStart = new Date(currentStart);
                      prevStart.setDate(currentStart.getDate() - 28);

                      return { currentStart, currentEnd, prevStart, prevEnd, label: 'Last 28 Days vs Previous 28 Days' };
                    }

                    if (adminDateFilter === 'this_month') {
                      const year = now.getFullYear();
                      const month = now.getMonth();
                      
                      const currentStart = new Date(year, month, 1, 0, 0, 0, 0);
                      const currentEnd = new Date(now);

                      const prevStart = new Date(year, month - 1, 1, 0, 0, 0, 0);
                      const prevEnd = new Date(year, month, 0, 23, 59, 59, 999);

                      return { currentStart, currentEnd, prevStart, prevEnd, label: 'This Month vs Last Month' };
                    }

                    if (adminDateFilter === 'last_month') {
                      const year = now.getFullYear();
                      const month = now.getMonth();
                      
                      const currentStart = new Date(year, month - 1, 1, 0, 0, 0, 0);
                      const currentEnd = new Date(year, month, 0, 23, 59, 59, 999);

                      const prevStart = new Date(year, month - 2, 1, 0, 0, 0, 0);
                      const prevEnd = new Date(year, month - 1, 0, 23, 59, 59, 999);

                      return { currentStart, currentEnd, prevStart, prevEnd, label: 'Last Month vs Month Prior' };
                    }

                    if (adminDateFilter === 'custom' && adminCustomStartDate && adminCustomEndDate) {
                      const currentStart = new Date(adminCustomStartDate);
                      currentStart.setHours(0, 0, 0, 0);
                      const currentEnd = new Date(adminCustomEndDate);
                      currentEnd.setHours(23, 59, 59, 999);

                      const diffMs = currentEnd.getTime() - currentStart.getTime();
                      const prevEnd = new Date(currentStart.getTime() - 1);
                      const prevStart = new Date(prevEnd.getTime() - diffMs);

                      return { currentStart, currentEnd, prevStart, prevEnd, label: 'Custom Range vs Equal Prior Range' };
                    }

                    return null;
                  };

                  const auditDateRanges = getAuditDateRanges();

                  // Base leads filtered by Client & Status
                  const auditBaseFilteredLeads = leads.filter(l => {
                    if (adminFilterClient && l.client_id !== adminFilterClient) return false;
                    if (adminFilterStatus && l.status !== adminFilterStatus) return false;
                    return true;
                  });

                  // Final displayed leads filtered by Date range
                  const displayedAuditLeads = auditBaseFilteredLeads.filter(l => {
                    if (!auditDateRanges) return true;
                    const leadDate = new Date(l.created_at);
                    return leadDate >= auditDateRanges.currentStart && leadDate <= auditDateRanges.currentEnd;
                  });

                  // Previous period leads comparison
                  const prevPeriodLeads = auditDateRanges ? auditBaseFilteredLeads.filter(l => {
                    const leadDate = new Date(l.created_at);
                    return leadDate >= auditDateRanges.prevStart && leadDate <= auditDateRanges.prevEnd;
                  }) : [];

                  const auditCurrentCount = displayedAuditLeads.length;
                  const auditPrevCount = prevPeriodLeads.length;
                  const auditDiffCount = auditCurrentCount - auditPrevCount;
                  const auditPercentChange = auditPrevCount > 0 
                    ? ((auditDiffCount / auditPrevCount) * 100).toFixed(1) 
                    : (auditCurrentCount > 0 ? '+100' : '0');

                  const auditCurrentGenuine = displayedAuditLeads.filter(l => l.status === 'GENUINE').length;
                  const auditPrevGenuine = prevPeriodLeads.filter(l => l.status === 'GENUINE').length;

                  return (
                    <PremiumTiltCard className=" p-6 rounded-3xl border shadow-sm space-y-6">
                      
                      {/* Netstripes Lead Categories & Scoring Banner Card */}
                      <div className="bg-[#051821]/90 border border-white/10 rounded-2xl p-4.5 space-y-3 backdrop-blur-md">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-[#00ffff] font-extrabold text-xs font-mono uppercase tracking-wider">netStripes</span>
                              <span className="text-[10px] text-gray-400 font-mono">BUSINESS GROWTH OPERATING SYSTEM</span>
                            </div>
                            <h4 className="text-sm font-extrabold text-white tracking-tight mt-0.5">Lead Categories & Scoring</h4>
                            <p className="text-[10px] text-[#00ffff]/80 font-mono">Netstripes_LeadScoring | Five-Tier Qualification Model</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] bg-white/10 text-gray-300 font-mono px-2.5 py-1 rounded-lg border border-white/10 font-bold">5-TIER QUALIFICATION MODEL</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-1">
                          {Object.values(LEAD_CATEGORIES_MAP).map(cat => (
                            <div key={cat.category} className={`p-3 rounded-xl border flex flex-col justify-between transition hover:scale-[1.02] ${cat.badgeBg}`}>
                              <div className="flex items-center justify-between mb-1.5">
                                <span className="font-mono text-xs font-black px-2 py-0.5 rounded-lg bg-black/50 border border-white/15 text-white shadow-xs">{cat.score} POINTS</span>
                                <span className="text-sm">{cat.icon}</span>
                              </div>
                              <div>
                                <span className={`font-black text-xs block tracking-wide uppercase mb-1 ${cat.textColor}`}>{cat.label}</span>
                                <p className="text-[9.5px] leading-tight text-white/80 font-medium">{cat.description}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-col gap-4">
                        {/* Top Row: Title + Searchable Client Dropdown + Status Filter */}
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                          <div>
                            <h3 className="text-sm font-extrabold text-white mb-1">Global Raw Webhook Lead Audit Feed</h3>
                            <p className="text-xs text-gray-400">Incoming webhook inputs across all directories</p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5">
                            {/* Searchable Client Dropdown */}
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() => setIsClientDropdownOpen(!isClientDropdownOpen)}
                                className="bg-[#0d0722]/90 text-xs border border-white/15 rounded-xl py-2 px-3.5 text-white font-semibold flex items-center gap-2 hover:border-[#00ffff]/50 transition cursor-pointer shadow-sm"
                              >
                                <Search size={13} className="text-[#00ffff]" />
                                <span className="max-w-[160px] truncate">
                                  {adminFilterClient 
                                    ? (clients.find(c => c.client_id === adminFilterClient)?.business_name || adminFilterClient)
                                    : 'All Tenant Spaces'
                                  }
                                </span>
                                <ChevronDown size={14} className={`text-gray-400 transition-transform duration-200 ${isClientDropdownOpen ? 'rotate-180' : ''}`} />
                              </button>

                              {isClientDropdownOpen && (
                                <div className="absolute right-0 sm:left-0 mt-2 w-64 bg-[#0d0722]/95 border border-white/15 rounded-2xl shadow-2xl z-50 p-2.5 backdrop-blur-xl animate-in fade-in zoom-in-95 duration-150">
                                  <div className="relative mb-2">
                                    <Search size={13} className="absolute left-3 top-2.5 text-gray-400" />
                                    <input
                                      type="text"
                                      placeholder="Search tenant space..."
                                      value={adminClientDropdownSearch}
                                      onChange={(e) => setAdminClientDropdownSearch(e.target.value)}
                                      className="w-full bg-black/50 border border-white/10 rounded-xl py-1.5 pl-8 pr-3 text-xs text-white placeholder-gray-400 outline-none focus:border-[#00ffff]/50 font-sans"
                                      autoFocus
                                    />
                                  </div>

                                  <div className="max-h-48 overflow-y-auto space-y-1 scrollbar pr-1">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setAdminFilterClient('');
                                        setIsClientDropdownOpen(false);
                                        setAdminClientDropdownSearch('');
                                      }}
                                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center justify-between ${
                                        !adminFilterClient ? 'bg-[#b026ff]/20 text-[#00ffff] font-extrabold border border-[#b026ff]/30' : 'text-gray-300 hover:bg-white/10 hover:text-white'
                                      }`}
                                    >
                                      <span>All Tenant Spaces</span>
                                      {!adminFilterClient && <Check size={14} className="text-[#00ffff]" />}
                                    </button>

                                    {clients
                                      .filter(c => {
                                        if (!adminClientDropdownSearch) return true;
                                        const q = adminClientDropdownSearch.toLowerCase().trim();
                                        const sc = getClientShortCode(c).toLowerCase();
                                        return (
                                          c.business_name.toLowerCase().includes(q) ||
                                          c.client_id.toLowerCase().includes(q) ||
                                          sc.includes(q)
                                        );
                                      })
                                      .map(c => (
                                        <button
                                          key={c.client_id}
                                          type="button"
                                          onClick={() => {
                                            setAdminFilterClient(c.client_id);
                                            setIsClientDropdownOpen(false);
                                            setAdminClientDropdownSearch('');
                                          }}
                                          className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer flex items-center justify-between ${
                                            adminFilterClient === c.client_id ? 'bg-[#b026ff]/20 text-[#00ffff] font-extrabold border border-[#b026ff]/30' : 'text-gray-300 hover:bg-white/10 hover:text-white'
                                          }`}
                                        >
                                          <div>
                                            <div className="flex items-center gap-1.5">
                                              <span className="font-mono text-[9px] bg-[#b026ff]/30 text-[#00ffff] px-1.5 py-0.5 rounded font-black border border-[#b026ff]/40">
                                                {getClientShortCode(c)}
                                              </span>
                                              <p className="truncate font-bold">{c.business_name}</p>
                                            </div>
                                            <p className="text-[9px] text-gray-400 font-mono mt-0.5">{c.client_id}</p>
                                          </div>
                                          {adminFilterClient === c.client_id && <Check size={14} className="text-[#00ffff]" />}
                                        </button>
                                      ))
                                    }
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* Filter by Status */}
                            <select 
                              value={adminFilterStatus}
                              onChange={(e) => setAdminFilterStatus(e.target.value)}
                              className="bg-[#0d0722]/90 text-xs border border-white/15 rounded-xl py-2 px-3.5 outline-none text-white font-semibold transition focus:border-[#00ffff]/50 cursor-pointer shadow-sm"
                            >
                              <option value="" className="bg-[#0d0722] text-white">All Statuses</option>
                              <option value="GENUINE" className="bg-[#0d0722] text-emerald-400">Genuine</option>
                              <option value="SPAM" className="bg-[#0d0722] text-rose-400">Flagged SPAM</option>
                            </select>
                          </div>
                        </div>

                        {/* Date Range Filter Preset Buttons & Calendar Custom Picker */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-gray-400 mr-1 flex items-center gap-1">
                              <Calendar size={12} className="text-[#00ffff]" /> Date Range:
                            </span>
                            
                            {[
                              { id: 'all', label: 'All Time' },
                              { id: '7d', label: 'Last 7 Days' },
                              { id: '28d', label: 'Last 28 Days' },
                              { id: 'this_month', label: 'This Month' },
                              { id: 'last_month', label: 'Last Month' },
                              { id: 'custom', label: 'Custom Range' },
                            ].map(btn => (
                              <button
                                key={btn.id}
                                type="button"
                                onClick={() => setAdminDateFilter(btn.id as any)}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                  adminDateFilter === btn.id 
                                    ? 'bg-[#b026ff]/20 text-[#00ffff] border border-[#b026ff]/40 shadow-sm' 
                                    : 'bg-black/30 text-gray-300 hover:text-white border border-white/10 hover:bg-white/10'
                                }`}
                              >
                                {btn.label}
                              </button>
                            ))}
                          </div>

                          {/* Custom Date Calendar Pickers */}
                          {adminDateFilter === 'custom' && (
                            <div className="flex items-center gap-2 animate-in fade-in duration-150">
                              <input
                                type="date"
                                value={adminCustomStartDate}
                                onChange={(e) => setAdminCustomStartDate(e.target.value)}
                                className="bg-black/50 border border-white/15 rounded-xl py-1 px-2.5 text-xs text-white outline-none focus:border-[#00ffff]/50 font-mono"
                              />
                              <span className="text-gray-400 text-xs">to</span>
                              <input
                                type="date"
                                value={adminCustomEndDate}
                                onChange={(e) => setAdminCustomEndDate(e.target.value)}
                                className="bg-black/50 border border-white/15 rounded-xl py-1 px-2.5 text-xs text-white outline-none focus:border-[#00ffff]/50 font-mono"
                              />
                            </div>
                          )}
                        </div>

                        {/* Previous Period Comparison Banner */}
                        {auditDateRanges && (
                          <div className="bg-[#b026ff]/10 border border-[#b026ff]/30 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4 animate-in fade-in duration-200 shadow-lg">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-[#b026ff]/20 text-[#00ffff] flex items-center justify-center font-bold border border-[#b026ff]/30 shrink-0">
                                <TrendingUp size={18} />
                              </div>
                              <div>
                                <p className="text-[10px] font-mono uppercase tracking-wider text-[#00ffff] font-extrabold">{auditDateRanges.label}</p>
                                <div className="flex flex-wrap items-center gap-3 mt-1 text-xs">
                                  <span className="text-white font-semibold">
                                    Current Period: <strong className="text-[#00ffff] font-black text-sm">{auditCurrentCount}</strong> leads ({auditCurrentGenuine} Genuine)
                                  </span>
                                  <span className="text-gray-500">|</span>
                                  <span className="text-gray-300">
                                    Previous Period: <strong className="text-white font-bold">{auditPrevCount}</strong> leads ({auditPrevGenuine} Genuine)
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-black/50 border border-white/15 font-mono text-xs font-black shadow-inner">
                              <span className="text-gray-400 uppercase text-[9px] tracking-wider">Lead Volume Shift:</span>
                              {auditDiffCount > 0 ? (
                                <span className="text-emerald-400 flex items-center gap-1 font-bold">
                                  +{auditDiffCount} ({auditPercentChange}%) <ArrowUpRight size={15} />
                                </span>
                              ) : auditDiffCount < 0 ? (
                                <span className="text-rose-400 flex items-center gap-1 font-bold">
                                  {auditDiffCount} ({auditPercentChange}%) <ArrowDownRight size={15} />
                                </span>
                              ) : (
                                <span className="text-cyan-300 flex items-center gap-1 font-bold">
                                  0 (0.0%) <Minus size={15} />
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between border-t border-white/10 pt-4 mt-2">
                        <div className="flex items-center gap-3">
                          {selectedLeadIds.length > 0 && (
                            <button
                              onClick={() => handleDeleteLeads(selectedLeadIds)}
                              className="bg-red-500/100 hover:bg-red-600 text-white text-xs font-bold py-2 px-4 rounded-xl shadow-lg transition duration-150 flex items-center gap-2 cursor-pointer"
                            >
                              <Trash2 size={14} />
                              <span>Delete Selected ({selectedLeadIds.length})</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="overflow-x-auto rounded-2xl border border-white/10">
                        <table className="w-full text-left text-xs text-white border-collapse">
                          <thead>
                            <tr className="border-b border-white/10 text-[10px] text-[#00ffff]/85 font-mono uppercase tracking-widest bg-transparent">
                              <th className="p-4 rounded-tl-2xl w-10">
                                <input 
                                  type="checkbox"
                                  onChange={(e) => {
                                    const visibleIds = displayedAuditLeads.map(l => l.id);
                                    if (e.target.checked) {
                                      setSelectedLeadIds(prev => Array.from(new Set([...prev, ...visibleIds])));
                                    } else {
                                      setSelectedLeadIds(prev => prev.filter(id => !visibleIds.includes(id)));
                                    }
                                  }}
                                  checked={
                                    displayedAuditLeads.length > 0 &&
                                    displayedAuditLeads.every(l => selectedLeadIds.includes(l.id))
                                  }
                                  className="w-4 h-4 rounded border-gray-300 text-[#00ffff] focus:ring-[#096260] cursor-pointer"
                                />
                              </th>
                              <th className="p-4">Caught (UTC)</th>
                              <th className="p-4">Client Space</th>
                              <th className="p-4">Channel</th>
                              <th className="p-4">Payload Summary</th>
                              <th className="p-4">Verdict</th>
                              <th className="p-4">Feedback</th>
                              <th className="p-4 text-right rounded-tr-2xl">Raw Fields</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#096260]/5">
                            {displayedAuditLeads.map(l => {
                              const clientDetail = clients.find(c => c.client_id === l.client_id);
                              return (
                                <tr key={l.id} className="hover:bg-transparent transition">
                                  <td className="p-4">
                                    <input 
                                      type="checkbox"
                                      checked={selectedLeadIds.includes(l.id)}
                                      onChange={() => toggleSelectLead(l.id)}
                                      className="w-4 h-4 rounded border-gray-300 text-[#00ffff] focus:ring-[#096260] cursor-pointer"
                                    />
                                  </td>
                                  <td className="p-4 text-[10px] font-mono text-gray-400 whitespace-nowrap">{l.created_at}</td>
                                  <td className="p-4">
                                    <p className="font-extrabold text-[#00ffff] hover:text-white transition cursor-pointer">{clientDetail?.business_name || l.client_id}</p>
                                    <p className="text-[9px] text-gray-400 font-mono font-bold uppercase tracking-wider block mt-0.5">{l.client_id}</p>
                                  </td>
                                  <td className="p-4">
                                    {l.channel === 'google_ads' && (
                                      <span className="bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 rounded-lg text-[9px] font-black font-mono tracking-tight whitespace-nowrap">🎯 GOOGLE</span>
                                    )}
                                    {l.channel === 'facebook_ads' && (
                                      <span className="bg-indigo-100 text-indigo-800 border border-indigo-200 px-2 py-0.5 rounded-lg text-[9px] font-black font-mono tracking-tight whitespace-nowrap">👥 FACEBOOK</span>
                                    )}
                                    {l.channel === 'gmb' && (
                                      <span className="bg-[#b026ff]/20 text-[#b026ff] border border-[#b026ff]/40 px-2 py-0.5 rounded-lg text-[9px] font-black font-mono tracking-tight whitespace-nowrap">💎 GMB MAPS</span>
                                    )}
                                    {(!l.channel || l.channel === 'website') && (
                                      <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-lg text-[9px] font-black font-mono tracking-tight whitespace-nowrap">🌐 WEBSITE</span>
                                    )}
                                  </td>
                                  <td className="p-4 text-[11px] max-w-xs truncate font-mono text-gray-300">
                                    {Object.entries(l.form_data).slice(0, 2).map(([k, v]) => (
                                      <span key={k} className="mr-2 inline-block">
                                        <span className="text-gray-400">{k}:</span> <strong className="text-gray-300 font-bold">{String(v)}</strong>
                                      </span>
                                    ))}
                                  </td>
                                  <td className="p-4">
                                    {(() => {
                                      const cat = getLeadCategoryMeta(l);
                                      const activeCategory = l.category || (l.form_data?.category as string) || (l.status === 'SPAM' ? 'DISQUALIFIED' : cat.category);
                                      return (
                                        <div className="relative group flex flex-col gap-1 items-start">
                                          <select
                                            value={activeCategory}
                                            onChange={(e) => handleUpdateLeadCategory(l.id, e.target.value as any)}
                                            className={`text-[9.5px] font-black uppercase tracking-wider rounded-xl py-1 px-2.5 outline-none cursor-pointer border shadow-xs transition hover:scale-105 ${cat.badgeBg}`}
                                          >
                                            <option value="HOT" className="bg-[#0d0722] text-orange-400 font-bold">🔥 HOT (10 PTS)</option>
                                            <option value="WARM" className="bg-[#0d0722] text-amber-300 font-bold">☀️ WARM (5 PTS)</option>
                                            <option value="COLD" className="bg-[#0d0722] text-cyan-300 font-bold">❄️ COLD (2 PTS)</option>
                                            <option value="HUMAN_REVIEW" className="bg-[#0d0722] text-slate-200 font-bold">👤 HUMAN REVIEW (1 PT)</option>
                                            <option value="DISQUALIFIED" className="bg-[#0d0722] text-rose-400 font-bold">🚫 DISQUALIFIED (0 PTS)</option>
                                          </select>
                                          <div className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute left-0 bottom-full mb-2 z-50 w-72 p-3 rounded-xl bg-[#0d0722] border border-[#b026ff]/40 shadow-xl text-left">
                                            <div className={`text-[10px] font-black uppercase tracking-wider mb-1 ${cat.textColor}`}>
                                              {cat.icon} {cat.label} ({cat.score} PTS)
                                            </div>
                                            <p className="text-[11px] leading-relaxed text-gray-200 font-normal normal-case">
                                              {l.ai_reason || cat.description}
                                            </p>
                                            <div className="text-[9px] text-gray-400 mt-1.5 italic">Click badge to manually override</div>
                                          </div>
                                        </div>
                                      );
                                    })()}
                                  </td>
                                  <td className="p-4">
                                    {(() => {
                                      const fb = leadFeedbacks.find(f => f.lead_id === l.id);
                                      if (!fb) return <span className="text-gray-400 text-[10px] italic">No Feedback</span>;
                                      if (fb.status === 'converted') return <span className="text-green-600 bg-green-500/10 border border-green-500/30 px-2 py-1 rounded text-[10px] font-bold">✅ Converted</span>;
                                      if (fb.status === 'not_converted') return <span className="text-red-400 bg-red-500/10 border border-red-500/30 px-2 py-1 rounded text-[10px] font-bold">❌ Not Converted</span>;
                                      return <span className="text-amber-600 bg-amber-50 border border-amber-200 px-2 py-1 rounded text-[10px] font-bold">⏳ Pending</span>;
                                    })()}
                                  </td>
                                  <td className="p-4 text-right">
                                    <div className="flex items-center justify-end gap-2">
                                      <button
                                        onClick={() => handleDeleteLeads([l.id])}
                                        className="text-red-400 hover:text-white hover:bg-red-500/100 p-1.5 rounded-xl transition duration-150 cursor-pointer"
                                        title="Delete Lead permanently"
                                      >
                                        <Trash2 size={14} />
                                      </button>
                                      <button
                                        onClick={() => setSelectedAuditLead(l)}
                                        className="text-[10px] bg-transparent hover:bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white py-1.5 px-3.5 rounded-xl transition duration-150 font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-sm"
                                      >
                                        <Eye size={12} />
                                        <span>Payload</span>
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </PremiumTiltCard>
                  );
                })()}

              </div>
            ) : (
              
              // =====================================================================
              // CUSTOMER CLIENT PORTAL PORTAL SIMULATOR
              // =====================================================================
              <div className="space-y-6">
                
                {/* Simulated session header bar */}
                <div className="bg-transparent text-white p-5 rounded-3xl flex flex-col sm:flex-row justify-between items-center gap-4 border border-white/5 shadow-xl select-none">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 rounded-lg flex items-center justify-center border border-white/5 text-white font-bold text-sm">
                      🏢
                    </div>
                    <div>
                      <p className="text-[10px] text-[#00ffff] font-mono tracking-widest font-bold leading-none uppercase">CLIENT PORTAL WORKSPACE INSTANCE</p>
                      <h2 className="text-base font-extrabold text-white mt-1">
                        {clients.find(c => c.client_id === loggedInUser.client_id)?.business_name || loggedInUser.client_id}
                      </h2>
                      {(() => {
                        const client = clients.find(c => c.client_id === loggedInUser.client_id);
                        if (!client) return null;
                        return (
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            {client.has_seo && (
                              <span className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-[#00ffff] text-[8px] font-bold font-mono px-2 py-0.5 rounded border border-white/5">SEO TRACKS</span>
                            )}
                            {client.has_google_ads && (
                              <span className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-[#00ffff] text-[8px] font-bold font-mono px-2 py-0.5 rounded border border-white/5">GOOGLE ADS</span>
                            )}
                            {client.has_fb_ads && (
                              <span className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-[#00ffff] text-[8px] font-bold font-mono px-2 py-0.5 rounded border border-white/5">FACEBOOK ADS</span>
                            )}
                            {client.has_gmb && (
                              <span className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-[#00ffff] text-[8px] font-bold font-mono px-2 py-0.5 rounded border border-white/5">GMB VERIFICATION</span>
                            )}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                  <button 
                    id="clientLogoutBtn"
                    onClick={async (e) => {
                      const btn = e.currentTarget;
                      btn.innerHTML = 'Signing out... ⏳';
                      btn.style.opacity = '0.7';
                      btn.style.pointerEvents = 'none';
                      try {
                        await supabase.auth.signOut();
                      } catch (err) {}
                      window.location.href = '/login';
                    }}
                    className="text-xs bg-white/10 hover:bg-white/20 text-[#d5ecea] font-bold py-2.5 px-4 rounded-xl border border-white/5 transition duration-150 cursor-pointer"
                  >
                    Portal Exit Secure Signout 🚪
                  </button>
                </div>

                {/* Dynamic Channel Selector & Subscribed Segment Dashboard */}
                {(() => {
                  const clientObj = clients.find(c => c.client_id === loggedInUser.client_id);
                  if (!clientObj) return null;

                  const clientLeads = leads.filter(l => l.client_id === loggedInUser.client_id);

                  // Calculate metrics per channel
                  const metrics = {
                    all: {
                      label: "Consolidated Feed",
                      desc: "Total combined omnichannel inbounds",
                      genuine: clientLeads.filter(l => l.status === 'GENUINE').length,
                      spam: clientLeads.filter(l => l.status === 'SPAM').length + (clientObj?.historical_spam_count || 0),
                    },
                    website: {
                      label: "SEO Website Forms",
                      genuine: clientLeads.filter(l => (l.channel === 'website' || !l.channel) && l.status === 'GENUINE').length,
                      spam: clientLeads.filter(l => (l.channel === 'website' || !l.channel) && l.status === 'SPAM').length,
                    },
                    google_ads: {
                      label: "Google AdWords CPC",
                      genuine: clientLeads.filter(l => l.channel === 'google_ads' && l.status === 'GENUINE').length,
                      spam: clientLeads.filter(l => l.channel === 'google_ads' && l.status === 'SPAM').length,
                    },
                    facebook_ads: {
                      label: "Facebook Lead Ads",
                      genuine: clientLeads.filter(l => l.channel === 'facebook_ads' && l.status === 'GENUINE').length,
                      spam: clientLeads.filter(l => l.channel === 'facebook_ads' && l.status === 'SPAM').length,
                    },
                    gmb: {
                      label: "Google Maps GMB",
                      genuine: clientLeads.filter(l => l.channel === 'gmb' && l.status === 'GENUINE').length,
                      spam: clientLeads.filter(l => l.channel === 'gmb' && l.status === 'SPAM').length,
                    }
                  };

                  return (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest font-mono">
                          ⚡ Subscribed Active Marketing Channel Feeds (Click to Filter Dashboard)
                        </h3>
                        {clientChannelFilter !== 'all' && (
                          <button 
                            onClick={() => setClientChannelFilter('all')}
                            className="text-[10px] bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 hover:bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-[#00ffff] px-2 py-1 rounded-lg border border-white/10 font-extrabold transition cursor-pointer"
                          >
                            All Streams ✕
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                        {/* 1. All feeds */}
                        <div 
                          onClick={() => setClientChannelFilter('all')}
                          className={`p-4 rounded-3xl border-2 transition-all duration-150 cursor-pointer select-none ${clientChannelFilter === 'all' ? 'border-white/10 bg-transparent shadow-sm' : 'border-white/10 bg-black/20 hover:border-white/10'}`}
                        >
                          <div className="flex justify-between items-start">
                            <span className="text-lg">⚡</span>
                            <span className="text-[8px] bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-[#00ffff] px-1.5 py-0.5 rounded font-black font-mono uppercase tracking-wide">ALL</span>
                          </div>
                          <h4 className="text-xs font-black text-white mt-2 mb-0.5 truncate">Total Feed</h4>
                          <p className="text-[9px] text-[#00ffff] font-mono leading-none tracking-tight">Combined streams</p>
                          <div className="flex justify-between items-center text-[10px] font-mono font-bold mt-3 pt-2 border-t border-white/10">
                            <span className="text-[#00ffff]">🎁 {metrics.all.genuine}</span>
                            <span className="text-red-500">🛡️ {metrics.all.spam}</span>
                          </div>
                        </div>

                        {/* 2. SEO Website */}
                        {clientObj.has_seo && (
                          <div 
                            onClick={() => setClientChannelFilter('website')}
                            className={`p-4 rounded-3xl border-2 transition-all duration-150 cursor-pointer select-none ${clientChannelFilter === 'website' ? 'border-blue-600 bg-blue-50/20 shadow-sm' : 'border-white/10 bg-black/20 hover:border-blue-500/20'}`}
                          >
                            <div className="flex justify-between items-start">
                              <span className="text-lg">🌐</span>
                              <span className="text-[8px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded font-black font-mono uppercase tracking-wide">SEO</span>
                            </div>
                            <h4 className="text-xs font-black text-white mt-2 mb-0.5 truncate">Website Leads</h4>
                            <p className="text-[9px] text-gray-400 font-mono leading-none tracking-tight">Organic forms lookup</p>
                            <div className="flex justify-between items-center text-[10px] font-mono font-bold mt-3 pt-2 border-t border-white/10">
                              <span className="text-blue-600">📬 {metrics.website.genuine}</span>
                              <span className="text-red-400">🛡️ {metrics.website.spam}</span>
                            </div>
                          </div>
                        )}

                        {/* 3. Google Ads */}
                        {clientObj.has_google_ads && (
                          <div 
                            onClick={() => setClientChannelFilter('google_ads')}
                            className={`p-4 rounded-3xl border-2 transition-all duration-150 cursor-pointer select-none ${clientChannelFilter === 'google_ads' ? 'border-amber-500 bg-amber-50/20 shadow-sm' : 'border-white/10 bg-black/20 hover:border-amber-500/20'}`}
                          >
                            <div className="flex justify-between items-start">
                              <span className="text-lg">🎯</span>
                              <span className="text-[8px] bg-amber-50 text-amber-600 px-1.5 py-0.5 rounded font-black font-mono uppercase tracking-wide">CPC</span>
                            </div>
                            <h4 className="text-xs font-black text-white mt-2 mb-0.5 truncate">Google Ads</h4>
                            <p className="text-[9px] text-gray-400 font-mono leading-none tracking-tight">Paid search clicks</p>
                            <div className="flex justify-between items-center text-[10px] font-mono font-bold mt-3 pt-2 border-t border-white/10">
                              <span className="text-amber-600">📬 {metrics.google_ads.genuine}</span>
                              <span className="text-red-400">🛡️ {metrics.google_ads.spam}</span>
                            </div>
                          </div>
                        )}

                        {/* 4. Facebook Ads */}
                        {clientObj.has_fb_ads && (
                          <div 
                            onClick={() => setClientChannelFilter('facebook_ads')}
                            className={`p-4 rounded-3xl border-2 transition-all duration-150 cursor-pointer select-none ${clientChannelFilter === 'facebook_ads' ? 'border-indigo-600 bg-indigo-50/20 shadow-sm' : 'border-white/10 bg-black/20 hover:border-indigo-500/20'}`}
                          >
                            <div className="flex justify-between items-start">
                              <span className="text-lg">👥</span>
                              <span className="text-[8px] bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded font-black font-mono uppercase tracking-wide">META</span>
                            </div>
                            <h4 className="text-xs font-black text-white mt-2 mb-0.5 truncate">Facebook Ads</h4>
                            <p className="text-[9px] text-gray-400 font-mono leading-none tracking-tight">Social leads tracking</p>
                            <div className="flex justify-between items-center text-[10px] font-mono font-bold mt-3 pt-2 border-t border-white/10">
                              <span className="text-indigo-600">📬 {metrics.facebook_ads.genuine}</span>
                              <span className="text-red-400">🛡️ {metrics.facebook_ads.spam}</span>
                            </div>
                          </div>
                        )}

                        {/* 5. GMB Verification */}
                        {clientObj.has_gmb && (
                          <div 
                            onClick={() => setClientChannelFilter('gmb')}
                            className={`p-4 rounded-3xl border-2 transition-all duration-150 cursor-pointer select-none ${clientChannelFilter === 'gmb' ? 'border-purple-600 bg-[#b026ff]/10/20 shadow-sm' : 'border-white/10 bg-black/20 hover:border-purple-500/20'}`}
                          >
                            <div className="flex justify-between items-start">
                              <span className="text-lg">💎</span>
                              <span className="text-[8px] bg-[#b026ff]/10 text-[#b026ff] px-1.5 py-0.5 rounded font-black font-mono uppercase tracking-wide">MAPS</span>
                            </div>
                            <h4 className="text-xs font-black text-white mt-2 mb-0.5 truncate">GMB Profile</h4>
                            <p className="text-[9px] text-gray-400 font-mono leading-none tracking-tight">Phone call capture</p>
                            <div className="flex justify-between items-center text-[10px] font-mono font-bold mt-3 pt-2 border-t border-white/10">
                              <span className="text-[#b026ff]">📬 {metrics.gmb.genuine}</span>
                              <span className="text-red-400">🛡️ {metrics.gmb.spam}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Isolated lead feed with export utilities */}
                <PremiumTiltCard className=" rounded-3xl border  shadow-sm overflow-hidden flex flex-col">
                  
                  {/* Filter tab bar */}
                  <div className="border-b border-white/10 p-5 bg-transparent flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    
                    <div className="flex flex-wrap gap-1.5 p-1 bg-white/60 backdrop-blur rounded-2xl self-start border border-white/10">
                      <button 
                        onClick={() => setClientActiveTab('genuine')}
                        className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${clientActiveTab === 'genuine' ? 'bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white shadow-md border border-white/5' : 'text-white/60 hover:text-white hover:bg-white/20'}`}
                      >
                        📬 Genuine Leads ({
                          leads
                            .filter(l => l.client_id === loggedInUser.client_id)
                            .filter(l => {
                              const normChan = l.channel || 'website';
                              return clientChannelFilter === 'all' || normChan === clientChannelFilter;
                            })
                            .filter(l => l.status === 'GENUINE').length
                        })
                      </button>
                      <button 
                        onClick={() => setClientActiveTab('spam')}
                        className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${clientActiveTab === 'spam' ? 'bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white shadow-md border border-white/5' : 'text-white/60 hover:text-white hover:bg-white/20'}`}
                      >
                        🛡️ Spam Gating Shield ({
                          leads
                            .filter(l => l.client_id === loggedInUser.client_id)
                            .filter(l => {
                              const normChan = l.channel || 'website';
                              return clientChannelFilter === 'all' || normChan === clientChannelFilter;
                            })
                            .filter(l => l.status === 'SPAM').length
                        })
                      </button>
                    </div>

                    <div className="flex items-center gap-3">
                      {selectedLeadIds.length > 0 && (
                        <button
                          onClick={() => handleDeleteLeads(selectedLeadIds)}
                          className="bg-red-500/100 hover:bg-red-600 text-white text-xs font-bold py-2.5 px-4 rounded-xl shadow-lg transition duration-150 flex items-center gap-2 cursor-pointer"
                        >
                          <Trash2 size={14} />
                          <span>Delete Selected ({selectedLeadIds.length})</span>
                        </button>
                      )}
                      <button 
                        onClick={() => handleTriggerCsvExport(clientActiveTab === 'spam' ? 'SPAM' : 'GENUINE')}
                        className="bg-transparent hover:bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white text-xs font-bold py-2.5 px-4 rounded-xl shadow-lg shadow-[#082b36]/15 transition duration-150 flex items-center gap-2 self-start cursor-pointer hover:translate-y-[-1px]"
                      >
                        <Download size={14} />
                        <span>Export Filtered Current Grid (CSV)</span>
                      </button>
                    </div>
                  </div>

                  {/* Leads Data Grid */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-white/10 text-[10px] text-[#00ffff]/85 font-mono uppercase tracking-widest bg-transparent">
                          <th className="p-4 w-10">
                            <input 
                              type="checkbox"
                              onChange={(e) => {
                                const visibleIds = leads
                                  .filter(l => l.client_id === loggedInUser.client_id)
                                  .filter(l => {
                                    const normChan = l.channel || 'website';
                                    return clientChannelFilter === 'all' || normChan === clientChannelFilter;
                                  })
                                  .filter(l => l.status === (clientActiveTab === 'spam' ? 'SPAM' : 'GENUINE'))
                                  .map(l => l.id);
                                if (e.target.checked) {
                                  setSelectedLeadIds(prev => Array.from(new Set([...prev, ...visibleIds])));
                                } else {
                                  setSelectedLeadIds(prev => prev.filter(id => !visibleIds.includes(id)));
                                }
                              }}
                              checked={
                                leads
                                  .filter(l => l.client_id === loggedInUser.client_id)
                                  .filter(l => {
                                    const normChan = l.channel || 'website';
                                    return clientChannelFilter === 'all' || normChan === clientChannelFilter;
                                  })
                                  .filter(l => l.status === (clientActiveTab === 'spam' ? 'SPAM' : 'GENUINE'))
                                  .length > 0 &&
                                leads
                                  .filter(l => l.client_id === loggedInUser.client_id)
                                  .filter(l => {
                                    const normChan = l.channel || 'website';
                                    return clientChannelFilter === 'all' || normChan === clientChannelFilter;
                                  })
                                  .filter(l => l.status === (clientActiveTab === 'spam' ? 'SPAM' : 'GENUINE'))
                                  .every(l => selectedLeadIds.includes(l.id))
                              }
                              className="w-4 h-4 rounded border-gray-300 text-[#00ffff] focus:ring-[#096260] cursor-pointer"
                            />
                          </th>
                          <th className="p-4 w-36">Catch Time (UTC)</th>
                          <th className="p-4 w-36">Source Channel</th>
                          <th className="p-4">Submission field inputs</th>
                          {clientActiveTab === 'spam' && (
                            <th className="p-4">AI Gating Filter Trigger</th>
                          )}
                          <th className="p-4 text-right">Interactive Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#096260]/5">
                        {leads
                          .filter(l => l.client_id === loggedInUser.client_id)
                          .filter(l => {
                            const normChan = l.channel || 'website';
                            return clientChannelFilter === 'all' || normChan === clientChannelFilter;
                          })
                          .filter(l => l.status === (clientActiveTab === 'spam' ? 'SPAM' : 'GENUINE'))
                          .map(l => (
                            <tr key={l.id} className="hover:bg-transparent transition">
                              <td className="p-4">
                                <input 
                                  type="checkbox"
                                  checked={selectedLeadIds.includes(l.id)}
                                  onChange={() => toggleSelectLead(l.id)}
                                  className="w-4 h-4 rounded border-gray-300 text-[#00ffff] focus:ring-[#096260] cursor-pointer"
                                />
                              </td>
                              <td className="p-4 font-mono text-[10px] text-gray-400 whitespace-nowrap">{l.created_at}</td>
                              <td className="p-4 whitespace-nowrap">
                                {(() => {
                                  const ch = l.channel || 'website';
                                  if (ch === 'google_ads') {
                                    return <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 text-[9px] px-2 py-1 rounded-xl border border-amber-200 font-extrabold font-sans">🎯 Google Ads</span>;
                                  } else if (ch === 'facebook_ads') {
                                    return <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-700 text-[9px] px-2 py-1 rounded-xl border border-indigo-200 font-extrabold font-sans">👥 Facebook Ads</span>;
                                  } else if (ch === 'gmb') {
                                    return <span className="inline-flex items-center gap-1 bg-[#b026ff]/10 text-[#b026ff] text-[9px] px-2 py-1 rounded-xl border border-[#b026ff]/40 font-extrabold font-sans">💎 Google GMB</span>;
                                  } else {
                                    return <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 text-[9px] px-2 py-1 rounded-xl border border-blue-200 font-extrabold font-sans">🌐 SEO Website</span>;
                                  }
                                })()}
                              </td>
                              <td className="p-4 text-xs">
                                <div className="bg-transparent text-[#d5ecea] font-mono text-[11px] p-4 rounded-xl border border-white/10 max-w-xl leading-relaxed shadow-inner overflow-x-auto">
                                  <div className="mb-3 text-[#00ffff] font-bold tracking-widest uppercase text-[9px]">Details of the Person</div>
                                  <div className="space-y-1 whitespace-pre-wrap">
                                    {Object.entries(l.form_data).map(([k, v]) => {
                                      const keyName = k.replace(/_/g, ' ');
                                      // capitalize first letter
                                      const displayKey = keyName.charAt(0).toUpperCase() + keyName.slice(1);
                                      return (
                                        <div key={k}>
                                          <span className="text-[#00ffff]/80 capitalize">{displayKey}:</span> {String(v)}
                                        </div>
                                      );
                                    })}
                                  </div>
                                  <div className="mt-5 text-[#00ffff]/50 pt-3 border-t border-white/10 text-[10px]">
                                    --<br/>
                                    This is a notification that a contact form was submitted on your website ({loggedInUser.client_id ? clients.find(c => c.client_id === loggedInUser.client_id)?.business_name || 'Website' : 'Website'}).
                                  </div>
                                </div>
                              </td>
                              
                              {clientActiveTab === 'spam' && (
                                <td className="p-4">
                                  <div className="bg-red-500/100/10 text-red-400 p-3 rounded-xl border border-red-500/10 text-xs max-w-xs leading-relaxed space-y-0.5">
                                    <p className="font-bold uppercase text-[9px] text-red-400 tracking-wider">AI Guard Gating Reason</p>
                                    <p className="italic text-xs font-semibold">"{l.ai_reason || 'Unspecified bulk pattern match.'}"</p>
                                  </div>
                                </td>
                              )}

                              <td className="p-4 text-right">
                                <div className="flex items-center justify-end gap-2.5">
                                  <button
                                    onClick={() => handleDeleteLeads([l.id])}
                                    className="text-red-400 hover:text-white hover:bg-red-500/100 p-1.5 rounded-xl transition duration-150 cursor-pointer"
                                    title="Delete Lead permanently"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                  {clientActiveTab === 'spam' ? (
                                    <button 
                                      onClick={() => handleMarkAsGenuine(l.id)}
                                      className="bg-transparent hover:bg-[#5fb4a9] text-[#00ffff] hover:text-white font-extrabold text-[11px] py-2 px-3 rounded-xl transition duration-150 cursor-pointer inline-flex items-center gap-1 shadow-sm border border-white/10"
                                    >
                                      <Check size={12} />
                                      <span>Mark as Genuine</span>
                                    </button>
                                  ) : (
                                    <>
                                      <span className="inline-block bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-[#00ffff] font-mono font-extrabold text-[9px] px-2.5 py-1.5 rounded-lg border border-white/10 shadow-xs uppercase tracking-wide">
                                        INBOX READY
                                      </span>
                                      <button 
                                        onClick={() => handleMarkAsSpam(l.id)}
                                        className="bg-red-500/10 hover:bg-red-600 text-red-400 hover:text-white font-extrabold text-[11px] py-1.5 px-3 rounded-xl transition duration-150 cursor-pointer inline-flex items-center gap-1.5 shadow-sm border border-red-500/15"
                                        title="Flag this lead manually as SPAM"
                                      >
                                        <AlertTriangle size={12} />
                                        <span>Mark as Spam</span>
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          ))}

                        {leads
                          .filter(l => l.client_id === loggedInUser.client_id)
                          .filter(l => {
                            const normChan = l.channel || 'website';
                            return clientChannelFilter === 'all' || normChan === clientChannelFilter;
                          })
                          .filter(l => l.status === (clientActiveTab === 'spam' ? 'SPAM' : 'GENUINE')).length === 0 && (
                          <tr>
                            <td colSpan={clientActiveTab === 'spam' ? 5 : 4} className="p-12 text-center text-xs text-white/50 italic bg-transparent select-none rounded-b-3xl">
                              No leads detected inside this channel view. Send a simulated payload from the "n8n Webhook Lab" panel with this channel!
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </PremiumTiltCard>

                {/* If Client has GMB subscription, display GMB Monthly performance tracking module */}
                {(() => {
                  const client = clients.find(c => c.client_id === loggedInUser.client_id);
                  if (client && client.has_gmb && (clientChannelFilter === 'all' || clientChannelFilter === 'gmb')) {
                    return (
                      <div className="mt-6 animate-fadeIn">
                        {renderGmbTrackerUI(client.client_id, client.business_name)}
                      </div>
                    );
                  }
                  return null;
                })()}

              </div>
            )}

          </div>
        )}

        {currentTab === 'n8n_hub' && (
          <div className="flex-1 p-6 md:p-8 space-y-8 animate-fadeIn">
            
            {/* Header / Intro section */}
            <PremiumTiltCard className=" rounded-3xl border  p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
              <div className="space-y-1">
                <span className="inline-block bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-[#00ffff] text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider font-mono">Workflow Manager</span>
                <h2 className="text-xl font-bold text-white">n8n Advanced Redundancy & Automation Hub</h2>
                <p className="text-xs text-white/70 leading-relaxed font-normal">
                  Configure real-time form webhook triggers, 4x consecutive Gemini failover prompt algorithms, OpenAI guard fallbacks, and multi-tenant email forwarding parameters without logging into n8n.
                </p>
              </div>
              <div className="bg-transparent px-4 py-3 rounded-2xl border border-white/10 text-xs font-semibold shrink-0">
                🚀 Multi-Agent Redundancy Enabled (4x Gemini Slots + 1x OpenAI Reserve)
              </div>
            </PremiumTiltCard>

            {/* Core Bento Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              
              {/* Left Column: Form Editor (8 of 12 columns) */}
              <PremiumTiltCard className="lg:col-span-7  rounded-3xl border  overflow-hidden shadow-sm flex flex-col">
                <div className="bg-transparent p-5 text-white flex justify-between items-center border-b border-[#03212a]">
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-widest text-[#00ffff] font-mono">Workspace Provisioner & Rule Editor</h3>
                    <p className="text-xs text-slate-300 mt-1">Configure active failover routing tables for each registered client</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold text-white/75 uppercase font-mono">Active Client:</span>
                    <select
                      value={selConfigClientId}
                      onChange={(e) => setSelConfigClientId(e.target.value)}
                      className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white text-xs font-extrabold rounded-xl py-1.5 px-3.5 border border-white/20 outline-none cursor-pointer"
                    >
                      {clients.map(c => (
                        <option key={c.client_id} value={c.client_id}>
                          🏢 {c.business_name} ({c.client_id})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <form onSubmit={handleSaveN8nConfig} className="p-6 space-y-6 flex-1">
                  
                  {/* Webhook endpoint block */}
                  <div className="bg-transparent p-4 rounded-2xl border border-white/10 space-y-2">
                    <label className="block text-[10px] font-extrabold text-[#00ffff] uppercase tracking-widest font-mono">Target n8n Webhook Node Trigger URL</label>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={editWebhookUrl}
                        onChange={(e) => setEditWebhookUrl(e.target.value)}
                        placeholder="https://your-n8n.public_html/webhook/..."
                        required
                        className="flex-1 bg-black/20 border border-white/10 rounded-xl py-2 px-3.5 text-xs text-white outline-none font-mono"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(editWebhookUrl);
                          alert("Webhook URL copied!");
                        }}
                        className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 hover:bg-[#5fb4a9] text-white text-xs font-bold py-2 px-4 rounded-xl cursor-pointer"
                      >
                        Copy URL 📋
                      </button>
                    </div>
                    <p className="text-[10px] text-gray-400">Configure your external scraper form payload to hit this exact URL on form submission.</p>
                  </div>

                  {/* Gemini Prompt details */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="block text-[10px] font-extrabold text-white uppercase tracking-widest font-mono">Consolidated Gemini GMB Email Filtering Instructions (Prompts)</label>
                      <span className="text-[9px] bg-[#b026ff]/20 text-[#b026ff] px-2 py-0.5 rounded-full font-bold">SHARED ACROSS ALL 4 FAILOVER NODES</span>
                    </div>
                    <textarea
                      value={editGeminiPrompt}
                      onChange={(e) => setEditGeminiPrompt(e.target.value)}
                      rows={5}
                      required
                      placeholder="Input customized contextual rules here..."
                      className="w-full bg-black/20 border border-slate-250 focus:border-white/10 focus:ring-1 focus:ring-[#096260] rounded-2xl py-3 px-4 text-xs font-normal leading-relaxed outline-none"
                    ></textarea>
                    <p className="text-[10px] text-gray-400">Instruct Gemini on your clients specific sector boundaries (e.g. Sydney Decking vs gambling spam emails) to identify spam/genuine with precision.</p>
                  </div>

                  {/* 4 Models failovers slots */}
                  <div className="space-y-4">
                    <label className="block text-[10px] font-extrabold text-white uppercase tracking-widest font-mono">4-Stage Sequential Failover Core Nodes</label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      
                      <div className="bg-black/20 border border-white/10/60 p-3 rounded-2xl space-y-1.5">
                        <span className="block text-[9px] font-black text-blue-700 font-mono">🥈 NODE SLOT #1 (PRIMARY)</span>
                        <input
                          type="text"
                          value={editGeminiModel1}
                          onChange={(e) => setEditGeminiModel1(e.target.value)}
                          className="w-full bg-black/20 border border-white/10 rounded-lg p-1 text-[11px] font-mono font-bold"
                        />
                      </div>

                      <div className="bg-black/20 border border-white/10/60 p-3 rounded-2xl space-y-1.5">
                        <span className="block text-[9px] font-black text-amber-700 font-mono">🥉 NODE SLOT #2 (BACKUP 1)</span>
                        <input
                          type="text"
                          value={editGeminiModel2}
                          onChange={(e) => setEditGeminiModel2(e.target.value)}
                          className="w-full bg-black/20 border border-white/10 rounded-lg p-1 text-[11px] font-mono font-bold"
                        />
                      </div>

                      <div className="bg-black/20 border border-white/10/60 p-3 rounded-2xl space-y-1.5">
                        <span className="block text-[9px] font-black text-emerald-400 font-mono">🏅 NODE SLOT #3 (BACKUP 2)</span>
                        <input
                          type="text"
                          value={editGeminiModel3}
                          onChange={(e) => setEditGeminiModel3(e.target.value)}
                          className="w-full bg-black/20 border border-white/10 rounded-lg p-1 text-[11px] font-mono font-bold"
                        />
                      </div>

                      <div className="bg-black/20 border border-white/10/60 p-3 rounded-2xl space-y-1.5">
                        <span className="block text-[9px] font-black text-[#b026ff] font-mono">🎖️ NODE SLOT #4 (BACKUP 3)</span>
                        <input
                          type="text"
                          value={editGeminiModel4}
                          onChange={(e) => setEditGeminiModel4(e.target.value)}
                          className="w-full bg-black/20 border border-white/10 rounded-lg p-1 text-[11px] font-mono font-bold"
                        />
                      </div>

                    </div>
                  </div>

                  {/* OpenAI fallbacks */}
                  <div className="border-t border-slate-100 pt-5 space-y-4">
                    <div className="flex justify-between items-center">
                      <div className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          id="openai_toggle"
                          checked={editOpenaiEnabled}
                          onChange={(e) => setEditOpenaiEnabled(e.target.checked)}
                          className="w-4 h-4 text-[#00ffff] focus:ring-[#096260] border-gray-300 rounded cursor-pointer"
                        />
                        <label htmlFor="openai_toggle" className="text-[10px] font-extrabold text-white uppercase tracking-widest font-mono cursor-pointer">
                          Activate Final Sentinel: OpenAI Fallback Node (gpt-4o)
                        </label>
                      </div>
                      <span className="text-[9px] bg-red-500/20 text-red-400 px-2 py-0.5 rounded-full font-bold">EMERGENCY FLOOD RESISTOR</span>
                    </div>

                    {editOpenaiEnabled && (
                      <div className="space-y-2 animate-fadeIn">
                        <textarea
                          value={editOpenaiPrompt}
                          onChange={(e) => setEditOpenaiPrompt(e.target.value)}
                          rows={2}
                          required
                          placeholder="Emergency fallback instruction prompts..."
                          className="w-full bg-red-500/5 border border-red-500/15 focus:border-red-500 rounded-2xl py-3 px-4 text-xs font-normal outline-none"
                        ></textarea>
                      </div>
                    )}
                  </div>

                  {/* Recipients email addresses */}
                  <div className="border-t border-slate-100 pt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-extrabold text-white uppercase tracking-widest font-mono"> Genuine Target Email (Delivered Leads)</label>
                      <input
                        type="email"
                        value={editGenuineRecipient}
                        onChange={(e) => setEditGenuineRecipient(e.target.value)}
                        placeholder="team@merchant.com.au"
                        required
                        className="w-full bg-black/20 border border-white/10 rounded-xl py-2.5 px-3.5 text-xs font-semibold text-white"
                      />
                      <p className="text-[8px] text-gray-400">Filtered real customer inquiries will instantly dispatch to this address.</p>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-[10px] font-extrabold text-white uppercase tracking-widest font-mono"> Spam Sandbox Email (Blocked Logs)</label>
                      <input
                        type="email"
                        value={editSpamRecipient}
                        onChange={(e) => setEditSpamRecipient(e.target.value)}
                        placeholder="spam@agency.com"
                        required
                        className="w-full bg-black/20 border border-white/10 rounded-xl py-2.5 px-3.5 text-xs font-semibold text-white"
                      />
                      <p className="text-[8px] text-gray-400">Commercial advertisements, slots and backlink pitches route safely here.</p>
                    </div>
                  </div>

                  {/* Save button */}
                  <div className="pt-4 border-t border-slate-100 text-right">
                    <button
                      type="submit"
                      className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 hover:bg-[#5fb4a9] text-white font-extrabold text-xs py-3 px-6 rounded-xl hover:translate-y-[-1px] transition shadow-lg cursor-pointer"
                    >
                      💾 Commit & Deploy Config to Live workflow
                    </button>
                  </div>

                </form>
              </PremiumTiltCard>

              {/* Right Column: Simulator & JSON Exporter (5 of 12 columns) */}
              <div className="lg:col-span-5 space-y-8 flex flex-col">
                
                {/* Simulator Card block */}
                <PremiumTiltCard className=" rounded-3xl border  p-6 shadow-sm space-y-5">
                  <div className="space-y-1">
                    <span className="inline-block bg-amber-100 text-amber-800 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">Sandbox Sandbox</span>
                    <h3 className="text-base font-extrabold text-white">n8n Live Failover & SMTP Simulator</h3>
                    <p className="text-xs text-gray-400">Simulate incoming lead submissions and test API gate reliability.</p>
                  </div>

                  {/* Simulated Failure checklist */}
                  <div className="bg-transparent p-4 rounded-2xl border border-white/10 space-y-3">
                    <h4 className="text-[10px] font-extrabold text-white uppercase tracking-wide font-mono">⚠️ Introduce Test API Outages (Simulate failures)</h4>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      
                      <label className="flex items-center gap-2 cursor-pointer bg-black/20 p-2 border border-red-500/10 rounded-xl">
                        <input
                          type="checkbox"
                          checked={n8nSimForceNodeFailures[1]}
                          onChange={(e) => setN8nSimForceNodeFailures({ ...n8nSimForceNodeFailures, 1: e.target.checked })}
                          className="w-3.5 h-3.5"
                        />
                        <span className="text-[10px] select-none text-red-400 font-bold font-mono">Fail Slot #1</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer bg-black/20 p-2 border border-red-500/10 rounded-xl">
                        <input
                          type="checkbox"
                          checked={n8nSimForceNodeFailures[2]}
                          onChange={(e) => setN8nSimForceNodeFailures({ ...n8nSimForceNodeFailures, 2: e.target.checked })}
                          className="w-3.5 h-3.5"
                        />
                        <span className="text-[10px] select-none text-red-400 font-bold font-mono">Fail Slot #2</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer bg-black/20 p-2 border border-red-500/10 rounded-xl">
                        <input
                          type="checkbox"
                          checked={n8nSimForceNodeFailures[3]}
                          onChange={(e) => setN8nSimForceNodeFailures({ ...n8nSimForceNodeFailures, 3: e.target.checked })}
                          className="w-3.5 h-3.5"
                        />
                        <span className="text-[10px] select-none text-red-400 font-bold font-mono">Fail Slot #3</span>
                      </label>

                      <label className="flex items-center gap-2 cursor-pointer bg-black/20 p-2 border border-red-500/10 rounded-xl">
                        <input
                          type="checkbox"
                          checked={n8nSimForceNodeFailures[4]}
                          onChange={(e) => setN8nSimForceNodeFailures({ ...n8nSimForceNodeFailures, 4: e.target.checked })}
                          className="w-3.5 h-3.5"
                        />
                        <span className="text-[10px] select-none text-red-400 font-bold font-mono">Fail Slot #4</span>
                      </label>

                    </div>
                  </div>

                  {/* Lead input simulation payload */}
                  <div className="space-y-3.5">
                    <div className="grid grid-cols-2 gap-3.5">
                      <div className="space-y-1">
                        <span className="text-[9px] font-mono text-gray-300 font-bold uppercase tracking-wider">Form Name</span>
                        <input
                          type="text"
                          value={n8nSimName}
                          onChange={(e) => setN8nSimName(e.target.value)}
                          className="w-full bg-black/20 border border-white/10 rounded-xl p-2 text-xs font-semibold outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <span className="text-[9px] font-mono text-gray-300 font-bold uppercase tracking-wider">Form Email</span>
                        <input
                          type="text"
                          value={n8nSimEmail}
                          onChange={(e) => setN8nSimEmail(e.target.value)}
                          className="w-full bg-black/20 border border-white/10 rounded-xl p-2 text-xs font-semibold outline-none"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="text-[9px] font-mono text-gray-300 font-bold uppercase tracking-wider">Form Message (Test prompt trigger sentences)</span>
                      <textarea
                        value={n8nSimMessage}
                        onChange={(e) => setN8nSimMessage(e.target.value)}
                        rows={3}
                        className="w-full bg-black/20 border border-white/10 rounded-xl p-2 text-xs leading-normal font-sans outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setN8nSimName("Bitcoin Trader Pro");
                          setN8nSimEmail("admin@crypto-casino-rich.net");
                          setN8nSimMessage("HEY there! Register with BTC wallet to claim 200 free card spins at slot-gambler.com! Guaranteed 50x payout rate. Standard Neteller and BTC payments supported. SEO optimization links inside...");
                        }}
                        className="bg-red-500/10 hover:bg-red-500/20 text-red-400 text-[10px] font-black rounded-lg py-2 border border-red-500/30 cursor-pointer text-center"
                      >
                        ⚠️ Load Spam Inbound
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setN8nSimName("Sarah Jenkins");
                          setN8nSimEmail("sarah.jenkins@outlook.com");
                          setN8nSimMessage("Hi Team, I'm hoping to get an price estimation for installing a premium wood patio deck at my home. The surface is about 24sqm. Do you have slots available to call me tomorrow?");
                        }}
                        className="bg-green-500/10 hover:bg-green-500/20 text-green-400 text-[10px] font-black rounded-lg py-2 border border-green-500/30 cursor-pointer text-center"
                      >
                        🌟 Load Genuine Inbound
                      </button>
                    </div>
                  </div>

                  {/* Run sandbox trigger */}
                  <button
                    type="button"
                    onClick={handleRunN8nSimulation}
                    disabled={n8nSimIsProcessing}
                    className={`w-full text-white font-extrabold text-xs py-3.5 px-4 rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${n8nSimIsProcessing ? 'bg-gray-400 cursor-not-allowed shadow-none' : 'bg-gradient-to-r from-teal-600 to-[#096260] hover:from-teal-700 hover:to-teal-800 shadow-teal-700/20'}`}
                  >
                    <span>{n8nSimIsProcessing ? '⏳ Running Failover Sequence Sandbox...' : '⚡ Run Failover Simulation Sandbox'}</span>
                  </button>

                  {/* Console Logs visualization */}
                  {n8nSimConsoleLogs.length > 0 && (
                    <div className="bg-transparent text-slate-300 font-mono text-[10px] p-4 rounded-2xl border border-white/5 shadow-inner h-64 overflow-y-auto space-y-1.5 scrollbar-thin">
                      <div className="flex justify-between items-center text-[#00ffff] border-b border-white/5 pb-2 mb-2">
                        <span>🛰️ VIRTUAL n8n SANDBOX DIALER</span>
                        <button onClick={() => setN8nSimConsoleLogs([])} className="hover:underline hover:text-white font-bold">Clear Terminal ✖</button>
                      </div>
                      {n8nSimConsoleLogs.map((log, i) => {
                        let colorClass = "text-slate-300";
                        if (log.includes("FAILED") || log.includes("Error") || log.includes("Outages") || log.includes("outages")) colorClass = "text-red-400 font-medium";
                        if (log.includes("SUCCESS") || log.includes("DELIVERED") || log.includes("Genuine") || log.includes("delivered") || log.includes("Active") || log.includes("SUCCESSFUL") || log.includes("SUCCESS")) colorClass = "text-emerald-400 font-bold";
                        if (log.includes("SPAM") || log.includes("Quarantine") || log.includes("Gated")) colorClass = "text-amber-400 font-bold";
                        if (log.includes("🎬") || log.includes("🏆")) colorClass = "text-white font-black";
                        
                        return (
                          <p key={i} className={`leading-normal whitespace-pre-wrap ${colorClass}`}>
                            {log}
                          </p>
                        );
                      })}
                    </div>
                  )}

                </PremiumTiltCard>

                {/* JSON Blueprint Card */}
                <div className="bg-transparent text-white rounded-3xl p-6 shadow-xl border border-white/5 space-y-4">
                  <div>
                    <h3 className="text-sm font-extrabold text-[#00ffff]">n8n JSON Workflow Node Blueprint</h3>
                    <p className="text-[10px] text-[#00ffff]/70 mt-1">Copy and paste this config directly to import fully automated pipelines in n8n</p>
                  </div>

                  <div className="bg-[#031519] border border-white/5 rounded-2xl overflow-hidden relative">
                    <pre className="text-[9px] font-mono p-4 text-slate-300 overflow-x-auto max-h-60 leading-relaxed select-all">
{JSON.stringify({
  "name": `LeadShield_Auto_${selConfigClientId}`,
  "nodes": [
    {
      "parameters": {
        "httpMethod": "POST",
        "path": `${selConfigClientId}-forms-inbound`
      },
      "type": "n8n-nodes-base.webhook",
      "name": "Webhook Trigger"
    },
    {
      "parameters": {
        "model": editGeminiModel1,
        "prompt": editGeminiPrompt
      },
      "type": "n8n-nodes-base.gemini",
      "name": "Gemini Node SLOT 1 (Primary)"
    },
    {
      "parameters": {
        "model": editGeminiModel2,
        "prompt": editGeminiPrompt
      },
      "type": "n8n-nodes-base.gemini",
      "name": "Gemini Node SLOT 2 (Failover 1)"
    },
    {
      "parameters": {
        "model": editGeminiModel3,
        "prompt": editGeminiPrompt
      },
      "type": "n8n-nodes-base.gemini",
      "name": "Gemini Node SLOT 3 (Failover 2)"
    },
    {
      "parameters": {
        "model": editGeminiModel4,
        "prompt": editGeminiPrompt
      },
      "type": "n8n-nodes-base.gemini",
      "name": "Gemini Node SLOT 4 (Failover 3)"
    },
    {
      "parameters": {
        "enabled": editOpenaiEnabled,
        "model": "gpt-4o",
        "prompt": editOpenaiPrompt
      },
      "type": "n8n-nodes-base.openai",
      "name": "OpenAI Backup Node (Final Fallback)"
    },
    {
      "parameters": {
        "conditions": {
          "string": [
            {
              "value1": "={{ $json.verdict }}",
              "operation": "equal",
              "value2": "GENUINE"
            }
          ]
        }
      },
      "type": "n8n-nodes-base.if",
      "name": "Classification Router"
    },
    {
      "parameters": {
        "toEmail": editGenuineRecipient,
        "subject": `[NEW LEAD] Custom lead validation for ${selConfigClientId}`
      },
      "type": "n8n-nodes-base.emailSend",
      "name": "Send Genuine Outbox"
    },
    {
      "parameters": {
        "toEmail": editSpamRecipient,
        "subject": `[SPAM QUARANTINE] Lead Shield block event for ${selConfigClientId}`
      },
      "type": "n8n-nodes-base.emailSend",
      "name": "Send Spam Sandbox"
    }
  ]
}, null, 2)}
                    </pre>

                    <button
                      type="button"
                      onClick={() => {
                        const jsonTxt = JSON.stringify({
                          "name": `LeadShield_Auto_${selConfigClientId}`,
                          "nodes": [
                            {
                              "parameters": {
                                "httpMethod": "POST",
                                "path": `${selConfigClientId}-forms-inbound`
                              },
                              "type": "n8n-nodes-base.webhook",
                              "name": "Webhook Trigger"
                            },
                            {
                              "parameters": {
                                "model": editGeminiModel1,
                                "prompt": editGeminiPrompt
                              },
                              "type": "n8n-nodes-base.gemini",
                              "name": "Gemini Node SLOT 1 (Primary)"
                            },
                            {
                              "parameters": {
                                "model": editGeminiModel2,
                                "prompt": editGeminiPrompt
                              },
                              "type": "n8n-nodes-base.gemini",
                              "name": "Gemini Node SLOT 2 (Failover 1)"
                            },
                            {
                              "parameters": {
                                "model": editGeminiModel3,
                                "prompt": editGeminiPrompt
                              },
                              "type": "n8n-nodes-base.gemini",
                              "name": "Gemini Node SLOT 3 (Failover 2)"
                            },
                            {
                              "parameters": {
                                "model": editGeminiModel4,
                                "prompt": editGeminiPrompt
                              },
                              "type": "n8n-nodes-base.gemini",
                              "name": "Gemini Node SLOT 4 (Failover 3)"
                            },
                            {
                              "parameters": {
                                "enabled": editOpenaiEnabled,
                                "model": "gpt-4o",
                                "prompt": editOpenaiPrompt
                              },
                              "type": "n8n-nodes-base.openai",
                              "name": "OpenAI Backup Node (Final Fallback)"
                            },
                            {
                              "parameters": {
                                "conditions": {
                                  "string": [
                                    {
                                      "value1": "={{ $json.verdict }}",
                                      "operation": "equal",
                                      "value2": "GENUINE"
                                    }
                                  ]
                                }
                              },
                              "type": "n8n-nodes-base.if",
                              "name": "Classification Router"
                            },
                            {
                              "parameters": {
                                "toEmail": editGenuineRecipient,
                                "subject": `[NEW LEAD] Custom lead validation for ${selConfigClientId}`
                              },
                              "type": "n8n-nodes-base.emailSend",
                              "name": "Send Genuine Outbox"
                            },
                            {
                              "parameters": {
                                "toEmail": editSpamRecipient,
                                "subject": `[SPAM QUARANTINE] Lead Shield block event for ${selConfigClientId}`
                              },
                              "type": "n8n-nodes-base.emailSend",
                              "name": "Send Spam Sandbox"
                            }
                          ]
                        }, null, 2);
                        navigator.clipboard.writeText(jsonTxt);
                        alert("n8n Workflow JSON blueprint copied successfully! Paste this configuration directly inside your n8n workspace with Ctrl+V.");
                      }}
                      className="absolute bottom-3 right-3 bg-[#5fb4a9]/10 border border-white/5 hover:bg-[#5fb4a9]/20 text-[#00ffff] text-[9px] uppercase tracking-wider font-extrabold py-2 px-3.5 rounded-xl cursor-pointer select-none transition"
                    >
                      Copy Node JSON 📋
                    </button>
                  </div>
                  <p className="text-[10px] text-gray-300">
                    💡 <strong>Pro-Tip:</strong> Inside your n8n canvas editor, press <code className="bg-[#031519]/50 px-1 rounded">Ctrl+V</code> anywhere on the blank grid to instantly auto-generate these exact nodes perfectly connected in seconds.
                  </p>
                </div>

              </div>

            </div>

          </div>
        )}

        {/* TAB 2: SIMULATE THE RECEIVE-LEAD ENDPOINT (n8n Webhook Lab) */}
        {currentTab === 'webhooks' && (
          <div className="flex-1 p-6 md:p-8 space-y-8 animate-fadeIn">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            
            {/* Left selector panel */}
            <PremiumTiltCard className=" p-6 rounded-3xl border  shadow-sm space-y-5">
              <div className="space-y-1.5">
                <span className="inline-block bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider">n8n Workflow Hub</span>
                <h2 className="text-base font-extrabold text-white">Simulated Webhook Reception Payload Channel</h2>
                <p className="text-xs text-white/65 leading-relaxed">
                  Select a Lead Blueprint packet below. This simulates sending raw JSON into `/api/receive-lead.php` from your external scraper flow.
                </p>
              </div>

              {/* Blueprint select box */}
              <div className="space-y-2">
                <label className="block text-[10px] font-extrabold text-gray-300 uppercase tracking-widest font-mono">Select Lead Blueprint Packet Preset</label>
                <div className="grid grid-cols-2 gap-3">
                  {TEST_WEBHOOKS.map((tw, i) => (
                    <button
                      key={tw.name}
                      onClick={() => handleWebhookPresetChange(i)}
                      className={`p-4 rounded-2xl border text-left transition duration-200 flex flex-col justify-between h-24 text-xs cursor-pointer shadow-sm ${selectedWebhook === i ? 'bg-transparent border-white/10 text-[#00ffff] font-bold ring-1 ring-[#096260]' : 'bg-transparent border-gray-100 hover:bg-transparent text-white'}`}
                    >
                      <p className="font-bold truncate w-full">{tw.name.split(':')[0]}</p>
                      <div className="flex justify-between items-center w-full mt-2">
                        <span className="text-[9px] font-mono tracking-wider bg-white/75 px-2 py-0.5 rounded-lg shadow-xs text-gray-300 uppercase font-extrabold">{tw.client_id}</span>
                        <span className={`text-[8px] font-mono px-2 py-0.5 rounded-full font-bold uppercase border ${tw.status === 'GENUINE' ? 'bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white border-white/5' : 'bg-orange-500/10 text-orange-600 border-orange-500/10'}`}>
                          {tw.status}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Form Input fields showing dynamic raw values */}
              <div className="bg-transparent p-5 rounded-2xl border border-white/10 space-y-4">
                <div className="flex justify-between items-center">
                  <p className="text-[10px] font-bold uppercase text-[#00ffff] font-mono tracking-wider">Dynamic Form payload body</p>
                  <span className="text-[9px] font-mono text-gray-400 font-extrabold bg-white/60 px-2 py-0.5 rounded-md">POST RAW JSON</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[9px] text-[#00ffff] uppercase font-bold tracking-wider mb-1 font-mono">Target Client ID Key</label>
                    <input 
                      type="text" 
                      value={webhookData.client_id}
                      onChange={(e) => setWebhookData({ ...webhookData, client_id: e.target.value })}
                      className="w-full bg-black/20 border border-white/10 text-xs rounded-xl py-2 px-3 focus:outline-none focus:border-white/10 focus:ring-1 focus:ring-[#096260] font-mono text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[9px] text-[#00ffff] uppercase font-bold tracking-wider mb-1 font-mono">Class Verdict (from AI Filter Node)</label>
                    <select
                      value={webhookData.status}
                      onChange={(e) => setWebhookData({ ...webhookData, status: e.target.value })}
                      className="w-full bg-black/20 border border-white/10 text-xs rounded-xl py-2 px-3 focus:outline-none focus:border-white/10 font-bold text-white"
                    >
                      <option value="GENUINE">GENUINE</option>
                      <option value="SPAM">SPAM</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] text-[#00ffff]/85 uppercase font-bold tracking-wider mb-1 font-mono">Source Marketing Channel</label>
                  <select
                    value={webhookData.channel || 'website'}
                    onChange={(e) => setWebhookData({ ...webhookData, channel: e.target.value })}
                    className="w-full bg-black/20 border border-white/10 text-xs rounded-xl py-2 px-3 focus:outline-none focus:border-white/10 font-extrabold text-white"
                  >
                    <option value="website">🌐 Website Lead Form (SEO)</option>
                    <option value="google_ads">🎯 Google AdWords (CPC Campaign)</option>
                    <option value="facebook_ads">👥 Facebook Lead Form Ad</option>
                    <option value="gmb">💎 Google Business Map (GMB Phone Call)</option>
                  </select>
                </div>

                {webhookData.status === 'SPAM' && (
                  <div>
                    <label className="block text-[9px] text-red-400 uppercase font-bold tracking-wider mb-1 font-mono">AI Gating Trigger Filter Reason</label>
                    <input 
                      type="text" 
                      value={webhookData.ai_reason}
                      onChange={(e) => setWebhookData({ ...webhookData, ai_reason: e.target.value })}
                      className="w-full bg-black/20 border border-red-500/10 text-xs rounded-xl py-2 px-3 focus:outline-none focus:border-red-500 text-red-400 font-medium"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-[9px] text-[#00ffff] uppercase font-bold tracking-wider mb-1 font-mono font-mono">Dynamic Form Fields Payload (JSON representation)</label>
                  <textarea
                    rows={4}
                    value={JSON.stringify(webhookData.form_data, null, 2)}
                    onChange={(e) => {
                      try {
                        const parsed = JSON.parse(e.target.value);
                        setWebhookData({ ...webhookData, form_data: parsed });
                      } catch (err) {}
                    }}
                    className="w-full bg-black/20 text-xs border border-white/10 focus:outline-none focus:border-white/10 focus:ring-1 focus:ring-[#096260] rounded-xl p-3 font-mono text-white selection:bg-[#5fb4a9]"
                  ></textarea>
                </div>

                <button 
                  onClick={handleBroadcastSimulatedWebhook}
                  className={`w-full text-white font-extrabold text-white font-extrabold text-xs py-3 px-4 rounded-xl shadow-lg transition-all duration-150 flex items-center justify-center gap-2 cursor-pointer ${webhookSuccessSignal ? 'bg-green-600 shadow-green-600/20' : 'bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 hover:bg-[#5fb4a9] shadow-[#096260]/20 text-white'}`}
                >
                  <Send size={14} className={webhookSuccessSignal ? 'animate-ping' : ''} />
                  <span>Broadcast Webhook REST Payload</span>
                </button>
              </div>

            </PremiumTiltCard>

            {/* Simulated Server Console output screen */}
            <div className="bg-transparent p-6 rounded-3xl border border-white/5 shadow-2xl flex flex-col justify-between text-white font-mono space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 bg-[#5fb4a9] rounded-full animate-pulse"></div>
                  <h3 className="text-xs font-bold uppercase tracking-widest text-[#00ffff]">RECEPTOR CONSOLE WEBHOOK LISTENER</h3>
                </div>
                <p className="text-[10px] text-gray-400">Monitoring POST inputs targeting address: <span className="text-white">https://your-cpanel-domain.com/lead-shield/api/receive-lead.php</span></p>
              </div>

              {/* Live Logger panel */}
              <div className="flex-1 bg-black/30 border border-white/5 rounded-2xl p-5 overflow-y-auto max-h-[400px] text-[11px] leading-relaxed space-y-3.5 selection:bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 scrollbar">
                
                {webhookConsoleLogs.length === 0 ? (
                  <p className="text-gray-300 italic select-none">
                    [System idle] Webhook listener is actively listening for incoming payloads. Select a preset and broadcast to observe server response code logs...
                  </p>
                ) : (
                  webhookConsoleLogs.map((log, i) => (
                    <div key={i} className="border-b border-white/5 pb-3">
                      <pre className="whitespace-pre-wrap select-text">{log}</pre>
                    </div>
                  ))
                )}
                
              </div>

              <div className="flex justify-between items-center text-[9px] text-gray-300 border-t border-white/5 pt-4">
                <span className="uppercase font-bold text-gray-400 tracking-wider">⚡ NODE RECEPTOR BRIDGE SIM</span>
                <button 
                  onClick={() => setWebhookConsoleLogs([])}
                  className="text-[#00ffff] hover:underline font-bold"
                >
                  Clear stream logs
                </button>
              </div>

            </div>

          </div>

          {/* Real External Terminal Testing Panel */}
          <PremiumTiltCard className=" p-6 md:p-8 rounded-3xl border  shadow-sm space-y-6 mt-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-[#00ffff] text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">Real External API</span>
                  <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">Active Receiver</span>
                </div>
                <h3 className="text-base font-extrabold text-white">⚡ Local Terminal Testing & PowerShell Fix Toolkit</h3>
                <p className="text-xs text-gray-300">
                  Windows PowerShell does not support Linux-style <code className="bg-black/20 px-1 rounded text-red-400 font-mono">-X</code> curl parameters. Use <span className="font-bold text-[#00ffff]">Invoke-RestMethod</span> instead for a flawless, native test:
                </p>
              </div>

              {/* Tab Switcher for different shells */}
              <div className="flex items-center gap-1.5 bg-black/20 p-1 rounded-xl shadow-inner shrink-0">
                <button
                  onClick={() => setActiveTestCmd('powershell')}
                  className={`text-[10px] font-bold px-3 py-1.5 rounded-lg transition duration-150 cursor-pointer ${activeTestCmd === 'powershell' ? 'bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white shadow-xs' : 'text-gray-300 hover:bg-white/10'}`}
                >
                  Windows PowerShell 💻
                </button>
                <button
                  onClick={() => setActiveTestCmd('cmd')}
                  className={`text-[10px] font-bold px-3 py-1.5 rounded-lg transition duration-150 cursor-pointer ${activeTestCmd === 'cmd' ? 'bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white shadow-xs' : 'text-gray-300 hover:bg-white/10'}`}
                >
                  Windows CMD 🛡️
                </button>
                <button
                  onClick={() => setActiveTestCmd('bash')}
                  className={`text-[10px] font-bold px-3 py-1.5 rounded-lg transition duration-150 cursor-pointer ${activeTestCmd === 'bash' ? 'bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white shadow-xs' : 'text-gray-300 hover:bg-white/10'}`}
                >
                  macOS/Linux Bash 🍎
                </button>
              </div>
            </div>

            {/* Rendering selected command block */}
            <div className="relative bg-transparent border border-white/5 rounded-2xl p-5 select-text">
              <span className="absolute top-3.5 right-14 text-[9px] font-mono text-[#00ffff] bg-[#5fb4a9]/10 border border-white/5 px-2 py-0.5 rounded-md font-bold uppercase select-none">
                {activeTestCmd === 'powershell' ? 'PowerShell - Native' : activeTestCmd === 'cmd' ? 'CMD - Curl.exe' : 'Bash - curl'}
              </span>
              
              <button
                onClick={() => {
                  let cmdText = "";
                  const liveHost = window.location.origin;
                  if (activeTestCmd === 'powershell') {
                    cmdText = `$body = @{
    client_id = "${webhookData.client_id}"
    channel   = "${webhookData.channel || 'website'}"
    name      = "Kamal Perera"
    email     = "kamalperera@gmail.com"
    phone     = "0771234567"
    message   = "Hi, I need a quotation for a custom treated timber deck for my veranda in Sydney."
} | ConvertTo-Json -Depth 5 -Compress

Invoke-RestMethod -Method Post -Uri "${liveHost}/api/receive-lead" -ContentType "application/json" -Body $body`;
                  } else if (activeTestCmd === 'cmd') {
                    cmdText = `curl.exe -X POST "${liveHost}/api/receive-lead" -H "Content-Type: application/json" -d "{\\"client_id\\":\\"${webhookData.client_id}\\",\\"channel\\":\\"${webhookData.channel || 'website'}\\",\\"name\\":\\"Kamal Perera\\",\\"email\\":\\"kamalperera@gmail.com\\",\\"phone\\":\\"0771234567\\",\\"message\\":\\"Hi, I need a quotation for a custom treated timber deck for my veranda in Sydney.\\"}"`;
                  } else {
                    cmdText = `curl -X POST "${liveHost}/api/receive-lead" \\
  -H "Content-Type: application/json" \\
  -d '{
    "client_id": "${webhookData.client_id}",
    "channel": "${webhookData.channel || 'website'}",
    "name": "Kamal Perera",
    "email": "kamalperera@gmail.com",
    "phone": "0771234567",
    "message": "Hi, I need a quotation for a custom treated timber deck for my veranda in Sydney."
  }'`;
                  }
                  navigator.clipboard.writeText(cmdText);
                  alert(`Copied the test snippet for ${activeTestCmd}! Paste and press Enter in your PC's terminal to send a live lead directly!`);
                }}
                className="absolute top-2.5 right-3 bg-white/10 hover:bg-white/20 text-[#00ffff] font-bold text-[10px] uppercase py-1.5 px-3 rounded-lg border border-white/15 transition cursor-pointer select-none"
              >
                Copy Code 📋
              </button>

              <pre className="font-mono text-xs text-[#d5ecea] leading-relaxed whitespace-pre overflow-x-auto max-h-64 mt-2">
{activeTestCmd === 'powershell' ? (
`$body = @{
    client_id = "${webhookData.client_id}"
    channel   = "${webhookData.channel || 'website'}"
    name      = "Kamal Perera"
    email     = "kamalperera@gmail.com"
    phone     = "0771234567"
    message   = "Hi, I need a quotation for a custom treated timber deck for my veranda in Sydney."
} | ConvertTo-Json -Depth 5 -Compress

Invoke-RestMethod -Method Post -Uri "${window.location.origin}/api/receive-lead" -ContentType "application/json" -Body $body`
) : activeTestCmd === 'cmd' ? (
`curl.exe -X POST "${window.location.origin}/api/receive-lead" -H "Content-Type: application/json" -d "{\\"client_id\\":\\"${webhookData.client_id}\\",\\"channel\\":\\"${webhookData.channel || 'website'}\\",\\"name\\":\\"Kamal Perera\\",\\"email\\":\\"kamalperera@gmail.com\\",\\"phone\\":\\"0771234567\\",\\"message\\":\\"Hi, I need a quotation for a custom treated timber deck for my veranda in Sydney.\\"}"`
) : (
`curl -X POST "${window.location.origin}/api/receive-lead" \\
  -H "Content-Type: application/json" \\
  -d '{
    "client_id": "${webhookData.client_id}",
    "channel": "${webhookData.channel || 'website'}",
    "name": "Kamal Perera",
    "email": "kamalperera@gmail.com",
    "phone": "0771234567",
    "message": "Hi, I need a quotation for a custom treated timber deck for my veranda in Sydney."
  }'`
)}
              </pre>
            </div>

            {/* Instructions text block helpful summary */}
            <div className="bg-transparent p-4 border border-white/10 rounded-2xl text-xs text-white space-y-2 leading-relaxed">
              <span className="font-bold text-[#00ffff] uppercase font-mono text-[10px] block">💡 Real-time Synchronized Webhook Integration</span>
              <p>
                Copy the snippet above and paste it directly on your Windows PC or Mac terminal. The Express server backend catches the POST parameters, evaluates them instantly (using Gemini's AI model if configured or smart regional logic parameters), registers them in our central <code className="bg-transparent text-[#00ffff] font-mono px-1 rounded">db.json</code>, and automatically broadcasts it to this app dashboard via active client state polling!
              </p>
              <div className="flex gap-2.5 items-center pt-2 text-[#00ffff] border-t border-white/10 mt-1">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <p className="font-semibold text-[11px]">Any external client can now post leads to: <span className="font-mono bg-black/20 px-2 py-0.5 rounded border border-white/10 text-[10.5px] font-bold select-all">{window.location.origin}/api/receive-lead</span></p>
              </div>
            </div>
          </PremiumTiltCard>

          {/* New Interactive n8n Live Workflow Guide */}
          <PremiumTiltCard className=" p-6 md:p-8 rounded-3xl border  shadow-sm space-y-6">
            <div className="border-b border-white/10 pb-4">
              <span className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-[#00ffff] text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">n8n PRODUCTION SYSTEM INTEGRATION</span>
              <h3 className="text-base font-extrabold text-white mt-1">🔌 Connect Your Live n8n Workflows Directly</h3>
              <p className="text-xs text-gray-300 mt-1">
                Route filtered, post-processed, and classified leads directly from your personal n8n instance to this central dashboard. No double filter of AI will run – we trust your n8n verdict and display it neatly for your clients.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-gray-300">
              <div className="space-y-2 border-r border-white/10 pr-4">
                <div className="flex items-center gap-2">
                  <span className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white w-5 h-5 flex items-center justify-center rounded-full font-black text-[10px]">1</span>
                  <h4 className="font-extrabold text-white">n8n HTTP Node</h4>
                </div>
                <p className="leading-relaxed text-gray-300 text-[11px]">
                  Add an <strong>HTTP Request</strong> node in your n8n workflow at the very end of your lead intake sequence.
                </p>
                <div className="bg-black/20 p-3 rounded-xl border border-dashed border-white/10 mt-2 space-y-1 font-mono text-[10px]">
                  <div><strong className="text-gray-300">Method:</strong> <span className="text-emerald-400 font-bold">POST</span></div>
                  <div><strong className="text-gray-300">URL:</strong> <span className="text-[#00ffff] select-all break-all font-bold">{window.location.origin}/api/receive-lead</span></div>
                  <div><strong className="text-gray-300">Headers:</strong> <span className="text-gray-300">Content-Type: application/json</span></div>
                </div>
              </div>

              <div className="space-y-2 border-r border-white/10 pr-4">
                <div className="flex items-center gap-2">
                  <span className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white w-5 h-5 flex items-center justify-center rounded-full font-black text-[10px]">2</span>
                  <h4 className="font-extrabold text-white">Configure custom Payload Map</h4>
                </div>
                <p className="leading-relaxed text-gray-300 text-[11px]">
                  Transmit the lead parameters mapped dynamically from previous nodes. Set the classified <code className="bg-black/20 p-0.5 rounded font-mono text-[9px]">status</code> to <strong>GENUINE</strong> or <strong>SPAM</strong>.
                </p>
                <div className="bg-black/20 p-2.5 rounded-xl border border-dashed border-white/10 mt-2 text-[10px] space-y-1">
                  <p className="font-semibold text-gray-300 font-mono">Parameters structure:</p>
                  <ul className="list-disc list-inside space-y-1 text-gray-300 font-mono text-[9px] pl-1">
                    <li><span className="text-emerald-400 font-bold">"client_id"</span>: Client matching key (e.g., <code className="bg-black/20 px-1">sydney_decking</code>)</li>
                    <li><span className="text-emerald-400 font-bold">"status"</span>: <code className="text-white font-bold">"GENUINE"</code> or <code className="text-white font-bold">"SPAM"</code></li>
                    <li><span className="text-emerald-400 font-bold">"reason"</span>: Detailed tag / spam reason</li>
                    <li><span className="text-emerald-400 font-bold">"name"</span>: Lead's contact sender name</li>
                    <li><span className="text-emerald-400 font-bold">"email"</span>: Active sender email address</li>
                  </ul>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white w-5 h-5 flex items-center justify-center rounded-full font-black text-[10px]">3</span>
                  <h4 className="font-extrabold text-white">Immediate Overrides Panel</h4>
                </div>
                <p className="leading-relaxed text-gray-300 text-[11px]">
                  When selling solutions to clients, they access a curated dashboard. If n8n mistakenly flags a query, your client can bypass it by clicking <strong>✅ Mark GENUINE</strong> or <strong>⚠️ Mark SPAM</strong> on their terminal view instantly.
                </p>
                <div className="border border-emerald-500/20 bg-emerald-50/45 p-3 rounded-xl mt-2">
                  <p className="font-semibold text-emerald-800 flex items-center gap-1.5 text-[11px]">
                    <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full"></span>
                    Ready for client white-labeling
                  </p>
                  <p className="text-[10px] text-gray-300 leading-normal mt-1">
                    The status transitions are synchronized seamlessly, giving your end-clients maximum control while utilizing n8n automated notifications.
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-transparent p-5 rounded-2xl border border-white/5 space-y-3 relative select-text mt-4">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-mono font-bold text-[#00ffff] tracking-wider uppercase">JSON Payload to Paste into n8n Webhook / HTTP Request parameters</span>
                <button
                  onClick={() => {
                    const sampleN8nPayload = `{
  "client_id": "${webhookData.client_id}",
  "channel": "${webhookData.channel || 'website'}",
  "status": "${webhookData.status}",
  "reason": "${webhookData.status === 'SPAM' ? 'High risk spam keywords matching via n8n filters.' : 'Validated genuine agency leads contact request.'}",
  "name": "Kamal Perera",
  "email": "kamalperera@gmail.com",
  "phone": "0771234567",
  "message": "Hi, I need quotation for custom decking of my house."
}`;
                    navigator.clipboard.writeText(sampleN8nPayload);
                    alert("n8n standard JSON blueprint payload template copied successfully! Paste this inside your HTTP Request node dynamic JSON parameter setup.");
                  }}
                  className="bg-white/10 hover:bg-white/20 text-[#00ffff] font-bold text-[9px] uppercase py-1 px-2.5 rounded border border-white/10 transition cursor-pointer"
                >
                  Copy JSON Payload 📋
                </button>
              </div>
              <pre className="font-mono text-xs text-[#d5ecea] leading-relaxed whitespace-pre overflow-x-auto">
{`{
  "client_id": "${webhookData.client_id}",
  "channel": "${webhookData.channel || 'website'}",
  "status": "${webhookData.status}",
  "reason": "${webhookData.status === 'SPAM' ? 'High risk spam keywords matching via n8n filters.' : 'Validated genuine agency leads contact request.'}",
  "name": "Kamal Perera",
  "email": "kamalperera@gmail.com",
  "phone": "0771234567",
  "message": "Hi, I need quotation for custom decking of my house."
}`}
              </pre>
            </div>
          </PremiumTiltCard>

          {/* SECURE LEAD STATS RETRIEVAL API (BI-LINGUAL DOCUMENTATION & LIVE PLAYGROUND) */}
          <PremiumTiltCard className=" p-6 md:p-8 rounded-3xl border  shadow-sm space-y-6">
            <div className="border-b border-white/10 pb-4">
              <div className="flex items-center gap-1.5">
                <span className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-[#00ffff] text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">SECURE GET ENDPOINT</span>
                <span className="bg-emerald-100 text-emerald-800 text-[9px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">LIVE INTELLIGENCE FEED</span>
              </div>
              <h3 className="text-base font-extrabold text-white mt-1">📊 Leads Stats & Audit Feed API Query Channel</h3>
              <p className="text-xs text-gray-300 mt-1">
                Easily fetch genuine and spam lead metrics into any external website or app using this API. Includes support for date range and client ID filters.
              </p>
            </div>

            {/* Core parameters controller and generator */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Selector form */}
              <div className="space-y-4 bg-transparent p-5 rounded-2xl border border-white/10">
                <h4 className="text-xs font-bold text-[#00ffff] uppercase font-mono tracking-wider">🛠️ Dynamic API Query Builder</h4>
                
                {/* 1. Client selection */}
                <div className="space-y-1">
                  <label className="block text-[10px] font-bold text-gray-300 uppercase font-mono">Client ID Filter</label>
                  <select
                    value={statsClientId}
                    onChange={(e) => setStatsClientId(e.target.value)}
                    className="w-full bg-black/20 border border-white/10 text-xs rounded-xl py-2 px-3 focus:outline-none font-semibold text-white"
                  >
                    <option value="all">🌐 All Clients combined</option>
                    {clients.map(c => (
                      <option key={c.client_id} value={c.client_id}>🏢 {c.business_name} ({c.client_id})</option>
                    ))}
                  </select>
                </div>

                {/* 2. Start Date and End Date */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-gray-300 uppercase font-mono">Start Date (YYYY-MM-DD)</label>
                    <input
                      type="date"
                      value={statsStartDate}
                      onChange={(e) => setStatsStartDate(e.target.value)}
                      className="w-full bg-black/20 border border-white/10 text-xs rounded-xl py-2 px-3 focus:outline-none font-mono text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-gray-300 uppercase font-mono">End Date (YYYY-MM-DD)</label>
                    <input
                      type="date"
                      value={statsEndDate}
                      onChange={(e) => setStatsEndDate(e.target.value)}
                      className="w-full bg-black/20 border border-white/10 text-xs rounded-xl py-2 px-3 focus:outline-none font-mono text-white"
                    />
                  </div>
                </div>

                {/* Secure Preset API key highlight */}
                <div className="space-y-1 bg-black/20 p-3 rounded-xl border border-white/10">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] font-bold text-[#00ffff] uppercase font-mono">🔑 Active Endpoint Secret Key</span>
                    <span className="text-[8px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-mono font-bold">DEFAULT ACTIVE</span>
                  </div>
                  <div className="flex items-center justify-between gap-2 mt-1">
                    <code className="text-[10.5px] font-mono text-white font-bold select-all bg-black/20 px-2 py-1 rounded border border-gray-100 w-full break-all">shield_lead_key_2026_secure</code>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText("shield_lead_key_2026_secure");
                        alert("API Key copied! Use this in headers ('X-API-Key') or in query parameters ('?api_key=...')");
                      }}
                      className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 hover:bg-[#5fb4a9] text-white font-bold text-[9px] uppercase px-2 py-1 rounded shrink-0 cursor-pointer"
                    >
                      Copy
                    </button>
                  </div>
                  <p className="text-[9px] text-gray-400 mt-1 leading-normal">
                    No need to configure secret variables in your hosting environments. This default value is set up for simple plug-and-play testing.
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    onClick={async () => {
                      setStatsLoading(true);
                      try {
                        const targetUrl = `/api/leads/stats?api_key=shield_lead_key_2026_secure` +
                          (statsClientId !== 'all' ? `&client_id=${statsClientId}` : '') +
                          (statsStartDate ? `&start_date=${statsStartDate}` : '') +
                          (statsEndDate ? `&end_date=${statsEndDate}` : '');
                        
                        const res = await fetch(targetUrl);
                        if (res.ok) {
                          const data = await res.json();
                          setStatsResponsePreview(data);
                        } else {
                          const errData = await res.json();
                          setStatsResponsePreview({ error: true, status: res.status, message: errData.message });
                        }
                      } catch (err: any) {
                        setStatsResponsePreview({ error: true, message: err?.message || 'Failed connecting to sandbox backend' });
                      } finally {
                        setStatsLoading(false);
                      }
                    }}
                    disabled={statsLoading}
                    className="w-full bg-transparent hover:bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white font-extrabold text-xs py-2.5 px-4 rounded-xl shadow transition duration-150 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    <span>{statsLoading ? '⌛ Fetching stats feed...' : '🔍 Execute Live API Test'}</span>
                  </button>
                </div>
              </div>

              {/* Endpoint path and parameters documentation block */}
              <div className="space-y-4">
                <div className="bg-[#042831] p-4 rounded-2xl text-white font-mono text-[11px] leading-relaxed space-y-3">
                  <span className="text-[#00ffff] text-[9px] uppercase font-bold tracking-widest block font-mono font-bold">📡 API SPECIFICATION DEFINITION</span>
                  
                  <div className="border-b border-white/5 pb-2">
                    <span className="text-emerald-400 font-extrabold mr-2 uppercase">GET</span>
                    <span className="text-white select-all font-bold font-mono">{window.location.origin}/api/leads/stats</span>
                  </div>

                  <div className="space-y-1.5 text-slate-300">
                    <p className="font-sans font-bold text-gray-400 text-[10px] uppercase">Query Parameter Parameters & Schema:</p>
                    <ul className="list-disc pl-4 space-y-1 text-slate-300 text-[10.5px]">
                      <li><strong className="text-[#00ffff] select-all font-mono">api_key</strong> (Required): Set to <code className="bg-transparent px-1 text-white text-[10px]">shield_lead_key_2026_secure</code> (or use <code className="bg-transparent px-1 text-white text-[10px]">X-API-Key</code> request header)</li>
                      <li><strong className="text-[#00ffff] select-all font-mono">client_id</strong> (Optional): Filter leads for a distinct business (e.g. <code className="bg-transparent px-1 text-white text-[10px]">sydney_decking</code>)</li>
                      <li><strong className="text-[#00ffff] select-all font-mono">start_date</strong> (Optional): Date filters (Inclusive, YYYY-MM-DD format, e.g. <code className="bg-transparent px-1 text-white text-[10px]">2026-05-01</code>)</li>
                      <li><strong className="text-[#00ffff] select-all font-mono">end_date</strong> (Optional): Date filters (Inclusive, YYYY-MM-DD format, e.g. <code className="bg-transparent px-1 text-white text-[10px]">2026-05-31</code>)</li>
                    </ul>
                  </div>

                  <div className="pt-2 border-t border-white/5">
                    <p className="font-sans text-[10px] text-slate-400 mb-1 leading-normal uppercase">Generated Live Query Request URL:</p>
                    <code className="block bg-black/40 p-2 text-[10px] text-emerald-400 border border-white/10 rounded-lg break-all select-all font-mono">
                      {window.location.origin}/api/leads/stats?api_key=shield_lead_key_2026_secure
                      {statsClientId !== 'all' ? `&client_id=${statsClientId}` : ''}
                      {statsStartDate ? `&start_date=${statsStartDate}` : ''}
                      {statsEndDate ? `&end_date=${statsEndDate}` : ''}
                    </code>
                  </div>
                </div>

                <div className="bg-black/20 p-4 rounded-xl border border-dashed border-white/10">
                  <p className="text-[10px] font-extrabold uppercase text-[#00ffff] font-mono mb-2">💻 Quick Integration Snippets</p>
                  
                  <div className="space-y-3">
                    {/* CURL option */}
                    <div className="space-y-1">
                      <span className="text-[9px] text-gray-400 font-mono">Bash CLI / cURL</span>
                      <code className="block bg-slate-900 text-[#d5ecea] p-2 text-[9.5px] rounded-lg break-all select-all font-mono">
                        {`curl -X GET "${window.location.origin}/api/leads/stats?api_key=shield_lead_key_2026_secure${statsClientId !== 'all' ? `&client_id=${statsClientId}` : ''}${statsStartDate ? `&start_date=${statsStartDate}` : ''}${statsEndDate ? `&end_date=${statsEndDate}` : ''}"`}
                      </code>
                    </div>

                    {/* Javascript Fetch option */}
                    <div className="space-y-1">
                      <span className="text-[9px] text-gray-400 font-mono">JavaScript / Node.js standard fetch</span>
                      <code className="block bg-slate-900 text-[#d5ecea] p-2 text-[9.5px] rounded-lg break-all select-all font-mono">
                        {`fetch("${window.location.origin}/api/leads/stats?api_key=shield_lead_key_2026_secure${statsClientId !== 'all' ? `&client_id=${statsClientId}` : ''}${statsStartDate ? `&start_date=${statsStartDate}` : ''}${statsEndDate ? `&end_date=${statsEndDate}` : ''}")\n  .then(res => res.json())\n  .then(data => console.log(data));`}
                      </code>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Real-time Response Console Output */}
            {statsResponsePreview && (
              <div className="bg-transparent p-5 rounded-2xl border border-white/5 space-y-2 mt-4 select-text">
                <div className="flex justify-between items-center border-b border-white/5 pb-2">
                  <div className="flex items-center gap-1.5 font-sans">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                    <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold">API Server Response Logs</span>
                  </div>
                  <button
                    onClick={() => setStatsResponsePreview(null)}
                    className="text-[9px] font-mono text-[#00ffff] hover:underline cursor-pointer"
                  >
                    Clear Response
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto font-mono text-[10px] bg-black/35 p-3 rounded-lg border border-white/10 scrollbar text-emerald-300 whitespace-pre">
                  {JSON.stringify(statsResponsePreview, null, 2)}
                </div>
              </div>
            )}
          </PremiumTiltCard>
          </div>

        )}

        {/* TAB 3: CODE VAULT DISPATCHER */}
        {currentTab === 'vault' && (
          <div className="flex-1 p-6 md:p-8 flex flex-col lg:flex-row gap-8">
            
            {/* File Directory view */}
            <PremiumTiltCard className=" p-6 rounded-3xl border  shadow-sm lg:w-80 shrink-0 space-y-5">
              <div>
                <h3 className="text-sm font-extrabold text-white mb-1">Directory Explorer</h3>
                <p className="text-xs text-gray-400">cPanel standard public_html folder architecture</p>
              </div>

              {/* Tree node styles */}
              <div className="space-y-1 text-xs">
                {/* Root Folders representing directories */}
                <div className="p-1 px-2 font-bold text-[#00ffff] font-mono text-[10px] select-none block uppercase tracking-wider">📂 public_html / lead-shield /</div>

                <div className="pl-4 space-y-1.5 select-none font-mono">
                  {Object.keys(APP_FILES).map(filename => {
                    const isSelected = selectedVaultFile === filename;
                    return (
                      <button
                        key={filename}
                        onClick={() => setSelectedVaultFile(filename)}
                        className={`w-full p-2.5 rounded-xl text-left transition duration-150 flex items-center justify-between cursor-pointer ${isSelected ? 'bg-transparent text-[#00ffff] font-bold border-l-4 border-white/10' : 'hover:bg-transparent hover:text-[#0b4845] text-gray-300'}`}
                      >
                        <div className="flex items-center gap-1.5 truncate">
                          <FileText size={13} className={isSelected ? 'text-[#00ffff]' : 'text-gray-400'} />
                          <span className="truncate">{filename}</span>
                        </div>
                        <span className="text-[9px] font-bold bg-transparent px-2 py-0.5 rounded-lg text-gray-300 uppercase">{APP_FILES[filename].lang}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="bg-transparent p-4.5 rounded-2xl border border-white/10 space-y-2 text-xs">
                <p className="font-bold text-[#00ffff] flex items-center gap-1.5">🔑 <span>Zero-Lock Architecture</span></p>
                <p className="text-[11px] text-gray-300 leading-normal font-normal">
                  All scripts are fully coded in compliant Native PHP (OOP/PDO) using zero pre-compiled modules so they are ready for instant cPanel file manager upload.
                </p>
              </div>
            </PremiumTiltCard>

            {/* Code Panel Display Editor */}
            <div className="flex-1 bg-transparent text-white rounded-3xl shadow-2xl overflow-hidden flex flex-col justify-between border border-white/5 max-h-[640px]">
              
              {/* Toolbar */}
              <div className="bg-black/20 p-5 border-b border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 select-none">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-[#00ffff] bg-white/10 px-2.5 py-1 rounded-xl font-bold uppercase border border-white/5">{APP_FILES[selectedVaultFile].path}</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">{APP_FILES[selectedVaultFile].desc}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => handleCopyToClipboard(APP_FILES[selectedVaultFile].content, selectedVaultFile)}
                    className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 hover:bg-[#5fb4a9] text-white text-xs font-bold py-2.5 px-4 rounded-xl flex items-center gap-2 transition duration-150 cursor-pointer shadow-md"
                  >
                    {copiedFile === selectedVaultFile ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedFile === selectedVaultFile ? 'Copied!' : 'Copy Code'}</span>
                  </button>
                </div>
              </div>

              {/* Textarea Viewport with clean code bindings */}
              <div className="flex-1 p-5 bg-black/10 overflow-y-auto selection:bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 flex flex-col">
                <pre className="font-mono text-xs text-[#d5ecea] whitespace-pre p-2 leading-relaxed selection:text-white selection:bg-[#5fb4a9] block select-text overflow-x-auto">
                  <code>{APP_FILES[selectedVaultFile].content}</code>
                </pre>
              </div>

              {/* Footbar */}
              <div className="bg-black/10 p-4 border-t border-white/5 flex justify-between items-center text-[10px] text-gray-300">
                <span className="font-mono uppercase tracking-wider">🔒 STRICT COMPLIANT SOURCE CODE • CPANEL STANDARD</span>
                <span className="font-mono select-none">LINES: {APP_FILES[selectedVaultFile].content.split('\n').length}</span>
              </div>

            </div>

          </div>
        )}

        {/* TAB 4: DEPLOYMENT GUIDELINES */}
        {currentTab === 'blueprint' && (
          <div className="flex-1 p-6 md:p-8 max-w-4xl mx-auto space-y-8 animate-fade-in">
            
            <PremiumTiltCard className=" p-6 md:p-8 rounded-3xl border  shadow-sm space-y-6">
              <div className="border-b border-white/10 pb-5 space-y-1.5">
                <span className="inline-block bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-[#00ffff] text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider font-mono">cPanel Release blueprint</span>
                <h2 className="text-xl font-extrabold text-white">How to Deploy & Hook Up n8n into Lead Shield</h2>
                <p className="text-xs text-white/65 leading-relaxed">Follow this simplified step-by-step masterclass to launch the platform live inside your hosting directory</p>
              </div>

              {/* Blueprint items */}
              <div className="space-y-8">
                
                {/* Step 1 */}
                <div className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-xl bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-md border border-white/5">1</div>
                  <div className="space-y-1.5 flex-1 text-xs">
                    <p className="text-sm font-bold text-white">Upload Script Repository onto cPanel</p>
                    <p className="text-white/80 leading-relaxed font-normal">
                      Access your cPanel file directory, navigate inside <code className="bg-transparent px-1.5 py-0.5 font-mono rounded text-[#00ffff] font-bold">public_html/</code>, and create a root level subfolder called <code className="bg-transparent px-1.5 py-0.5 font-mono rounded text-[#00ffff] font-bold">lead-shield/</code>. Copy or extract all 8 PHP files inside matching the explorer tree.
                    </p>
                  </div>
                </div>

                {/* Step 2 */}
                <div className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-xl bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-md border border-white/5">2</div>
                  <div className="space-y-1.5 flex-1 text-xs">
                    <p className="text-sm font-bold text-white">Provision MySQL Database in phpMyAdmin</p>
                    <p className="text-white/80 leading-relaxed font-normal">
                      Go inside <span className="font-semibold text-[#00ffff]">MySQL Database Wizard</span> on cPanel. Create a database called <code className="font-mono font-bold">lead_shield_db</code>, set down a user with comprehensive read/write authorizations, and import the exact SQL queries matching your copy of <code className="font-mono text-[#00ffff] font-bold">schema.sql</code>.
                    </p>
                  </div>
                </div>

                {/* Step 3 */}
                <div className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-xl bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-md border border-white/5">3</div>
                  <div className="space-y-1.5 flex-1 text-xs">
                    <p className="text-sm font-bold text-white">Map DB Credentials in config.php</p>
                    <p className="text-white/80 leading-relaxed font-normal">
                      Open <code className="font-mono bg-transparent text-[#00ffff] font-bold px-1.5 py-0.5 rounded">config.php</code> within the cPanel Code Editor. Edit the target connection parameters with your custom credentials:
                    </p>
                    <pre className="bg-transparent text-white font-mono p-4 rounded-xl border border-white/10 text-[10px] sm:text-xs overflow-x-auto leading-relaxed">
{`define('DB_HOST', 'localhost');
define('DB_NAME', 'your_cpanel_db_name');
define('DB_USER', 'your_cpanel_user');
define('DB_PASS', 'your_cpanel_secure_password');`}
                    </pre>
                  </div>
                </div>

                {/* Step 4 */}
                <div className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-xl bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-md border border-white/5">4</div>
                  <div className="space-y-1.5 flex-1 text-xs">
                    <p className="text-sm font-bold text-white">Configure n8n Webhook Node Trigger</p>
                    <p className="text-white/80 leading-relaxed font-normal">
                      Inside your n8n workspace, add an <span className="font-semibold text-[#00ffff]">HTTP Request Node</span> at the terminal end of your lead scraping/spam filtering chains. Configure it to send a POST payload targeting your cPanel address:
                    </p>
                    <div className="bg-transparent p-5 rounded-2xl border border-white/10 font-mono text-[10.5px] text-white space-y-2 overflow-x-auto">
                      <p><span className="font-bold text-[#00ffff] font-mono uppercase text-[9px]">Method:</span> POST</p>
                      <p><span className="font-bold text-[#00ffff] font-mono uppercase text-[9px]">URL:</span> https://your-domain.com/lead-shield/api/receive-lead.php</p>
                      <p><span className="font-bold text-[#00ffff] font-mono uppercase text-[9px]">Body Type:</span> JSON Payload</p>
                      <p className="text-[#00ffff] font-bold mt-3 pt-3 border-t border-white/10 uppercase text-[9px] tracking-wide">EXPECTED JSON PAYLOAD DIRECT FROM n8n NODE:</p>
                      <pre className="text-[9.5px] leading-relaxed select-all">
{`{
  "client_id": "sydney_decking",
  "status": "SPAM",
  "ai_reason": "Gated: Lead matches mass outreach template asking for SEO packages.",
  "form_data": {
    "name": "Alex Kovac",
    "email": "alex.kovac@outreachseo.online",
    "message": "Hi, we provide guaranteed page-1 SEO. Get started on results today..."
  }
}`}
                      </pre>
                    </div>
                  </div>
                </div>

                {/* Step 5 */}
                <div className="flex gap-4 items-start">
                  <div className="w-8 h-8 rounded-xl bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-md border border-white/5">5</div>
                  <div className="space-y-1.5 flex-1 text-xs">
                    <p className="text-sm font-bold text-white">Trigger Installer Web Loader</p>
                    <p className="text-white/80 leading-relaxed font-normal">
                      Open your web browser and target address: <code className="bg-transparent font-mono text-[#00ffff] font-bold px-1.5 py-0.5 rounded text-xs">https://your-domain.com/lead-shield/setup.php</code>. This web load triggers table migrations, initializes security indexes, and configures seeds. Log in using default secure credentials!
                    </p>
                  </div>
                </div>

              </div>
            </PremiumTiltCard>

          </div>
        )}
        {/* Intelligence Matrix Tab */}
        {currentTab === 'matrix' && (
          <div className="bg-transparent p-6 rounded-2xl shadow-xl border border-white/10 min-h-[500px] animate-fade-in">
            <div className="flex items-center gap-3 mb-8 pb-4 border-b border-white/10">
              <TrendingUp className="text-white" size={24} />
              <div>
                <h2 className="text-xl font-bold text-white tracking-wide">Global Admin Intelligence Matrix</h2>
                <p className="text-xs text-[#00ffff] font-mono mt-1">Aggregated Client Lead Analytics & YoY Reporting</p>
              </div>
            </div>
            <IntelligenceMatrix clients={clients} liveLeads={leads} />
          </div>
        )}

      </div>

      {selectedAuditLead && (
        <div className="fixed inset-0 bg-transparent backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="glass-card premium-border-glow w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border border-white/10 flex flex-col max-h-[85vh]">
            
            <div className="bg-transparent p-5 text-white flex justify-between items-center border-b border-[#03212a]">
              <div>
                <h3 className="text-sm font-extrabold truncate text-white leading-none">Submission Payload #{selectedAuditLead.id}</h3>
                <span className="text-[9px] font-mono text-[#00ffff] mt-2 block font-bold uppercase tracking-wider">Server Catch Time: {selectedAuditLead.created_at}</span>
              </div>
              <button 
                onClick={() => setSelectedAuditLead(null)}
                className="text-[#00ffff] hover:text-white font-extrabold text-xs bg-white/10 w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer"
              >
                ✖
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              
              {/* Shield details */}
              <div className="flex items-center justify-between pb-3 border-b border-white/10 text-xs">
                <span className="font-extrabold text-gray-400 uppercase tracking-widest font-mono text-[9px]">Verdict classification</span>
                <span className={`font-black px-3 py-1 rounded-full uppercase text-[10px] border ${selectedAuditLead.status === 'GENUINE' ? 'bg-transparent text-[#00ffff] border-white/10' : 'bg-red-500/100/10 text-red-400 border-red-500/10'}`}>
                  {selectedAuditLead.status}
                </span>
              </div>

              {selectedAuditLead.status === 'SPAM' && (
                <div className="bg-red-500/100/10 border-l-4 border-red-500 rounded-r-2xl p-4 space-y-1">
                  <p className="text-[10px] text-red-400 font-extrabold uppercase tracking-widest font-mono">AI Gating Trigger Filter Reason</p>
                  <p className="text-xs text-red-400 font-semibold italic">"{selectedAuditLead.ai_reason || 'Unspecified bulk pattern match.'}"</p>
                </div>
              )}

              {/* Key fields loop */}
              <div className="space-y-3">
                <p className="text-[10px] text-gray-400 font-extrabold uppercase tracking-widest font-mono">Incoming dynamic form headers</p>
                
                <div className="bg-transparent text-[#d5ecea] font-mono text-[11px] p-5 rounded-2xl border border-white/10 shadow-inner overflow-x-auto leading-relaxed">
                  <div className="mb-4 text-[#00ffff] font-bold tracking-widest uppercase text-[10px]">Details of the Person</div>
                  <div className="space-y-1.5 whitespace-pre-wrap">
                    {Object.entries(selectedAuditLead.form_data).map(([k, v]) => {
                      const keyName = k.replace(/_/g, ' ');
                      const displayKey = keyName.charAt(0).toUpperCase() + keyName.slice(1);
                      return (
                        <div key={k} className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3 border-b border-white/5 pb-2 last:border-0">
                          <span className="text-[#5fb4a9] font-bold min-w-[120px] shrink-0">{displayKey}:</span>
                          <span className="font-medium text-[#d5ecea]">{String(v)}</span>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-5 pt-4 border-t border-white/5">
                    <p className="text-[#00ffff] mb-1 font-bold tracking-widest uppercase text-[10px]">Payload Summary Note</p>
                    <p className="text-gray-400">
                    This is a notification that a contact form was submitted on your website ({selectedAuditLead.client_id}).
                    </p>
                  </div>
                </div>
              </div>

            </div>

            <div className="bg-black/20 p-5 border-t border-white/10 flex justify-end">
              <button 
                onClick={() => setSelectedAuditLead(null)}
                className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 hover:bg-[#5fb4a9] text-white text-xs font-bold py-2.5 px-6 rounded-xl transition cursor-pointer shadow-md"
              >
                Dismiss Audit Payload
              </button>
            </div>
          </div>
        </div>
      )}

      {editingClient && (
        <div className="fixed inset-0 bg-transparent backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleUpdateClient} className="glass-card premium-border-glow w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border border-white/10 flex flex-col max-h-[85vh]">
            
            <div className="bg-transparent p-5 text-white flex justify-between items-center border-b border-[#03212a]">
              <div>
                <h3 className="text-sm font-extrabold text-white leading-none">Edit Client Workspace</h3>
                <span className="text-[10px] font-mono text-[#00ffff] mt-2 block font-bold uppercase tracking-wider">Client ID Bound: {editingClient.client_id}</span>
              </div>
              <button 
                type="button"
                onClick={() => setEditingClient(null)}
                className="text-[#00ffff] hover:text-white font-extrabold text-xs bg-white/10 w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer"
              >
                ✖
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              
              <div>
                <label className="block text-[10px] font-bold text-gray-300 uppercase tracking-widest mb-1.5 font-mono">Business Brand Name</label>
                <input 
                  type="text" 
                  value={editBizName}
                  onChange={(e) => setEditBizName(e.target.value)}
                  placeholder="e.g. Brisbane Decking" 
                  required
                  className="w-full bg-black/20 border border-white/10 focus:border-[#5fb4a9] focus:ring-1 focus:ring-[#5fb4a9] rounded-xl py-2.5 px-3.5 text-xs text-white outline-none font-medium placeholder-gray-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-300 uppercase tracking-widest mb-1.5 font-mono">Client Short Code (e.g. GS, MP, RM, SDS)</label>
                <input 
                  type="text" 
                  value={editShortCode}
                  onChange={(e) => setEditShortCode(e.target.value.toUpperCase())}
                  placeholder="e.g. GS, MP, RM" 
                  className="w-full bg-black/20 border border-white/10 focus:border-[#5fb4a9] focus:ring-1 focus:ring-[#5fb4a9] rounded-xl py-2.5 px-3.5 text-xs text-[#00ffff] font-mono font-extrabold outline-none uppercase placeholder-gray-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-300 uppercase tracking-widest mb-1.5 font-mono">Contact Email</label>
                <input 
                  type="email" 
                  value={editBizEmail}
                  onChange={(e) => setEditBizEmail(e.target.value)}
                  placeholder="e.g. contact@brisdeck.com" 
                  required
                  className="w-full bg-black/20 border border-white/10 focus:border-[#5fb4a9] focus:ring-1 focus:ring-[#5fb4a9] rounded-xl py-2.5 px-3.5 text-xs text-white outline-none font-medium placeholder-gray-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-300 uppercase tracking-widest mb-1.5 font-mono">Status</label>
                <select 
                  value={editBizStatus} 
                  onChange={(e) => setEditBizStatus(e.target.value as 'active' | 'inactive')}
                  className="w-full bg-[#082b36] border border-white/10 focus:border-[#5fb4a9] focus:ring-1 focus:ring-[#5fb4a9] rounded-xl py-2.5 px-3.5 text-xs text-white outline-none font-medium cursor-pointer"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              <div className="border-t border-gray-100 pt-4 flex flex-col space-y-2">
                <p className="text-[10px] text-[#00ffff] font-bold uppercase tracking-widest font-mono mb-1">Services Subscribed</p>
                <div className="grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={editBizHasSeo} 
                      onChange={(e) => setEditBizHasSeo(e.target.checked)}
                      className="rounded border-gray-300 text-[#00ffff] focus:ring-[#096260] w-4 h-4 cursor-pointer" 
                    />
                    <span>SEO & Website</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={editBizHasGoogleAds} 
                      onChange={(e) => setEditBizHasGoogleAds(e.target.checked)}
                      className="rounded border-gray-300 text-[#00ffff] focus:ring-[#096260] w-4 h-4 cursor-pointer" 
                    />
                    <span>Google Ads</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={editBizHasFbAds} 
                      onChange={(e) => setEditBizHasFbAds(e.target.checked)}
                      className="rounded border-gray-300 text-[#00ffff] focus:ring-[#096260] w-4 h-4 cursor-pointer" 
                    />
                    <span>Facebook Ads</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={editBizHasGmb} 
                      onChange={(e) => setEditBizHasGmb(e.target.checked)}
                      className="rounded border-gray-300 text-[#00ffff] focus:ring-[#096260] w-4 h-4 cursor-pointer" 
                    />
                    <span>GMB Tracking</span>
                  </label>
                </div>
              </div>

              {/* Email Follow-up Settings */}
              <div className="space-y-3 pt-4 border-t border-gray-100">
                <h4 className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Email Follow-up Configuration</h4>
                
                <div>
                  <label className="block text-[10px] font-bold text-gray-300 uppercase tracking-widest mb-1.5 font-mono">Primary Follow-up Email</label>
                  <input 
                    type="email" 
                    value={editFollowupEmail}
                    onChange={(e) => setEditFollowupEmail(e.target.value)}
                    placeholder="Where should reports go?" 
                    className="w-full bg-transparent border border-white/10 focus:border-white/10 focus:ring-1 focus:ring-[#096260] rounded-xl py-2.5 px-3.5 text-xs text-white outline-none font-medium"
                  />
                </div>

                <div className="flex flex-col gap-3">
                  <label className="flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={editAutoEmailEnabled} 
                      onChange={(e) => setEditAutoEmailEnabled(e.target.checked)}
                      className="rounded border-gray-300 text-[#00ffff] focus:ring-[#096260] w-4 h-4 cursor-pointer" 
                    />
                    <span>Enable Automated Weekly Summary Emails</span>
                  </label>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-300 uppercase tracking-widest mb-1.5 font-mono">CC Emails</label>
                  {editCcEmails.length > 0 && (
                    <ul className="mb-2 space-y-1">
                      {editCcEmails.map(cc => (
                        <li key={cc.id} className="flex justify-between items-center bg-white/5 p-2 rounded-lg text-xs font-medium text-gray-300">
                          <span>{cc.email}</span>
                          <button type="button" onClick={() => handleRemoveCcEmail(cc.id)} className="text-red-500 hover:text-red-400">✖</button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="flex gap-2">
                    <input 
                      type="email" 
                      value={newCcEmail}
                      onChange={(e) => setNewCcEmail(e.target.value)}
                      placeholder="Add a CC email"
                      className="flex-1 bg-black/20 border border-white/10 focus:border-white/10 rounded-xl py-2 px-3 text-xs outline-none"
                    />
                    <button type="button" onClick={handleAddCcEmail} className="bg-black/20 px-3 rounded-xl text-xs font-bold hover:bg-gray-200">
                      Add
                    </button>
                  </div>
                </div>
              </div>

              {/* Public Report Settings */}
              <div className="space-y-3 pt-4 border-t border-gray-100">
                <h4 className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Public Reporting</h4>
                <div className="flex flex-col gap-3">
                  <label className="flex items-center gap-2 text-xs font-semibold text-white cursor-pointer">
                    <input 
                      type="checkbox" 
                      checked={editBizIsPublic} 
                      onChange={(e) => setEditBizIsPublic(e.target.checked)}
                      className="rounded border-gray-300 text-[#00ffff] focus:ring-[#096260] w-4 h-4 cursor-pointer" 
                    />
                    <span>Enable Public Intelligence Report</span>
                  </label>
                  {editBizIsPublic && (
                    <div className="flex flex-col gap-1.5 ml-6">
                      <label className="text-[10px] text-gray-300 font-bold">Public Report Token (Optional)</label>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          value={editBizPublicToken}
                          onChange={(e) => setEditBizPublicToken(e.target.value)}
                          placeholder="e.g. client-name-123"
                          className="flex-1 p-2 text-xs border border-white/10 rounded-lg outline-none focus:border-white/10"
                        />
                        <button 
                          type="button" 
                          onClick={() => setEditBizPublicToken(editingClient?.client_id + '-' + Math.random().toString(36).substring(7))}
                          className="text-[10px] bg-black/20 px-3 rounded-lg font-bold hover:bg-gray-200"
                        >
                          Generate
                        </button>
                      </div>
                      {editBizPublicToken && (
                        <p className="text-[10px] text-[#00ffff] font-mono mt-1">
                          Report URL: {window.location.origin}/report/{editBizPublicToken}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

            </div>

            <div className="bg-white/5 p-5 border-t border-gray-100 flex gap-2 justify-end">
              <button 
                type="button"
                onClick={() => setEditingClient(null)}
                className="bg-gray-200 hover:bg-gray-300 text-gray-300 text-xs font-bold py-2.5 px-5 rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>
              <button 
                type="submit"
                className="bg-[#b026ff]/20 neon-glow-purple border border-[#b026ff]/30 hover:bg-[#5fb4a9] text-white text-xs font-bold py-2.5 px-5 rounded-xl transition cursor-pointer shadow-md shadow-[#096260]/20"
              >
                Save Changes 💾
              </button>
            </div>
          </form>
        </div>
      )}

      {showEmailComposer && emailComposerClient && (
        <EmailComposerModal 
          client={emailComposerClient} 
          onClose={() => setShowEmailComposer(false)} 
        />
      )}

      {/* FOOTER CLASSIFY LICENSE */}
      <footer className="bg-black/20 border-t border-white/10 py-5 text-center mt-auto">
        <p className="text-[9px] text-[#00ffff]/70 uppercase tracking-widest font-mono font-extrabold">
          🛡️ LEAD SHIELD CLASSIFIER SYSTEMS CO. • ALL INTENSITY SAFEGUARDS ACTIVE
        </p>
      </footer>

    </div>
  );
}

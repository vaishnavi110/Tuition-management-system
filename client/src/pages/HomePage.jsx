import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import InstallAppBanner from '../components/InstallAppBanner';
import {
  GraduationCap,
  Users,
  Calendar,
  Clock,
  CreditCard,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Video,
  Sparkles,
  Lock,
  Activity,
  Bell,
  BookOpen,
  BarChart3,
  TrendingUp,
  Smartphone,
  FileCheck2,
  IndianRupee,
  Layers,
  Play
} from 'lucide-react';

const MONTHLY_HOURS_TREND = [
  { month: 'Jul', hours: 410, sessions: 328, attendancePct: 92 },
  { month: 'Aug', hours: 465, sessions: 372, attendancePct: 94 },
  { month: 'Sep', hours: 520, sessions: 416, attendancePct: 95 },
  { month: 'Oct', hours: 575, sessions: 460, attendancePct: 94 },
  { month: 'Nov', hours: 630, sessions: 504, attendancePct: 96 },
  { month: 'Dec', hours: 685, sessions: 548, attendancePct: 97 }
];

const GRADE_DISTRIBUTION = [
  { label: 'LKG – UKG', tag: 'Pre-Primary', students: 28, rate: '₹250/hr', color: 'bg-sky-500' },
  { label: 'Grade 1 – 5', tag: 'Primary', students: 46, rate: '₹300/hr', color: 'bg-teal-500' },
  { label: 'Grade 6 – 7', tag: 'Middle', students: 38, rate: '₹320/hr', color: 'bg-indigo-500' },
  { label: 'Grade 8 – 9', tag: 'Foundation', students: 44, rate: '₹350/hr', color: 'bg-violet-500' },
  { label: 'Grade 10', tag: 'Board Exam', students: 52, rate: '₹400/hr', color: 'bg-purple-600' },
  { label: 'Grade 11 – 12', tag: 'Board / JEE', students: 42, rate: '₹600/hr', color: 'bg-fuchsia-600' }
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Schedule 1-on-1 Class',
    desc: 'Multiple teachers rotate smoothly across 250+ enrolled students with searchable class pickers.',
    icon: Calendar,
    accent: 'bg-indigo-50 text-indigo-600 border-indigo-200'
  },
  {
    step: '02',
    title: 'Join via Google Meet',
    desc: 'Students click Join Class directly from mobile or laptop, recording exact join telemetry automatically.',
    icon: Video,
    accent: 'bg-blue-50 text-blue-600 border-blue-200'
  },
  {
    step: '03',
    title: 'Log Hours, Video & Homework',
    desc: 'Teachers save exact minute duration, attach Fathom/YouTube proof links, and review notebook photos.',
    icon: FileCheck2,
    accent: 'bg-violet-50 text-violet-600 border-violet-200'
  },
  {
    step: '04',
    title: 'Auto Monthly Bill & Payroll',
    desc: 'Hours roll into monthly parent fee statements, digital receipts, and accurate teacher payouts.',
    icon: IndianRupee,
    accent: 'bg-emerald-50 text-emerald-600 border-emerald-200'
  }
];

const PORTAL_CARDS = [
  {
    badge: 'Student & Parent Portal',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    topBarClass: 'bg-emerald-500',
    buttonClass: 'hover:bg-emerald-50 hover:text-emerald-700',
    ctaLabel: 'Student Sign In',
    title: 'Personal Learning Space',
    features: [
      { icon: Video, text: 'Join Google Meet with automatic join-time tracking' },
      { icon: Clock, text: 'View attended hours, teachers, and covered topics' },
      { icon: CreditCard, text: 'Monthly fee statements with Razorpay & UPI receipts' },
      { icon: BookOpen, text: 'Upload notebook homework photos & watch recordings' }
    ]
  },
  {
    badge: 'Teacher Portal',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    topBarClass: 'bg-blue-600',
    buttonClass: 'hover:bg-blue-50 hover:text-blue-700',
    ctaLabel: 'Teacher Sign In',
    title: 'Faculty Operations',
    features: [
      { icon: Users, text: 'Schedule 1-on-1 rotating classes with 250+ students' },
      { icon: CheckCircle2, text: 'Real-time student join alerts & attendance verification' },
      { icon: Layers, text: 'Save minute-exact class logs & Fathom/YouTube links' },
      { icon: IndianRupee, text: 'Automatic monthly teaching hours & payout tracking' }
    ]
  },
  {
    badge: 'Admin Portal',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200',
    topBarClass: 'bg-purple-600',
    buttonClass: 'hover:bg-purple-50 hover:text-purple-700',
    ctaLabel: 'Admin Sign In',
    title: 'Academy Control Center',
    features: [
      { icon: SlidersIconFallback, text: 'Manage hourly fees from LKG through Grade 12' },
      { icon: ShieldCheck, text: 'Audit lecture video proof & teacher compliance rates' },
      { icon: BarChart3, text: 'Paginated directory for 250 students & 150 teachers' },
      { icon: TrendingUp, text: 'Monthly fee invoices, payroll & academy margin simulator' }
    ]
  }
];

function SlidersIconFallback(props) {
  return <Layers {...props} />;
}

export default function HomePage() {
  const [heroTab, setHeroTab] = useState('STUDENT');
  const [heroAttended, setHeroAttended] = useState(false);
  const [heroJoinedTime, setHeroJoinedTime] = useState('5:01 PM');
  const [selectedTrendIndex, setSelectedTrendIndex] = useState(MONTHLY_HOURS_TREND.length - 1);
  const [selectedGradeIndex, setSelectedGradeIndex] = useState(4);

  const handleHeroJoinMeet = () => {
    setHeroAttended(true);
    const now = new Date();
    setHeroJoinedTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  };

  // Compute SVG chart geometry from monthly data
  const svgWidth = 560;
  const svgHeight = 200;
  const padX = 36;
  const padY = 24;
  const maxHours = 800;
  const minHours = 250;
  const chartPoints = MONTHLY_HOURS_TREND.map((item, idx) => {
    const x = padX + (idx * (svgWidth - padX * 2)) / (MONTHLY_HOURS_TREND.length - 1);
    const ratio = (item.hours - minHours) / (maxHours - minHours);
    const y = svgHeight - padY - ratio * (svgHeight - padY * 2);
    return { ...item, x, y };
  });
  const polylinePoints = chartPoints.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPoints = `${chartPoints[0].x},${svgHeight - padY} ${polylinePoints} ${chartPoints[chartPoints.length - 1].x},${svgHeight - padY}`;
  const activeTrend = chartPoints[selectedTrendIndex] || chartPoints[chartPoints.length - 1];
  const activeGrade = GRADE_DISTRIBUTION[selectedGradeIndex] || GRADE_DISTRIBUTION[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between selection:bg-indigo-500 selection:text-white relative overflow-x-hidden">
      {/* Ambient background accents */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[540px] bg-gradient-to-b from-indigo-100/40 via-violet-50/30 to-transparent pointer-events-none -z-10" />

      {/* Public Navbar */}
      <header className="bg-white/85 border-b border-slate-200/80 backdrop-blur-md sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2">
          <Link to="/" className="flex items-center space-x-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-100 shrink-0">
              <GraduationCap className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight truncate">TuitionHub</span>
              <span className="hidden md:inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                LKG – 12th Portal
              </span>
            </div>
          </Link>

          <nav className="flex items-center space-x-2 sm:space-x-4 shrink-0">
            <a href="#about" className="hidden md:inline-block text-xs font-semibold text-slate-600 hover:text-indigo-600 transition-colors">
              Live Analytics
            </a>
            <a href="#workflow" className="hidden md:inline-block text-xs font-semibold text-slate-600 hover:text-indigo-600 transition-colors">
              How It Works
            </a>
            <a href="#portals" className="hidden sm:inline-block text-xs font-semibold text-slate-600 hover:text-indigo-600 transition-colors">
              Portals
            </a>
            <Link
              to="/register"
              className="px-3 sm:px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 text-slate-700 hover:bg-slate-100 transition-all inline-flex items-center"
            >
              Register
            </Link>
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-200 transition-all flex items-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Announcement Strip */}
        <div className="bg-indigo-50/90 border-b border-indigo-100 py-2.5 px-4 text-center">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-xs font-semibold text-indigo-900">
            <Bell className="w-3.5 h-3.5 text-indigo-600 flex-shrink-0" />
            <span>
              Supporting 1-on-1 online tuition from LKG to 12th Standard across mobile phones and laptops.
            </span>
          </div>
        </div>

        {/* Hero Section */}
        <section className="relative overflow-hidden py-12 sm:py-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-indigo-200 text-indigo-700 text-xs font-bold mb-6 shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              <span>250+ Students &bull; 150+ Teachers &bull; Monthly Billing & Analytics</span>
            </div>

            <h1 className="text-3xl sm:text-6xl font-black text-slate-900 tracking-tight leading-tight max-w-4xl mx-auto">
              Smart 1-on-1 Tuition &{' '}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 bg-clip-text text-transparent">
                Live Academy Analytics
              </span>
            </h1>

            <p className="mt-4 sm:mt-5 text-sm sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Manage rotating faculty across LKG to Grade 12, capture Google Meet attendance automatically, track homework photos, and run accurate monthly invoices on mobile or desktop.
            </p>

            <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/login"
                className="w-full sm:w-auto px-8 py-3.5 rounded-xl font-bold text-sm bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white shadow-lg shadow-indigo-200 transition-all flex items-center justify-center gap-2 group"
              >
                <span>Sign In to Portal</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
              </Link>
              <a
                href="#about"
                className="w-full sm:w-auto px-6 py-3.5 rounded-xl font-bold text-sm bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-sm transition-all flex items-center justify-center gap-2"
              >
                <BarChart3 className="w-4 h-4 text-indigo-600" />
                <span>Explore Live Graphs</span>
              </a>
            </div>

            {/* PWA Install App Prompt */}
            <div className="mt-7 max-w-2xl mx-auto">
              <InstallAppBanner variant="banner" />
            </div>

            {/* Multi-Tab Interactive Hero Preview Window */}
            <div className="mt-12 max-w-4xl mx-auto text-left">
              <div className="bg-white/95 rounded-3xl border border-slate-200/90 shadow-2xl shadow-indigo-100/60 overflow-hidden">
                {/* Browser Window Top Bar with Role Preview Switcher */}
                <div className="bg-slate-100/90 border-b border-slate-200/80 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="w-3 h-3 rounded-full bg-red-400 inline-block" />
                      <span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />
                      <span className="w-3 h-3 rounded-full bg-emerald-400 inline-block" />
                      <span className="text-xs text-slate-400 font-mono ml-2 hidden lg:inline">
                        tuitionhub.academy/dashboard
                      </span>
                    </div>
                    <span className="sm:hidden inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Interactive Preview
                    </span>
                  </div>

                  {/* Interactive Preview Tabs */}
                  <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start sm:self-auto">
                    {[
                      { key: 'STUDENT', label: 'Student Class' },
                      { key: 'TEACHER', label: 'Teacher Log' },
                      { key: 'ADMIN', label: 'Admin Billing' }
                    ].map((t) => (
                      <button
                        key={t.key}
                        type="button"
                        onClick={() => setHeroTab(t.key)}
                        className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all ${
                          heroTab === t.key
                            ? 'bg-white text-indigo-700 shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tab 1: Student Interactive Class Card */}
                {heroTab === 'STUDENT' && (
                  <div className="p-5 sm:p-8 space-y-6">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 font-bold">
                          AS
                        </div>
                        <div>
                          <div className="text-sm font-bold text-slate-900">Aryan Sharma &bull; Grade 10 (Board)</div>
                          <div className="text-xs text-slate-500">Student Portal &bull; Fee rate: ₹400 per hour</div>
                        </div>
                      </div>
                      <span className="px-3 py-1 rounded-xl bg-purple-50 text-purple-700 border border-purple-200 text-xs font-bold self-start sm:self-auto">
                        1-on-1 Rotating Faculty
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                      <div className="md:col-span-2 space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded border ${
                            heroAttended
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                          }`}>
                            {heroAttended ? 'PRESENT — RECORDED' : 'TODAY • 5:00 PM'}
                          </span>
                          <span className="text-xs font-semibold text-slate-500">Mathematics &bull; 1.25 hours</span>
                        </div>
                        <h4 className="text-lg font-bold text-slate-900">
                          Quadratic Equations &bull; Exercise 4.2 Problem Solving
                        </h4>
                        <p className="text-xs text-slate-500">
                          Teacher: <strong className="text-slate-700">Mrs. Sunita Verma</strong> &bull; Google Meet
                        </p>
                        {heroAttended ? (
                          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                            <span>Attendance recorded at {heroJoinedTime}. Verified for monthly statement.</span>
                          </div>
                        ) : (
                          <div className="text-xs text-slate-400 flex items-center gap-1.5">
                            <Activity className="w-3.5 h-3.5 text-indigo-500" />
                            <span>Clicking "Join Google Meet" captures join telemetry automatically.</span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col items-center sm:items-end justify-center">
                        <button
                          type="button"
                          onClick={handleHeroJoinMeet}
                          className={`w-full py-3.5 px-6 rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all ${
                            heroAttended
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-100'
                              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-100 hover:scale-[1.02]'
                          }`}
                        >
                          <Video className="w-4 h-4" />
                          <span>{heroAttended ? 'Attendance Recorded' : 'Join Google Meet (Test)'}</span>
                        </button>
                        <span className="text-[10px] text-slate-400 mt-1.5 text-center">
                          {heroAttended ? 'Join telemetry logged' : 'Tap to test attendance flow'}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-slate-100">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Month Attended</span>
                        <span className="text-base font-extrabold text-slate-900">12.5 Hours</span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Fee Rate</span>
                        <span className="text-base font-extrabold text-slate-900">₹400 / hr</span>
                      </div>
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200/80">
                        <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">Monthly Bill</span>
                        <span className="text-base font-extrabold text-emerald-700">₹5,000 (Paid)</span>
                      </div>
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Absent Classes</span>
                        <span className="text-base font-extrabold text-indigo-600">₹0 Charge</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab 2: Teacher Post-Class Log Preview */}
                {heroTab === 'TEACHER' && (
                  <div className="p-5 sm:p-8 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                      <div>
                        <div className="text-sm font-bold text-slate-900">Post-Class Log &amp; Video Proof Submission</div>
                        <div className="text-xs text-slate-500">Faculty: Mrs. Sunita Verma &bull; Searchable across 250+ students</div>
                      </div>
                      <span className="px-3 py-1 rounded-xl bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold self-start sm:self-auto">
                        Minute-Exact Payout
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Logged Duration</span>
                        <div className="text-2xl font-black text-indigo-600">75 mins</div>
                        <div className="text-xs font-semibold text-slate-600">1.25 decimal hours &bull; Present</div>
                      </div>
                      <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Lecture Recording</span>
                        <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
                          <Play className="w-4 h-4 fill-emerald-600 text-emerald-600" />
                          <span>Fathom AI / YouTube Verified</span>
                        </div>
                        <div className="text-[11px] text-slate-500">Available for Admin &amp; Student revision</div>
                      </div>
                      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Teacher Earnings</span>
                        <div className="text-2xl font-black text-emerald-700">₹312.50</div>
                        <div className="text-xs font-semibold text-emerald-800">Auto-credited to monthly payroll</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab 3: Admin Executive Snapshot Preview */}
                {heroTab === 'ADMIN' && (
                  <div className="p-5 sm:p-8 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-100">
                      <div>
                        <div className="text-sm font-bold text-slate-900">Academy Financial &amp; Scale Snapshot</div>
                        <div className="text-xs text-slate-500">Monthly filterable billing across 250 students &amp; 150 teachers</div>
                      </div>
                      <span className="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold self-start sm:self-auto">
                        ● Live Sync Enabled
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100">
                        <span className="text-[10px] font-bold text-indigo-700 uppercase block">Monthly Billed</span>
                        <span className="text-lg font-black text-slate-900">₹2,74,000</span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                        <span className="text-[10px] font-bold text-emerald-700 uppercase block">Fees Collected</span>
                        <span className="text-lg font-black text-emerald-700">94% Paid</span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-purple-50/70 border border-purple-100">
                        <span className="text-[10px] font-bold text-purple-700 uppercase block">Teacher Payroll</span>
                        <span className="text-lg font-black text-purple-700">₹1,64,400</span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                        <span className="text-[10px] font-bold text-slate-500 uppercase block">Proof Compliance</span>
                        <span className="text-lg font-black text-slate-900">97% Verified</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Key Academy Scale Strip */}
            <div className="mt-12 pt-8 border-t border-slate-200/70 max-w-4xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
              <div className="p-3 rounded-2xl bg-white/80 border border-slate-200/70 shadow-sm">
                <div className="text-2xl font-black text-indigo-600">250+</div>
                <div className="text-xs font-semibold text-slate-500 mt-0.5">Enrolled Students</div>
              </div>
              <div className="p-3 rounded-2xl bg-white/80 border border-slate-200/70 shadow-sm">
                <div className="text-2xl font-black text-slate-900">150+</div>
                <div className="text-xs font-semibold text-slate-500 mt-0.5">Rotating Teachers</div>
              </div>
              <div className="p-3 rounded-2xl bg-white/80 border border-slate-200/70 shadow-sm">
                <div className="text-2xl font-black text-slate-900">LKG – 12th</div>
                <div className="text-xs font-semibold text-slate-500 mt-0.5">All Grade Tiers</div>
              </div>
              <div className="p-3 rounded-2xl bg-white/80 border border-slate-200/70 shadow-sm">
                <div className="text-2xl font-black text-emerald-600">Mobile + Web</div>
                <div className="text-xs font-semibold text-slate-500 mt-0.5">Phone-First Cards</div>
              </div>
            </div>
          </div>
        </section>

        {/* 📊 Interactive Live Analytics & Graphs Section (#about) */}
        <section id="about" className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-200/80">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Interactive Academy Insights
              </span>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
                Real-Time Attendance, Grade &amp; Billing Graphs
              </h2>
              <p className="text-sm text-slate-500 mt-1.5 max-w-2xl">
                Tap or hover over months and grade bars below to explore sample operational metrics across 250 students and 150 faculty members.
              </p>
            </div>
            <span className="text-[11px] font-bold px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 self-start md:self-auto">
              Sample Academy Performance Metrics
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Graph 1: Monthly Classes & Attendance SVG Area Chart */}
            <div className="lg:col-span-7 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col justify-between">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-indigo-600" />
                    Monthly 1-on-1 Hours Delivered
                  </h3>
                  <p className="text-xs text-slate-500">Tap a month point to inspect attendance &amp; class count</p>
                </div>
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-900 self-start sm:self-auto">
                  <span>{activeTrend.month}:</span>
                  <span className="text-indigo-700">{activeTrend.hours} hrs</span>
                  <span className="text-slate-400">|</span>
                  <span className="text-emerald-700">{activeTrend.attendancePct}% Present</span>
                </div>
              </div>

              <div className="w-full overflow-hidden">
                <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto select-none">
                  <defs>
                    <linearGradient id="hoursAreaGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#4f46e5" stopOpacity="0.28" />
                      <stop offset="100%" stopColor="#4f46e5" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>

                  {/* Horizontal reference gridlines */}
                  {[300, 450, 600, 750].map((val) => {
                    const y = svgHeight - padY - ((val - minHours) / (maxHours - minHours)) * (svgHeight - padY * 2);
                    return (
                      <g key={val}>
                        <line x1={padX} y1={y} x2={svgWidth - padX} y2={y} stroke="#e2e8f0" strokeDasharray="4 4" strokeWidth="1" />
                        <text x={4} y={y + 3} fontSize="10" fill="#94a3b8" fontWeight="600">
                          {val}
                        </text>
                      </g>
                    );
                  })}

                  <polygon points={areaPoints} fill="url(#hoursAreaGradient)" />
                  <polyline
                    fill="none"
                    stroke="#4f46e5"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polylinePoints}
                  />

                  {chartPoints.map((pt, idx) => {
                    const isActive = idx === selectedTrendIndex;
                    return (
                      <g
                        key={pt.month}
                        className="cursor-pointer"
                        onMouseEnter={() => setSelectedTrendIndex(idx)}
                        onClick={() => setSelectedTrendIndex(idx)}
                      >
                        <circle cx={pt.x} cy={pt.y} r={isActive ? 14 : 10} fill="transparent" />
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isActive ? 6 : 4}
                          fill={isActive ? '#4f46e5' : '#ffffff'}
                          stroke="#4f46e5"
                          strokeWidth="2.5"
                        />
                        <text
                          x={pt.x}
                          y={svgHeight - 4}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight={isActive ? '800' : '600'}
                          fill={isActive ? '#4338ca' : '#64748b'}
                        >
                          {pt.month}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 mt-2 border-t border-slate-100 text-center text-xs">
                <div className="p-2 rounded-xl bg-slate-50">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Selected Month</span>
                  <span className="font-extrabold text-slate-900">{activeTrend.month} 2026</span>
                </div>
                <div className="p-2 rounded-xl bg-slate-50">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Classes Completed</span>
                  <span className="font-extrabold text-indigo-700">{activeTrend.sessions}</span>
                </div>
                <div className="p-2 rounded-xl bg-emerald-50">
                  <span className="text-[10px] uppercase font-bold text-emerald-700 block">Attendance Rate</span>
                  <span className="font-extrabold text-emerald-700">{activeTrend.attendancePct}%</span>
                </div>
              </div>
            </div>

            {/* Graph 2 & 3 Stack */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              {/* Graph 2: LKG-12th Grade Student Breakdown Bar Chart */}
              <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-sm">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">Students: LKG to 12th</h3>
                    <p className="text-xs text-slate-500">Tap any tier to view fee rate</p>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 border border-purple-200">
                    {activeGrade.label}: {activeGrade.rate}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {GRADE_DISTRIBUTION.map((tier, idx) => {
                    const widthPct = Math.round((tier.students / 60) * 100);
                    const isSelected = idx === selectedGradeIndex;
                    return (
                      <button
                        key={tier.label}
                        type="button"
                        onClick={() => setSelectedGradeIndex(idx)}
                        onMouseEnter={() => setSelectedGradeIndex(idx)}
                        className={`w-full text-left p-2 rounded-xl transition-all ${
                          isSelected ? 'bg-indigo-50/70 ring-1 ring-indigo-200' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-bold text-slate-800">{tier.label}</span>
                          <span className="text-[11px] font-semibold text-slate-500">
                            {tier.students} students &bull; <strong className="text-indigo-700">{tier.rate}</strong>
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full ${tier.color} transition-all`} style={{ width: `${widthPct}%` }} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Graph 3: Monthly Revenue & Payout Split Donut Ring */}
              <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-sm flex items-center gap-5">
                <div className="relative w-24 h-24 shrink-0">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    <circle cx="50" cy="50" r="40" fill="none" stroke="#e2e8f0" strokeWidth="12" />
                    <circle
                      cx="50"
                      cy="50"
                      r="40"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="12"
                      strokeDasharray={`${2 * Math.PI * 40 * 0.94} ${2 * Math.PI * 40}`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-lg font-black text-slate-900">94%</span>
                    <span className="text-[9px] font-bold uppercase text-emerald-700">Paid</span>
                  </div>
                </div>

                <div className="flex-1 space-y-2 text-xs">
                  <h4 className="font-bold text-slate-900 text-sm">Automated Billing &amp; Payroll Split</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    Every completed class auto-calculates student fee &amp; teacher payout separately.
                  </p>
                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span className="text-purple-700">Teacher Payout Share (60%)</span>
                      <span className="text-emerald-700">Academy Margin (40%)</span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-emerald-500 overflow-hidden flex">
                      <div className="h-full bg-purple-600" style={{ width: '60%' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4-Step Workflow Timeline (#workflow) */}
        <section id="workflow" className="py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-200/80">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">End-to-End Operations</span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              How Your Academy Runs Daily
            </h2>
            <p className="text-sm text-slate-500 mt-2">
              Designed for 1-on-1 sessions where multiple teachers teach a student in rotation.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {WORKFLOW_STEPS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.step} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col justify-between space-y-3">
                  <div className="flex items-center justify-between">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${item.accent}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-black font-mono text-slate-300">STEP {item.step}</span>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{item.title}</h3>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Dark Feature Bento Highlights */}
        <section className="py-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-6 sm:p-10 shadow-xl border border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-indigo-300">
                <Smartphone className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base">Mobile-First + Laptop Ready</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Clean touch-friendly cards on phones and structured tables on desktops, with 15-item pagination built for 400+ active accounts.
              </p>
            </div>
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-emerald-300">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base">Verified Recording &amp; Photo Proof</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Management can audit YouTube or Fathom AI class recordings alongside student homework notebook submissions in one place.
              </p>
            </div>
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-amber-300">
                <CreditCard className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-base">Fair Zero-Charge Absent Policy</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Absent or cancelled sessions strictly bill ₹0 automatically, keeping parent statements transparent month after month.
              </p>
            </div>
          </div>
        </section>

        {/* Role Portals Section (#portals) */}
        <section id="portals" className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-xs font-bold uppercase tracking-wider text-indigo-600">Portal Access</h2>
            <h3 className="text-3xl font-extrabold text-slate-900 mt-1">Dedicated Logins for Every Academy Role</h3>
            <p className="text-sm text-slate-500 mt-2">
              Strict role-based access ensures students, teachers, and management only see data meant for them.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PORTAL_CARDS.map((card) => (
              <div
                key={card.badge}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow overflow-hidden"
              >
                <div className={`h-1.5 w-full ${card.topBarClass}`} />
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <span className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded border ${card.badgeClass}`}>
                      {card.badge}
                    </span>
                    <h4 className="text-xl font-bold text-slate-900 mt-3">{card.title}</h4>
                    <ul className="mt-4 space-y-2.5 text-xs text-slate-600">
                      {card.features.map((feat) => {
                        const FeatIcon = feat.icon;
                        return (
                          <li key={feat.text} className="flex items-start gap-2.5">
                            <FeatIcon className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
                            <span>{feat.text}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                  <Link
                    to="/login"
                    className={`mt-6 block text-center py-2.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-800 transition-colors ${card.buttonClass}`}
                  >
                    {card.ctaLabel} &rarr;
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Public Footer */}
      <footer className="bg-white border-t border-slate-200 py-8 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center space-x-2">
            <GraduationCap className="w-5 h-5 text-indigo-600" />
            <span className="font-bold text-slate-700">TuitionHub Portal</span>
            <span>&bull; LKG – 12th 1-on-1 Academy Management</span>
          </div>
          <div className="flex items-center space-x-4">
            <Link to="/register" className="text-slate-600 font-semibold hover:text-indigo-600">
              Student Registration
            </Link>
            <span>&bull;</span>
            <Link to="/login" className="text-indigo-600 font-semibold hover:underline">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

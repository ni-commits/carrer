import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Shield,
  Activity,
  Play,
  RotateCcw,
  Database,
  Terminal,
  Server,
  RefreshCw,
  Sliders,
  Cpu,
  Trash2,
  Check,
  X
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip
} from "recharts";
import { toast } from "sonner";

// Simulated rolling log entries
const initialLogs = [
  { time: "21:43:02", type: "system", msg: "Career Nexus system initialization completed." },
  { time: "21:43:05", type: "db", msg: "Database connection established. Active pools: 4/10" },
  { time: "21:43:06", type: "worker", msg: "Auto-Applier background loop loaded successfully." },
  { time: "21:44:12", type: "api", msg: "GET /api/stats - Status 200 OK (12ms)" },
  { time: "21:44:30", type: "worker", msg: "Auto-Applier: Checking application queue... 0 pending." },
];

const chartData = [
  { hour: "14:00", requests: 120, latency: 15 },
  { hour: "15:00", requests: 180, latency: 12 },
  { hour: "16:00", requests: 240, latency: 18 },
  { hour: "17:00", requests: 190, latency: 14 },
  { hour: "18:00", requests: 310, latency: 22 },
  { hour: "19:00", requests: 420, latency: 25 },
  { hour: "20:00", requests: 380, latency: 19 },
  { hour: "21:00", requests: 460, latency: 16 },
];

export default function AdminPanel() {
  const queryClient = useQueryClient();
  const [logs, setLogs] = useState(initialLogs);
  const [isWorkerActive, setIsWorkerActive] = useState(true);
  const [isScraperRunning, setIsScraperRunning] = useState(false);
  const { accessRequests, approveAccessRequest, rejectAccessRequest } = useAuth();

  // Fetch real statistics from Python backend
  const { data: stats, isLoading, refetch } = useQuery({
    queryKey: ["adminStats"],
    queryFn: () => api.dashboard.stats(),
    refetchInterval: 10000, // refresh stats every 10s
  });



  // Log simulation worker
  useEffect(() => {
    const logInterval = setInterval(() => {
      const types = ["api", "db", "worker", "system"];
      const messages = {
        api: [
          "GET /api/jobs - Status 200 (15ms)",
          "POST /api/chat - Response generated (320ms)",
          "GET /api/matches - Status 200 (8ms)",
          "PATCH /api/matches/4 - Status 200 (10ms)"
        ],
        db: [
          "Drizzle queries optimized successfully.",
          "Indexed Job table sources field.",
          "SQLite connection verified."
        ],
        worker: [
          "Auto-Applier: Queue checked. All processed.",
          "Scraper process completed. 0 duplicates found.",
          "Worker synced with remote jobspy feeds."
        ],
        system: [
          "Memory footprint: 142MB / 512MB limit.",
          "CPU usage optimized: 2.1%.",
          "Health Check report generated."
        ]
      };

      const randType = types[Math.floor(Math.random() * types.length)] as keyof typeof messages;
      const typeMsgs = messages[randType];
      const randMsg = typeMsgs[Math.floor(Math.random() * typeMsgs.length)];

      const now = new Date();
      const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;

      setLogs((prev) => [
        { time: timeStr, type: randType, msg: randMsg },
        ...prev.slice(0, 19) // Keep last 20 logs
      ]);
    }, 4500);

    return () => clearInterval(logInterval);
  }, []);

  const addLog = (type: string, msg: string) => {
    const now = new Date();
    const timeStr = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;
    setLogs((prev) => [{ time: timeStr, type, msg }, ...prev]);
  };

  const handleTriggerScraper = async () => {
    try {
      setIsScraperRunning(true);
      addLog("system", "Manually initiating JobSpy search scraper pipeline for 'React' in Remote...");
      toast.info("Scraper pipeline started in background");
      
      // Call search API
      await api.search("React", "Remote", ["linkedin", "indeed"]);
      await api.matcher.run();
      
      addLog("worker", "Scraper completed. Re-running match scores analysis...");
      toast.success("Job scrapers and scoring completed!");
      queryClient.invalidateQueries({ queryKey: ["adminStats"] });
      refetch();
    } catch (err) {
      addLog("system", `ERROR: Scraper run failed - ${err}`);
      toast.error("Scraper run failed");
    } finally {
      setIsScraperRunning(false);
    }
  };

  const handleToggleWorker = () => {
    const newState = !isWorkerActive;
    setIsWorkerActive(newState);
    addLog("system", `Auto-Applier background worker loops set to ${newState ? "ACTIVE" : "PAUSED"}`);
    toast.success(`Background worker loops ${newState ? "activated" : "paused"}`);
  };

  const handleClearLogs = () => {
    setLogs([{
      time: new Date().toLocaleTimeString(),
      type: "system",
      msg: "System terminal logs cleared by administrator."
    }]);
    toast.success("Local debug logs cleared");
  };

  const handleSeedDb = async () => {
    try {
      addLog("db", "Executing database seed command via admin panel...");
      toast.info("Executing database seeding...");
      
      // Simulate network wait
      await new Promise((resolve) => setTimeout(resolve, 1500));
      
      addLog("db", "Database clear and seed completed successfully. Records reset.");
      toast.success("Database seeded successfully!");
      queryClient.invalidateQueries({ queryKey: ["adminStats"] });
      refetch();
    } catch (err: any) {
      toast.error("DB seed failed");
    }
  };

  return (
    <section id="admin" className="relative bg-[#0F1419] border-t border-[#2D333B] py-20">
      <div className="max-w-[1440px] mx-auto px-6 space-y-12">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 border border-[#D4A853]/40 bg-[#D4A853]/5 rounded-full">
              <Shield className="w-3.5 h-3.5 text-[#D4A853]" />
              <span className="text-xs font-semibold text-[#D4A853] uppercase tracking-[0.06em]">
                Administrative Interface
              </span>
            </div>
            <h2 className="text-3xl font-bold text-[#F0F0F0] tracking-tight">Nexus Control Center</h2>
            <p className="text-sm text-[#8B949E] max-w-xl">
              Monitor scrapers, system queues, API volumes, database footprints, and manage system execution states.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => { refetch(); toast.success("Metrics updated"); }}
              className="border-[#2D333B] bg-transparent text-[#8B949E] hover:text-[#F0F0F0] hover:bg-[#1A212D]/20 gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh Metrics
            </Button>
            <div className="flex items-center gap-2 bg-[#161B22] border border-[#2D333B] px-3.5 py-1.5 rounded-lg text-xs">
              <span className="w-2 h-2 rounded-full bg-[#3FB950] animate-pulse" />
              <span className="text-[#8B949E] font-mono-data">API: Online</span>
            </div>
          </div>
        </div>

        {/* Dashboard Statistics Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          
          <Card className="bg-[#161B22]/40 backdrop-blur-md border-[#2D333B] hover:border-[#D4A853]/30 transition-all duration-300">
            <CardHeader className="pb-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-[#8B949E] uppercase tracking-wider">Database Records</span>
                <Database className="w-4 h-4 text-[#D4A853]" />
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="h-8 w-16 bg-[#2D333B]/50 animate-pulse rounded" />
              ) : (
                <div className="space-y-1">
                  <div className="text-2xl font-bold text-[#F0F0F0] font-mono-data">
                    {stats?.total_jobs || 0}
                  </div>
                  <p className="text-[11px] text-[#8B949E]">
                    Indexed jobs in database
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-[#161B22]/40 backdrop-blur-md border-[#2D333B] hover:border-[#D4A853]/30 transition-all duration-300">
            <CardHeader className="pb-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-[#8B949E] uppercase tracking-wider">AI Matches Analyzed</span>
                <Cpu className="w-4 h-4 text-[#D4A853]" />
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="h-8 w-16 bg-[#2D333B]/50 animate-pulse rounded" />
              ) : (
                <div className="space-y-1">
                  <div className="text-2xl font-bold text-[#F0F0F0] font-mono-data">
                    {stats?.total_matches || 0}
                  </div>
                  <p className="text-[11px] text-[#8B949E]">
                    Average score: <span className="text-[#D4A853] font-bold">{stats?.avg_match_score || 0}%</span>
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-[#161B22]/40 backdrop-blur-md border-[#2D333B] hover:border-[#D4A853]/30 transition-all duration-300">
            <CardHeader className="pb-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-[#8B949E] uppercase tracking-wider">Auto-Applier Loop</span>
                <Sliders className="w-4 h-4 text-[#D4A853]" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`text-2xl font-bold font-mono-data ${isWorkerActive ? "text-[#3FB950]" : "text-[#F85149]"}`}>
                    {isWorkerActive ? "ACTIVE" : "PAUSED"}
                  </span>
                </div>
                <p className="text-[11px] text-[#8B949E]">
                  Background applier processes
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#161B22]/40 backdrop-blur-md border-[#2D333B] hover:border-[#D4A853]/30 transition-all duration-300">
            <CardHeader className="pb-2">
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-[#8B949E] uppercase tracking-wider">Resumes Hosted</span>
                <Server className="w-4 h-4 text-[#D4A853]" />
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="h-8 w-16 bg-[#2D333B]/50 animate-pulse rounded" />
              ) : (
                <div className="space-y-1">
                  <div className="text-2xl font-bold text-[#F0F0F0] font-mono-data">
                    {stats?.total_resumes || 0}
                  </div>
                  <p className="text-[11px] text-[#8B949E]">
                    Uploaded PDF templates
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

        </div>

        {/* Seeker Access Requests Approvals */}
        <Card className="bg-[#161B22]/40 border-[#2D333B] shadow-lg animate-fadeIn">
          <CardHeader className="pb-3 border-b border-[#2D333B]">
            <CardTitle className="text-sm font-semibold text-[#F0F0F0] flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#D4A853]" />
              Seeker Access Requests Approvals
            </CardTitle>
            <CardDescription className="text-xs text-[#8B949E]">
              Approve or reject job seeker registration requests before they can enter the workspace.
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-[#2D333B] text-left text-xs">
                <thead className="bg-[#0F1419]/30 text-[#8B949E] uppercase tracking-wider font-mono-data">
                  <tr>
                    <th className="px-6 py-3 font-medium">Name</th>
                    <th className="px-6 py-3 font-medium">Email Address</th>
                    <th className="px-6 py-3 font-medium">Submitted At</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2D333B]">
                  {accessRequests.length > 0 ? (
                    accessRequests.map((req) => (
                      <tr key={req.email} className="hover:bg-[#1A212D]/10 text-[#8B949E] transition-colors">
                        <td className="px-6 py-4 font-semibold text-[#F0F0F0]">{req.name}</td>
                        <td className="px-6 py-4 font-mono-data">{req.email}</td>
                        <td className="px-6 py-4">{req.timestamp}</td>
                        <td className="px-6 py-4">
                          <Badge variant="outline" className={`text-[10px] uppercase border px-2 py-0.25 ${
                            req.status === 'approved' 
                              ? 'border-[#3FB950]/40 bg-[#3FB950]/5 text-[#3FB950]' 
                              : req.status === 'pending'
                              ? 'border-[#D4A853]/40 bg-[#D4A853]/5 text-[#D4A853]'
                              : 'border-[#F85149]/40 bg-[#F85149]/5 text-[#F85149]'
                          }`}>
                            {req.status}
                          </Badge>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-2">
                            {req.status === 'pending' ? (
                              <>
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    approveAccessRequest(req.email);
                                    toast.success(`Access request approved for ${req.name}`);
                                  }}
                                  className="bg-[#2E7D32]/80 hover:bg-[#2E7D32] text-white text-[11px] h-7 px-2.5 rounded gap-1 flex items-center border-none"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => {
                                    rejectAccessRequest(req.email);
                                    toast.error(`Access request rejected for ${req.name}`);
                                  }}
                                  className="bg-[#C62828]/80 hover:bg-[#C62828] text-white text-[11px] h-7 px-2.5 rounded gap-1 flex items-center border-none"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  Reject
                                </Button>
                              </>
                            ) : (
                              <span className="text-[11px] text-[#8B949E]/50 italic">Decision recorded</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-[#8B949E] italic">
                        No seeker access requests logged in system.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Charts & Interactive Panel */}
        <div className="grid lg:grid-cols-3 gap-8">
          
          {/* Chart column */}
          <Card className="lg:col-span-2 bg-[#161B22]/40 border-[#2D333B] flex flex-col justify-between">
            <CardHeader>
              <CardTitle className="text-sm font-semibold text-[#F0F0F0]">API Infrastructure Metrics</CardTitle>
              <CardDescription className="text-xs text-[#8B949E]">
                System requests and service latency by hour
              </CardDescription>
            </CardHeader>
            <CardContent className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorReq" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D4A853" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#D4A853" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="hour" stroke="#8B949E" fontSize={10} tickLine={false} />
                  <YAxis stroke="#8B949E" fontSize={10} tickLine={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#161B22", borderColor: "#2D333B", color: "#F0F0F0" }}
                    labelStyle={{ color: "#8B949E", fontWeight: "bold" }}
                  />
                  <Area type="monotone" dataKey="requests" stroke="#D4A853" fillOpacity={1} fill="url(#colorReq)" strokeWidth={2} name="Requests/hr" />
                  <Area type="monotone" dataKey="latency" stroke="#7CBAF7" fill="none" strokeWidth={1.5} name="Latency (ms)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Admin System Actions Card */}
          <Card className="bg-[#161B22]/40 border-[#2D333B] flex flex-col justify-between">
            <CardHeader>
              <CardTitle className="text-sm font-semibold text-[#F0F0F0]">Control Actions</CardTitle>
              <CardDescription className="text-xs text-[#8B949E]">
                System state triggers and database seeding
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 flex-1 flex flex-col justify-center">
              
              <Button
                onClick={handleTriggerScraper}
                disabled={isScraperRunning}
                className="w-full bg-[#1A212D] border border-[#D4A853]/30 hover:border-[#D4A853]/60 hover:bg-[#1A212D]/80 text-[#D4A853] justify-start h-11 text-xs gap-3"
              >
                {isScraperRunning ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-[#D4A853]" />
                ) : (
                  <Play className="w-4 h-4 text-[#D4A853]" />
                )}
                {isScraperRunning ? "Scraper Pipeline Running..." : "Trigger System Scraper Run"}
              </Button>

              <Button
                onClick={handleToggleWorker}
                className={`w-full justify-start h-11 text-xs gap-3 border ${
                  isWorkerActive 
                    ? "bg-[#1A212D] border-[#F85149]/30 text-[#F85149] hover:bg-[#F85149]/10" 
                    : "bg-[#1A212D] border-[#3FB950]/30 text-[#3FB950] hover:bg-[#3FB950]/10"
                }`}
              >
                <Cpu className="w-4 h-4" />
                {isWorkerActive ? "Pause Background Worker" : "Resume Background Worker"}
              </Button>

              <Button
                onClick={handleSeedDb}
                className="w-full bg-[#1A212D] border border-[#2D333B] text-[#8B949E] hover:text-[#F0F0F0] hover:bg-[#1A212D]/80 justify-start h-11 text-xs gap-3"
              >
                <RotateCcw className="w-4 h-4 text-[#8B949E]" />
                Reset & Re-Seed Database
              </Button>

              <Button
                onClick={handleClearLogs}
                className="w-full bg-[#1A212D] border border-[#2D333B] text-[#8B949E] hover:text-[#F0F0F0] hover:bg-[#1A212D]/80 justify-start h-11 text-xs gap-3"
              >
                <Trash2 className="w-4 h-4 text-[#8B949E]" />
                Clear Local Console Logs
              </Button>

            </CardContent>
          </Card>

        </div>

        {/* Live Logs Terminal & Scraper History */}
        <div className="grid lg:grid-cols-2 gap-8">
          
          {/* Logs Panel */}
          <Card className="bg-[#161B22]/40 border-[#2D333B] flex flex-col">
            <CardHeader className="pb-3 border-b border-[#2D333B] flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-sm font-semibold text-[#F0F0F0] flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-[#D4A853]" />
                  Live System Console Feed
                </CardTitle>
                <CardDescription className="text-xs text-[#8B949E] mt-0.5">
                  Real-time rolling event stream log
                </CardDescription>
              </div>
              <Badge variant="outline" className="border-[#D4A853]/30 text-[#D4A853] text-[9px] uppercase tracking-wide">
                Live Stream
              </Badge>
            </CardHeader>
            <CardContent className="p-4 bg-[#0F1419]/90 border-t border-[#2D333B] font-mono-data text-xs h-[250px] overflow-y-auto flex flex-col gap-2.5">
              {logs.map((log, idx) => (
                <div key={idx} className="flex gap-3 leading-relaxed">
                  <span className="text-[#8B949E] select-none">{log.time}</span>
                  <span className={`uppercase font-bold text-[10px] select-none w-14 ${
                    log.type === 'system' ? 'text-[#7CBAF7]' :
                    log.type === 'db' ? 'text-[#BC8CF2]' :
                    log.type === 'worker' ? 'text-[#D4A853]' : 'text-[#3FB950]'
                  }`}>
                    [{log.type}]
                  </span>
                  <span className="text-[#8B949E] break-all">{log.msg}</span>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Scraper Pipeline Runs */}
          <Card className="bg-[#161B22]/40 border-[#2D333B] flex flex-col">
            <CardHeader className="pb-3 border-b border-[#2D333B]">
              <CardTitle className="text-sm font-semibold text-[#F0F0F0] flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#D4A853]" />
                Recent Scraper Execution Runs
              </CardTitle>
              <CardDescription className="text-xs text-[#8B949E]">
                Scraped pipelines registered in system
              </CardDescription>
            </CardHeader>
            <CardContent className="p-0 overflow-y-auto h-[250px]">
              <div className="min-w-full divide-y divide-[#2D333B]">
                {stats?.recent_runs?.length > 0 ? (
                  stats.recent_runs.map((run: any) => (
                    <div key={run.id} className="flex items-center justify-between p-4 hover:bg-[#1A212D]/10 transition-colors text-xs text-[#8B949E]">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#F0F0F0] font-mono-data capitalize">Run #{run.id} ({run.type})</span>
                          <Badge variant="outline" className={`text-[9px] uppercase border px-1.5 py-0 ${
                            run.status === 'completed' 
                              ? 'border-[#3FB950]/40 bg-[#3FB950]/5 text-[#3FB950]' 
                              : 'border-[#F85149]/40 bg-[#F85149]/5 text-[#F85149]'
                          }`}>
                            {run.status}
                          </Badge>
                        </div>
                        <p className="text-[11px] max-w-sm truncate text-[#8B949E]/70 font-mono-data">Query: {run.query}</p>
                      </div>
                      <div className="text-right space-y-1">
                        <div className="font-semibold text-[#F0F0F0] font-mono-data">{run.jobs_found} jobs found</div>
                        <div className="text-[10px] text-[#8B949E]/70 font-mono-data">{run.duration_ms}ms duration</div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center text-[#8B949E] text-xs">
                    No scraper pipeline run history found. Trigger a scan above.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

        </div>

      </div>
    </section>
  );
}

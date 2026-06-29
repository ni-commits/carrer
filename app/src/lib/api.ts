const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

function qs(params: Record<string, any>) {
  return new URLSearchParams(
    Object.entries(params).filter(([_, v]) => v !== undefined && v !== null).map(([k, v]) => [k, String(v)])
  ).toString();
}

export const api = {
  jobs: {
    list: (params: any = {}) => fetch(`${API_BASE}/jobs?${qs(params)}`).then(r => r.json()),
    getById: (id: number) => fetch(`${API_BASE}/jobs/${id}`).then(r => r.json()),
    sources: () => fetch(`${API_BASE}/jobs/sources/breakdown`).then(r => r.json()),
    stats: () => fetch(`${API_BASE}/jobs/stats/summary`).then(r => r.json()),
    tags: () => fetch(`${API_BASE}/jobs/tags/all`).then(r => r.json()),
  },
  search: (query: string, location: string = "", sites: string[] = ["indeed", "linkedin", "glassdoor"], job_type?: string) => 
    fetch(`${API_BASE}/search`, { 
      method: "POST", 
      headers: { "Content-Type": "application/json" }, 
      body: JSON.stringify({ query, location, sites, job_type }) 
    }).then(r => r.json()),
  matcher: {
    run: (resume_id: number = 1) => fetch(`${API_BASE}/match`, { 
      method: "POST",
      headers: { "Content-Type": "application/json" }, 
      body: JSON.stringify({ resume_id }) 
    }).then(r => r.json()),
    list: (params: any = {}) => fetch(`${API_BASE}/matches?${qs(params)}`).then(r => r.json()),
    updateStatus: (id: number, status: string) => fetch(`${API_BASE}/matches/${id}`, { 
      method: "PATCH",
      headers: { "Content-Type": "application/json" }, 
      body: JSON.stringify({ status }) 
    }).then(r => r.json()),
    distribution: () => fetch(`${API_BASE}/matches/distribution`).then(r => r.json()),
    top: (limit: number = 5) => fetch(`${API_BASE}/matches/top?limit=${limit}`).then(r => r.json()),
    skillsGap: () => fetch(`${API_BASE}/matches/skills-gap`).then(r => r.json()),
  },
  resume: {
    upload: (file: File) => {
      const fd = new FormData();
      fd.append("file", file);
      return fetch(`${API_BASE}/resume/upload`, { method: "POST", body: fd }).then(r => r.json());
    },
    list: () => fetch(`${API_BASE}/resume/list`).then(r => r.json()),
  },
  chat: {
    send: (message: string, job_id?: number) => fetch(`${API_BASE}/chat`, { 
      method: "POST",
      headers: { "Content-Type": "application/json" }, 
      body: JSON.stringify({ message, job_id }) 
    }).then(r => r.json()),
    history: () => fetch(`${API_BASE}/chat/history`).then(r => r.json()),
    clear: () => fetch(`${API_BASE}/chat/clear`, { method: "DELETE" }).then(r => r.json()),
  },
  dashboard: {
    stats: () => fetch(`${API_BASE}/stats`).then(r => r.json()),
  },
  pipeline: {
    history: (limit: number = 10) => fetch(`${API_BASE}/pipeline/history?limit=${limit}`).then(r => r.json()),
  },
  applications: {
    list: (status?: string) => fetch(`${API_BASE}/applications${status ? `?status=${status}` : ''}`).then(r => r.json()),
    stats: () => fetch(`${API_BASE}/applications/stats`).then(r => r.json()),
    prepare: (job_ids: number[], resume_id: number = 1) => fetch(`${API_BASE}/apply/prepare`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ job_ids, resume_id })
    }).then(r => r.json()),
    create: (job_id: number, resume_id: number = 1, cover_letter?: string) => fetch(`${API_BASE}/applications`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ job_id, resume_id, cover_letter })
    }).then(r => r.json()),
    emailJob: (job_id: number, resume_id: number = 1, cover_letter?: string, user_email?: string) => fetch(`${API_BASE}/apply/email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ job_id, resume_id, cover_letter, user_email })
    }).then(r => {
      if (!r.ok) return r.json().then(e => { throw new Error(e.detail || 'Email failed'); });
      return r.json();
    }),
  }
};

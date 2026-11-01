import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';
import {
  Code2,
  Copy,
  Check,
  Globe,
  Smartphone,
  Terminal,
  ShieldAlert,
} from 'lucide-react';

export function ApiIntegrationPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [selectedKey, setSelectedKey] = useState('pk_live_supporthub_primary_9021');
  const [activeSnippet, setActiveSnippet] = useState<'react' | 'html' | 'kotlin' | 'curl'>('react');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.get('/projects/admin').then((res) => {
      if (res.data.success && res.data.projects.length > 0) {
        setProjects(res.data.projects);
        setSelectedKey(res.data.projects[0].publicKey);
      }
    });
  }, []);

  const snippets = {
    react: `// React / Next.js Ticket Submission Hook
import React, { useState } from 'react';

export function useSupportTicket() {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submitTicket = async ({ name, email, subject, message }) => {
    setIsSubmitting(true);
    try {
      const response = await fetch("https://support.subhanh.com/api/v1/tickets", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Project-Key": "${selectedKey}"
        },
        body: JSON.stringify({
          name,
          email,
          subject,
          description: message,
          category: "General Support"
        })
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message);
      
      // Returns reference e.g. TKT-20261031-0001
      return result.reference;
    } finally {
      setIsSubmitting(false);
    }
  };

  return { submitTicket, isSubmitting };
}`,

    html: `<!-- Plain HTML & JavaScript Widget -->
<form id="support-hub-form">
  <input type="text" id="name" placeholder="Your Name" required />
  <input type="email" id="email" placeholder="Your Email" required />
  <input type="text" id="subject" placeholder="Subject" required />
  <textarea id="message" placeholder="How can we help?" required></textarea>
  <button type="submit" id="btn-submit">Submit Inquiry</button>
</form>

<script>
document.getElementById('support-hub-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = document.getElementById('btn-submit');
  btn.disabled = true;
  btn.innerText = "Submitting...";

  try {
    const res = await fetch("https://support.subhanh.com/api/v1/tickets", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Project-Key": "${selectedKey}"
      },
      body: JSON.stringify({
        name: document.getElementById('name').value,
        email: document.getElementById('email').value,
        subject: document.getElementById('subject').value,
        description: document.getElementById('message').value
      })
    });

    const data = await res.json();
    alert("Ticket created! Reference: " + data.reference);
  } catch (err) {
    alert("Error: " + err.message);
  } finally {
    btn.disabled = false;
    btn.innerText = "Submit Inquiry";
  }
});
</script>`,

    kotlin: `// Android Kotlin Ticket Submission using OkHttp / Retrofit
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject

fun submitSupportTicket(name: String, email: String, subject: String, message: String) {
    val client = OkHttpClient()
    val mediaType = "application/json; charset=utf-8".toMediaType()

    val payload = JSONObject().apply {
        put("name", name)
        put("email", email)
        put("subject", subject)
        put("description", message)
    }

    val request = Request.Builder()
        .url("https://support.subhanh.com/api/v1/tickets")
        .addHeader("Content-Type", "application/json")
        .addHeader("X-Project-Key", "${selectedKey}")
        .post(payload.toString().toRequestBody(mediaType))
        .build()

    client.newCall(request).execute().use { response ->
        if (response.isSuccessful) {
            val responseBody = response.body?.string()
            val json = JSONObject(responseBody ?: "{}")
            val reference = json.getString("reference")
            println("Ticket Created: $reference")
        }
    }
}`,

    curl: `curl -X POST "https://support.subhanh.com/api/v1/tickets" \\
  -H "Content-Type: application/json" \\
  -H "X-Project-Key: ${selectedKey}" \\
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "subject": "Need Help",
    "description": "I have an inquiry regarding your services."
  }'`,
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(snippets[activeSnippet]);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">API &amp; External Integrations</h1>
        <p className="text-xs text-slate-500 mt-1">
          Connect your external websites, React web apps, and native Android applications directly to SupportHub.
        </p>
      </div>

      {/* Project Key Selector */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-slate-700 block mb-1">Active Integration Project</span>
          <select
            value={selectedKey}
            onChange={(e) => setSelectedKey(e.target.value)}
            className="w-full sm:w-auto bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 focus:ring-1 focus:ring-emerald-500"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.publicKey}>
                {p.name} ({p.domain || 'All Domains'})
              </option>
            ))}
          </select>
        </div>

        <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center gap-3">
          <div className="min-w-0">
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Selected Publishable Key</span>
            <span className="font-mono text-xs font-bold text-slate-800 break-all">{selectedKey}</span>
          </div>
        </div>
      </div>

      {/* Code Snippets Box */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-md">
        {/* Tabs */}
        <div className="bg-slate-950 px-4 sm:px-6 py-3 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap pb-1 sm:pb-0 no-scrollbar">
            {[
              { id: 'react', label: 'React / Next.js', icon: Globe },
              { id: 'html', label: 'HTML & Vanilla JS', icon: Code2 },
              { id: 'kotlin', label: 'Android Kotlin', icon: Smartphone },
              { id: 'curl', label: 'cURL / REST', icon: Terminal },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveSnippet(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shrink-0 cursor-pointer ${
                    activeSnippet === tab.id
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <button
            onClick={handleCopy}
            className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 px-3 py-1.5 rounded-lg hover:bg-slate-700 transition-colors shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Snippet'}</span>
          </button>
        </div>

        {/* Code Content */}
        <div className="p-6 overflow-x-auto">
          <pre className="font-mono text-xs text-emerald-400 leading-relaxed">
            {snippets[activeSnippet]}
          </pre>
        </div>
      </div>
    </div>
  );
}


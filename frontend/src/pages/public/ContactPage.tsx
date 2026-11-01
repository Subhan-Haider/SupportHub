import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { formatBytes } from '../../lib/utils';
import {
  Send,
  Upload,
  X,
  FileText,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ShieldCheck,
  Search,
} from 'lucide-react';

const formSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Please enter a valid email address').trim(),
  subject: z.string().min(3, 'Subject must be at least 3 characters').max(200),
  description: z.string().min(10, 'Message must be at least 10 characters').max(10000),
  category: z.string().optional(),
  priority: z.string().optional(),
  projectKey: z.string().optional(),
  hp_company_field: z.string().optional(), // Honeypot field for spam bots
});

type FormValues = z.infer<typeof formSchema>;

interface PublicProject {
  id: string;
  name: string;
  slug: string;
  description?: string;
  domain?: string;
  brandingColor: string;
  categories: string;
  publicKey: string;
  isDefault: boolean;
}

export function ContactPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<PublicProject[]>([]);
  const [selectedProjectKey, setSelectedProjectKey] = useState<string>('');
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      category: 'General Support',
    },
  });

  // Fetch available projects
  useEffect(() => {
    async function loadProjects() {
      try {
        const res = await api.get('/projects/public');
        if (res.data.success && res.data.projects.length > 0) {
          const list: PublicProject[] = res.data.projects;
          setProjects(list);
          const defaultProj = list.find((p) => p.isDefault) || list[0];
          setSelectedProjectKey(defaultProj.publicKey);
          setValue('projectKey', defaultProj.publicKey);

          const cats = defaultProj.categories.split(',').map((c) => c.trim());
          setAvailableCategories(cats);
        }
      } catch (e) {
        console.error('Failed to load projects', e);
      }
    }
    loadProjects();
  }, [setValue]);

  // Handle project change
  const handleProjectSelect = (key: string) => {
    setSelectedProjectKey(key);
    setValue('projectKey', key);
    const p = projects.find((proj) => proj.publicKey === key);
    if (p) {
      const cats = p.categories.split(',').map((c) => c.trim());
      setAvailableCategories(cats);
      setValue('category', cats[0]);
    }
  };

  // File upload handling
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    if (!e.target.files) return;

    const newFiles = Array.from(e.target.files);
    const maxFiles = 5;
    const maxSize = 15 * 1024 * 1024; // 15MB

    if (files.length + newFiles.length > maxFiles) {
      setFileError(`You can upload a maximum of ${maxFiles} attachments.`);
      return;
    }

    const invalidSize = newFiles.find((f) => f.size > maxSize);
    if (invalidSize) {
      setFileError(`File "${invalidSize.name}" exceeds the maximum limit of 15MB.`);
      return;
    }

    setFiles((prev) => [...prev, ...newFiles]);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (values: FormValues) => {
    try {
      setIsSubmitting(true);
      setServerError(null);

      const formData = new FormData();
      formData.append('name', values.name);
      formData.append('email', values.email);
      formData.append('subject', values.subject);
      formData.append('description', values.description);
      if (values.category) formData.append('category', values.category);
      if (values.projectKey) formData.append('projectKey', values.projectKey);
      if (values.hp_company_field) formData.append('hp_company_field', values.hp_company_field);

      files.forEach((file) => {
        formData.append('attachments', file);
      });

      const res = await api.post('/tickets', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.success) {
        navigate('/success', {
          state: {
            reference: res.data.reference,
            email: values.email,
            subject: values.subject,
          },
        });
      }
    } catch (err: any) {
      const msg = err.response?.data?.error?.message || err.message || 'Submission failed. Please check your connection.';
      setServerError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* Top Header */}
      <header className="bg-white border-b border-slate-200/80 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-base shadow-xs">
              S
            </div>
            <div>
              <span className="font-bold text-slate-900 tracking-tight text-base">SupportHub</span>
              <span className="hidden sm:inline-block ml-2 text-xs text-slate-400 font-medium">helpdesk</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/ticket/lookup"
              className="text-xs font-semibold text-slate-600 hover:text-emerald-600 transition-colors px-3 py-1.5 rounded-md hover:bg-slate-100 flex items-center gap-1.5"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Track Ticket</span>
            </Link>
            <Link
              to="/knowledge"
              className="text-xs font-semibold text-slate-600 hover:text-emerald-600 transition-colors px-3 py-1.5 rounded-md hover:bg-slate-100 flex items-center gap-1.5"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Knowledge Base</span>
            </Link>
            <Link
              to="/admin"
              className="text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors ml-2 pl-3 border-l border-slate-200"
            >
              Admin
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Form */}
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-12 sm:py-16">
        <div className="text-center mb-10">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Get in Touch
          </h1>
          <p className="mt-3 text-base text-slate-600 max-w-lg mx-auto leading-relaxed">
            Have a question or need help? Send us a message and our team will get back to you as soon as possible.
          </p>
        </div>

        {/* Form Card */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm p-6 sm:p-10">
          {serverError && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-red-900">Submission Error</h4>
                <p className="text-xs text-red-700 mt-0.5">{serverError}</p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Honeypot field (hidden from legitimate visitors) */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="hp_company_field">Do not fill this</label>
              <input
                id="hp_company_field"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                {...register('hp_company_field')}
              />
            </div>

            {/* Project Selector if more than 1 project available */}
            {projects.length > 1 && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select Service / Product <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {projects.map((p) => {
                    const isSelected = selectedProjectKey === p.publicKey;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleProjectSelect(p.publicKey)}
                        className={`p-3 text-left rounded-xl border text-sm font-medium transition-all ${
                          isSelected
                            ? 'border-emerald-600 bg-emerald-50/50 text-emerald-950 ring-1 ring-emerald-600'
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: p.brandingColor }}
                          />
                          <span className="font-semibold text-xs truncate">{p.name}</span>
                        </div>
                        {p.description && (
                          <p className="text-[11px] text-slate-500 mt-1 line-clamp-1">
                            {p.description}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Name and Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Full Name"
                placeholder="e.g. Alex Rivera"
                required
                error={errors.name?.message}
                {...register('name')}
              />

              <Input
                label="Email Address"
                type="email"
                placeholder="alex@example.com"
                required
                error={errors.email?.message}
                {...register('email')}
              />
            </div>

            {/* Category and Priority */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Category
                </label>
                <select
                  className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
                  {...register('category')}
                >
                  {availableCategories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Priority
                </label>
                <select
                  className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-colors"
                  {...register('priority')}
                >
                  <option value="low">Low &mdash; Minor question</option>
                  <option value="normal">Normal &mdash; General inquiry</option>
                  <option value="high">High &mdash; Important issue</option>
                  <option value="urgent">Urgent &mdash; Critical blocker</option>
                </select>
              </div>
            </div>

            {/* Subject */}
            <Input
              label="Subject"
              placeholder="Brief summary of your question or issue"
              required
              error={errors.subject?.message}
              {...register('subject')}
            />

            {/* Description / Message */}
            <Textarea
              label="Description / Message"
              rows={6}
              placeholder="Please describe your issue or inquiry in detail. Include any error codes, device details, or steps to reproduce if applicable..."
              required
              error={errors.description?.message}
              {...register('description')}
            />

            {/* File Attachments */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Attachments <span className="text-slate-400 font-normal">(Optional &bull; PNG, JPG, WEBP, PDF, TXT, DOCX, ZIP up to 15MB)</span>
              </label>

              <div className="border-2 border-dashed border-slate-200 rounded-xl p-4 sm:p-6 text-center hover:border-emerald-500/50 transition-colors bg-slate-50/50">
                <input
                  type="file"
                  id="file-upload"
                  multiple
                  onChange={handleFileChange}
                  accept=".png,.jpg,.jpeg,.webp,.pdf,.txt,.docx,.doc,.zip"
                  className="hidden"
                />
                <label
                  htmlFor="file-upload"
                  className="cursor-pointer inline-flex flex-col items-center justify-center"
                >
                  <Upload className="w-8 h-8 text-slate-400 mb-2" />
                  <span className="text-xs font-semibold text-emerald-600 hover:text-emerald-700">
                    Click to browse files
                  </span>
                  <span className="text-[11px] text-slate-400 mt-1">or drag & drop here (up to 5 files)</span>
                </label>
              </div>

              {fileError && <p className="mt-1.5 text-xs text-red-500">{fileError}</p>}

              {files.length > 0 && (
                <div className="mt-3 space-y-2">
                  {files.map((file, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-2.5 bg-slate-100 rounded-lg text-xs border border-slate-200"
                    >
                      <div className="flex items-center gap-2 truncate">
                        <FileText className="w-4 h-4 text-slate-500 shrink-0" />
                        <span className="font-medium text-slate-800 truncate">{file.name}</span>
                        <span className="text-slate-400 text-[10px]">({formatBytes(file.size)})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="text-slate-400 hover:text-red-500 p-1"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <Button
                type="submit"
                size="lg"
                className="w-full text-base font-semibold py-3.5"
                isLoading={isSubmitting}
              >
                <Send className="w-4 h-4 mr-2" />
                Send Message
              </Button>
            </div>

            <div className="flex items-center justify-center gap-2 text-slate-400 text-xs text-center pt-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>No account needed. You will receive an immediate confirmation email.</span>
            </div>
          </form>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>&copy; {new Date().getFullYear()} SupportHub. All rights reserved.</p>
          <div className="flex items-center gap-4 text-slate-600">
            <Link to="/privacy" className="hover:text-emerald-600 transition-colors">Privacy Policy</Link>
            <Link to="/terms" className="hover:text-emerald-600 transition-colors">Terms of Service</Link>
            <Link to="/ticket/lookup" className="hover:text-emerald-600 transition-colors">Track Existing Ticket</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

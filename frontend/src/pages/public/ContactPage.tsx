import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';
import { PublicFooter } from '../../components/public/PublicFooter';
import { formatBytes } from '../../lib/utils';
import { saveCustomerTicketSession } from '../../lib/customerSession';
import {
  Send,
  UploadCloud,
  X,
  FileText,
  FileArchive,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  Search,
  Lock,
  Mail,
  Copy,
  Check,
} from 'lucide-react';

const ALLOWED_EXTENSIONS = ['png', 'jpg', 'jpeg', 'webp', 'pdf', 'txt', 'docx', 'zip'];
const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB
const MAX_FILES = 5;

const formSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name (at least 2 characters)'),
  email: z.string().trim().email('Please enter a valid email address'),
  subject: z.string().trim().min(3, 'Please enter a subject for your message (at least 3 characters)'),
  message: z.string().trim().min(10, 'Please describe your inquiry (at least 10 characters)'),
  projectKey: z.string().optional(),
  category: z.string().optional(),
  hp_company_field: z.string().optional(), // Honeypot field for bot protection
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [projects, setProjects] = useState<PublicProject[]>([]);
  const [selectedProject, setSelectedProject] = useState<PublicProject | null>(null);
  const [availableCategories, setAvailableCategories] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [emailCopied, setEmailCopied] = useState(false);

  const copySupportEmail = async () => {
    try {
      await navigator.clipboard.writeText('hello@subhanh.com');
      setEmailCopied(true);
      window.setTimeout(() => setEmailCopied(false), 1800);
    } catch {
      setEmailCopied(false);
    }
  };

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      email: '',
      subject: '',
      message: '',
      category: 'General Support',
    },
  });

  // Load public projects
  useEffect(() => {
    async function loadProjects() {
      try {
        const res = await api.get('/projects/public');
        if (res.data.success && res.data.projects.length > 0) {
          const projectsFromApi: PublicProject[] = res.data.projects;
          const allOthersProject = projectsFromApi.find(
            (project) => project.name.trim().toLowerCase() === 'all others',
          );
          const list = allOthersProject
            ? [allOthersProject, ...projectsFromApi.filter((project) => project.id !== allOthersProject.id)]
            : projectsFromApi;
          setProjects(list);
          const defaultProj = list[0];
          setSelectedProject(defaultProj);
          setValue('projectKey', defaultProj.publicKey);

          const cats = defaultProj.categories.split(',').map((c) => c.trim()).filter(Boolean);
          setAvailableCategories(cats);
          if (cats.length > 0) {
            setValue('category', cats[0]);
          }
        }
      } catch (e) {
        console.error('Failed to load projects', e);
      }
    }
    loadProjects();
  }, [setValue]);

  const handleProjectSelect = (proj: PublicProject) => {
    setSelectedProject(proj);
    setValue('projectKey', proj.publicKey);
    const cats = proj.categories.split(',').map((c) => c.trim()).filter(Boolean);
    setAvailableCategories(cats);
    if (cats.length > 0) {
      setValue('category', cats[0]);
    }
  };

  // Validate incoming files
  const validateAndAddFiles = (incomingFiles: File[]) => {
    setFileError(null);

    if (files.length + incomingFiles.length > MAX_FILES) {
      setFileError(`You can upload a maximum of ${MAX_FILES} attachments.`);
      return;
    }

    for (const f of incomingFiles) {
      const ext = f.name.split('.').pop()?.toLowerCase();
      if (!ext || !ALLOWED_EXTENSIONS.includes(ext)) {
        setFileError(`File type ".${ext || 'unknown'}" is not supported. Allowed: ${ALLOWED_EXTENSIONS.join(', ')}`);
        return;
      }
      if (f.size > MAX_FILE_SIZE) {
        setFileError(`"${f.name}" exceeds the maximum allowed file size of 15MB.`);
        return;
      }
    }

    setFiles((prev) => [...prev, ...incomingFiles]);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;
    validateAndAddFiles(Array.from(e.target.files));
    e.target.value = ''; // Reset input to allow re-uploading same file if deleted
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateAndAddFiles(Array.from(e.dataTransfer.files));
    }
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    setFileError(null);
  };

  const getFileIcon = (fileName: string) => {
    const ext = fileName.split('.').pop()?.toLowerCase();
    if (['png', 'jpg', 'jpeg', 'webp'].includes(ext || '')) {
      return <ImageIcon className="w-4 h-4 text-emerald-600 shrink-0" />;
    }
    if (ext === 'zip') {
      return <FileArchive className="w-4 h-4 text-amber-600 shrink-0" />;
    }
    return <FileText className="w-4 h-4 text-slate-500 shrink-0" />;
  };

  const onSubmit = async (values: FormValues) => {
    try {
      setIsSubmitting(true);
      setServerError(null);

      const formData = new FormData();
      formData.append('name', values.name.trim());
      formData.append('email', values.email.trim());
      formData.append('subject', values.subject.trim());
      formData.append('message', values.message.trim());
      formData.append('description', values.message.trim()); // Compatibility with both backend parameter names

      if (values.projectKey) {
        formData.append('projectKey', values.projectKey);
      } else if (selectedProject) {
        formData.append('projectKey', selectedProject.publicKey);
      }

      if (values.category) {
        formData.append('category', values.category);
      }

      if (values.hp_company_field) {
        formData.append('hp_company_field', values.hp_company_field);
      }

      files.forEach((file) => {
        formData.append('attachments', file);
      });

      const activeKey = values.projectKey || selectedProject?.publicKey || 'pk_live_supporthub_primary_9021';

      const res = await api.post('/tickets', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          'X-Project-Key': activeKey,
        },
      });

      if (res.data.success) {
        if (res.data.customerToken && res.data.reference) {
          saveCustomerTicketSession(
            res.data.reference,
            res.data.customerToken,
            values.email.trim(),
            values.subject.trim()
          );
        }

        navigate('/success', {
          state: {
            reference: res.data.reference,
            email: values.email.trim(),
            subject: values.subject.trim(),
          },
        });
      }
    } catch (err: any) {
      const msg =
        err.response?.data?.error?.message ||
        err.response?.data?.message ||
        err.message ||
        'Unable to send your message. Please check your network connection and try again.';
      setServerError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f7f8f7] text-slate-900 flex flex-col justify-between selection:bg-emerald-100 selection:text-emerald-900 font-sans">
      {/* Top Header */}
      <header className="bg-[#f7f8f7] border-b border-slate-200/70 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <img
              src="/logo.png"
              alt="SupportHub Logo"
              className="w-8 h-8 rounded-xl object-contain shadow-xs shadow-emerald-600/20"
            />
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 tracking-tight text-base group-hover:text-emerald-700 transition-colors">
                SupportHub
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/ticket/lookup"
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-emerald-700 transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-slate-500" />
              <span>Track Ticket</span>
            </Link>

            <Link
              to="/admin"
              className="text-xs font-medium text-slate-400 hover:text-slate-700 transition-colors pl-3 border-l border-slate-200"
            >
              Staff Portal
            </Link>
          </div>
        </div>
      </header>

      {/* Main Two-Column Layout */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-20 items-start">
          
          {/* Intro */}
          <div className="lg:col-span-5 flex flex-col justify-start pt-2 lg:pt-12">
            <div className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700 mb-5">
              Support
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-[56px] font-semibold text-slate-950 tracking-[-0.045em] leading-[1.05]">
              How can we help?
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-8 max-w-md">
              Tell us what you need. A real person from our team will get back to you by email.
            </p>
            <div className="mt-10 flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm shadow-slate-200/30">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Mail className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900">Prefer email?</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <a
                    href="mailto:hello@subhanh.com"
                    className="text-sm font-medium text-emerald-700 underline decoration-emerald-200 underline-offset-4 transition-colors hover:text-emerald-800 hover:decoration-emerald-500"
                  >
                    hello@subhanh.com
                  </a>
                  <button
                    type="button"
                    onClick={copySupportEmail}
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-slate-500 transition-colors hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
                    aria-label={emailCopied ? 'Email address copied' : 'Copy email address'}
                    title={emailCopied ? 'Copied' : 'Copy email address'}
                  >
                    {emailCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {emailCopied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="mt-1.5 text-xs leading-5 text-slate-500">
                  Reach our support team directly.
                </p>
              </div>
            </div>
            <div className="mt-7 flex items-start gap-3 border-l-2 border-emerald-500 pl-4">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div>
                <p className="text-sm font-semibold text-slate-900">What happens next</p>
                <p className="mt-1 text-sm leading-6 text-slate-600">
                  We’ll review your message and reply by email.
                </p>
              </div>
            </div>
          </div>
          {/* Contact form */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_24px_70px_-40px_rgba(15,23,42,0.28)] p-6 sm:p-9 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-600" />

              {/* Form Heading & Supporting Text */}
              <div className="mb-8">
                <h2 className="text-2xl font-semibold text-slate-950 tracking-tight">
                  Send a message
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  We usually reply by email. Fields marked * are required.
                </p>
              </div>

              {/* Server-side Error Alert */}
              {serverError && (
                <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-red-900 animate-in fade-in">
                  <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <span className="font-semibold block text-red-950">Message Could Not Be Sent</span>
                    <p className="text-red-700 mt-0.5">{serverError}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                {/* Honeypot field (hidden from legitimate visitors) */}
                <div className="hidden" aria-hidden="true">
                  <label htmlFor="hp_company_field">Leave this empty</label>
                  <input
                    id="hp_company_field"
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    {...register('hp_company_field')}
                  />
                </div>

                {/* Optional Multi-Project / Service Selector if multiple projects configured */}
                {projects.length > 1 && (
                  <div>
                    <label className="mb-2.5 block text-sm font-semibold text-slate-900">
                      What do you need help with?
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5" role="group" aria-label="Choose a service">
                      {projects.map((proj) => {
                        const isSelected = selectedProject?.id === proj.id;
                        return (
                          <button
                            key={proj.id}
                            type="button"
                            onClick={() => handleProjectSelect(proj)}
                            aria-pressed={isSelected}
                            className={`flex min-h-12 items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 ${
                              isSelected
                                ? 'border-emerald-600 bg-emerald-50/70 shadow-sm text-emerald-950'
                                : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                                isSelected ? 'border-emerald-600 bg-emerald-600' : 'border-slate-300 bg-white'
                              }`}
                              aria-hidden="true"
                            >
                              {isSelected && <Check className="h-2.5 w-2.5 text-white" strokeWidth={3} />}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold">{proj.name}</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Name and email */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label htmlFor="name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="name"
                      type="text"
                      placeholder="Enter your full name"
                      disabled={isSubmitting}
                      className={`flex h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors ${
                        errors.name ? 'border-red-400 focus:ring-red-500' : 'border-slate-300'
                      }`}
                      {...register('name')}
                    />
                    {errors.name && (
                      <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {errors.name.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Email Address <span className="text-red-500">*</span>
                    </label>
                    <input
                      id="email"
                      type="email"
                      placeholder="you@example.com"
                      disabled={isSubmitting}
                      className={`flex h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors ${
                        errors.email ? 'border-red-400 focus:ring-red-500' : 'border-slate-300'
                      }`}
                      {...register('email')}
                    />
                    {errors.email && (
                      <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {errors.email.message}
                      </p>
                    )}
                  </div>
                </div>

                {/* 3. Subject – Required text input */}
                <div>
                  <label htmlFor="subject" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Subject <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="subject"
                    type="text"
                    placeholder="What can we help you with?"
                    disabled={isSubmitting}
                    className={`flex h-11 w-full rounded-lg border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors ${
                      errors.subject ? 'border-red-400 focus:ring-red-500' : 'border-slate-300'
                    }`}
                    {...register('subject')}
                  />
                  {errors.subject && (
                    <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {errors.subject.message}
                    </p>
                  )}
                </div>

                {/* 4. Message – Required multiline textarea */}
                <div>
                  <label htmlFor="message" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Message <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    id="message"
                    rows={5}
                    placeholder="Describe your question or issue..."
                    disabled={isSubmitting}
                    className={`flex min-h-[120px] w-full rounded-lg border bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors resize-y leading-relaxed ${
                      errors.message ? 'border-red-400 focus:ring-red-500' : 'border-slate-300'
                    }`}
                    {...register('message')}
                  />
                  {errors.message && (
                    <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {errors.message.message}
                    </p>
                  )}
                </div>

                {/* 5. Attachments – Optional file upload area */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Attachments <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <span className="text-[11px] text-slate-400">
                      Up to {MAX_FILES} files &bull; 15MB max each
                    </span>
                  </div>

                  {/* Drag-and-Drop Area */}
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    role="button"
                    tabIndex={0}
                    aria-label="Upload attachments"
                    className={`border border-dashed rounded-xl px-4 py-3 text-center cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
                      isDragging
                        ? 'border-emerald-500 bg-emerald-50/60'
                        : 'border-slate-200/90 hover:border-emerald-500/60 bg-slate-50/40 hover:bg-slate-50'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      onChange={handleFileChange}
                      accept=".png,.jpg,.jpeg,.webp,.pdf,.txt,.docx,.zip"
                      className="hidden"
                    />
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-1.5">
                        <UploadCloud className="w-4 h-4" />
                      </div>
                      <p className="text-xs font-semibold text-slate-700">
                        <span className="text-emerald-600 hover:text-emerald-700 underline underline-offset-2">
                          Click to upload
                        </span>{' '}
                        or drag and drop
                      </p>
                      <p className="text-[11px] text-slate-400 mt-1">
                        PNG, JPG, WEBP, PDF, TXT, DOCX, or ZIP
                      </p>
                    </div>
                  </div>

                  {fileError && (
                    <p className="mt-1.5 text-xs text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      {fileError}
                    </p>
                  )}

                  {/* Selected Files List */}
                  {files.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {files.map((file, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-200/80 text-xs transition-all hover:bg-white"
                        >
                          <div className="flex items-center gap-2.5 truncate pr-2">
                            {getFileIcon(file.name)}
                            <span className="font-medium text-slate-800 truncate">{file.name}</span>
                            <span className="text-[11px] text-slate-400 shrink-0">
                              ({formatBytes(file.size)})
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeFile(idx);
                            }}
                            className="text-slate-400 hover:text-red-500 p-1 rounded-md hover:bg-slate-100 transition-colors"
                            title="Remove file"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Send Message Button */}
                <div className="pt-2">
                  <Button
                    type="submit"
                    size="lg"
                    disabled={isSubmitting}
                    isLoading={isSubmitting}
                    className="w-full text-base font-semibold py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white shadow-md shadow-emerald-600/20 hover:shadow-lg hover:shadow-emerald-600/30 transition-all cursor-pointer"
                  >
                    {!isSubmitting && <Send className="w-4 h-4 mr-2" />}
                    {isSubmitting ? 'Sending Message...' : 'Send Message'}
                  </Button>
                </div>

                {/* Privacy Message */}
                <div className="pt-2 flex items-center justify-center gap-2 text-slate-400 text-xs text-center">
                  <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>We’ll use your details only to respond to your request.</span>
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}

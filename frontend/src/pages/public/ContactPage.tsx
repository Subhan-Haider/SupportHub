import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';
import { formatBytes } from '../../lib/utils';
import { SupportIllustration } from '../../components/public/SupportIllustration';
import {
  Send,
  UploadCloud,
  Paperclip,
  X,
  FileText,
  FileArchive,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Clock,
  HeartHandshake,
  Search,
  Lock,
  ChevronDown,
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
          const list: PublicProject[] = res.data.projects;
          setProjects(list);
          const defaultProj = list.find((p) => p.isDefault) || list[0];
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
    <div className="min-h-screen bg-[#fafbfc] text-slate-900 flex flex-col justify-between selection:bg-emerald-100 selection:text-emerald-900 font-sans">
      {/* Top Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/70 sticky top-0 z-30 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold text-sm shadow-xs shadow-emerald-600/30 group-hover:bg-emerald-700 transition-colors">
              S
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 tracking-tight text-base group-hover:text-emerald-700 transition-colors">
                SupportHub
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Systems Operational
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              to="/ticket/lookup"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-700 bg-slate-50 hover:bg-emerald-50/50 px-3 py-1.5 rounded-lg border border-slate-200/80 hover:border-emerald-200 transition-all"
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
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          
          {/* ========================================================= */}
          {/* LEFT SECTION: Welcome and Support Information             */}
          {/* ========================================================= */}
          <div className="lg:col-span-5 flex flex-col justify-start space-y-8">
            <div>
              {/* Badge */}
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 mb-4 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Customer Helpdesk
              </div>

              {/* Welcoming Heading */}
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-900 tracking-tight leading-[1.15]">
                Get in Touch
              </h1>

              {/* Supporting Text */}
              <p className="mt-3.5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-md">
                Have a question or need help? Send us a message and our team will get back to you as soon as possible.
              </p>
            </div>

            {/* Support Graphic / Illustration */}
            <SupportIllustration />

            {/* Three Benefit Sections */}
            <div className="space-y-4 pt-2">
              {/* 1. Quick Response */}
              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white border border-slate-200/60 shadow-2xs transition-all hover:border-emerald-200 hover:shadow-xs">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Quick Response</h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Our team will review your message and respond as soon as possible.
                  </p>
                </div>
              </div>

              {/* 2. Personal Support */}
              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white border border-slate-200/60 shadow-2xs transition-all hover:border-emerald-200 hover:shadow-xs">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
                  <HeartHandshake className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Personal Support</h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Get help directly from our support team.
                  </p>
                </div>
              </div>

              {/* 3. Secure Communication */}
              <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-white border border-slate-200/60 shadow-2xs transition-all hover:border-emerald-200 hover:shadow-xs">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Secure Communication</h3>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Your information is handled securely and privately.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* RIGHT SECTION: Contact Form Inside Premium Card          */}
          {/* ========================================================= */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xl shadow-slate-200/40 p-6 sm:p-10 relative overflow-hidden">
              
              {/* Subtle decorative top accent */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-400" />

              {/* Form Heading & Supporting Text */}
              <div className="mb-8">
                <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                  Send us a Message
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  Fill out the form below and we'll get back to you.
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
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Regarding Service / App
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {projects.map((proj) => {
                        const isSelected = selectedProject?.id === proj.id;
                        return (
                          <button
                            key={proj.id}
                            type="button"
                            onClick={() => handleProjectSelect(proj)}
                            className={`p-2.5 rounded-xl border text-left transition-all ${
                              isSelected
                                ? 'border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-600 text-emerald-950'
                                : 'border-slate-200 bg-slate-50/50 hover:bg-slate-100/70 text-slate-700'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: proj.brandingColor || '#10b981' }}
                              />
                              <span className="text-xs font-semibold truncate">{proj.name}</span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 1. Full Name – Required text input */}
                <div>
                  <label htmlFor="name" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="name"
                    type="text"
                    placeholder="Enter your full name"
                    disabled={isSubmitting}
                    className={`flex h-11 w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors ${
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

                {/* 2. Email Address – Required email input */}
                <div>
                  <label htmlFor="email" className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    disabled={isSubmitting}
                    className={`flex h-11 w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors ${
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
                    className={`flex h-11 w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors ${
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
                    className={`flex min-h-[120px] w-full rounded-xl border bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors resize-y leading-relaxed ${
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
                    className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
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
                      <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2 shadow-2xs">
                        <UploadCloud className="w-5 h-5" />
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
                  <span>Your information is safe with us. We'll only use it to respond to your request.</span>
                </div>
              </form>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200/80 py-8 text-center text-xs text-slate-500 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700">SupportHub</span>
            <span>&bull;</span>
            <p>&copy; {new Date().getFullYear()} All rights reserved.</p>
          </div>
          <div className="flex items-center gap-6 text-slate-600 font-medium">
            <Link to="/privacy" className="hover:text-emerald-600 transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:text-emerald-600 transition-colors">
              Terms of Service
            </Link>
            <Link to="/ticket/lookup" className="hover:text-emerald-600 transition-colors">
              Track Ticket
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Textarea } from '../../components/ui/textarea';
import { formatDate } from '../../lib/utils';
import {
  BookOpen,
  Plus,
  Eye,
  ThumbsUp,
  Edit2,
  Trash2,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';

export function KnowledgeBaseAdminPage() {
  const [articles, setArticles] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form states
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [content, setContent] = useState('');
  const [keywords, setKeywords] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const fetchArticles = async () => {
    try {
      setIsLoading(true);
      const [artRes, catRes] = await Promise.all([
        api.get('/knowledge/admin/articles'),
        api.get('/knowledge/public/categories'),
      ]);
      if (artRes.data.success) setArticles(artRes.data.articles);
      if (catRes.data.success) {
        setCategories(catRes.data.categories);
        if (catRes.data.categories.length > 0 && !categoryId) {
          setCategoryId(catRes.data.categories[0].id);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchArticles();
  }, []);

  const openCreateModal = () => {
    setEditingId(null);
    setTitle('');
    setSlug('');
    setContent('');
    setKeywords('');
    setIsPublished(true);
    setShowModal(true);
  };

  const openEditModal = (art: any) => {
    setEditingId(art.id);
    setTitle(art.title);
    setSlug(art.slug);
    setCategoryId(art.categoryId);
    setContent(art.content);
    setKeywords(art.keywords || '');
    setIsPublished(art.isPublished);
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setIsSaving(true);
      const payload = {
        title,
        slug,
        categoryId,
        content,
        keywords,
        isPublished,
      };

      if (editingId) {
        await api.patch(`/knowledge/admin/articles/${editingId}`, payload);
      } else {
        await api.post('/knowledge/admin/articles', payload);
      }

      setShowModal(false);
      fetchArticles();
    } catch (err: any) {
      alert(err.response?.data?.error?.message || 'Failed to save article');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Delete this article?')) {
      try {
        await api.delete(`/knowledge/admin/articles/${id}`);
        fetchArticles();
      } catch (e) {
        alert('Failed to delete article');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Knowledge Base Articles</h1>
          <p className="text-xs text-slate-500 mt-1">
            Author and publish self-help documentation, setup guides, and troubleshooting answers.
          </p>
        </div>

        <Button size="sm" onClick={openCreateModal}>
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          Create Article
        </Button>
      </div>

      {/* Articles Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-500 uppercase tracking-wider text-[11px]">
              <th className="py-3 px-4">Title &amp; Slug</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-center">Views</th>
              <th className="py-3 px-4 text-center">Helpful</th>
              <th className="py-3 px-4">Last Updated</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {articles.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-400">No articles created yet.</td>
              </tr>
            ) : (
              articles.map((art) => (
                <tr key={art.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4 max-w-sm">
                    <p className="font-bold text-slate-900">{art.title}</p>
                    <span className="text-[11px] font-mono text-slate-400">{art.slug}</span>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-slate-700">{art.category?.name}</td>
                  <td className="py-3.5 px-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${art.isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {art.isPublished ? 'Published' : 'Draft'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center font-bold text-slate-700">{art.views}</td>
                  <td className="py-3.5 px-4 text-center font-bold text-emerald-700">+{art.helpfulCount}</td>
                  <td className="py-3.5 px-4 text-slate-400">{formatDate(art.updatedAt)}</td>
                  <td className="py-3.5 px-4 text-right space-x-2">
                    <button onClick={() => openEditModal(art)} className="text-slate-600 hover:text-emerald-600">
                      <Edit2 className="w-3.5 h-3.5 inline" />
                    </button>
                    <button onClick={() => handleDelete(art.id)} className="text-slate-400 hover:text-red-600">
                      <Trash2 className="w-3.5 h-3.5 inline" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Article Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-xl border border-slate-200 animate-in fade-in my-8">
            <h3 className="text-base font-bold text-slate-900 mb-1">
              {editingId ? 'Edit Article' : 'New Knowledge Base Article'}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Write markdown-formatted articles for customer self-service.
            </p>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label="Article Title"
                  placeholder="e.g. How to Submit and Track a Ticket"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (!editingId) {
                      setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-'));
                    }
                  }}
                  required
                />
                <Input
                  label="URL Slug"
                  placeholder="how-to-submit-a-ticket"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Category</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold"
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <Input
                  label="Keywords (Comma separated)"
                  placeholder="ticket, track, email, help"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                />
              </div>

              <Textarea
                label="Article Markdown Content"
                placeholder="Write article guide using Markdown..."
                rows={10}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="art-published"
                  checked={isPublished}
                  onChange={(e) => setIsPublished(e.target.checked)}
                />
                <label htmlFor="art-published" className="text-xs font-semibold text-slate-700 cursor-pointer">
                  Publish article immediately on public help center
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <Button variant="ghost" size="sm" type="button" onClick={() => setShowModal(false)}>
                  Cancel
                </Button>
                <Button variant="primary" size="sm" type="submit" isLoading={isSaving}>
                  Save Article
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

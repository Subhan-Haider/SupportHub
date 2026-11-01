import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import {
  HelpCircle,
  Search,
  BookOpen,
  ArrowLeft,
  ThumbsUp,
  ThumbsDown,
  Eye,
  Check,
} from 'lucide-react';

export function KnowledgeBasePublic() {
  const [categories, setCategories] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<any | null>(null);
  const [voted, setVoted] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchKnowledge() {
      try {
        const res = await api.get('/knowledge/public/categories');
        if (res.data.success) {
          setCategories(res.data.categories);
        }
      } catch (e) {
        console.error(e);
      } finally {
        setIsLoading(false);
      }
    }
    fetchKnowledge();
  }, []);

  const openArticle = async (slug: string) => {
    try {
      const res = await api.get(`/knowledge/public/articles/${slug}`);
      if (res.data.success) {
        setSelectedArticle(res.data.article);
        setVoted(false);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleVote = async (helpful: boolean) => {
    if (!selectedArticle || voted) return;
    try {
      const res = await api.post(`/knowledge/public/articles/${selectedArticle.id}/vote`, { helpful });
      if (res.data.success) {
        setSelectedArticle((prev: any) => ({
          ...prev,
          helpfulCount: res.data.helpfulCount,
          notHelpfulCount: res.data.notHelpfulCount,
        }));
        setVoted(true);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredCategories = categories.map((cat) => ({
    ...cat,
    articles: cat.articles?.filter((art: any) =>
      art.title.toLowerCase().includes(searchQuery.toLowerCase())
    ),
  })).filter((cat) => cat.articles && cat.articles.length > 0);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-base shadow-xs">
              S
            </div>
            <span className="font-bold text-slate-900 tracking-tight text-base">SupportHub</span>
          </Link>
          <Link to="/" className="text-xs font-semibold text-slate-600 hover:text-emerald-600 flex items-center gap-1.5">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Contact Support</span>
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <div className="bg-white border-b border-slate-200 py-12 px-4 text-center">
        <div className="max-w-2xl mx-auto">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
            <HelpCircle className="w-6 h-6" />
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Help Center &amp; Guides</h1>
          <p className="mt-2 text-sm text-slate-500">
            Find instant answers to common questions, platform integration guides, and troubleshooting instructions.
          </p>
          <div className="mt-6 max-w-md mx-auto relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search help articles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-10">
        {selectedArticle ? (
          /* Article Reading View */
          <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-xs">
            <button
              onClick={() => setSelectedArticle(null)}
              className="text-xs font-semibold text-slate-500 hover:text-emerald-600 flex items-center gap-1 mb-6"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to all categories</span>
            </button>

            <span className="text-xs font-bold text-emerald-600 uppercase tracking-wider block mb-1">
              {selectedArticle.category?.name}
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-4">
              {selectedArticle.title}
            </h1>

            <div className="flex items-center gap-4 text-xs text-slate-400 pb-6 border-b border-slate-100">
              <span className="flex items-center gap-1">
                <Eye className="w-3.5 h-3.5" /> {selectedArticle.views} views
              </span>
              <span>&bull;</span>
              <span>{selectedArticle.helpfulCount} people found this helpful</span>
            </div>

            <div className="py-6 text-sm text-slate-800 leading-relaxed whitespace-pre-wrap font-sans">
              {selectedArticle.content}
            </div>

            {/* Helpful Feedback Widget */}
            <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
              <span className="text-xs font-semibold text-slate-700">Was this article helpful?</span>
              {voted ? (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg">
                  <Check className="w-4 h-4" />
                  <span>Thank you for your feedback!</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleVote(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-700 transition-colors"
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>Yes ({selectedArticle.helpfulCount})</span>
                  </button>
                  <button
                    onClick={() => handleVote(false)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-red-50 hover:border-red-300 hover:text-red-700 transition-colors"
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                    <span>No</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Categories Grid */
          <div className="space-y-8">
            {filteredCategories.length === 0 ? (
              <div className="text-center py-12 text-slate-400">
                <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No articles matched your search.</p>
              </div>
            ) : (
              filteredCategories.map((cat) => (
                <div key={cat.id} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
                  <div className="mb-4">
                    <h2 className="text-lg font-bold text-slate-900">{cat.name}</h2>
                    {cat.description && <p className="text-xs text-slate-500 mt-0.5">{cat.description}</p>}
                  </div>
                  <div className="divide-y divide-slate-100">
                    {cat.articles?.map((art: any) => (
                      <button
                        key={art.id}
                        onClick={() => openArticle(art.slug)}
                        className="w-full text-left py-3 px-2 flex items-center justify-between hover:bg-slate-50 rounded-lg group transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <BookOpen className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="text-sm font-medium text-slate-800 group-hover:text-emerald-600 transition-colors">
                            {art.title}
                          </span>
                        </div>
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <Eye className="w-3 h-3" /> {art.views}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        <p>&copy; {new Date().getFullYear()} SupportHub. Knowledge Base</p>
      </footer>
    </div>
  );
}

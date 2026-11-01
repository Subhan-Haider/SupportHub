import React from 'react';
import { Mail, Clock, ShieldCheck, CheckCircle2, MessageSquare, Sparkles } from 'lucide-react';

export function SupportIllustration() {
  return (
    <div className="relative w-full max-w-md mx-auto my-6 select-none">
      {/* Soft background ambient glow */}
      <div className="absolute -inset-4 bg-gradient-to-r from-emerald-100/60 via-teal-50/50 to-emerald-50/40 rounded-3xl blur-xl -z-10 opacity-70" />

      {/* Main Illustration Card */}
      <div className="relative bg-gradient-to-b from-white/95 to-slate-50/90 border border-slate-200/80 rounded-2xl p-6 shadow-sm shadow-slate-200/50 backdrop-blur-xs">
        
        {/* Floating Mini Status Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="relative flex items-center justify-center">
              <div className="w-8 h-8 rounded-full bg-emerald-600 flex items-center justify-center text-white text-xs font-bold shadow-xs">
                S
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full">
                <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75" />
              </span>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-800">Support Desk</p>
              <p className="text-[10px] text-emerald-600 font-medium flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                Live & Available
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-100/80 px-2.5 py-1 rounded-full border border-slate-200/60">
            <Clock className="w-3 h-3 text-emerald-600" />
            &lt; 2h avg. reply
          </span>
        </div>

        {/* Central Graphic Composition */}
        <div className="py-5 flex flex-col gap-3">
          {/* Simulated Inbound Message Bubble */}
          <div className="flex items-start gap-2.5 max-w-[85%]">
            <div className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 shrink-0 mt-0.5">
              <MessageSquare className="w-3.5 h-3.5" />
            </div>
            <div className="bg-slate-100/80 rounded-2xl rounded-tl-xs px-3.5 py-2.5 text-xs text-slate-700 border border-slate-200/60 space-y-1.5 w-full">
              <div className="h-2 bg-slate-300/80 rounded-full w-4/5" />
              <div className="h-2 bg-slate-200 rounded-full w-2/3" />
            </div>
          </div>

          {/* Simulated Team Response Bubble */}
          <div className="flex items-start gap-2.5 max-w-[88%] ml-auto flex-row-reverse">
            <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            <div className="bg-emerald-50/90 rounded-2xl rounded-tr-xs px-3.5 py-2.5 text-xs text-emerald-950 border border-emerald-200/70 space-y-1.5 w-full">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-emerald-700 uppercase tracking-wider">Support Team</span>
                <span className="text-[10px] text-emerald-600/80 flex items-center gap-0.5">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Solved
                </span>
              </div>
              <div className="h-2 bg-emerald-300/70 rounded-full w-11/12" />
              <div className="h-2 bg-emerald-200/70 rounded-full w-3/4" />
            </div>
          </div>
        </div>

        {/* Floating Mini Highlights */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>256-bit Encrypted</span>
          </div>
          <div className="flex items-center gap-1 text-slate-400">
            <span>Direct to Team</span>
          </div>
        </div>
      </div>
    </div>
  );
}


import { Link } from 'react-router-dom';
import { CheckSquare } from 'lucide-react';

export const AuthLayout = ({ children }) => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-between selection:bg-indigo-600 selection:text-white">
      {/* Minimal Brand Header (no auth-step navbar) */}
      <header className="w-full py-5 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <Link
            to="/login"
            className="inline-flex items-center gap-2.5 group focus-visible:outline-hidden"
          >
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs group-hover:bg-indigo-700 transition-colors">
              <CheckSquare className="w-5 h-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap">
              TaskFlow
            </span>
          </Link>
        </div>
      </header>

      {/* Centered Auth Card Area */}
      <main className="flex-1 flex items-center justify-center px-4 py-6">
        {children}
      </main>

      {/* Quiet Footer */}
      <footer className="py-5 px-4 text-center text-xs text-slate-400">
        <p>© {new Date().getFullYear()} TaskFlow · Secure Workspace</p>
      </footer>
    </div>
  );
};

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, Plus } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import Sidebar from './Sidebar';
import BrandLogo from '../common/BrandLogo';

const AppLayout = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#f4f7f5] bg-architectural-grid">
      <Sidebar
        user={user}
        onLogout={handleLogout}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      <div className="lg:pl-64">
        {/* Floating glassmorphic mobile navbar matching portfolio aesthetic */}
        <header className="sticky top-0 z-20 px-3 pt-3 lg:hidden">
          <div className="flex h-14 items-center justify-between rounded-2xl border border-[#141619]/12 bg-white/88 px-3.5 shadow-soft backdrop-blur-xl">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsMobileOpen(true)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#141619]/10 bg-white text-[#141619] hover:bg-[#f4f7f5]"
                aria-label="Open navigation menu"
              >
                <Menu className="h-4 w-4" />
              </button>
              <BrandLogo subtitle="" />
            </div>
            <Link
              to="/readings/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#17594a] px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#13493d]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
          <footer className="mt-10 border-t border-[#141619]/8 pt-5 text-center font-mono text-[11px] text-[#5a6270]">
            Sweety is a personal blood glucose tracking log only — no medical diagnosis or
            treatment advice.
          </footer>
        </main>
      </div>
    </div>
  );
};

export default AppLayout;

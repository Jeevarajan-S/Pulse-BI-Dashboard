import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { HiOutlineMail, HiOutlineLockClosed, HiOutlineChartSquareBar } from 'react-icons/hi';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role) => {
    if (role === 'admin') {
      setEmail('admin@bidashboard.com');
      setPassword('Admin@123');
    } else {
      setEmail('analyst@bidashboard.com');
      setPassword('Analyst@123');
    }
  };

  return (
    <div className="min-h-screen flex bg-ink-950">
      {/* Left panel — brand */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-accent-500 flex items-center justify-center font-display font-bold text-ink-950">
            P
          </div>
          <span className="font-display font-bold text-xl text-white">
            Pulse <span className="text-accent-400">BI</span>
          </span>
        </div>

        <div className="relative max-w-md">
          <HiOutlineChartSquareBar className="text-accent-400 text-4xl mb-6" />
          <h1 className="text-4xl font-display font-bold text-white leading-tight mb-4">
            See your business, clearly.
          </h1>
          <p className="text-ink-300 leading-relaxed">
            Revenue, customers, and product performance — tracked in one place, updated in
            real time, and ready to export whenever you need the numbers in a meeting.
          </p>
        </div>

        <p className="relative text-xs text-ink-500">© 2026 Pulse BI Internal Analytics Suite</p>
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center bg-ink-50 p-6">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2.5 mb-8 justify-center">
            <div className="w-8 h-8 rounded-lg bg-accent-500 flex items-center justify-center font-display font-bold text-ink-950 text-sm">
              P
            </div>
            <span className="font-display font-bold text-lg text-ink-900">
              Pulse <span className="text-accent-600">BI</span>
            </span>
          </div>

          <h2 className="text-2xl font-display font-bold text-ink-900 mb-1.5">Sign in</h2>
          <p className="text-sm text-ink-500 mb-6">Enter your credentials to access the dashboard.</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label" htmlFor="email">Email address</label>
              <div className="relative">
                <HiOutlineMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input pl-10"
                  placeholder="you@company.com"
                  autoComplete="username"
                />
              </div>
            </div>

            <div>
              <label className="label" htmlFor="password">Password</label>
              <div className="relative">
                <HiOutlineLockClosed className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400" />
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input pl-10"
                  placeholder="••••••••"
                  autoComplete="current-password"
                />
              </div>
            </div>

            <button type="submit" className="btn-accent w-full py-3" disabled={loading}>
              {loading ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-ink-200">
            <p className="text-xs font-semibold text-ink-500 uppercase tracking-wide mb-2.5">
              Demo accounts
            </p>
            <div className="flex gap-2.5">
              <button onClick={() => fillDemo('admin')} className="btn-secondary flex-1 text-xs py-2">
                Use Admin
              </button>
              <button onClick={() => fillDemo('analyst')} className="btn-secondary flex-1 text-xs py-2">
                Use Analyst
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;

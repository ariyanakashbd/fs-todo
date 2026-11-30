import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { UserPlus, Mail, Lock, User as UserIcon, Eye, EyeOff, CheckCircle2, ArrowRight } from 'lucide-react';
import { GoogleLogo, GoogleAccountModal } from './GoogleAccountModal';
import axios from 'axios';
import { ToastContainer,toast  } from 'react-toastify';

export const RegisterView = ({ onGoogleSuccess }) => {
  const navigate = useNavigate();
  const [fromData, setFromData] = useState({
    fullname : '',
    email : '',
    password : '',
    confirmPassword : '',
    terms : false
  })
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [googleSuccessAlert, setGoogleSuccessAlert] = useState(null);
  const [isGoogleModalOpen, setIsGoogleModalOpen] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (!fromData.fullname.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!fromData.email.trim() || !fromData.email.includes('@')) {
      setError('Please enter a valid Gmail or email address.');
      return;
    }
    if (fromData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (fromData.password !== fromData.confirmPassword) {
      setError('Passwords do not match. Please re-enter.');
      return;
    }
    if (!fromData.terms) {
      setError('Please agree to the terms to continue.');
      return;
    }

    try {
      setLoading(true);
      let data = await axios.post('http://localhost:5000/registration',fromData);
      if(data.data.success == true){
      toast.success(data.data.message);
     setFromData({
      fullname : '',
      email : '',
      password : '',
      confirmPassword : '',
      terms : false
     })
    
      }else{
         toast.error(data.data.message);
      }


    } catch (err) {
      setError(err.response.data.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectGoogleAccount = (selectedName, selectedEmail) => {
    setName(selectedName);
    setEmail(selectedEmail);
    setGoogleSuccessAlert(`Gmail ${selectedEmail} inserted. Set a password and verify your Gmail to create your account.`);
    setTimeout(() => setGoogleSuccessAlert(null), 5000);
  };

  const handleDirectGoogleLogin = async (selectedName, selectedEmail) => {
    try {
      setLoading(true);
      setError(null);
      const user = await authService.loginWithGoogle(selectedEmail, selectedName);
      onGoogleSuccess(user);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google authentication failed.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

 const handleChange = (e) =>{
  let {name,value} = e.target;
  setFromData({
    ...fromData,
    [name] : name === "terms" ? !fromData.terms : value
  })
 
  
 }

  return (
   <>
   <ToastContainer
      position="top-center"
      autoClose={5000}
      hideProgressBar={false}
      newestOnTop={false}
      closeOnClick={false}
      rtl={false}
      pauseOnFocusLoss
      draggable
      pauseOnHover
      theme="colored"
    />
    <div className="w-full max-w-md mx-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">
        <div className="text-center mb-6">
          <div className="w-11 h-11 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mx-auto mb-3">
            <UserPlus className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Create an account
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Enter your details and verify your Gmail to create your User ID
          </p>
        </div>

        {/* Continue with Google Button */}
        <button
          type="button"
          onClick={() => setIsGoogleModalOpen(true)}
          className="w-full py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold rounded-xl border border-slate-300 hover:border-slate-400 transition-colors flex items-center justify-center gap-2.5 mb-4"
        >
          <GoogleLogo className="w-4 h-4 shrink-0" />
          <span>Continue with Google</span>
        </button>

        {/* Divider */}
        <div className="relative my-5">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white px-3 text-slate-400 font-medium">or register with email</span>
          </div>
        </div>

        {googleSuccessAlert && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{googleSuccessAlert}</span>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <UserIcon className="w-4 h-4" />
              </div>
              <input
                name='fullname'
                type="text"
                required
                value={fromData.fullname}
                onChange={handleChange}
                placeholder="Mahdi Hasan"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-colors placeholder:text-slate-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Gmail Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                name='email'
                type="email"
                required
                value={fromData.email}
                onChange={handleChange}
                placeholder="you@gmail.com"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-colors placeholder:text-slate-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                name='password'
                required
                value={fromData.password}
                onChange={handleChange}
                placeholder="At least 6 characters"
                className="w-full pl-9 pr-10 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-colors placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-hidden"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Confirm Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                name='confirmPassword'
                type={showPassword ? 'text' : 'password'}
                required
                value={fromData.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter your password"
                className="w-full pl-9 pr-3 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 transition-colors placeholder:text-slate-400"
              />
            </div>
            {fromData.password && fromData.confirmPassword && (
              <p className={`text-[11px] mt-1 font-medium ${fromData.password === fromData.confirmPassword ? 'text-emerald-600' : 'text-rose-500'}`}>
                {fromData.password === fromData.confirmPassword ? 'Passwords match' : 'Passwords do not match'}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              name='terms'
              type="checkbox"
              id="terms"
              checked={fromData.terms}
              onChange={handleChange}
              className="w-4 h-4 rounded text-indigo-600 border-slate-300 focus:ring-indigo-500"
            />
            <label htmlFor="terms" className="text-xs text-slate-600 cursor-pointer">
              I agree to the Terms of Service and Privacy Policy
            </label>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <span>Continue to Gmail Verification</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 text-center">
          <p className="text-xs text-slate-500">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-indigo-600 hover:text-indigo-700 hover:underline"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>

      <GoogleAccountModal
        isOpen={isGoogleModalOpen}
        onClose={() => setIsGoogleModalOpen(false)}
        onSelectAccount={handleSelectGoogleAccount}
        onDirectLogin={handleDirectGoogleLogin}
      />
    </div>
   </>
  );
};

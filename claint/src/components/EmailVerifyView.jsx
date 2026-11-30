import { useState, useEffect, useRef } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { authService } from '../services/authService';
import {
  Mail,
  CheckCircle2,
  RefreshCw,
  ArrowLeft,
  ShieldCheck,
  AlertCircle,
  ExternalLink,
  Hash,
} from 'lucide-react';
import axios from 'axios'

export const EmailVerifyView = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams();
  const state = location.state || {};
  const pendingRegister = authService.getPendingRegistration();
  const pendingReset = authService.getPendingPasswordReset();
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [timer, setTimer] = useState(45);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);
  const inputRefs = useRef([]);
  const handleChange = (index, value) => {
    const cleaned = value.replace(/[^0-9]/g, '');
    if (!cleaned) {
      const newDigits = [...digits];
      newDigits[index] = '';
      setDigits(newDigits);
      return;
    }

    const digit = cleaned.slice(-1);
    const newDigits = [...digits];
    newDigits[index] = digit;
    setDigits(newDigits);

    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').trim().replace(/[^0-9]/g, '');
    if (pastedData) {
      const newDigits = [...digits];
      for (let i = 0; i < 6; i++) {
        if (pastedData[i]) {
          newDigits[i] = pastedData[i];
        }
      }
      setDigits(newDigits);
      const nextFocus = Math.min(pastedData.length, 5);
      inputRefs.current[nextFocus]?.focus();
    }
  };

  const handleResend = async () => {
    try {
      setLoading(true);
      setError(null);
      await authService.resendCode(activeMode);
      setTimer(45);
      setSuccessMsg(
        activeMode === 'register'
          ? 'A new 6-digit code has been sent to your Gmail.'
          : 'A fresh password reset link has been sent to your Gmail.'
      );
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to resend';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };


  const handleVerifyCode = async (e) => {
    e.preventDefault();
    const fullCode = digits.join('');

    if (fullCode.length !== 6) {
      setError('Please enter all 6 digits of the verification code.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      let data = await axios.post('http://localhost:5000/email-verify',{
        otp:fullCode,
        token :params.token,

      })
       if(data.data.success === true){

         setSuccessMsg(data.data.message);
         setDigits(['', '', '', '', '', '']);
         navigate('/login')
       }
       
    } catch (err) {
    
       setError(err.response?.data?.message);
    } finally {
      setLoading(false);
    }
  };

 
  const handleConfirmResetLink = async () => {
    try {
      setLoading(true);
      setError(null);
      const current = authService.getPendingPasswordReset();
      const { challenge: nextChallenge } = await authService.verifyPasswordResetLink(current?.linkToken);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not verify the reset link.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

 
  const handleSelectNumber = async (number) => {
    try {
      setLoading(true);
      setError(null);

      if (activeMode === 'register') {
        const created = await authService.completeRegistrationNumber(number);
        setSuccessMsg('Gmail verified & User ID created! Redirecting to login...');
        setTimeout(() => {
          navigate('/login', {
            state: {
              registeredEmail: created.email,
              notice: 'Gmail verified and your User ID is created! Please sign in to access your tasks.',
            },
          });
        }, 600);
      } else {
        await authService.verifyPasswordResetNumber(number);
        setSuccessMsg('Identity confirmed! Opening Reset Password page...');
        setTimeout(() => {
          navigate('/reset-password');
        }, 500);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Verification failed.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-lg mx-auto">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8">

        {/* Register flow: clear instruction plus the Gmail address the code was sent to */}

          <div className="mb-6 bg-indigo-50/60 border border-indigo-100 rounded-xl p-4 text-left">
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-indigo-600 mt-0.5 shrink-0" />
              <div>
                <p className="text-xs font-semibold text-slate-800">Check your Gmail inbox</p>
                <p className="text-xs text-slate-600 mt-1">
                  We&apos;ve emailed a 6-digit verification code to your Gmail address:
                </p>
                <p className="text-sm font-semibold text-indigo-700 mt-1 break-all">dfbg</p>
                <p className="text-[11px] text-slate-500 mt-2">
                  Enter the code below to verify your account. If it hasn&apos;t arrived yet, give it a
                  minute and remember to check your spam folder.
                </p>
              </div>
            </div>
          </div>
   
        {/* Reset flow: simulated reset-link action from the email inbox */}


        {error && (
          <div className="mb-5 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="mb-5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
        )}

          <form onSubmit={handleVerifyCode}>
            <div className="mb-6">
              <label className="block text-xs font-semibold text-slate-700 text-center mb-3">
                Enter 6-Digit Code
              </label>
              <div className="flex items-center justify-center gap-2 sm:gap-3" onPaste={handlePaste}>
                {digits.map((digit, index) => (
                  <input
                    key={index}
                    ref={(el) => {
                      inputRefs.current[index] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    className={`w-11 h-13 sm:w-12 sm:h-14 text-center text-xl font-bold font-mono rounded-xl border transition-all focus:outline-hidden ${
                      digit
                        ? 'border-indigo-600 bg-indigo-50/30 text-indigo-900'
                        : 'border-slate-300 bg-white text-slate-900 focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20'
                    }`}
                  />
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || digits.join('').length !== 6}
              className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Verify Code &amp; Continue</span>
                </>
              )}
            </button>
          </form>

          <div className="text-center">
            <p className="text-xs text-slate-500">
              Open the email from TaskFlow and confirm the reset link to continue.
            </p>
          </div>

        <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs">

          <Link
            to="/login"
            className="font-medium text-indigo-600 hover:text-indigo-700 hover:underline"
          >
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

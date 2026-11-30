/**
 * Authentication Service (Backend-Ready)
 *
 * Flow 1 (Registration — Google-style two-step Gmail verification):
 *   1. startRegistration()            -> stores pending registration, sends 6-digit Gmail code
 *   2. verifyRegistrationCode()       -> verifies the 6-digit code, then issues a number-match challenge
 *   3. completeRegistrationNumber()   -> only when the clicked number matches Gmail -> creates User ID
 *   4. login()                        -> authenticates User ID, opens Todo workspace
 *
 * Flow 2 (Forgot & Reset Password — link + number match):
 *   1. startPasswordReset()           -> stores pending reset, sends a secure reset *link* to Gmail
 *   2. verifyPasswordResetLink()      -> link confirmed from Gmail, then issues a number-match challenge
 *   3. verifyPasswordResetNumber()    -> number matches Gmail -> unlocks Reset Password page
 *   4. completePasswordReset()        -> updates password, clears reset session, redirects to Login
 */

const STORAGE_USERS_KEY = 'auth_app_users_db';
const STORAGE_CURRENT_USER_KEY = 'auth_app_current_user';
const STORAGE_PENDING_REGISTER_KEY = 'auth_app_pending_register';
const STORAGE_PENDING_RESET_KEY = 'auth_app_pending_reset';

function getStoredUsers() {
  try {
    const data = localStorage.getItem(STORAGE_USERS_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function saveStoredUsers(users) {
  localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
}

/** Two-digit number used for the Google-style number matching step */
function randomTwoDigit() {
  return Math.floor(10 + Math.random() * 90); // 10 - 99
}

function shuffle(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Builds a number-match challenge: one secret number (shown in the simulated Gmail inbox)
 * plus a shuffled set of options that includes the secret.
 */
function buildNumberChallenge() {
  const secret = randomTwoDigit();
  const unique = new Set([secret]);
  while (unique.size < 3) {
    unique.add(randomTwoDigit());
  }
  return { secret, options: shuffle([...unique]) };
}

function createResetLinkToken() {
  return 'rst_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export const authService = {
  /**
   * Step 1 of Registration: Validate and stage pending user, do NOT create final ID yet.
   * Replace with: POST /api/auth/register/request-otp
   */
  async startRegistration(name, email, password) {
    await new Promise((resolve) => setTimeout(resolve, 400));

    const users = getStoredUsers();
    const existing = users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      throw new Error('An account with this email already exists. Please sign in.');
    }

    const pending = {
      name: name.trim(),
      email: email.trim(),
      passwordHash: password,
      code: '123456',
      codeVerified: false,
      numberChallenge: null,
      sentAt: Date.now(),
    };
    sessionStorage.setItem(STORAGE_PENDING_REGISTER_KEY, JSON.stringify(pending));
    // Clear any leftover reset flow so verify page knows the active mode is registration
    sessionStorage.removeItem(STORAGE_PENDING_RESET_KEY);

    return { success: true, email: pending.email };
  },

  /**
   * Step 2a of Registration: Verify the 6-digit Gmail code.
   * On success issues a number-match challenge (the second verification step).
   * Replace with: POST /api/auth/register/verify-code
   */
  async verifyRegistrationCode(code) {
    await new Promise((resolve) => setTimeout(resolve, 450));

    const pending = this.getPendingRegistration();
    if (!pending) {
      throw new Error('Registration session expired. Please fill out the registration form again.');
    }

    if (!code || code.length !== 6) {
      throw new Error('Please enter a valid 6-digit verification code.');
    }

    const users = getStoredUsers();
    if (users.some((u) => u.email.toLowerCase() === pending.email.toLowerCase())) {
      sessionStorage.removeItem(STORAGE_PENDING_REGISTER_KEY);
      throw new Error('This account is already registered. Please sign in.');
    }

    pending.codeVerified = true;
    pending.numberChallenge = buildNumberChallenge();
    pending.sentAt = Date.now();
    sessionStorage.setItem(STORAGE_PENDING_REGISTER_KEY, JSON.stringify(pending));

    return { email: pending.email, challenge: pending.numberChallenge };
  },

  /**
   * Step 2b of Registration: Google-style number matching.
   * ONLY when the clicked number matches the one sent to Gmail is the User ID created.
   * Does NOT log the user in automatically (user logs in next).
   * Replace with: POST /api/auth/register/verify-number
   */
  async completeRegistrationNumber(clickedNumber) {
    await new Promise((resolve) => setTimeout(resolve, 450));

    const pending = this.getPendingRegistration();
    if (!pending || !pending.codeVerified || !pending.numberChallenge) {
      throw new Error('Verification session expired. Please start the registration again.');
    }

    if (Number(clickedNumber) !== pending.numberChallenge.secret) {
      throw new Error("That number doesn't match the one sent to your Gmail. Please try again.");
    }

    const users = getStoredUsers();
    if (users.some((u) => u.email.toLowerCase() === pending.email.toLowerCase())) {
      sessionStorage.removeItem(STORAGE_PENDING_REGISTER_KEY);
      throw new Error('This account is already registered. Please sign in.');
    }

    const newUser = {
      id: 'usr_' + Date.now(),
      name: pending.name,
      email: pending.email,
      isVerified: true,
      createdAt: new Date().toISOString(),
      passwordHash: pending.passwordHash,
    };

    users.push(newUser);
    saveStoredUsers(users);
    sessionStorage.removeItem(STORAGE_PENDING_REGISTER_KEY);

    return { email: newUser.email, userId: newUser.id };
  },

  /**
   * Login with verified User ID credentials -> opens Todo workspace
   * Replace with: POST /api/auth/login
   */
  async login(email, password) {
    await new Promise((resolve) => setTimeout(resolve, 450));

    const users = getStoredUsers();
    const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

    if (!user) {
      throw new Error('No verified account found with this email. Please register and verify first.');
    }

    if (user.passwordHash !== password) {
      throw new Error('Incorrect password. Please try again.');
    }

    const authenticatedUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      isVerified: true,
      createdAt: user.createdAt,
    };

    localStorage.setItem(STORAGE_CURRENT_USER_KEY, JSON.stringify(authenticatedUser));
    return authenticatedUser;
  },

  /**
   * Step 1 of Forgot Password: store pending reset and send a secure *link* to Gmail.
   * Replace with: POST /api/auth/forgot-password
   */
  async startPasswordReset(email) {
    await new Promise((resolve) => setTimeout(resolve, 450));

    const trimmedEmail = email.trim();
    const users = getStoredUsers();
    const user = users.find((u) => u.email.toLowerCase() === trimmedEmail.toLowerCase());

    if (!user) {
      throw new Error('No registered account found with this email address.');
    }

    const pendingReset = {
      email: user.email,
      linkToken: createResetLinkToken(),
      linkVerified: false,
      numberChallenge: null,
      verified: false,
      sentAt: Date.now(),
    };

    sessionStorage.setItem(STORAGE_PENDING_RESET_KEY, JSON.stringify(pendingReset));
    sessionStorage.removeItem(STORAGE_PENDING_REGISTER_KEY);

    return { success: true, email: user.email, linkToken: pendingReset.linkToken };
  },

  /**
   * Step 2a of Forgot Password: user confirms the reset *link* from Gmail.
   * On success issues a number-match challenge (the second verification step).
   * Replace with: GET /api/auth/reset-password/confirm?token=...
   */
  async verifyPasswordResetLink(token) {
    await new Promise((resolve) => setTimeout(resolve, 450));

    const pending = this.getPendingPasswordReset();
    if (!pending) {
      throw new Error('Password reset session expired. Please request a new link.');
    }

    if (!token || token !== pending.linkToken) {
      throw new Error('This password reset link is invalid or has expired.');
    }

    pending.linkVerified = true;
    pending.numberChallenge = buildNumberChallenge();
    pending.sentAt = Date.now();
    sessionStorage.setItem(STORAGE_PENDING_RESET_KEY, JSON.stringify(pending));

    return { email: pending.email, challenge: pending.numberChallenge };
  },

  /**
   * Step 2b of Forgot Password: Google-style number matching before unlocking Reset Password page.
   * Replace with: POST /api/auth/reset-password/verify-number
   */
  async verifyPasswordResetNumber(clickedNumber) {
    await new Promise((resolve) => setTimeout(resolve, 450));

    const pending = this.getPendingPasswordReset();
    if (!pending || !pending.linkVerified || !pending.numberChallenge) {
      throw new Error('Please confirm the reset link from your Gmail first.');
    }

    if (Number(clickedNumber) !== pending.numberChallenge.secret) {
      throw new Error("That number doesn't match the one sent to your Gmail. Please try again.");
    }

    pending.verified = true;
    sessionStorage.setItem(STORAGE_PENDING_RESET_KEY, JSON.stringify(pending));
    return { email: pending.email };
  },

  /**
   * Step 3 of Forgot Password: Save new password after link + number verification
   * Replace with: POST /api/auth/reset-password
   */
  async completePasswordReset(newPassword) {
    await new Promise((resolve) => setTimeout(resolve, 450));

    const pending = this.getPendingPasswordReset();
    if (!pending || !pending.verified) {
      throw new Error('Please verify the Gmail link and sign-in number before resetting your password.');
    }

    if (newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters.');
    }

    const users = getStoredUsers();
    const user = users.find((u) => u.email.toLowerCase() === pending.email.toLowerCase());
    if (user) {
      user.passwordHash = newPassword;
      saveStoredUsers(users);
    }

    const resetEmail = pending.email;
    sessionStorage.removeItem(STORAGE_PENDING_RESET_KEY);
    return { email: resetEmail };
  },

  /**
   * Resend the first-step challenge for either active flow
   * (registration -> new 6-digit code, reset -> refreshed reset link)
   */
  async resendCode(mode) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    if (mode === 'register') {
      const pending = this.getPendingRegistration();
      if (pending) {
        pending.sentAt = Date.now();
        sessionStorage.setItem(STORAGE_PENDING_REGISTER_KEY, JSON.stringify(pending));
      }
    } else {
      const pending = this.getPendingPasswordReset();
      if (pending) {
        pending.linkToken = createResetLinkToken();
        pending.linkVerified = false;
        pending.numberChallenge = null;
        pending.sentAt = Date.now();
        sessionStorage.setItem(STORAGE_PENDING_RESET_KEY, JSON.stringify(pending));
      }
    }
    return { success: true };
  },

  /**
   * Send a fresh number-match challenge during the second verification step.
   * Replace with: POST /api/auth/verification/resend-number
   */
  async regenerateNumberChallenge(mode) {
    await new Promise((resolve) => setTimeout(resolve, 350));
    const pending = mode === 'register' ? this.getPendingRegistration() : this.getPendingPasswordReset();
    if (!pending) {
      throw new Error('Verification session expired. Please start again.');
    }

    pending.numberChallenge = buildNumberChallenge();
    pending.sentAt = Date.now();
    sessionStorage.setItem(
      mode === 'register' ? STORAGE_PENDING_REGISTER_KEY : STORAGE_PENDING_RESET_KEY,
      JSON.stringify(pending)
    );

    return { challenge: pending.numberChallenge };
  },

  /**
   * Google OAuth / Continue with Google login
   */
  async loginWithGoogle(email, name) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    const users = getStoredUsers();
    let user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

    if (!user) {
      user = {
        id: 'usr_g_' + Date.now(),
        name: name || email.split('@')[0],
        email,
        isVerified: true,
        createdAt: new Date().toISOString(),
        passwordHash: 'google_oauth_auth',
      };
      users.push(user);
      saveStoredUsers(users);
    }

    const authenticatedUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      isVerified: true,
      createdAt: user.createdAt,
    };

    localStorage.setItem(STORAGE_CURRENT_USER_KEY, JSON.stringify(authenticatedUser));
    return authenticatedUser;
  },

  getPendingRegistration() {
    try {
      const raw = sessionStorage.getItem(STORAGE_PENDING_REGISTER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  getPendingPasswordReset() {
    try {
      const raw = sessionStorage.getItem(STORAGE_PENDING_RESET_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  isPasswordResetVerified() {
    const pending = this.getPendingPasswordReset();
    return Boolean(pending && pending.verified);
  },

  getCurrentUser() {
    try {
      const data = localStorage.getItem(STORAGE_CURRENT_USER_KEY);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  logout() {
    localStorage.removeItem(STORAGE_CURRENT_USER_KEY);
  },
};

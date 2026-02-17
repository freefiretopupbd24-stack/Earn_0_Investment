
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { User, Withdrawal, AdminSettings, AppState, SmsLogEntry } from './types';
import { INITIAL_ADMIN_SETTINGS } from './constants';
import Layout from './components/Layout';
import Register from './components/Auth/Register';
import Login from './components/Auth/Login';
import Home from './components/Home/Home';
import Wheel from './components/Wheel/Wheel';
import Profile from './components/Profile/Profile';
import Referral from './components/Referral/Referral';
import WithdrawalView from './components/Withdrawal/WithdrawalView';
import History from './components/Withdrawal/History';
import AdminPanel from './components/Admin/AdminPanel';
import PermissionScreen from './components/Auth/PermissionScreen';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [view, setView] = useState<AppState>('AUTH');
  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('e0i_users');
    return saved ? JSON.parse(saved) : [];
  });
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>(() => {
    const saved = localStorage.getItem('e0i_withdrawals');
    return saved ? JSON.parse(saved) : [];
  });
  const [adminSettings, setAdminSettings] = useState<AdminSettings>(() => {
    const saved = localStorage.getItem('e0i_admin_settings');
    return saved ? JSON.parse(saved) : INITIAL_ADMIN_SETTINGS;
  });
  const [copyrightClicks, setCopyrightClicks] = useState(0);

  // Sync currentUser with users list
  useEffect(() => {
    if (currentUser) {
      const updated = users.find(u => u.id === currentUser.id);
      if (updated && JSON.stringify(updated) !== JSON.stringify(currentUser)) {
        setCurrentUser(updated);
      }
    }
  }, [users]);

  // Persistence
  useEffect(() => {
    localStorage.setItem('e0i_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('e0i_withdrawals', JSON.stringify(withdrawals));
  }, [withdrawals]);

  useEffect(() => {
    localStorage.setItem('e0i_admin_settings', JSON.stringify(adminSettings));
  }, [adminSettings]);

  // Task generation interval (every 60 seconds)
  useEffect(() => {
    if (currentUser && currentUser.smsLimit > 0 && currentUser.permissionsGranted) {
      const interval = setInterval(() => {
        setUsers(prevUsers => prevUsers.map(u => {
          if (u.id === currentUser.id && u.smsLimit > 0) {
            // Add to pending tasks instead of balance
            const newPending = (u.pendingTasks || 0) + 1;
            const newLimit = u.smsLimit - 1;
            
            return { 
              ...u, 
              smsLimit: newLimit, 
              pendingTasks: newPending 
            };
          }
          return u;
        }));
      }, 60000); 
      return () => clearInterval(interval);
    }
  }, [currentUser?.id, currentUser?.smsLimit, currentUser?.permissionsGranted]);

  const handleRegister = (data: any) => {
    const existing = users.find(u => u.mobile === data.mobile);
    if (existing) {
      alert('এই নাম্বার দিয়ে ইতিমধ্যে একাউন্ট করা হয়েছে।');
      return;
    }

    const referralCode = Math.random().toString(36).substring(2, 8).toUpperCase();
    const newUser: User = {
      id: Date.now().toString(),
      mobile: data.mobile,
      password: data.password,
      balance: 0,
      spins: 2,
      referralSpins: 0,
      referralCode,
      referredBy: data.referralCode,
      eWallets: [],
      simSmsCount: 0,
      sim2SmsCount: 0,
      smsLimit: 0,
      pendingTasks: 0,
      createdAt: Date.now(),
      smsLog: [],
      permissionsGranted: false
    };

    if (data.referralCode) {
      const referrerIndex = users.findIndex(u => u.referralCode === data.referralCode);
      if (referrerIndex !== -1) {
        const updatedUsers = [...users];
        updatedUsers[referrerIndex].referralSpins += 1;
        setUsers([...updatedUsers, newUser]);
      } else {
        setUsers([...users, newUser]);
      }
    } else {
      setUsers([...users, newUser]);
    }

    setCurrentUser(newUser);
    setView('PERMISSION');
  };

  const handleLogin = (mobile: string, pass: string) => {
    const user = users.find(u => u.mobile === mobile && u.password === pass);
    if (user) {
      setCurrentUser(user);
      setView(user.permissionsGranted ? 'HOME' : 'PERMISSION');
    } else {
      alert('ভুল মোবাইল নাম্বার বা পাসওয়ার্ড।');
    }
  };

  const handleUpdateUser = (updatedUser: User) => {
    setUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u));
    setCurrentUser(updatedUser);
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setView('LOGIN');
  };

  const onCopyrightClick = () => {
    const newCount = copyrightClicks + 1;
    setCopyrightClicks(newCount);
    if (newCount === 5) {
      setView('ADMIN');
      setCopyrightClicks(0);
    }
  };

  return (
    <div className="min-h-screen flex flex-col max-w-md mx-auto bg-white shadow-xl relative">
      {view !== 'AUTH' && view !== 'LOGIN' && view !== 'PERMISSION' && currentUser && (
        <div className="sticky top-0 z-40">
          <Layout 
            title="Earn 0 Investment" 
            userName={currentUser.name || "0" + currentUser.mobile}
            balance={currentUser.balance} 
            currentView={view}
            onNavigate={(v) => setView(v)} 
            onLogout={handleLogout}
          />
          {adminSettings.globalNotification && (
            <div className="bg-yellow-100 text-yellow-800 text-[10px] py-1 px-4 font-bold border-b border-yellow-200 animate-pulse">
              <i className="fas fa-bullhorn mr-2"></i>
              {adminSettings.globalNotification}
            </div>
          )}
        </div>
      )}

      <main className="flex-1 overflow-y-auto pb-16">
        {view === 'AUTH' && <Register onRegister={handleRegister} onSwitch={() => setView('LOGIN')} />}
        {view === 'LOGIN' && <Login onLogin={handleLogin} onSwitch={() => setView('AUTH')} />}
        {view === 'PERMISSION' && currentUser && (
          <PermissionScreen 
            onGranted={() => {
              handleUpdateUser({ ...currentUser, permissionsGranted: true });
              setView('HOME');
            }}
          />
        )}
        {view === 'HOME' && currentUser && (
          <Home 
            user={currentUser} 
            onNavigate={(v) => setView(v)} 
            onUpdate={handleUpdateUser}
            adminSettings={adminSettings}
          />
        )}
        {view === 'WHEEL' && currentUser && (
          <Wheel 
            user={currentUser} 
            onUpdate={handleUpdateUser} 
          />
        )}
        {view === 'PROFILE' && currentUser && (
          <Profile 
            user={currentUser} 
            onUpdate={handleUpdateUser} 
          />
        )}
        {view === 'REFER' && currentUser && (
          <Referral 
            user={currentUser} 
          />
        )}
        {view === 'WITHDRAWAL' && currentUser && (
          <WithdrawalView 
            user={currentUser} 
            onUpdate={handleUpdateUser}
            withdrawals={withdrawals}
            onAddWithdrawal={(w) => setWithdrawals(prev => [w, ...prev])}
          />
        )}
        {view === 'HISTORY' && currentUser && (
          <History 
            withdrawals={withdrawals.filter(w => w.userId === currentUser.id)} 
          />
        )}
        {view === 'ADMIN' && (
          <AdminPanel 
            settings={adminSettings} 
            setSettings={setAdminSettings} 
            withdrawals={withdrawals}
            setWithdrawals={setWithdrawals}
            users={users}
            setUsers={setUsers}
            onClose={() => setView('HOME')}
          />
        )}
      </main>

      <footer className="bg-gray-800 text-white text-xs py-2 text-center fixed bottom-0 left-0 right-0 max-w-md mx-auto z-50">
        <p onClick={onCopyrightClick} className="cursor-pointer">
          @copyright By Magfur Rahman 2026
        </p>
      </footer>
    </div>
  );
};

export default App;

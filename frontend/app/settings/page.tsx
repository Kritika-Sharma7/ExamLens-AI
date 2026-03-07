'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  User, 
  Lock, 
  Bell, 
  Palette, 
  Save,
  Camera,
  Mail,
  Shield,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout';
import { Card, Button, Input, Badge } from '@/components/ui';
import { useAuthStore } from '@/lib/stores/authStore';

const tabs = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'security', label: 'Security', icon: Lock },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'appearance', label: 'Appearance', icon: Palette },
];

export default function SettingsPage() {
  const { user, updateProfile, changePassword, isLoading, error, clearError } = useAuthStore();
  const [activeTab, setActiveTab] = useState('profile');
  const [profileData, setProfileData] = useState({
    name: user?.name || '',
    email: user?.email || '',
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [successMessage, setSuccessMessage] = useState('');

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setSuccessMessage('');
    
    try {
      await updateProfile({ name: profileData.name });
      setSuccessMessage('Profile updated successfully');
    } catch (err) {
      // Error is handled by the store
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setSuccessMessage('');

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      return;
    }

    try {
      await changePassword(passwordData.currentPassword, passwordData.newPassword);
      setSuccessMessage('Password changed successfully');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      // Error is handled by the store
    }
  };

  return (
    <DashboardLayout>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="max-w-4xl mx-auto space-y-6"
      >
        <div>
          <h1 className="text-3xl font-bold text-white">Settings</h1>
          <p className="text-dark-400 mt-1">Manage your account and preferences</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Tabs */}
          <Card className="p-2 lg:w-56 flex-shrink-0">
            <div className="flex lg:flex-col gap-1">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all text-left ${
                    activeTab === tab.id
                      ? 'bg-accent-purple text-white'
                      : 'text-dark-400 hover:text-white hover:bg-dark-700/50'
                  }`}
                >
                  <tab.icon className="w-5 h-5" />
                  {tab.label}
                </button>
              ))}
            </div>
          </Card>

          {/* Content */}
          <Card className="flex-1 p-6">
            {successMessage && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 p-4 bg-status-success/10 border border-status-success/20 rounded-lg"
              >
                <p className="text-status-success text-sm">{successMessage}</p>
              </motion.div>
            )}

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6 p-4 bg-status-error/10 border border-status-error/20 rounded-lg"
              >
                <p className="text-status-error text-sm">{error}</p>
              </motion.div>
            )}

            {activeTab === 'profile' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <h2 className="text-xl font-semibold text-white mb-6">Profile Settings</h2>
                
                {/* Avatar */}
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-br from-accent-purple to-accent-blue flex items-center justify-center text-white text-2xl font-bold">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div>
                    <p className="text-dark-400 text-sm mb-2">Profile Photo</p>
                    <Button variant="outline" size="sm">
                      <Camera className="w-4 h-4 mr-2" />
                      Change Photo
                    </Button>
                  </div>
                </div>

                <form onSubmit={handleProfileUpdate} className="space-y-6">
                  <Input
                    label="Full Name"
                    value={profileData.name}
                    onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                    icon={<User className="w-5 h-5" />}
                  />
                  
                  <div>
                    <label className="block text-sm font-medium text-dark-200 mb-2">
                      Email Address
                    </label>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 px-4 py-3 bg-dark-800/50 border border-dark-700 rounded-xl text-dark-400">
                        <div className="flex items-center gap-2">
                          <Mail className="w-5 h-5" />
                          {user?.email}
                        </div>
                      </div>
                      <Badge variant="success" size="sm">Verified</Badge>
                    </div>
                    <p className="text-xs text-dark-500 mt-1">Email cannot be changed</p>
                  </div>

                  <div className="pt-4">
                    <Button type="submit" variant="primary" loading={isLoading}>
                      <Save className="w-4 h-4 mr-2" />
                      Save Changes
                    </Button>
                  </div>
                </form>
              </motion.div>
            )}

            {activeTab === 'security' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <h2 className="text-xl font-semibold text-white mb-6">Security Settings</h2>
                
                <div className="mb-8 p-4 bg-dark-800/50 rounded-xl border border-dark-700">
                  <div className="flex items-center gap-3">
                    <Shield className="w-5 h-5 text-accent-purple" />
                    <div>
                      <p className="text-white font-medium">Account Security</p>
                      <p className="text-sm text-dark-400">
                        {user?.provider === 'GOOGLE' 
                          ? 'Your account is secured with Google authentication'
                          : 'Your account is secured with email and password'
                        }
                      </p>
                    </div>
                  </div>
                </div>

                {user?.provider === 'LOCAL' && (
                  <form onSubmit={handlePasswordChange} className="space-y-6">
                    <h3 className="text-lg font-medium text-white">Change Password</h3>
                    
                    <Input
                      label="Current Password"
                      type="password"
                      value={passwordData.currentPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                      icon={<Lock className="w-5 h-5" />}
                      required
                    />
                    
                    <Input
                      label="New Password"
                      type="password"
                      value={passwordData.newPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                      icon={<Lock className="w-5 h-5" />}
                      required
                    />
                    
                    <Input
                      label="Confirm New Password"
                      type="password"
                      value={passwordData.confirmPassword}
                      onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                      icon={<Lock className="w-5 h-5" />}
                      required
                    />

                    {passwordData.newPassword && passwordData.confirmPassword && 
                     passwordData.newPassword !== passwordData.confirmPassword && (
                      <p className="text-status-error text-sm">Passwords do not match</p>
                    )}

                    <div className="pt-4">
                      <Button 
                        type="submit" 
                        variant="primary" 
                        loading={isLoading}
                        disabled={passwordData.newPassword !== passwordData.confirmPassword}
                      >
                        <Lock className="w-4 h-4 mr-2" />
                        Update Password
                      </Button>
                    </div>
                  </form>
                )}
              </motion.div>
            )}

            {activeTab === 'notifications' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <h2 className="text-xl font-semibold text-white mb-6">Notification Preferences</h2>
                <p className="text-dark-400">Notification settings coming soon...</p>
              </motion.div>
            )}

            {activeTab === 'appearance' && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <h2 className="text-xl font-semibold text-white mb-6">Appearance Settings</h2>
                <p className="text-dark-400">Appearance settings coming soon...</p>
              </motion.div>
            )}
          </Card>
        </div>
      </motion.div>
    </DashboardLayout>
  );
}

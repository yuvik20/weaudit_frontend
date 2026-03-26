import React from 'react';
import { Badge, Dropdown } from 'antd';
import type { MenuProps } from 'antd';
import { UserOutlined, LogoutOutlined } from '@ant-design/icons';
import { Bell, ChevronDown, Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/authContext';
import { useNavigate } from 'react-router-dom';
import { NotificationCenter } from './NotificationCenter';
import { APP_HEADER_HEIGHT, APP_LAYOUT_DIVIDER_COLOR } from '../layout/appLayout.constants';


const Header: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = React.useState(0);

  const userName = user?.name || 'User';
  const userInitials = userName
    .split(' ')
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'U';
  const userRole = user?.role?.[0] || 'viewer';
  const tenantLabel = user?.scope === 'platform' ? 'platform' : (user?.tenant?.slug || 'tenant');


  const menuItems: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: 'Profile Settings',
      onClick: () => {
        navigate('/profile-settings');
      },
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: 'Logout',
      danger: true,
      onClick: () => {
        void logout();
      },
    },
  ];


  return (
    <header className="sticky top-0 z-40 w-full">
      <div className={`relative backdrop-blur-xl border-b transition-colors duration-300 ${
        theme === 'dark' 
          ? 'bg-dark-900/80' 
          : 'bg-white/80'
      }`} style={{ height: APP_HEADER_HEIGHT, borderBottomColor: APP_LAYOUT_DIVIDER_COLOR }}>
        <div className="flex h-full items-center justify-between px-6">
          <div />

          {/* Right Section - Actions & User */}
          <div className="flex items-center gap-3">
            {/* Notifications */}
            <Dropdown
              trigger={['click']}
              placement="bottomRight"
              dropdownRender={() => <NotificationCenter onUnreadCountChange={setUnreadCount} />}
            >
              <button
                className={`relative p-2.5 rounded-xl border transition-all duration-300 group ${
                  theme === 'dark'
                    ? 'bg-dark-800/50 border-white/5 text-dark-400 hover:text-white hover:bg-dark-700/50 hover:border-white/10'
                    : 'bg-white/50 border-black/5 text-dark-500 hover:text-dark-900 hover:bg-white hover:border-black/10'
                }`}
                title="Notifications"
              >
                <Badge count={unreadCount} size="small" overflowCount={99} offset={[-2, 2]}>
                  <Bell
                    className={`w-5 h-5 transition-colors duration-300 ${
                      theme === 'dark'
                        ? 'text-dark-400 group-hover:text-white'
                        : 'text-dark-500 group-hover:text-dark-900'
                    }`}
                  />
                </Badge>
                <div
                  className={`absolute inset-0 rounded-xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 -z-10 ${
                    theme === 'dark' ? 'bg-primary-500/20' : 'bg-primary-500/15'
                  }`}
                />
              </button>
            </Dropdown>

            {/* Theme Toggle */}
            <button 
              onClick={toggleTheme}
              className={`relative p-2.5 rounded-xl border transition-all duration-300 group ${
                theme === 'dark'
                  ? 'bg-dark-800/50 border-white/5 text-dark-400 hover:text-white hover:bg-dark-700/50 hover:border-white/10'
                  : 'bg-white/50 border-black/5 text-dark-500 hover:text-dark-900 hover:bg-white hover:border-black/10'
              }`}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5 group-hover:rotate-45 transition-transform duration-500" />
              ) : (
                <Moon className="w-5 h-5 group-hover:-rotate-12 transition-transform duration-500" />
              )}
              <div className={`absolute inset-0 rounded-xl blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 -z-10 ${
                theme === 'dark' ? 'bg-amber-500/20' : 'bg-indigo-500/20'
              }`} />
            </button>

            {/* Divider */}
            <div className={`w-px h-8 mx-2 ${theme === 'dark' ? 'bg-white/10' : 'bg-black/10'}`} />

            {/* User Profile Dropdown */}
            <Dropdown menu={{ items: menuItems }} trigger={['click']} placement="bottomRight">
              <button className={`flex items-center gap-3 pl-3 pr-4 py-2 rounded-xl border transition-all duration-300 group ${
                theme === 'dark'
                  ? 'bg-dark-800/50 border-white/5 hover:bg-dark-700/50 hover:border-white/10'
                  : 'bg-white/50 border-black/5 hover:bg-white hover:border-black/10'
              }`}>
                {/* Avatar */}
                <div className="relative">
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary-400 to-accent-500 
                                flex items-center justify-center shadow-lg">
                    <span className="text-sm font-bold text-white">
                      {userInitials}
                    </span>
                  </div>
                  {/* Online indicator */}
                  <span className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-green-500 rounded-full border-2 ${
                    theme === 'dark' ? 'border-dark-900' : 'border-white'
                  }`} />
                </div>
                
                {/* User Info */}
                <div className="hidden md:block text-left">
                  <p className={`text-sm font-semibold leading-tight ${
                    theme === 'dark' ? 'text-white' : 'text-dark-900'
                  }`}>
                    {userName}
                  </p>
                  <p className={`text-xs ${theme === 'dark' ? 'text-dark-400' : 'text-dark-500'}`}>
                    {userRole} • {tenantLabel}
                  </p>

                </div>
                
                {/* Dropdown Arrow */}
                <ChevronDown className={`w-4 h-4 transition-colors duration-300 ${
                  theme === 'dark' 
                    ? 'text-dark-400 group-hover:text-white' 
                    : 'text-dark-500 group-hover:text-dark-900'
                }`} />
              </button>
            </Dropdown>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;

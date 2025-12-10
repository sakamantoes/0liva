import React from 'react';
import { NavLink } from 'react-router-dom';
import { ShieldCheckIcon, CpuChipIcon, ChartBarIcon, DocumentChartBarIcon } from '@heroicons/react/24/outline';

const Navigation = () => {
  const navItems = [
    { to: '/', label: 'Dashboard', icon: ShieldCheckIcon },
    { to: '/protocols', label: 'Protocols', icon: CpuChipIcon },
    { to: '/testing', label: 'Testing', icon: ChartBarIcon },
    { to: '/reports', label: 'Reports', icon: DocumentChartBarIcon },
  ];

  return (
    <nav className="bg-white shadow-lg fixed w-full z-10 top-0 left-0">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-2">
            <ShieldCheckIcon className="h-8 w-8 text-blue-600" />
            <span className="text-xl font-bold text-gray-800">
              Encryption Evaluator
            </span>
          </div>
          
          <div className="flex space-x-4">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  }`
                }
              >
                <item.icon className="h-5 w-5" />
                <span className="font-medium">{item.label}</span>
              </NavLink>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;
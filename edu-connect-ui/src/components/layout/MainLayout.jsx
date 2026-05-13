import React from 'react';
import { Outlet } from 'react-router-dom';
import TopNavBar from './TopNavBar';
import SideNavBar from './SideNavBar';

const MainLayout = () => {
  return (
    <div className="bg-background text-on-background min-h-screen flex flex-col font-body-md text-body-md antialiased">
      <TopNavBar />
      
      <div className="flex flex-1 overflow-hidden pt-16">
        <SideNavBar />
        
        {/* Main Content Area */}
        {/* On md screens, padding left 64 (256px) to accommodate the fixed sidebar */}
        <main className="flex-1 md:ml-64 flex flex-col pb-16 md:pb-0 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default MainLayout;

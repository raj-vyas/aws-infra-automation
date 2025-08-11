import React, { useState } from 'react';
import Layout from './Layout';
import Dashboard from './Dashboard';
import CreateInfraModal from './CreateInfraModal';
import { FileText, Settings, Activity } from 'lucide-react';

const MainApp: React.FC = () => {
  const [currentPage, setCurrentPage] = useState('dashboard');
  const [showCreateModal, setShowCreateModal] = useState(false);

  const handleCreateInfra = () => {
    setShowCreateModal(true);
  };

  const handleModalClose = () => {
    setShowCreateModal(false);
  };

  const handleModalSuccess = () => {
    setShowCreateModal(false);
    setCurrentPage('dashboard');
    // Refresh dashboard data
    window.location.reload();
  };

  const renderPageContent = () => {
    switch (currentPage) {
      case 'dashboard':
        return <Dashboard onCreateInfra={handleCreateInfra} />;
      
      case 'create':
        handleCreateInfra();
        return <Dashboard onCreateInfra={handleCreateInfra} />;
      
      case 'logs':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <Activity className="w-8 h-8 text-aws-orange" />
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Deployment Logs
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  View all infrastructure deployment activities
                </p>
              </div>
            </div>
            
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-12 text-center">
              <FileText className="w-16 h-16 text-gray-400 mx-auto mb-6" />
              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-3">
                No logs available
              </h3>
              <p className="text-gray-600 dark:text-gray-400 max-w-md mx-auto">
                Deployment logs will appear here once you start creating infrastructure. 
                All activities will be tracked and displayed in real-time.
              </p>
            </div>
          </div>
        );
      
      case 'settings':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <Settings className="w-8 h-8 text-aws-orange" />
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  Settings
                </h2>
                <p className="text-gray-600 dark:text-gray-400">
                  Configure your AWS infrastructure automation platform
                </p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  AWS Configuration
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Configure default AWS settings and credentials
                </p>
                <button className="px-4 py-2 bg-aws-orange text-white rounded-lg hover:bg-orange-600 transition-colors">
                  Configure AWS
                </button>
              </div>
              
              <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                  Notifications
                </h3>
                <p className="text-gray-600 dark:text-gray-400 mb-4">
                  Manage email and webhook notifications
                </p>
                <button className="px-4 py-2 bg-aws-orange text-white rounded-lg hover:bg-orange-600 transition-colors">
                  Setup Notifications
                </button>
              </div>
            </div>
          </div>
        );
      
      default:
        return <Dashboard onCreateInfra={handleCreateInfra} />;
    }
  };

  return (
    <>
      <Layout currentPage={currentPage} onPageChange={setCurrentPage}>
        {renderPageContent()}
      </Layout>
      
      {showCreateModal && (
        <CreateInfraModal
          isOpen={showCreateModal}
          onClose={handleModalClose}
          onSuccess={handleModalSuccess}
        />
      )}
    </>
  );
};

export default MainApp;
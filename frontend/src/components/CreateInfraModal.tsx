import React, { useState, useEffect } from 'react';
import { X, Cloud, Server, DollarSign, Key, AlertCircle } from 'lucide-react';
import { api } from '../services/api';

interface CreateInfraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

interface AWSData {
  instanceTypes: Array<{
    id: string;
    name: string;
    vcpu: number;
    memory: number;
    freeTier: boolean;
    price: number;
  }>;
  amis: {
    ubuntu: Array<{ id: string; name: string }>;
    amazon: Array<{ id: string; name: string }>;
    windows: Array<{ id: string; name: string }>;
  };
}

const CreateInfraModal: React.FC<CreateInfraModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Step 1: AWS Credentials
  const [credentials, setCredentials] = useState({
    accessKeyId: '',
    secretAccessKey: ''
  });
  const [, setCredentialsVerified] = useState(false);
  const [regions, setRegions] = useState<Array<{ value: string; label: string }>>([]);
  
  // Step 2: Project Info
  const [projectInfo, setProjectInfo] = useState({
    projectName: '',
    environment: 'dev' as 'dev' | 'staging' | 'prod',
    region: '',
    securityGroupName: '',
    elasticIpName: ''
  });
  
  // Step 3: Instance Configuration
  const [instanceConfig, setInstanceConfig] = useState({
    osType: '',
    amiId: '',
    instanceType: '',
    installNodejs: false,
    nodejsVersion: '20',
    installPhp: false,
    phpVersion: '8.2'
  });
  
  const [awsData, setAwsData] = useState<AWSData | null>(null);
  const [estimatedCost, setEstimatedCost] = useState(0);

  useEffect(() => {
    if (!isOpen) {
      resetForm();
    }
  }, [isOpen]);

  const resetForm = () => {
    setStep(1);
    setCredentials({ accessKeyId: '', secretAccessKey: '' });
    setCredentialsVerified(false);
    setProjectInfo({ projectName: '', environment: 'dev', region: '', securityGroupName: '', elasticIpName: '' });
    setInstanceConfig({ osType: '', amiId: '', instanceType: '', installNodejs: false, nodejsVersion: '20', installPhp: false, phpVersion: '8.2' });
    setAwsData(null);
    setEstimatedCost(0);
    setError('');
  };

  const handleCredentialsSubmit = async () => {
    setLoading(true);
    setError('');
    
    try {
      await api.post('/aws/credentials', { ...credentials, region: 'us-east-1' });
      const regionsResponse = await api.get('/aws/regions');
      setRegions(regionsResponse.data);
      setCredentialsVerified(true);
      setStep(2);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to verify AWS credentials');
    } finally {
      setLoading(false);
    }
  };

  const handleProjectInfoSubmit = async () => {
    if (!projectInfo.projectName.trim()) {
      setError('Project name is required');
      return;
    }
    
    // Set default region if none selected
    const region = projectInfo.region || 'us-east-1';
    if (!projectInfo.region) {
      setProjectInfo(prev => ({ ...prev, region }));
    }
    
    setLoading(true);
    setError('');
    
    try {
      const response = await api.get(`/aws/data/${region}`);
      setAwsData(response.data);
      setStep(3);
    } catch (err: any) {
      // Fallback data if API fails
      const fallbackData = {
        instanceTypes: [
          { id: 't2.micro', name: 't2.micro', vcpu: 1, memory: 1, freeTier: true, price: 0 },
          { id: 't2.small', name: 't2.small', vcpu: 1, memory: 2, freeTier: false, price: 17 },
          { id: 't3.micro', name: 't3.micro', vcpu: 2, memory: 1, freeTier: false, price: 8.5 }
        ],
        amis: {
          ubuntu: [
            { id: 'ami-0c02fb55956c7d316', name: '24.04 LTS' },
            { id: 'ami-0e86e20dae90b2c6f', name: '22.04 LTS' },
            { id: 'ami-0a634ae95e11c6f91', name: '20.04 LTS' }
          ],
          amazon: [
            { id: 'ami-0c02fb55956c7d316', name: '2023' },
            { id: 'ami-0e86e20dae90b2c6f', name: '2' }
          ],
          windows: [
            { id: 'ami-0c02fb55956c7d316', name: '2022' },
            { id: 'ami-0e86e20dae90b2c6f', name: '2019' }
          ]
        }
      };
      setAwsData(fallbackData);
      setStep(3);
    } finally {
      setLoading(false);
    }
  };

  const handleInstanceConfigChange = async (field: string, value: string | boolean) => {
    setInstanceConfig(prev => ({ ...prev, [field]: value }));
    
    if (field === 'instanceType' && typeof value === 'string' && value) {
      try {
        const response = await api.post('/infrastructure/estimate-cost', { instanceType: value });
        setEstimatedCost(response.data.cost);
      } catch (err) {
        console.error('Failed to estimate cost:', err);
      }
    }
  };

  const handleSubmit = async () => {
    setLoading(true);
    setError('');
    
    try {
      const payload = {
        projectName: projectInfo.projectName,
        environment: projectInfo.environment,
        region: projectInfo.region,
        osType: instanceConfig.osType,
        instanceType: instanceConfig.instanceType,
        amiId: instanceConfig.amiId,
        securityGroupName: projectInfo.securityGroupName,
        elasticIpName: projectInfo.elasticIpName,
        installNodejs: instanceConfig.installNodejs,
        nodejsVersion: instanceConfig.nodejsVersion,
        installPhp: instanceConfig.installPhp,
        phpVersion: instanceConfig.phpVersion
      };
      
      await api.post('/infrastructure', payload);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create infrastructure');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-900">Create Infrastructure</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          {/* Progress Steps */}
          <div className="flex items-center justify-center mb-8">
            {[1, 2, 3].map((stepNum) => (
              <React.Fragment key={stepNum}>
                <div className={`flex items-center justify-center w-8 h-8 rounded-full ${
                  step >= stepNum ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-600'
                }`}>
                  {stepNum}
                </div>
                {stepNum < 3 && (
                  <div className={`w-16 h-1 mx-2 ${
                    step > stepNum ? 'bg-blue-600' : 'bg-gray-200'
                  }`} />
                )}
              </React.Fragment>
            ))}
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md flex items-center">
              <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
              <span className="text-red-700">{error}</span>
            </div>
          )}

          {/* Step 1: AWS Credentials */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="text-center mb-6">
                <Key className="w-12 h-12 text-blue-600 mx-auto mb-2" />
                <h3 className="text-lg font-medium text-gray-900">AWS Credentials</h3>
                <p className="text-sm text-gray-600">
                  Enter your AWS credentials. Required permissions: EC2, S3, RDS, IAM Full Access
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Access Key ID
                </label>
                <input
                  type="text"
                  value={credentials.accessKeyId}
                  onChange={(e) => setCredentials(prev => ({ ...prev, accessKeyId: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="AKIA..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Secret Access Key
                </label>
                <input
                  type="password"
                  value={credentials.secretAccessKey}
                  onChange={(e) => setCredentials(prev => ({ ...prev, secretAccessKey: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter secret key"
                />
              </div>



              <button
                onClick={handleCredentialsSubmit}
                disabled={loading || !credentials.accessKeyId || !credentials.secretAccessKey}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Verifying...' : 'Verify & Continue'}
              </button>
            </div>
          )}

          {/* Step 2: Project Information */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="text-center mb-6">
                <Cloud className="w-12 h-12 text-blue-600 mx-auto mb-2" />
                <h3 className="text-lg font-medium text-gray-900">Project Information</h3>
                <p className="text-sm text-gray-600">Configure your project details</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  value={projectInfo.projectName}
                  onChange={(e) => setProjectInfo(prev => ({ ...prev, projectName: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="my-project"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Environment
                </label>
                <select
                  value={projectInfo.environment}
                  onChange={(e) => setProjectInfo(prev => ({ ...prev, environment: e.target.value as 'dev' | 'staging' | 'prod' }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="dev">Development</option>
                  <option value="staging">Staging</option>
                  <option value="prod">Production</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  AWS Region
                </label>
                <select
                  value={projectInfo.region || 'us-east-1'}
                  onChange={(e) => setProjectInfo(prev => ({ ...prev, region: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="us-east-1">US East (N. Virginia)</option>
                  <option value="us-west-2">US West (Oregon)</option>
                  <option value="eu-west-1">Europe (Ireland)</option>
                  <option value="ap-south-1">Asia Pacific (Mumbai)</option>
                  {regions.map(region => (
                    <option key={region.value} value={region.value}>
                      {region.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Security Group Name (Optional)
                </label>
                <input
                  type="text"
                  value={projectInfo.securityGroupName}
                  onChange={(e) => setProjectInfo(prev => ({ ...prev, securityGroupName: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={`${projectInfo.projectName}-${projectInfo.environment}-sg`}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Elastic IP Name (Optional)
                </label>
                <input
                  type="text"
                  value={projectInfo.elasticIpName}
                  onChange={(e) => setProjectInfo(prev => ({ ...prev, elasticIpName: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder={`${projectInfo.projectName}-${projectInfo.environment}-eip`}
                />
              </div>

              <div className="bg-blue-50 p-3 rounded-md">
                <p className="text-sm text-blue-700">
                  <strong>Generated Names:</strong><br />
                  Key Pair: {projectInfo.projectName}-{projectInfo.environment}-key<br />
                  Security Group: {projectInfo.securityGroupName || `${projectInfo.projectName}-${projectInfo.environment}-sg`}<br />
                  Elastic IP: {projectInfo.elasticIpName || `${projectInfo.projectName}-${projectInfo.environment}-eip`}
                </p>
              </div>

              <button
                onClick={handleProjectInfoSubmit}
                disabled={loading || !projectInfo.projectName.trim()}
                className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Loading...' : 'Continue'}
              </button>
            </div>
          )}

          {/* Step 3: Instance Configuration */}
          {step === 3 && awsData && (
            <div className="space-y-4">
              <div className="text-center mb-6">
                <Server className="w-12 h-12 text-blue-600 mx-auto mb-2" />
                <h3 className="text-lg font-medium text-gray-900">Instance Configuration</h3>
                <p className="text-sm text-gray-600">Select your instance specifications</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Operating System
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {Object.entries(awsData.amis).map(([key, amis]) => (
                    <button
                      key={key}
                      onClick={() => {
                        handleInstanceConfigChange('osType', key);
                        handleInstanceConfigChange('amiId', amis[0]?.id || '');
                      }}
                      className={`p-3 border rounded-md text-center ${
                        instanceConfig.osType === key
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      <div className="font-medium capitalize">
                        {key === 'amazon' ? 'Amazon Linux' : key}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {instanceConfig.osType && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    OS Version *
                  </label>
                  <select
                    value={instanceConfig.amiId}
                    onChange={(e) => handleInstanceConfigChange('amiId', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    {awsData.amis[instanceConfig.osType as keyof typeof awsData.amis]?.map(ami => (
                      <option key={ami.id} value={ami.id}>
                        {ami.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {instanceConfig.osType && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Software Installation (Optional)
                  </label>
                  
                  <div className="space-y-3">
                    <div>
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={instanceConfig.installNodejs}
                          onChange={(e) => handleInstanceConfigChange('installNodejs', e.target.checked)}
                          className="mr-2"
                        />
                        <span className="text-sm font-medium">Install Node.js</span>
                      </label>
                      {instanceConfig.installNodejs && (
                        <select
                          value={instanceConfig.nodejsVersion}
                          onChange={(e) => handleInstanceConfigChange('nodejsVersion', e.target.value)}
                          className="mt-1 ml-6 px-2 py-1 border border-gray-300 rounded text-sm"
                        >
                          <option value="18">Node.js 18 LTS</option>
                          <option value="20">Node.js 20 LTS</option>
                          <option value="21">Node.js 21 Latest</option>
                        </select>
                      )}
                    </div>

                    <div>
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          checked={instanceConfig.installPhp}
                          onChange={(e) => handleInstanceConfigChange('installPhp', e.target.checked)}
                          className="mr-2"
                        />
                        <span className="text-sm font-medium">Install PHP</span>
                      </label>
                      {instanceConfig.installPhp && (
                        <select
                          value={instanceConfig.phpVersion}
                          onChange={(e) => handleInstanceConfigChange('phpVersion', e.target.value)}
                          className="mt-1 ml-6 px-2 py-1 border border-gray-300 rounded text-sm"
                        >
                          <option value="8.1">PHP 8.1</option>
                          <option value="8.2">PHP 8.2</option>
                          <option value="8.3">PHP 8.3</option>
                        </select>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Instance Type
                </label>
                <div className="space-y-2">
                  {awsData.instanceTypes.map(instance => (
                    <button
                      key={instance.id}
                      onClick={() => handleInstanceConfigChange('instanceType', instance.id)}
                      className={`w-full p-3 border rounded-md text-left ${
                        instanceConfig.instanceType === instance.id
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <div className="font-medium">{instance.name}</div>
                          <div className="text-sm text-gray-500">
                            {instance.vcpu} vCPU, {instance.memory} GB RAM
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`text-sm font-medium ${instance.freeTier ? 'text-green-600' : 'text-gray-600'}`}>
                            {instance.freeTier ? 'Free Tier' : 'Paid Instance'}
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {instanceConfig.instanceType && (
                <div className="bg-green-50 p-4 rounded-md">
                  <div className="flex items-center">
                    <DollarSign className="w-5 h-5 text-green-600 mr-2" />
                    <div>
                      <div className="font-medium text-green-800">Pricing</div>
                      <div className="text-lg font-bold text-green-600">
                        {estimatedCost === 0 ? 'Free Tier Eligible' : 'See AWS Pricing Calculator'}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">
                        Actual costs vary by region and usage
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex space-x-3">
                <button
                  onClick={() => setStep(2)}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400"
                >
                  Back
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={loading || !instanceConfig.osType || !instanceConfig.instanceType}
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Creating...' : 'Create Infrastructure'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CreateInfraModal;
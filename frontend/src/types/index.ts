export interface User {
  id: number;
  username: string;
}

export interface Infrastructure {
  id: number;
  project_name: string;
  environment: 'dev' | 'staging' | 'prod';
  instance_type: string;
  region: string;
  status: 'pending' | 'active' | 'failed' | 'destroyed';
  created_at: string;
  public_ip?: string;
  os_type: string;
  key_pair_name: string;
}

export interface AWSData {
  regions: Array<{ value: string; label: string }>;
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

export interface CreateInfraRequest {
  projectName: string;
  environment: 'dev' | 'staging' | 'prod';
  region: string;
  osType: string;
  instanceType: string;
  amiId: string;
  securityGroupName?: string;
  elasticIpName?: string;
}
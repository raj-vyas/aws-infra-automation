const AWS = require('aws-sdk');

class AWSService {
  constructor() {
    this.ec2 = null;
    this.credentials = null;
    this.credentialsSet = false;
  }

  setCredentials(accessKeyId, secretAccessKey, region) {
    this.credentials = { accessKeyId, secretAccessKey, region };
    AWS.config.update({
      accessKeyId,
      secretAccessKey,
      region
    });
    
    this.ec2 = new AWS.EC2({ region });
    this.credentialsSet = true;
  }

  async verifyCredentials() {
    if (!this.ec2) throw new Error('AWS credentials not set');
    
    try {
      await this.ec2.describeRegions().promise();
      this.credentialsSet = true;
      return { success: true };
    } catch (error) {
      this.credentialsSet = false;
      return { success: false, error: error.message };
    }
  }

  async getRegions() {
    try {
      // Always try to fetch real regions from AWS
      const ec2 = new AWS.EC2({ region: 'us-east-1', ...this.credentials });
      const result = await ec2.describeRegions().promise();
      return result.Regions
        .map(region => ({
          value: region.RegionName,
          label: this.getRegionDisplayName(region.RegionName)
        }))
        .sort((a, b) => a.label.localeCompare(b.label));
    } catch (error) {
      console.error('Error fetching regions:', error);
      // Minimal fallback only if AWS API fails
      return [
        { value: 'us-east-1', label: 'US East (N. Virginia)' },
        { value: 'us-west-2', label: 'US West (Oregon)' },
        { value: 'eu-west-1', label: 'Europe (Ireland)' }
      ];
    }
  }

  getRegionDisplayName(regionCode) {
    const regionNames = {
      'us-east-1': 'US East (N. Virginia)',
      'us-east-2': 'US East (Ohio)',
      'us-west-1': 'US West (N. California)',
      'us-west-2': 'US West (Oregon)',
      'eu-west-1': 'Europe (Ireland)',
      'eu-west-2': 'Europe (London)',
      'eu-west-3': 'Europe (Paris)',
      'eu-central-1': 'Europe (Frankfurt)',
      'ap-south-1': 'Asia Pacific (Mumbai)',
      'ap-southeast-1': 'Asia Pacific (Singapore)',
      'ap-southeast-2': 'Asia Pacific (Sydney)',
      'ap-northeast-1': 'Asia Pacific (Tokyo)',
      'ap-northeast-2': 'Asia Pacific (Seoul)',
      'ca-central-1': 'Canada (Central)',
      'sa-east-1': 'South America (São Paulo)'
    };
    return regionNames[regionCode] || regionCode;
  }

  async getInstanceTypes(region) {
    if (!this.credentialsSet) {
      return [
        { id: 't2.micro', name: 't2.micro', vcpu: 1, memory: 1, freeTier: true },
        { id: 't2.small', name: 't2.small', vcpu: 1, memory: 2, freeTier: false },
        { id: 't3.micro', name: 't3.micro', vcpu: 2, memory: 1, freeTier: false }
      ];
    }
    
    const ec2 = new AWS.EC2({ region, ...this.credentials });
    
    try {
      // Fetch ALL available instance types dynamically
      const result = await ec2.describeInstanceTypes({
        Filters: [
          { Name: 'instance-type', Values: ['t2.*', 't3.*', 't3a.*', 'm5.*', 'c5.*'] }
        ],
        MaxResults: 50
      }).promise();
      
      const instanceTypes = [];
      result.InstanceTypes.forEach(type => {
        instanceTypes.push({
          id: type.InstanceType,
          name: type.InstanceType,
          vcpu: type.VCpuInfo.DefaultVCpus,
          memory: Math.round(type.MemoryInfo.SizeInMiB / 1024),
          freeTier: type.InstanceType === 't2.micro'
        });
      });
      
      // Sort by name for better UX
      return instanceTypes.sort((a, b) => a.name.localeCompare(b.name));
    } catch (error) {
      console.error('Error fetching instance types:', error);
      return [
        { id: 't2.micro', name: 't2.micro', vcpu: 1, memory: 1, freeTier: true },
        { id: 't2.small', name: 't2.small', vcpu: 1, memory: 2, freeTier: false }
      ];
    }
  }

  // Removed fake pricing - AWS Pricing API would be needed for real prices

  async getAMIs(region) {
    if (!this.credentialsSet) {
      return {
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
      };
    }
    
    const ec2 = new AWS.EC2({ region, ...this.credentials });
    
    try {
      const [ubuntu, amazonLinux, windows] = await Promise.all([
        ec2.describeImages({
          Owners: ['099720109477'],
          Filters: [
            { Name: 'name', Values: [
              'ubuntu/images/hvm-ssd/ubuntu-jammy-22.04-amd64-server-*',
              'ubuntu/images/hvm-ssd/ubuntu-focal-20.04-amd64-server-*',
              'ubuntu/images/hvm-ssd/ubuntu-noble-24.04-amd64-server-*'
            ]},
            { Name: 'state', Values: ['available'] }
          ],
          MaxResults: 20
        }).promise(),
        ec2.describeImages({
          Owners: ['amazon'],
          Filters: [
            { Name: 'name', Values: ['al2023-ami-*-x86_64', 'amzn2-ami-hvm-*-x86_64-gp2'] },
            { Name: 'state', Values: ['available'] }
          ],
          MaxResults: 20
        }).promise(),
        ec2.describeImages({
          Owners: ['amazon'],
          Filters: [
            { Name: 'name', Values: ['Windows_Server-*-English-Full-Base-*'] },
            { Name: 'state', Values: ['available'] }
          ],
          MaxResults: 20
        }).promise()
      ]);

      // Sort by creation date and get latest versions
      const sortByDate = (images) => images.sort((a, b) => new Date(b.CreationDate) - new Date(a.CreationDate));
      
      const ubuntuSorted = sortByDate(ubuntu.Images);
      const amazonSorted = sortByDate(amazonLinux.Images);
      const windowsSorted = sortByDate(windows.Images);

      // Group by version and get latest of each
      const ubuntuVersions = {};
      ubuntuSorted.forEach(img => {
        if (img.Name.includes('24.04') && !ubuntuVersions['24.04']) ubuntuVersions['24.04'] = { id: img.ImageId, name: '24.04 LTS' };
        if (img.Name.includes('22.04') && !ubuntuVersions['22.04']) ubuntuVersions['22.04'] = { id: img.ImageId, name: '22.04 LTS' };
        if (img.Name.includes('20.04') && !ubuntuVersions['20.04']) ubuntuVersions['20.04'] = { id: img.ImageId, name: '20.04 LTS' };
      });
      
      // Fallback if no Ubuntu versions found
      const ubuntuAmis = Object.values(ubuntuVersions).length > 0 ? Object.values(ubuntuVersions) : [
        { id: 'ami-0c02fb55956c7d316', name: '24.04 LTS' },
        { id: 'ami-0e86e20dae90b2c6f', name: '22.04 LTS' },
        { id: 'ami-0a634ae95e11c6f91', name: '20.04 LTS' }
      ];
      
      return {
        ubuntu: ubuntuAmis,
        amazon: amazonSorted.length > 0 ? amazonSorted.slice(0, 3).map(img => {
          const name = img.Name.includes('al2023') ? '2023' :
                      img.Name.includes('amzn2') ? '2' :
                      'Latest';
          return { id: img.ImageId, name };
        }) : [
          { id: 'ami-0c02fb55956c7d316', name: '2023' },
          { id: 'ami-0e86e20dae90b2c6f', name: '2' }
        ],
        windows: windowsSorted.length > 0 ? windowsSorted.slice(0, 3).map(img => {
          const name = img.Name.includes('2022') ? '2022' :
                      img.Name.includes('2019') ? '2019' :
                      img.Name.includes('2016') ? '2016' :
                      'Latest';
          return { id: img.ImageId, name };
        }) : [
          { id: 'ami-0c02fb55956c7d316', name: '2022' },
          { id: 'ami-0e86e20dae90b2c6f', name: '2019' }
        ]
      };
    } catch (error) {
      console.error('Error fetching AMIs:', error);
      return {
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
      };
    }
  }

  async createKeyPair(keyName, region) {
    const ec2 = new AWS.EC2({ region, ...this.credentials });
    
    try {
      // Check if key pair already exists
      try {
        await ec2.describeKeyPairs({ KeyNames: [keyName] }).promise();
        // If we reach here, key pair exists - delete it first
        await ec2.deleteKeyPair({ KeyName: keyName }).promise();
      } catch (error) {
        // Key pair doesn't exist, which is what we want
      }
      
      const result = await ec2.createKeyPair({ KeyName: keyName }).promise();
      return {
        success: true,
        keyName: result.KeyName,
        keyMaterial: result.KeyMaterial
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  async checkQuotas(region) {
    const ec2 = new AWS.EC2({ region, ...this.credentials });
    
    try {
      // Check running instances
      const instances = await ec2.describeInstances({
        Filters: [{ Name: 'instance-state-name', Values: ['running', 'pending'] }]
      }).promise();
      
      let runningCount = 0;
      instances.Reservations.forEach(res => {
        runningCount += res.Instances.length;
      });
      
      // Check Elastic IPs
      const addresses = await ec2.describeAddresses().promise();
      
      return {
        success: true,
        runningInstances: runningCount,
        elasticIPs: addresses.Addresses.length,
        warnings: [
          runningCount >= 18 ? 'Warning: Approaching EC2 instance limit (20)' : null,
          addresses.Addresses.length >= 4 ? 'Warning: Approaching Elastic IP limit (5)' : null
        ].filter(Boolean)
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  generateUserData(params) {
    const { installNodejs, nodejsVersion, installPhp, phpVersion, osType } = params;
    
    if (!installNodejs && !installPhp) return undefined;
    
    let userDataScript = '#!/bin/bash\n';
    
    if (osType === 'ubuntu') {
      userDataScript += 'apt-get update\n';
      
      if (installNodejs) {
        userDataScript += `curl -fsSL https://deb.nodesource.com/setup_${nodejsVersion}.x | sudo -E bash -\n`;
        userDataScript += 'apt-get install -y nodejs\n';
      }
      
      if (installPhp) {
        userDataScript += 'apt-get install -y software-properties-common\n';
        userDataScript += 'add-apt-repository ppa:ondrej/php -y\n';
        userDataScript += 'apt-get update\n';
        userDataScript += `apt-get install -y php${phpVersion} php${phpVersion}-cli php${phpVersion}-common\n`;
      }
    } else if (osType === 'amazon') {
      userDataScript += 'yum update -y\n';
      
      if (installNodejs) {
        userDataScript += `curl -fsSL https://rpm.nodesource.com/setup_${nodejsVersion}.x | bash -\n`;
        userDataScript += 'yum install -y nodejs\n';
      }
      
      if (installPhp) {
        userDataScript += 'yum install -y amazon-linux-extras\n';
        userDataScript += `amazon-linux-extras enable php${phpVersion}\n`;
        userDataScript += `yum install -y php php-cli php-common\n`;
      }
    }
    
    return Buffer.from(userDataScript).toString('base64');
  }

  async createEC2Instance(params) {
    const { projectName, environment, region, instanceType, amiId, keyName } = params;
    const ec2 = new AWS.EC2({ region, ...this.credentials });
    
    try {
      // Check quotas first
      const quotaCheck = await this.checkQuotas(region);
      if (!quotaCheck.success) {
        return { success: false, error: `Quota check failed: ${quotaCheck.error}` };
      }
      
      if (quotaCheck.runningInstances >= 19) {
        return { success: false, error: 'EC2 instance limit reached. Please terminate some instances.' };
      }
      
      const userData = this.generateUserData(params);
      
      const runParams = {
        ImageId: amiId,
        InstanceType: instanceType,
        KeyName: keyName,
        MinCount: 1,
        MaxCount: 1,
        ...(userData && { UserData: userData }),
        TagSpecifications: [{
          ResourceType: 'instance',
          Tags: [
            { Key: 'Name', Value: `${projectName}-${environment}-instance` },
            { Key: 'Project', Value: projectName },
            { Key: 'Environment', Value: environment }
          ]
        }]
      };
      
      const result = await ec2.runInstances(runParams).promise();
      return {
        success: true,
        instanceId: result.Instances[0].InstanceId,
        publicIp: result.Instances[0].PublicIpAddress,
        warnings: quotaCheck.warnings
      };
    } catch (error) {
      if (error.code === 'InvalidKeyPair.NotFound') {
        return { success: false, error: 'Key pair not found. It may have been deleted.' };
      }
      return {
        success: false,
        error: error.message
      };
    }
  }

  async destroyInfrastructure(instanceId, keyPairName, region) {
    const ec2 = new AWS.EC2({ region, ...this.credentials });
    
    try {
      const results = [];
      
      // 1. Terminate EC2 instance
      if (instanceId) {
        try {
          await ec2.terminateInstances({ InstanceIds: [instanceId] }).promise();
          results.push('EC2 instance terminated');
        } catch (error) {
          results.push(`EC2 termination failed: ${error.message}`);
        }
      }
      
      // 2. Delete key pair
      if (keyPairName) {
        try {
          await ec2.deleteKeyPair({ KeyName: keyPairName }).promise();
          results.push('Key pair deleted');
        } catch (error) {
          results.push(`Key pair deletion failed: ${error.message}`);
        }
      }
      
      // 3. Clean up security groups (if custom ones were created)
      try {
        const sgName = keyPairName ? keyPairName.replace('-key', '-sg') : null;
        if (sgName) {
          const sgs = await ec2.describeSecurityGroups({
            Filters: [{ Name: 'group-name', Values: [sgName] }]
          }).promise();
          
          for (const sg of sgs.SecurityGroups) {
            if (sg.GroupName !== 'default') {
              await ec2.deleteSecurityGroup({ GroupId: sg.GroupId }).promise();
              results.push('Security group deleted');
            }
          }
        }
      } catch (error) {
        results.push(`Security group cleanup: ${error.message}`);
      }
      
      return { success: true, details: results };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  estimateCost(instanceType) {
    // Real pricing would require AWS Pricing API integration
    return instanceType === 't2.micro' ? 0 : null;
  }
}

module.exports = new AWSService();
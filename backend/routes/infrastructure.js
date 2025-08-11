const express = require('express');
const db = require('../config/database');
const awsService = require('../services/awsService');
const auth = require('../middleware/auth');
const router = express.Router();

// Get all infrastructure
router.get('/', auth, async (req, res) => {
  try {
    const [rows] = await db.execute(`
      SELECT id, project_name, environment, instance_type, region, status, 
             created_at, public_ip, os_type, key_pair_name
      FROM infrastructure 
      ORDER BY created_at DESC
    `);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create new infrastructure
router.post('/', auth, async (req, res) => {
  try {
    const { projectName, environment, region, osType, instanceType, amiId, securityGroupName, elasticIpName, installNodejs, nodejsVersion, installPhp, phpVersion } = req.body;
    
    // Auto-generate names
    const keyPairName = `${projectName}-${environment}-key`;
    const sgName = securityGroupName || `${projectName}-${environment}-sg`;
    const eipName = elasticIpName || `${projectName}-${environment}-eip`;
    
    // Create key pair in AWS
    const keyPairResult = await awsService.createKeyPair(keyPairName, region);
    
    if (!keyPairResult.success) {
      return res.status(400).json({ error: `Failed to create key pair: ${keyPairResult.error}` });
    }
    
    // Insert into database first
    const [result] = await db.execute(`
      INSERT INTO infrastructure (project_name, environment, region, os_type, instance_type, 
                                key_pair_name, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, 'pending', NOW())
    `, [projectName, environment, region, osType, instanceType, keyPairName]);
    
    // Create EC2 instance
    const instanceResult = await awsService.createEC2Instance({
      projectName,
      environment,
      region,
      instanceType,
      amiId,
      keyName: keyPairName,
      osType,
      installNodejs,
      nodejsVersion,
      installPhp,
      phpVersion
    });
    
    if (instanceResult.success) {
      await db.execute(`
        UPDATE infrastructure 
        SET status = 'active', public_ip = ?, instance_id = ?
        WHERE id = ?
      `, [instanceResult.publicIp || 'pending', instanceResult.instanceId, result.insertId]);
      
      const response = {
        id: result.insertId, 
        message: 'Infrastructure created successfully',
        instanceId: instanceResult.instanceId,
        keyPair: {
          name: keyPairResult.keyName,
          material: keyPairResult.keyMaterial
        }
      };
      
      if (instanceResult.warnings && instanceResult.warnings.length > 0) {
        response.warnings = instanceResult.warnings;
      }
      
      res.json(response);
    } else {
      await db.execute(`
        UPDATE infrastructure 
        SET status = 'failed'
        WHERE id = ?
      `, [result.insertId]);
      return res.status(400).json({ error: `Failed to create instance: ${instanceResult.error}` });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Estimate cost
router.post('/estimate-cost', auth, (req, res) => {
  const { instanceType } = req.body;
  const cost = awsService.estimateCost(instanceType);
  res.json({ cost });
});

// Delete infrastructure
router.delete('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Get infrastructure details
    const [rows] = await db.execute(`
      SELECT instance_id, region FROM infrastructure WHERE id = ?
    `, [id]);
    
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Infrastructure not found' });
    }
    
    const { instance_id, region } = rows[0];
    
    // Destroy all infrastructure components
    if (instance_id) {
      const destroyResult = await awsService.destroyInfrastructure(instance_id, rows[0].key_pair_name, region);
      if (!destroyResult.success) {
        console.error('Failed to destroy infrastructure:', destroyResult.error);
      } else {
        console.log('Infrastructure destroyed:', destroyResult.details);
      }
    }
    
    // Update database status
    await db.execute(`
      UPDATE infrastructure 
      SET status = 'destroyed' 
      WHERE id = ?
    `, [id]);
    
    res.json({ message: 'Infrastructure destroyed successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
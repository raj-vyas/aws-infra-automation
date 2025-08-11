const express = require('express');
const awsService = require('../services/awsService');
const router = express.Router();

// Set AWS credentials
router.post('/credentials', async (req, res) => {
  try {
    const { accessKeyId, secretAccessKey, region } = req.body;
    
    if (!accessKeyId || !secretAccessKey || !region) {
      return res.status(400).json({ error: 'Missing required credentials' });
    }
    
    awsService.setCredentials(accessKeyId, secretAccessKey, region);
    const verification = await awsService.verifyCredentials();
    
    if (!verification.success) {
      return res.status(401).json({ error: verification.error });
    }
    
    res.json({ success: true, message: 'AWS credentials verified successfully' });
  } catch (error) {
    console.error('Error setting AWS credentials:', error);
    res.status(500).json({ error: 'Failed to set AWS credentials' });
  }
});

// Get AWS regions
router.get('/regions', async (req, res) => {
  try {
    const regions = await awsService.getRegions();
    res.json(regions);
  } catch (error) {
    console.error('Error fetching regions:', error);
    res.status(500).json({ error: 'Failed to fetch regions' });
  }
});

// Get AWS metadata for specific region
router.get('/data/:region', async (req, res) => {
  try {
    const { region } = req.params;
    const [instanceTypes, amis] = await Promise.all([
      awsService.getInstanceTypes(region),
      awsService.getAMIs(region)
    ]);
    
    res.json({ instanceTypes, amis });
  } catch (error) {
    console.error('Error fetching AWS data:', error);
    res.status(500).json({ error: 'Failed to fetch AWS data' });
  }
});

module.exports = router;
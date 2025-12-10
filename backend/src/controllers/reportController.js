const reportService = require('../services/reportService');
const database = require('../config/database');

class ReportController {
  async generatePerformanceReport(req, res) {
    try {
      const { startDate, endDate, format = 'json' } = req.query;
      
      let filter = {};
      if (startDate) {
        filter.timestamp = { $gte: new Date(startDate).toISOString() };
      }
      if (endDate) {
        filter.timestamp = { 
          ...filter.timestamp,
          $lte: new Date(endDate).toISOString()
        };
      }

      const report = await reportService.generatePerformanceReport(filter, format);
      
      if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=performance_report.csv');
        return res.send(report);
      } else if (format === 'pdf') {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'attachment; filename=performance_report.pdf');
        return res.send(report);
      }
      
      res.json(report);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async generateComparativeReport(req, res) {
    try {
      const { protocols, format = 'json' } = req.body;
      
      if (!protocols || !Array.isArray(protocols)) {
        return res.status(400).json({ error: 'Protocols array is required' });
      }

      const report = await reportService.generateComparativeReport(protocols, format);
      
      if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename=comparative_report.csv');
        return res.send(report);
      }
      
      res.json(report);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async generateSecurityAnalysis(req, res) {
    try {
      const { protocol } = req.query;
      
      const analysis = await reportService.generateSecurityAnalysis(protocol);
      res.json(analysis);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getReportHistory(req, res) {
    try {
      const reports = await database.find('reports.json');
      res.json(reports);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async getReportById(req, res) {
    try {
      const { id } = req.params;
      
      const report = await database.findOne('reports.json', { id });
      
      if (!report) {
        return res.status(404).json({ error: 'Report not found' });
      }
      
      res.json(report);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async deleteReport(req, res) {
    try {
      const { id } = req.params;
      
      await database.delete('reports.json', id);
      res.json({ message: 'Report deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async generateSummaryReport(req, res) {
    try {
      const summary = await reportService.generateSummaryReport();
      res.json(summary);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  async exportData(req, res) {
    try {
      const { dataType, format } = req.query;
      
      if (!['encryption', 'performance', 'network', 'all'].includes(dataType)) {
        return res.status(400).json({ 
          error: 'Invalid data type. Use: encryption, performance, network, or all' 
        });
      }

      const exportedData = await reportService.exportData(dataType, format || 'json');
      
      if (format === 'csv') {
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', `attachment; filename=${dataType}_data.csv`);
        return res.send(exportedData);
      }
      
      res.json(exportedData);
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = new ReportController();
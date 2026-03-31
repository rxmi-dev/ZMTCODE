// frontend/src/components/BulkUpload/BulkUpload.jsx
import React, { useState, useRef } from 'react';
import api from '../../utils/api';
import { formatCurrency } from '../../utils/formatters';
import './BulkUpload.css';

const BulkUpload = ({ creditBalance, setCreditBalance, onClose }) => {
  const [file, setFile] = useState(null);
  const [calculatorType, setCalculatorType] = useState('pit');
  const [uploading, setUploading] = useState(false);
  const [job, setJob] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [previousJobs, setPreviousJobs] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    const validTypes = [
      'text/csv',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];
    
    if (!validTypes.includes(selectedFile.type) && 
        !selectedFile.name.endsWith('.csv') && 
        !selectedFile.name.endsWith('.xls') && 
        !selectedFile.name.endsWith('.xlsx')) {
      setError('Please upload a CSV or Excel file (.csv, .xls, .xlsx)');
      return;
    }

    setFile(selectedFile);
    setError('');
  };

  const handleUpload = async () => {
    if (!file) {
      setError('Please select a file');
      return;
    }

    if (creditBalance < 22) { // Updated from 20 to 22
      setError('Need 22 credits for bulk upload');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('calculator_type', calculatorType);

    setUploading(true);
    setError('');
    setSuccess('');

    try {
      const response = await api.post('/api/bulk-upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.data.success) {
        setJob(response.data);
        setCreditBalance(prev => prev - 22); // Updated from 20 to 22
        setSuccess(`Upload complete! ${response.data.successful} successful, ${response.data.failed} failed.`);
        
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
        setFile(null);

        fetchJobHistory();
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const fetchJobHistory = async () => {
    try {
      const response = await api.get('/api/bulk-upload/jobs');
      if (response.data.success) {
        setPreviousJobs(response.data.jobs);
      }
    } catch (err) {
      console.error('Failed to fetch job history', err);
    }
  };

  const downloadTemplate = () => {
    let template;
    
    if (calculatorType === 'pit') {
      template = `full_name,email,phone,employment_salary,employment_basic,employment_housing,employment_transport,business_profit,rent_paid,pension_rsa
John Doe,john@example.com,08012345678,5000000,3000000,1000000,600000,2000000,1500000,240000
Jane Smith,jane@example.com,08087654321,8000000,4800000,1600000,960000,0,2000000,384000`;
    } else {
      template = `business_name,business_type,turnover,total_assets,trading_profit,rental_income,operating_expenses
"Deolu's Supermarket Ltd",trading,50000000,20000000,10000000,0,6000000
"ABC Consulting Ltd",consulting,80000000,30000000,15000000,2000000,8000000`;
    }

    const blob = new Blob([template], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `template_${calculatorType}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadErrorReport = () => {
    if (!job || !job.errors) return;

    const errorCsv = 'Row,Error\n' + job.errors.map(e => `${e.row},"${e.error}"`).join('\n');
    const blob = new Blob([errorCsv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `error_report_${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bulk-upload">
      <div className="upload-header">
        <h2>Bulk Upload</h2>
        <div className="credit-badge">22 credits</div> {/* Updated from 20 to 22 */}
        <button className="close-btn" onClick={onClose}>✕</button>
      </div>

      {error && (
        <div className="error-message">
          ⚠️ {error}
        </div>
      )}

      {success && (
        <div className="success-message">
          ✅ {success}
        </div>
      )}

      <div className="upload-container">
        <div className="calculator-selector">
          <label>Calculation Type</label>
          <div className="selector-buttons">
            <button
              className={calculatorType === 'pit' ? 'active' : ''}
              onClick={() => setCalculatorType('pit')}
            >
              PIT (Employees)
            </button>
            <button
              className={calculatorType === 'cit' ? 'active' : ''}
              onClick={() => setCalculatorType('cit')}
            >
              CIT (Companies)
            </button>
          </div>
        </div>

        <div className="file-upload-area">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".csv,.xls,.xlsx"
            disabled={uploading}
          />
          <p className="file-info">
            Supported formats: CSV, Excel (.xls, .xlsx)<br />
            Max file size: 10MB (up to 1000 records)
          </p>
        </div>

        <div className="template-section">
          <button className="template-btn" onClick={downloadTemplate}>
            📥 Download Template
          </button>
          <span className="template-hint">
            Use our template to format your data correctly
          </span>
        </div>

        <div className="upload-actions">
          <button
            className="upload-btn"
            onClick={handleUpload}
            disabled={!file || uploading || creditBalance < 22} // Updated from 20 to 22
          >
            {uploading ? (
              <>
                <span className="spinner"></span>
                Uploading...
              </>
            ) : creditBalance < 22 ? ( // Updated from 20 to 22
              'Need 22 credits'
            ) : (
              'Upload and Process (22 credits)'
            )}
          </button>
        </div>

        {uploading && (
          <div className="progress-indicator">
            <div className="progress-bar">
              <div className="progress-fill" style={{ width: job ? `${(job.processed_records / job.total_records) * 100}%` : '0%' }}></div>
            </div>
            <p className="progress-text">
              {job ? `Processing ${job.processed_records} of ${job.total_records} records...` : 'Uploading file...'}
            </p>
          </div>
        )}

        {job && job.failed > 0 && (
          <div className="error-report">
            <div className="report-header">
              <span className="report-title">⚠️ {job.failed} errors found</span>
              <button className="download-report-btn" onClick={downloadErrorReport}>
                Download Error Report
              </button>
            </div>
            <div className="error-preview">
              <h4>First {Math.min(job.errors.length, 5)} errors:</h4>
              <ul>
                {job.errors.slice(0, 5).map((err, idx) => (
                  <li key={idx}>Row {err.row}: {err.error}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      <div className="history-section">
        <button 
          className="history-toggle"
          onClick={() => setShowHistory(!showHistory)}
        >
          {showHistory ? '▼ Hide History' : '▶ View Previous Uploads'}
        </button>

        {showHistory && (
          <div className="history-list">
            {previousJobs.length === 0 ? (
              <p className="no-history">No previous uploads</p>
            ) : (
              previousJobs.map(j => (
                <div key={j.id} className="history-item">
                  <div className="history-info">
                    <span className="history-filename">{j.filename}</span>
                    <span className={`history-status status-${j.status}`}>
                      {j.status}
                    </span>
                  </div>
                  <div className="history-stats">
                    <span>{j.processed_records}/{j.total_records} records</span>
                    <span>{new Date(j.created_at).toLocaleString()}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      <div className="upload-footer">
        <p className="disclaimer">
          ⚠️ Bulk upload processes up to 1000 records at a time. 
          Each record costs the standard calculator credit (PIT 3 credits, CIT 4 credits). {/* Updated */}
          The 22 credit fee is for processing only.
        </p>
      </div>
    </div>
  );
};

export default BulkUpload;